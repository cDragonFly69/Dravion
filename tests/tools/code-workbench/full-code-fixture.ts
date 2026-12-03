import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { createPackagedCodeFixture } from './packaged-code-fixture'

export function createFullCodeFixture(evidence: string) {
  const fixture = createPackagedCodeFixture(evidence)
  const { project, temp } = fixture
  execFileSync('git', ['-C', project, 'config', 'user.name', 'Dravion Workbench Test'])
  execFileSync('git', ['-C', project, 'config', 'user.email', 'test@example.invalid'])
  execFileSync('git', ['-C', project, 'config', 'commit.gpgsign', 'false'])
  mkdirSync(path.join(project, '.vscode'), { recursive: true })
  writeFileSync(
    path.join(project, 'debug.cjs'),
    [
      'const input = 20;',
      'const result = input + 22;',
      'console.log(`DRAVION_DEBUG_RESULT=${result}`);',
      ''
    ].join('\n')
  )
  writeFileSync(
    path.join(project, '.vscode/launch.json'),
    JSON.stringify(
      {
        version: '0.2.0',
        configurations: [
          {
            type: 'node',
            request: 'launch',
            name: 'Dravion Node verification',
            program: '${workspaceFolder}/debug.cjs',
            runtimeExecutable: process.execPath,
            skipFiles: ['<node_internals>/**']
          }
        ]
      },
      null,
      2
    )
  )
  const extensionRoot = path.join(temp, 'verification-vsix')
  mkdirSync(path.join(extensionRoot, 'extension'), { recursive: true })
  writeFileSync(
    path.join(extensionRoot, 'extension/package.json'),
    JSON.stringify(
      {
        name: 'workbench-verification',
        publisher: 'dravion-test',
        displayName: 'Dravion Workbench Verification',
        version: '1.0.0',
        engines: { vscode: '^1.100.0' },
        main: './extension.cjs',
        activationEvents: ['onCommand:dravionTest.verify'],
        extensionKind: ['workspace'],
        contributes: {
          commands: [
            { command: 'dravionTest.verify', title: 'Dravion Test: Verify extension host' }
          ]
        }
      },
      null,
      2
    )
  )
  writeFileSync(
    path.join(extensionRoot, 'extension/extension.cjs'),
    [
      "const vscode = require('vscode');",
      "const fs = require('node:fs/promises');",
      "const path = require('node:path');",
      'exports.activate = (context) => {',
      "  context.subscriptions.push(vscode.commands.registerCommand('dravionTest.verify', async () => {",
      '    const root = vscode.workspace.workspaceFolders[0].uri.fsPath;',
      "    await fs.writeFile(path.join(root, 'extension-activated.txt'), 'Real Node extension host executed.\\n');",
      '    try {',
      "      const file = path.join(root, 'completion.ts');",
      "      await fs.writeFile(file, 'const acceptancePerson = { expectedProperty: 42 };\\nacceptancePerson.\\n');",
      '      const document = await vscode.workspace.openTextDocument(file);',
      '      await vscode.window.showTextDocument(document);',
      "      const extension = vscode.extensions.getExtension('vscode.typescript-language-features');",
      '      if (extension) await extension.activate();',
      '      let labels = [];',
      '      const deadline = Date.now() + 10000;',
      '      do {',
      "        const completion = await vscode.commands.executeCommand('vscode.executeCompletionItemProvider', document.uri, document.lineAt(1).range.end);",
      "        labels = (completion?.items ?? []).map(item => typeof item.label === 'string' ? item.label : item.label.label);",
      "        if (labels.includes('expectedProperty')) break;",
      '        await new Promise(resolve => setTimeout(resolve, 200));',
      '      } while (Date.now() < deadline);',
      "      if (!labels.includes('expectedProperty')) throw new Error('TypeScript completion did not return the declared property');",
      "      await fs.writeFile(path.join(root, 'language-service-proof.json'), JSON.stringify({ passed: true, completion: 'expectedProperty', extensionVisibleToNodeHost: Boolean(extension) }));",
      '    } catch (error) {',
      "      await fs.writeFile(path.join(root, 'language-service-proof.json'), JSON.stringify({ passed: false, error: String(error), extensions: vscode.extensions.all.map(extension => extension.id), remoteName: vscode.env.remoteName }));",
      '      throw error;',
      '    }',
      "    vscode.window.showInformationMessage('Dravion extension host verified');",
      '  }));',
      '};',
      ''
    ].join('\n')
  )
  writeFileSync(
    path.join(extensionRoot, '[Content_Types].xml'),
    '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="json" ContentType="application/json"/><Default Extension="cjs" ContentType="application/javascript"/><Default Extension="vsixmanifest" ContentType="text/xml"/></Types>'
  )
  writeFileSync(
    path.join(extensionRoot, 'extension.vsixmanifest'),
    '<?xml version="1.0"?><PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011"><Metadata><Identity Language="en-US" Id="workbench-verification" Version="1.0.0" Publisher="dravion-test"/><DisplayName>Dravion Workbench Verification</DisplayName><Description xml:space="preserve">Isolated extension verification</Description><Properties><Property Id="Microsoft.VisualStudio.Code.Engine" Value="^1.100.0"/></Properties></Metadata><Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation><Dependencies/><Assets><Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/></Assets></PackageManifest>'
  )
  const vsix = path.join(temp, 'workbench-verification.vsix')
  execFileSync('/usr/bin/zip', ['-qr', vsix, '.'], { cwd: extensionRoot })
  return { ...fixture, vsix }
}
