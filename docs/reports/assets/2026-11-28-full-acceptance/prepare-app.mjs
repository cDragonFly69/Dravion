import { copyFileSync, existsSync, mkdirSync, realpathSync, symlinkSync } from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const app = path.join(root, '.dravion/full-acceptance/app')
mkdirSync(app, { recursive: true })
copyFileSync(path.join(root, 'package.json'), path.join(app, 'package.json'))
const link = (source, destination) => {
  if (!existsSync(source)) throw new Error(`Acceptance prerequisite is missing: ${source}`)
  if (existsSync(destination)) {
    if (realpathSync(destination) !== realpathSync(source)) {
      throw new Error(`Acceptance path points to another source: ${destination}`)
    }
    return
  }
  symlinkSync(source, destination)
}
for (const name of ['node_modules', 'resources', 'src', 'config', 'cloud', 'native']) {
  link(path.join(root, name), path.join(app, name))
}
mkdirSync(path.join(app, '.dravion'), { recursive: true })
link(
  path.join(root, '.dravion/code-server-runtime'),
  path.join(app, '.dravion/code-server-runtime')
)
console.log(app)
