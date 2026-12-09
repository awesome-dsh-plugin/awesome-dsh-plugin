import assert from 'node:assert/strict'
import test from 'node:test'
import { publishedNpmName } from './lib/npm-name.mjs'

test('DOTS resolves its published scoped npm identity without renaming the source bundle', () => {
  assert.equal(publishedNpmName('Tests4gptplay/dsh-dots', 'dsh-dots'), '@tests4gptplay/dsh-dots')
})

test('all other plugin names continue to use their package.json identities', () => {
  assert.equal(publishedNpmName('Tests4gptplay/dsh-video-vision', '@tests4gptplay/dsh-video-vision'), '@tests4gptplay/dsh-video-vision')
  assert.equal(publishedNpmName('Tests4gptplay/deepseek-servant', 'deepseek-servant'), 'deepseek-servant')
})

test('a similarly named package in another repository does not inherit the DOTS mapping', () => {
  assert.equal(publishedNpmName('other/dsh-dots', 'dsh-dots'), 'dsh-dots')
})

test('the mapping does not override a future source-declared npm identity', () => {
  assert.equal(publishedNpmName('Tests4gptplay/dsh-dots', '@tests4gptplay/dsh-dots'), '@tests4gptplay/dsh-dots')
  assert.equal(publishedNpmName('Tests4gptplay/dsh-dots', 'other-name'), 'other-name')
})

test('the classic root listing keeps its scoped npm package after main becomes Dot MCP', () => {
  assert.equal(publishedNpmName('Tests4gptplay/dsh-dots', 'dsh-dot-mcp'), '@tests4gptplay/dsh-dots')
})

test('the independent Dot MCP subpackage resolves its own unscoped npm identity', () => {
  assert.equal(publishedNpmName('Tests4gptplay/dsh-dots/tree/main/packages/dsh-dot-mcp', 'dsh-dot-mcp'), 'dsh-dot-mcp')
})

test('dsh-follow resolves its published npm identity without renaming the source bundle', () => {
  assert.equal(publishedNpmName('Zaki-Zeyi/dsh-follow', 'dsh-industry-research'), 'dsh-follow')
})

test('the dsh-follow alias applies only to the listed repository root and its legacy source name', () => {
  assert.equal(publishedNpmName('other/dsh-follow', 'dsh-industry-research'), 'dsh-industry-research')
  assert.equal(publishedNpmName('zaki-zeyi/dsh-follow/tree/main/packages/example', 'dsh-industry-research'), 'dsh-industry-research')
  assert.equal(publishedNpmName('zaki-zeyi/dsh-follow', 'other-name'), 'other-name')
})
