import assert from 'node:assert/strict'
import test from 'node:test'
import { githubRepoOf } from './lib/github-repo.mjs'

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
