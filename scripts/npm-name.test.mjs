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

test('the legacy K-Line row retains its old npm identity after the repository rename', () => {
  assert.equal(publishedNpmName('FTShare-Lab/dsh_kline', 'superkline'), '@ftshare-lab/dsh-kline')
  assert.equal(publishedNpmName('ftshare-lab/dsh_kline', '@ftshare-lab/dsh-kline'), '@ftshare-lab/dsh-kline')
})

test('the new K-Line listing and unrelated repositories keep their declared identities', () => {
  assert.equal(publishedNpmName('FtShare-Lab/SuperKLine', 'superkline'), 'superkline')
  assert.equal(publishedNpmName('other/dsh_kline', 'superkline'), 'superkline')
  assert.equal(publishedNpmName('FTShare-Lab/dsh_kline/tree/main/packages/other', 'superkline'), 'superkline')
  assert.equal(publishedNpmName('FTShare-Lab/dsh_kline', 'future-unrelated-name'), 'future-unrelated-name')
})
