// Synthetic inputs only; do not load project or user configuration.
const assert = require('node:assert/strict');
const path = require('node:path');
const binding = require(path.join(process.cwd(), 'node_modules/@tarojs/plugin-doctor/js-binding.js'));

async function main() {
  const validConfig = {
    projectName: 'dravion-synthetic-project',
    sourceRoot: 'src',
    outputRoot: 'dist',
    framework: 'react',
    compiler: 'webpack5'
  };
  for (const [label, config, expected] of [
    ['valid', validConfig, true],
    ['missing-required-fields', {}, false]
  ]) {
    const result = await binding.validateConfig(JSON.stringify(config), '', false);
    console.log(JSON.stringify({label, expected, ...result}));
    assert.equal(result.isValid, expected);
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
