import '@codingame/monaco-vscode-theme-defaults-default-extension'
import '@codingame/monaco-vscode-theme-seti-default-extension'
import '@codingame/monaco-vscode-typescript-basics-default-extension'
import '@codingame/monaco-vscode-javascript-default-extension'
import '@codingame/monaco-vscode-json-default-extension'
import '@codingame/monaco-vscode-markdown-basics-default-extension'
import '@codingame/monaco-vscode-css-default-extension'
import '@codingame/monaco-vscode-html-default-extension'
import '@codingame/monaco-vscode-python-default-extension'
import '@codingame/monaco-vscode-sql-default-extension'
import {
  initialize,
  getService,
  IEditorService,
  ICommandService,
  ISearchService,
  ITextFileService,
  IWorkingCopyService,
  IConfigurationService,
  IContextKeyService
} from '@codingame/monaco-vscode-api/services'
import getWorkbenchServiceOverride from '@codingame/monaco-vscode-workbench-service-override'
import getExplorerServiceOverride from '@codingame/monaco-vscode-explorer-service-override'
import getWorkingCopyServiceOverride from '@codingame/monaco-vscode-working-copy-service-override'
import getConfigurationServiceOverride from '@codingame/monaco-vscode-configuration-service-override'
import getThemeServiceOverride from '@codingame/monaco-vscode-theme-service-override'
import getTextmateServiceOverride from '@codingame/monaco-vscode-textmate-service-override'
import getLanguagesServiceOverride from '@codingame/monaco-vscode-languages-service-override'
import getSearchServiceOverride from '@codingame/monaco-vscode-search-service-override'
import getStorageServiceOverride from '@codingame/monaco-vscode-storage-service-override'
import getPreferencesServiceOverride from '@codingame/monaco-vscode-preferences-service-override'
import getOutlineServiceOverride from '@codingame/monaco-vscode-outline-service-override'
import getMarkersServiceOverride from '@codingame/monaco-vscode-markers-service-override'
import getNotificationsServiceOverride from '@codingame/monaco-vscode-notifications-service-override'
import getDialogsServiceOverride from '@codingame/monaco-vscode-dialogs-service-override'
import { registerCustomProvider } from '@codingame/monaco-vscode-files-service-override'
import { URI } from '@codingame/monaco-vscode-api/vscode/vs/base/common/uri'
import { CommandsRegistry } from '@codingame/monaco-vscode-api/vscode/vs/platform/commands/common/commands'
import { OpenFolderWorkspaceSupportContext } from '@codingame/monaco-vscode-api/vscode/vs/workbench/common/contextkeys'
import { SearchProviderType } from '@codingame/monaco-vscode-api/vscode/vs/workbench/services/search/common/search'
import EditorWorker from '@codingame/monaco-vscode-api/workers/editor.worker?worker'
import TextmateWorker from '@codingame/monaco-vscode-textmate-service-override/worker?worker'
import { CODE_WORKBENCH_SCHEME } from '../../shared/code-workbench/workbench-protocol'
import productIdentity from '../../shared/product/product-identity.json'
import { WorkbenchHostBridge } from './host-bridge'
import { ProjectFiles } from './project-files'
import { ProjectSearch } from './project-search'
import './workbench.css'

window.MonacoEnvironment = {
  getWorker(_moduleId: string, label: string) {
    return label === 'TextMateWorker' ? new TextmateWorker() : new EditorWorker()
  }
}

const bridge = new WorkbenchHostBridge()

async function start(): Promise<void> {
  const project = await bridge.connect()
  const session = new URLSearchParams(location.hash.slice(1)).get('session')!
  const root = URI.from({
    scheme: CODE_WORKBENCH_SCHEME,
    authority: session,
    path: `/${project.name}`
  })
  const files = new ProjectFiles(root, bridge)
  registerCustomProvider(CODE_WORKBENCH_SCHEME, files)
  const container = document.getElementById('workbench')!
  await initialize(
    {
      ...getWorkbenchServiceOverride(),
      ...getExplorerServiceOverride(),
      ...getWorkingCopyServiceOverride(),
      ...getConfigurationServiceOverride(),
      ...getThemeServiceOverride(),
      ...getTextmateServiceOverride(),
      ...getLanguagesServiceOverride(),
      ...getSearchServiceOverride(),
      ...getStorageServiceOverride(),
      ...getPreferencesServiceOverride(),
      ...getOutlineServiceOverride(),
      ...getMarkersServiceOverride(),
      ...getNotificationsServiceOverride(),
      ...getDialogsServiceOverride()
    },
    container,
    {
      workspaceProvider: {
        workspace: { folderUri: root },
        trusted: false,
        open: async () => false
      },
      configurationDefaults: {
        'workbench.colorTheme': project.dark ? 'Default Dark Modern' : 'Default Light Modern',
        'workbench.iconTheme': 'vs-seti',
        'workbench.startupEditor': 'none',
        'workbench.tips.enabled': false,
        'window.commandCenter': true,
        'window.menuBarVisibility': 'compact',
        'workbench.editor.enablePreview': true,
        'workbench.editor.showTabs': 'multiple',
        'breadcrumbs.enabled': true,
        'editor.minimap.enabled': true,
        'editor.fontSize': 13,
        'files.autoSave': 'off',
        'files.hotExit': 'off',
        'security.workspace.trust.enabled': false,
        'telemetry.telemetryLevel': 'off'
      },
      productConfiguration: {
        nameShort: `${productIdentity.name} Code`,
        nameLong: `${productIdentity.name} Code`,
        applicationName: 'tavro-code'
      }
    }
  )
  const textFiles = await getService(ITextFileService)
  CommandsRegistry.registerCommand('workbench.action.files.openFolder', () =>
    bridge.send({ type: 'openFolder' })
  )
  // The desktop host provides the native picker that an embedded web workbench lacks.
  OpenFolderWorkspaceSupportContext.bindTo(await getService(IContextKeyService)).set(true)
  files.isDirty = (resource) => textFiles.files.get(resource)?.isDirty() === true
  const search = await getService(ISearchService)
  const provider = new ProjectSearch(bridge, files)
  search.registerSearchResultProvider(CODE_WORKBENCH_SCHEME, SearchProviderType.file, provider)
  search.registerSearchResultProvider(CODE_WORKBENCH_SCHEME, SearchProviderType.text, provider)
  const workingCopies = await getService(IWorkingCopyService)
  const sendDirty = (): void => bridge.send({ type: 'dirty', count: workingCopies.dirtyCount })
  workingCopies.onDidChangeDirty(sendDirty)
  sendDirty()
  bridge.subscribe((message) => {
    if (message.type === 'refresh') {
      files.notify([], true)
      for (const model of textFiles.files.models) {
        if (!model.isDirty()) {
          void model.resolve({ forceReadFromFile: true }).catch(reportError)
        }
      }
    }
    if (message.type === 'toggleSidebar') {
      void getService(ICommandService)
        .then((service) => service.executeCommand('workbench.action.toggleSidebarVisibility'))
        .catch(reportError)
    }
    if (message.type === 'changes') {
      files.notify(message.changes, message.resync)
    }
    if (message.type === 'openFile') {
      void getService(IEditorService)
        .then((service) =>
          service.openEditor({ resource: files.uri(message.path), options: { pinned: true } })
        )
        .catch(reportError)
    }
    if (message.type === 'theme') {
      void getService(IConfigurationService)
        .then((service) =>
          service.updateValue(
            'workbench.colorTheme',
            message.dark ? 'Default Dark Modern' : 'Default Light Modern'
          )
        )
        .catch(reportError)
    }
  })
  await (await getService(ICommandService)).executeCommand('workbench.view.explorer')
  bridge.send({ type: 'ready' })
}

function reportError(error: unknown): void {
  console.error('[tavro-code]', error)
  bridge.send({ type: 'error', message: error instanceof Error ? error.message : String(error) })
}

void start().catch(reportError)
