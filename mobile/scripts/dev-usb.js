// Forwards the Metro port to a USB-connected phone, then starts Metro for the dev client.
const { execFileSync, spawn } = require('node:child_process')
const { existsSync } = require('node:fs')
const { join } = require('node:path')

const sdk = process.env.ANDROID_HOME || join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk')
const bundled = join(sdk, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb')
const adb = existsSync(bundled) ? bundled : 'adb'

try {
  execFileSync(adb, ['reverse', 'tcp:8081', 'tcp:8081'], { stdio: 'inherit' })
} catch (error) {
  console.error(`${adb}: ${error.message}`)
  console.error('adb reverse failed: connect the phone over USB, enable USB debugging and accept the prompt on the phone.')
  process.exit(1)
}

spawn('npx expo start --dev-client --localhost', { stdio: 'inherit', shell: true }).on('exit', (code) => process.exit(code ?? 0))
