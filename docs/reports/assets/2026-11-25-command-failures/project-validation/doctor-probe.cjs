// Invoke the installed native validator directly with synthetic configuration.
// This reads no application files, global Taro config, credentials, or user data.
const path = require('node:path');
const binding = require(path.join(process.cwd(), 'node_modules/@tarojs/plugin-doctor/js-binding.js'));
const remote = process.argv[2] === 'remote';
console.log(JSON.stringify({ phase: 'calling-native-validator', remote, platform: process.platform, arch: process.arch }));
binding.validateConfig('{}', 'http://127.0.0.1:9/dravion-synthetic-schema.json', remote).then(result => {
  console.log(JSON.stringify({ phase: 'resolved', isValid: result.isValid, messages: result.messages.map(item => ({ kind: item.kind, content: item.content })) }));
}, error => {
  console.error(JSON.stringify({ phase: 'rejected', message: error.message }));
  process.exitCode = 1;
});
