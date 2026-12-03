// Verification-only preload: reject network attempts before opening a connection.
const http = require('node:http');
const https = require('node:https');
const net = require('node:net');
function blocked(kind, args) {
  const first = args[0];
  const target = typeof first === 'string' || first instanceof URL ? String(first)
    : first && typeof first === 'object' ? JSON.stringify({ hostname: first.hostname, host: first.host, port: first.port, path: first.path, method: first.method })
    : String(first);
  const error = new Error('SETTINGS_TEST_NETWORK_BLOCKED ' + kind + ' ' + target);
  process.stderr.write(error.stack + '\n');
  throw error;
}
for (const [name, client] of [['http', http], ['https', https]]) {
  client.request = function (...args) { return blocked(name + '.request', args); };
  client.get = function (...args) { return blocked(name + '.get', args); };
}
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args) {
  const first = args[0];
  if (typeof first === 'string' || (first && typeof first === 'object' && first.path)) return connect.apply(this, args);
  return blocked('socket.connect', args);
};
