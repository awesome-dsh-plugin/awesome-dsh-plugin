import assert from 'node:assert/strict'
import test from 'node:test'
import { githubRepoOf } from './lib/github-repo.mjs'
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

test('reads owner/repo from every repository URL form npm records', () => {
  assert.equal(githubRepoOf('git+https://github.com/HindsightAI/hindsight.git'), 'hindsightai/hindsight')
  assert.equal(githubRepoOf('https://github.com/hindsightai/hindsight'), 'hindsightai/hindsight')
  assert.equal(githubRepoOf('https://github.com/hindsightai/hindsight/tree/main/hindsight-integrations/coding-agents'), 'hindsightai/hindsight')
  assert.equal(githubRepoOf('git@github.com:hindsightai/hindsight.git'), 'hindsightai/hindsight')
})

test('reads the target repository from a GitHub rename redirect Location', () => {
  assert.equal(githubRepoOf('https://github.com/hindsightai/hindsight'), 'hindsightai/hindsight')
  assert.equal(githubRepoOf('https://github.com/vectorize-io/hindsight/tree/main/x'), 'vectorize-io/hindsight')
})

test('ignores values that do not name a GitHub repository', () => {
  assert.equal(githubRepoOf(''), null)
  assert.equal(githubRepoOf(null), null)
  assert.equal(githubRepoOf(undefined), null)
  assert.equal(githubRepoOf('https://gitlab.com/owner/repo'), null)
})
