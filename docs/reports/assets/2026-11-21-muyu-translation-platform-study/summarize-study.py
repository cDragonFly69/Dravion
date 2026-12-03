"""Record bounded findings from REA/Craft output and selected installed-app resources."""
import argparse
import hashlib
import json
import plistlib
from pathlib import Path


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def load(path):
    return json.loads(path.read_text())


def function_source(source, node):
    # Craft reports JavaScript string offsets, which count UTF-16 code units.
    attrs = node['attrs']
    return source.encode('utf-16-le')[attrs['start'] * 2:attrs['end'] * 2].decode('utf-16-le')


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--app', type=Path, required=True)
parser.add_argument('--work', type=Path, required=True)
parser.add_argument('--evidence', type=Path, required=True)
args = parser.parse_args()
record = load(args.evidence / 'analysis-runs.json')
main_graph = load(args.work / 'craft-main.json')
origin_graph = load(args.work / 'craft-server-origin.json')
rea = load(args.work / 'rea.json')
main = (args.work / 'main.js').read_text()
origin = (args.work / 'server-origin.js').read_text()
types = (args.work / 'types.js').read_text()
nodes = {label: next(node for node in main_graph['result']['nodes']
                    if node['kind'] == 'function' and node['label'] == label)
         for label in ['Ton', '_I', 'csn']}
request = function_source(main, nodes['Ton'])
errors = function_source(main, nodes['_I'])
wiring = function_source(main, nodes['csn'])
checks = {
    'one_rea_and_eight_craft_calls_succeeded': len(record['runs']) == 9
        and all(run['exitCode'] == 0 for run in record['runs']),
    'selected_source_hashes_match': all(digest(args.work / (source['label'] + '.js')) == source['sha256']
        for source in record['sources']),
    'installed_asar_unchanged': digest(args.app / 'Contents/Resources/app.asar') == record['asarSHA256'],
    'rea_identifies_same_asar': rea['normalized_result']['subject']['root_sha256'] == record['asarSHA256'],
    'translation_posts_to_muyu_route': 'method:`POST`,path:`/api/v1/translations`' in request,
    'request_requires_account_token': 'e.readToken()' in request and 'if(!s)throw _I(`signed_out`' in request,
    'request_contains_languages_purpose_context': 'body:{text:c.text,source:r.code,target:i.code,purpose:Con[n.purpose],context:' in request,
    'selected_request_has_no_model_or_provider_field': 'model:' not in request and 'provider:' not in request,
    'stream_requires_explicit_done_or_error': all(term in request for term in ['snapshot', 'done', 'error', 'd===null']),
    'errors_distinguish_account_subscription_rate_limit': all(term in errors for term in
        ['signed_out', 'subscription_required', 'account_banned', 'too_many_requests']),
    'default_origin_is_muyu': 'https://muyu.pansent.site' in origin and 'MUYU_SERVER_URL' in origin,
    'transport_sends_bearer_auth': 'n.Authorization=`Bearer ${e.token}`' in origin,
    'production_build_disables_direct_translation': 'directTranslation:!1' in wiring,
    'production_wiring_uses_fixed_remote_translator': 'Ton(i,new f.gt)' in wiring and 'async e=>a' in wiring,
    'settings_still_declare_alternative_provider_names': all(term in types for term in
        ["provider: 'muyu'", "'anthropic'", "'openai-compatible'"]),
    'in_flight_requests_are_shared': 'this.inFlight.get(c)' in main and 'this.inFlight.set(c,f)' in main,
    'success_cache_limit_4000': 'Eon=4e3' in main and 'this.store.setTranslation(i,a)' in main,
}
failed = [name for name, passed in checks.items() if not passed]
if failed:
    raise RuntimeError('Static evidence checks failed: ' + ', '.join(failed))
info = plistlib.loads((args.app / 'Contents/Info.plist').read_bytes())
findings = {
    'date': '2026-11-21',
    'application': {'path': str(args.app), 'version': info['CFBundleShortVersionString'],
                    'asarSHA256': record['asarSHA256']},
    'checks': checks,
    'facts': {
        'defaultTranslationEndpoint': 'https://muyu.pansent.site/api/v1/translations',
        'method': 'POST', 'authentication': 'Muyu account Bearer token',
        'requestFields': ['text', 'source', 'target', 'purpose', 'context'],
        'purposes': ['PROMPT_FOR_AI', 'REPLY_FOR_READER'],
        'events': ['snapshot', 'done', 'error'],
        'directTranslationBuildFlag': False,
        'productionProviderSelection': 'fixed Muyu server translator',
        'declaredAlternativeProvidersAreNotProofOfActiveDirectTranslation': True,
        'clientCacheEntries': 4000,
    },
    'locations': [{'symbol': name, 'source': 'out/main/index.js', 'line': node['line'],
                   'startUtf16': node['attrs']['start'], 'endUtf16': node['attrs']['end']}
                  for name, node in nodes.items()],
    'toolEvidence': {
        'rea': {'evidenceId': rea['evidence_id'], 'coverage': rea['normalized_result']['coverage'],
                'limitations': rea['normalized_result']['limitations']},
        'craftMain': {key: main_graph[key] for key in ['id', 'coverage', 'summary', 'limitations']},
        'craftServerOrigin': {key: origin_graph[key] for key in ['id', 'coverage', 'summary', 'limitations']},
    },
    'unknowns': ['server model provider and model name', 'server multi-provider routing or quota rotation',
                 'server self-hosted model deployment', 'actual server cost and subscription policy enforcement'],
    'scope': {'method': 'static inspection of installed application', 'applicationExecuted': False,
              'accountOrChatDataRead': False, 'translationOrAccountApiCalls': 0,
              'publicHomepageFetch': 'web tool could not retrieve https://muyu.pansent.site/',
              'privateSourceCopiedIntoProduct': False, 'productChanged': False},
}
(args.evidence / 'findings.json').write_text(json.dumps(findings, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'status': 'verified', 'checksPassed': len(checks), 'toolCalls': len(record['runs']),
                  'applicationVersion': info['CFBundleShortVersionString']}, ensure_ascii=False))
