"""Read the selected Any configuration; never print or persist credentials."""
import json
import pathlib
import sqlite3
import ssl
import certifi
import sys
import time
import tomllib
import urllib.error
import urllib.parse
import urllib.request


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, request, fp, code, message, headers, newurl):
        return None


def sources():
    database = pathlib.Path.home() / '.cc-switch/cc-switch.db'
    with sqlite3.connect(f'file:{database}?mode=ro', uri=True) as connection:
        rows = connection.execute(
            'SELECT id, app_type, settings_config FROM providers WHERE lower(name)=?', ('any',)
        ).fetchall()
    for provider_id, app, raw in rows:
        settings = json.loads(raw)
        env = settings.get('env', {})
        if app == 'claude':
            base = env.get('ANTHROPIC_BASE_URL')
            key = env.get('ANTHROPIC_AUTH_TOKEN') or env.get('ANTHROPIC_API_KEY')
            headers = {'Authorization': f'Bearer {key}'} if env.get('ANTHROPIC_AUTH_TOKEN') else {'x-api-key': key}
            headers['anthropic-version'] = '2023-06-01'
        elif app == 'codex':
            config = tomllib.loads(settings.get('config', ''))
            provider = config.get('model_providers', {}).get(config.get('model_provider'), {})
            base = provider.get('base_url')
            key = settings.get('auth', {}).get('OPENAI_API_KEY') or provider.get('experimental_bearer_token')
            headers = {'Authorization': f'Bearer {key}'}
        else:
            continue
        if base and key:
            yield provider_id, app, base.rstrip('/'), headers


def main():
    opener = urllib.request.build_opener(NoRedirect, urllib.request.HTTPSHandler(context=ssl.create_default_context(cafile=certifi.where())))
    results = []
    for provider_id, app, base, headers in sources():
        endpoint = base + ('/models' if urllib.parse.urlparse(base).path.rstrip('/') else '/v1/models')
        result = {'providerId': provider_id, 'app': app, 'endpoint': endpoint}
        started = time.monotonic()
        try:
            with opener.open(urllib.request.Request(endpoint, headers=headers), timeout=20) as response:
                result['status'] = response.status
                data = json.loads(response.read(2 * 1024 * 1024))
                entries = data.get('data', [])
                result['models'] = [entry['id'] for entry in entries if isinstance(entry, dict) and isinstance(entry.get('id'), str)]
                result['geminiModels'] = [model for model in result['models'] if 'gemini' in model.lower()]
        except urllib.error.HTTPError as error:
            result['status'] = error.code
        except urllib.error.URLError as error:
            result['error'] = str(error.reason)
        except (OSError, ValueError) as error:
            result['error'] = type(error).__name__
        result['elapsedMs'] = round((time.monotonic() - started) * 1000)
        results.append(result)
        print(json.dumps(result, ensure_ascii=False), flush=True)
    pathlib.Path(__file__).with_name('any-catalog-probe.json').write_text(json.dumps(results, ensure_ascii=False, indent=2) + '\n')


def infer():
    opener = urllib.request.build_opener(NoRedirect, urllib.request.HTTPSHandler(context=ssl.create_default_context(cafile=certifi.where())))
    catalog = json.loads(pathlib.Path(__file__).with_name('any-catalog-probe.json').read_text())
    results = []
    for provider_id, app, base, headers in sources():
        entry = next(item for item in catalog if item['providerId'] == provider_id)
        for model in entry.get('geminiModels', []):
            root = base if urllib.parse.urlparse(base).path.rstrip('/') else base + '/v1'
            body = {'model': model, 'stream': True}
            prompt = 'Reply with exactly GEMINI_OK. This is a short connectivity test.'
            if app == 'claude':
                body.update({'messages': [{'role': 'user', 'content': prompt}], 'max_tokens': 128})
                url = root + '/messages'
            else:
                body.update({'input': [{'role': 'user', 'content': [{'type': 'input_text', 'text': prompt}]}], 'max_output_tokens': 128, 'store': False})
                url = root + '/responses'
            result = {'providerId': provider_id, 'client': app, 'model': model, 'endpoint': url}
            started = time.monotonic()
            try:
                req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={**headers, 'content-type': 'application/json'})
                with opener.open(req, timeout=40) as response:
                    result['status'] = response.status
                    events = []
                    text = ''
                    for raw in response:
                        line = raw.decode().strip()
                        if not line.startswith('data:') or line == 'data: [DONE]': continue
                        data = json.loads(line[5:])
                        events.append(data.get('type'))
                        if data.get('type') == 'content_block_delta': text += data.get('delta', {}).get('text', '')
                        if data.get('type') == 'response.output_text.delta': text += data.get('delta', '')
                        if data.get('type') in ['error', 'response.failed']: result['providerError'] = str(data)[:400]
                    result['answer'] = text[:300]
                    result['answered'] = 'GEMINI_OK' in text
                    result['events'] = sorted({value for value in events if value})
            except urllib.error.HTTPError as error:
                result['status'] = error.code
                data = error.read(3000).decode(errors='replace')
                try: result['providerError'] = json.loads(data).get('error')
                except ValueError: result['providerError'] = 'Non-JSON error response'
            except (OSError, ValueError) as error:
                result['error'] = type(error).__name__
            result['elapsedMs'] = round((time.monotonic() - started) * 1000)
            for credential in headers.values():
                if credential: result = json.loads(json.dumps(result).replace(credential, '[redacted]').replace(credential.removeprefix('Bearer '), '[redacted]'))
            results.append(result)
            print(json.dumps(result, ensure_ascii=False), flush=True)
            pathlib.Path(__file__).with_name('any-inference-probe.json').write_text(json.dumps(results, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    infer() if '--infer' in sys.argv else main()
