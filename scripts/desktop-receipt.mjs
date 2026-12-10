import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const plainVersion = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/

export function validateDesktopReceipt(json, sourceCommit, desktopVersion) {
  let receipt
  try {
    receipt = JSON.parse(json)
  } catch {
    throw new Error('The desktop release needs the accepted renderer receipt.')
  }
  if (!/^[a-f0-9]{40}$/.test(sourceCommit ?? '') || receipt?.sourceCommit !== sourceCommit) {
    throw new Error('The desktop receipt does not cover the requested source commit.')
  }
  if (!plainVersion.test(desktopVersion) || receipt.desktopVersion !== desktopVersion) {
    throw new Error('The desktop receipt does not cover the installer version.')
  }
  if (!['desktop-cutover', 'complete-cutover'].includes(receipt.acceptance) ||
      !plainVersion.test(receipt.rendererVersion) ||
      !/^[a-f0-9]{64}$/.test(receipt.rendererSha256)) {
    throw new Error('The desktop receipt does not contain accepted renderer metadata.')
  }
  return receipt
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const { GITHUB_ENV, GITHUB_OUTPUT, RUNNER_TEMP, RENDERER_RELEASE_RECEIPT, SOURCE_COMMIT } = process.env
  const desktop = resolve('apps/desktop')
  const { version } = JSON.parse(readFileSync(join(desktop, 'package.json'), 'utf8'))
  const receipt = validateDesktopReceipt(RENDERER_RELEASE_RECEIPT, SOURCE_COMMIT, version)
  const manifestPath = join(RUNNER_TEMP, 'renderer-release.json')
  writeFileSync(manifestPath, JSON.stringify(receipt), { mode: 0o600 })
  const require = createRequire(import.meta.url)
  const { readAcceptedRenderer } = require(resolve('scripts/lib/renderer-release.cjs'))
  readAcceptedRenderer(join(desktop, 'renderer'), manifestPath, ['desktop-cutover', 'complete-cutover'])
  appendFileSync(GITHUB_ENV, `RENDERER_RELEASE_MANIFEST=${manifestPath}\n`)
  appendFileSync(GITHUB_OUTPUT, `version=${version}\n`)
}
