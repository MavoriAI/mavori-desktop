import { deepEqual, throws } from 'node:assert/strict'
import { test } from 'node:test'
import { validateDesktopReceipt } from './desktop-receipt.mjs'

const sourceCommit = 'f'.repeat(40)
const desktopVersion = '0.2.0'
const receipt = {
  acceptance: 'desktop-cutover',
  sourceCommit,
  desktopVersion,
  rendererVersion: '1.2.3',
  rendererSha256: 'a'.repeat(64),
}
const verify = (data) => validateDesktopReceipt(JSON.stringify(data), sourceCommit, desktopVersion)

test('accepts the receipt for the exact source and binary version', () => {
  deepEqual(verify(receipt), receipt)
  const complete = { ...receipt, acceptance: 'complete-cutover' }
  deepEqual(verify(complete), complete)
})

test('rejects unrelated or incomplete desktop qualification', () => {
  throws(() => verify(null), /source commit/)
  throws(() => verify({ ...receipt, sourceCommit: 'e'.repeat(40) }), /source commit/)
  throws(() => verify({ ...receipt, desktopVersion: '0.2.1' }), /installer version/)
  throws(() => verify({ ...receipt, acceptance: 'web-cutover' }), /renderer metadata/)
  throws(() => verify({ ...receipt, rendererSha256: 'unverified' }), /renderer metadata/)
})
