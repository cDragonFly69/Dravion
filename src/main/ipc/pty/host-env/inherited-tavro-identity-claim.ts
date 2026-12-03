// Imported first by tavrod's entries (esbuild runs it first); the built Electron main and daemon drop
// the same keys from their banner (config/build-plugins/inherited-tavro-identity-banner.ts).
import { dropInheritedTavroIdentityEnv } from './inherited-tavro-identity-env'

dropInheritedTavroIdentityEnv()
