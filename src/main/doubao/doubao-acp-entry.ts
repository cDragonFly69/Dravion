import { isAbsolute } from 'node:path'
import { AcpJsonRpcPeer } from '../acp/transport/acp-json-rpc-peer'
import { DoubaoAcpServer } from './doubao-acp-server'
import { nativeDoubaoBridge } from './doubao-bridge'
import { DoubaoSessionStore } from './doubao-session-store'

function serve(): void {
  const helper = process.env.DRAVION_DOUBAO_HELPER
  const home = process.env.DRAVION_DOUBAO_HOME
  if (!helper || !home || !isAbsolute(helper) || !isAbsolute(home)) {
    throw new Error('豆包桥缺少绝对路径配置，请从 Tavro 聊天启动。')
  }
  const peer = new AcpJsonRpcPeer(process.stdin, process.stdout, {
    onRequest: (method, params) => server.request(method, params),
    onNotification: (method, params) => {
      if (method === 'session/cancel') {
        server.cancel(params)
      }
    },
    onClose: () => server.close()
  })
  const server = new DoubaoAcpServer(peer, nativeDoubaoBridge(helper), new DoubaoSessionStore(home))
  // Await the native Stop receipt; an interrupted stop retains the pending turn.
  const stop = () => {
    peer.close()
    process.stdin.destroy()
  }
  process.once('SIGTERM', stop)
  process.once('SIGINT', stop)
}

if (process.argv.includes('--version')) {
  process.stdout.write('1.0.0\n')
} else {
  serve()
}
