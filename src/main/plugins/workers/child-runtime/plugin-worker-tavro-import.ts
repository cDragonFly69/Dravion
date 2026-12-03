// No `node:module` import here: `tavro plugin test` loads this on Node 20.6, which has no registerHooks.

export const isTavroSpecifier = (specifier: string): boolean =>
  specifier === 'tavro' || specifier.startsWith('tavro/')

/** Why a worker cannot import `tavro` at run time; `tavro plugin test` says the same. */
export function pluginWorkerTavroImportMessage(specifier: string): string {
  return `cannot import "${specifier}" at run time: it only provides types. Write \`import type { TavroWorkerApi } from 'tavro/worker'\` and use the \`tavro\` object passed to activate(tavro).`
}
