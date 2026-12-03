import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { app, BrowserWindow, session } from 'electron'
import { configureManagedNetworkDesktop, getManagedNetwork } from '../../../../../src/main/network/managed/network-desktop'
import { applyProxySettingsToSession } from '../../../../../src/main/network/proxy-settings'

const profile = process.env.ORCA_NETWORK_SMOKE_PROFILE!
app.setPath('userData', profile)
app.dock?.hide()
let window: BrowserWindow | undefined
let logging = false
const logFile = join(profile, 'netlog.json')

void (async () => {
  try {
    configureManagedNetworkDesktop(app, profile)
    console.log('stage: policy configured before ready')
    await app.whenReady()
    console.log('stage: Electron ready')
    const network = getManagedNetwork()
    await network.start()
    console.log('stage: managed proxy started')
    const isolatedSession = session.fromPartition('network-smoke')
    await applyProxySettingsToSession(isolatedSession, {}, { managedSource: 'browser' })
    console.log('stage: session proxy applied')
    await isolatedSession.netLog.startLogging(logFile)
    logging = true
    window = new BrowserWindow({ width: 800, height: 600, show: false,
      webPreferences: { session: isolatedSession, sandbox: true, contextIsolation: true, nodeIntegration: false } })
    assert.equal(window.isVisible(), false)
    assert.equal(network.protectionActive, true)
    assert.equal(window.webContents.getWebRTCIPHandlingPolicy(), 'disable_non_proxied_udp')
    assert.equal(app.commandLine.hasSwitch('disable-quic'), true)
    assert.match(app.commandLine.getSwitchValue('host-resolver-rules'), /MAP \* ~NOTFOUND/)
    await window.loadURL('http://browser-smoke.invalid/')
    console.log('stage: page loaded')
    assert.equal(await window.webContents.executeJavaScript('document.body.dataset.fixture'), 'proxy')
    await assert.rejects(isolatedSession.resolveHost('dns-smoke.invalid'))
    console.log('stage: resolver blocked')
    const rtc = await window.webContents.executeJavaScript(`(async () => {
      const candidates = [];
      const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:127.0.0.1:${process.env.ORCA_NETWORK_SMOKE_STUN_PORT}' }] });
      try {
        pc.onicecandidate = (event) => { if (event.candidate) candidates.push(event.candidate.candidate); };
        pc.createDataChannel('probe');
        const gathered = new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('ICE gathering timed out')), 8000);
          pc.onicegatheringstatechange = () => {
            if (pc.iceGatheringState === 'complete') { clearTimeout(timer); resolve(true); }
          };
        });
        await pc.setLocalDescription(await pc.createOffer());
        await gathered;
        return { candidates, state: pc.iceGatheringState };
      } finally { pc.close(); }
    })()`)
    assert.equal(rtc.state, 'complete')
    assert.deepEqual(rtc.candidates, [])
    console.log('stage: WebRTC complete')
    const prior = network.settingsSnapshot()
    await network.saveSettings({ revision: prior.revision, settings: { ...prior.settings,
      proxyUrl: process.env.ORCA_NETWORK_SMOKE_FAILED_PROXY } })
    const failure = await window.webContents.executeJavaScript(`fetch('http://failure-smoke.invalid/').then(response => response.status, () => 'network-error')`)
    assert.ok(failure === 502 || failure === 'network-error', `Unexpected failure result: ${failure}`)
    console.log('stage: upstream failure verified')
    assert.equal(window.isVisible(), false)
    await isolatedSession.netLog.stopLogging()
    logging = false
    const netlog = JSON.parse(readFileSync(logFile, 'utf8'))
    const types = Object.fromEntries(Object.entries(netlog.constants.logEventTypes).map(([key, value]) => [String(value), key]))
    const dnsEvents = netlog.events.filter((event: { type: number }) => /HOST_RESOLVER_SYSTEM_TASK|DNS_TRANSACTION|HOST_RESOLVER_DNS_TASK/.test(String(types[event.type])))
    assert.equal(dnsEvents.length, 0)
    writeFileSync(join(profile, 'result.json'), JSON.stringify({
      status: 'passed', hiddenWindow: true, chromium: process.versions.chrome,
      proxyPageLoaded: true, resolverBlocked: true, systemDnsEvents: dnsEvents.length,
      webRtcPolicy: window.webContents.getWebRTCIPHandlingPolicy(), iceCandidates: rtc.candidates.length,
      upstreamFailure: failure, externalDestinations: 'Only synthetic .invalid names; upstream and STUN are loopback fixtures.'
    }, null, 2))
  } catch (error) {
    console.error(error)
    process.exitCode = 1
  } finally {
    if (logging) await session.fromPartition('network-smoke').netLog.stopLogging()
    window?.destroy()
    await getManagedNetwork().close()
    app.exit(process.exitCode ?? 0)
  }
})()
