"""Summarize actual REA/Craft outputs without publishing extracted application files."""
import argparse
import hashlib
import json
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--repository', type=Path, default=Path(__file__).resolve().parents[5])
parser.add_argument('--work', type=Path)
args = parser.parse_args()
evidence = Path(__file__).resolve().parent
work = args.work or args.repository / '.build/claude-proxy-toggle/muyu-study'
runs = json.loads((evidence / 'analysis-runs.json').read_text())
sources = {source['label']: source for source in runs['sources']}
digest = lambda data: hashlib.sha256(data).hexdigest()
graphs = {label: json.loads((work / ('craft-' + label + '.json')).read_text()) for label in sources}
texts = {label: (work / (label + '.js')).read_text() for label in sources}
findings = []


def add(identifier, claim, label, name, excerpt):
    nodes = [node for node in graphs[label]['result']['nodes']
             if node.get('kind') == 'function' and node.get('label') == name]
    for node in nodes:
        attrs = node['attrs']
        body = texts[label].encode('utf-16-le')[attrs['start'] * 2:attrs['end'] * 2].decode('utf-16-le')
        if excerpt in body:
            findings.append({'id': identifier, 'claim': claim, 'basis': 'Craft static function map',
                             'entry': sources[label]['entry'], 'sourceSHA256': sources[label]['sha256'],
                             'function': name, 'nodeId': node['id'], 'line': node['line'],
                             'endLine': attrs['end_line'], 'startUTF16': attrs['start'],
                             'endUTF16': attrs['end'], 'excerpt': excerpt})
            return body
    raise AssertionError(f'{identifier}: function or expected excerpt missing')


secret = next(label for label in sources if label.startswith('secret-store-'))
browser = next(label for label in sources if label.startswith('browser-identity-mode-store-'))
add('default-ui', '网络接管开关未配置时，界面显示开启。', 'settings', 'OP',
    'return e.settings?.muyuNetworkTakeover!==!1')
add('default-main', '主进程同样以“非 false”为开启，并订阅持久化设置变化。', secret, 's',
    'a=e.getSettings().muyuNetworkTakeover!==!1')
add('toggle-save', '界面开关调用 updateSettings 写入 muyuNetworkTakeover。', 'settings', 'DP',
    'e=>void n({muyuNetworkTakeover:e})')
resolver = add('child-priority', '子进程优先使用已启动的本地网络监控代理，其次是手动设置，最后是已发现的系统或本地代理。',
               secret, 'u', 'if(n)return e.i({httpProxyUrl:n.url,httpProxyBypassRules:n.bypass});')
add('discovery', '连接探测顺序为手动代理、系统代理、本机常见端口、隧道、none。', browser, 'At',
    'let e=kt(a.t()),t=e?null:await Dt(),n=e||t?null:await Ee(s.a()),r=e||t||n?null:await Ot(De);')
add('takeover-off', '关闭接管允许没有代理时直连；已有代理仍会使用，关闭不等于清空代理环境。', browser, 'Nt',
    'let n=ct(t,e);if(n||!s.o())return n??`direct`;throw Error(`no proxy found`)')
add('local-connect-proxy', '本地网络监控器建立 HTTP 服务器并监听 CONNECT，将地址注册为统一代理。', browser, 'Jn',
    't=g.default.createServer(Wn);t.on(`connect`,Un)')
add('local-proxy-registration', '本地代理监听成功后登记其 URL 和绕过规则。', browser, 'Jn',
    'return s.c({url:i,bypass:An}),qn(),i')
helper = add('six-proxy-vars', '显式代理写入 HTTP_PROXY、HTTPS_PROXY、ALL_PROXY 及对应小写变量。',
             'network-proxy', 'buildConfiguredProxyEnv', 'HTTP_PROXY: proxy.value,')
add('no-proxy-override', '显式代理同时写入 NO_PROXY/no_proxy；未配置绕过规则时写空值，避免继承 shell 的绕过。',
    'network-proxy', 'buildConfiguredProxyEnv', 'env.NO_PROXY = noProxy;\n    env.no_proxy = noProxy;')
add('empty-is-no-override', '没有有效手动地址时 helper 返回空对象；不能用这一返回值证明“关闭代理”。',
    'network-proxy', 'buildConfiguredProxyEnv', 'if (!proxy.ok || !proxy.value) {\n        return {};')
launch = add('claude-env-merge', '终端启动公共链（包含 Claude 分支）把统一代理结果覆盖到已有环境。', 'main', 'JPn',
             'Object.assign(n,Fn.s(r.networkProxySettings)),r.launchAgent===`claude`')

# Keep only a narrow location-based excerpt when Craft does not emit this nested function.
anchor = 'i.ANTHROPIC_BASE_URL=t.baseUrl'
offset = texts['main'].index(anchor)
findings.append({'id': 'account-base-url', 'claim': '主 bundle 中观察到的 BASE_URL 写入来自账号 baseUrl，并写入 Claude settings.json；它不在上述代理环境构建函数中。',
                 'basis': 'literal source location', 'entry': sources['main']['entry'],
                 'sourceSHA256': sources['main']['sha256'], 'function': 'k4',
                 'line': texts['main'].count('\n', 0, offset) + 1,
                 'startUTF16': len(texts['main'][:offset].encode('utf-16-le')) // 2, 'excerpt': anchor})

checks = []


def check(name, condition):
    checks.append({'name': name, 'passed': bool(condition)})
    if not condition:
        raise AssertionError(name)


check('all recorded tool and extraction commands exited zero', all(item['exitCode'] == 0 for item in runs['runs']))
check('REA was actually executed', any(item['label'] == 'rea' for item in runs['runs']))
check('Craft was actually executed for every selected source',
      all(any(item['label'] == 'craft-' + label for item in runs['runs']) for label in sources))
check('source hashes match inspected local files',
      all(digest((work / (label + '.js')).read_bytes()) == source['sha256'] for label, source in sources.items()))
check('analysis output hashes match recorded receipts',
      all(digest((work / (item['label'] + '.json')).read_bytes()) == item['stdoutSHA256']
          for item in runs['runs'] if not item['label'].startswith('extract')))
check('archive unchanged', runs['sourceUnchangedAfterInspection'])
check('all six proxy URL variables are assigned',
      all(key + ': proxy.value' in helper for key in ['HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY',
                                                    'http_proxy', 'https_proxy', 'all_proxy']))
check('NO_PROXY and no_proxy are explicitly assigned', 'env.NO_PROXY = noProxy' in helper and 'env.no_proxy = noProxy' in helper)
check('NO_PROXY wildcard normalization is explicit', "rule.startsWith('*.') ? rule.slice(1) : rule" in helper)
check('proxy helper and selector and launch function contain no ANTHROPIC_BASE_URL write',
      all('ANTHROPIC_BASE_URL' not in body for body in [helper, resolver, launch]))
check('empty manual proxy uses automatic discovery UI action',
      'n({httpProxyUrl:``})' in texts['settings'] and 'Find the proxy automatically instead' in texts['settings'])
check('Claude shell/chat/background helpers contain no proxy or BASE_URL overrides',
      all(token not in texts[label] for label in ['claude-shell-function', 'claude-chat-entrypoint',
          'claude-background-run-isolation'] for token in ['HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY', 'NO_PROXY', 'ANTHROPIC_BASE_URL']))

rea = json.loads((work / 'rea.json').read_text())
result = {'applicationVersion': runs['version'], 'asarSHA256': runs['asarSHA256'],
          'method': 'Actual REA artifact inspection and Craft static function maps; no application runtime or network tests.',
          'findings': findings,
          'toolCoverage': {'rea': {'provider': rea['provider'], 'coverage': rea['normalized_result']['coverage'],
                                   'limitations': rea['limitations']},
                           'craft': {label: {'coverage': graph['coverage'], 'limitations': graph['limitations']}
                                     for label, graph in graphs.items()}},
          'limitations': ['未启动 Muyu，也未运行其中的代理服务器、探测器或 Claude。',
                          '未读取账号凭据、聊天数据或 Muyu 用户设置；缺省值依据代码，不代表本机用户当前设置。',
                          '静态图谱不覆盖 eval、运行时拼接的 require、远程代码；局部未见 BASE_URL 改写不等于整个产品绝无改写。',
                          'Muyu 的接管开关关闭后允许直连，但不保证清除现有代理；Dravion 显式禁用需要独立定义和验证。',
                          'Muyu 的静态实现不能证明任意 Claude CLI 版本实际支持所有代理协议。']}
(evidence / 'findings.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
(evidence / 'verification.json').write_text(json.dumps({'kind': 'static reproducibility assertions',
    'passed': len(checks), 'failed': 0, 'checks': checks, 'notRuntimeVerification': True}, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'findings': len(findings), 'checksPassed': len(checks), 'sources': len(sources)}))
