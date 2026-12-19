import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { migrationProblems, migrationFields } from './lib/npm-migrations.mjs'
import { validateEntries, writeEntry, readEntries } from './lib/entries.mjs'
const entry = {url:'https://github.com/owner/repo',name:'owner/repo',category:'tools',description:{en:'Charts.'}}
test('plain old package names survive entry serialization and legacy catalog output', t => {
  const dir=mkdtempSync(join(tmpdir(),'npm-migration-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
  writeEntry({...entry,previousNpm:['@owner/old']},dir)
  const [restored]=readEntries(dir)
  assert.deepEqual(validateEntries([restored]),[])
  assert.deepEqual(migrationFields(restored.previousNpm,'new'),{previousNpm:['@owner/old']})
})
test('unresolved destinations and unchanged names produce no migration hint',()=>{
  assert.deepEqual(migrationFields(['old'],null),{})
  assert.deepEqual(migrationFields(['old'],'old'),{})
  assert.deepEqual(migrationFields(undefined,'new'),{})
  assert.deepEqual(migrationFields(['old'],'new'),{previousNpm:['old']})
})
test('migration declarations reject specifiers, invalid names, empty and repeated lists',()=>{
  for (const names of [null,[],['old','old'],['old@1'],['https://evil.example'],['../old'],['Old'],['old name'],['old?x'],Array(9).fill('old')])
    assert.ok(migrationProblems(names).length,JSON.stringify(names))
  assert.deepEqual(migrationProblems(['old','@owner/old']),[])
})
test('two catalog entries cannot claim the same old package',()=>{
  const rows=[{...entry,previousNpm:['old']},{...entry,url:'https://github.com/other/repo',name:'other/repo',previousNpm:['old']}]
  assert.ok(validateEntries(rows).some(p=>p.includes('already claimed')))
})

test('the actual site builder emits migration hints only with a resolved npm destination', async t => {
  const { cpSync, readFileSync, writeFileSync, mkdirSync } = await import('node:fs')
  const { execFileSync } = await import('node:child_process')
  const { fileURLToPath } = await import('node:url')
  const root=fileURLToPath(new URL('..',import.meta.url))
  const dir=mkdtempSync(join(tmpdir(),'catalog-migration-build-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  cpSync(join(root,'site'),join(dir,'site'),{recursive:true})
  for(const file of ['README.md','README.zh.md','contributing.md'])cpSync(join(root,file),join(dir,file))
  mkdirSync(join(dir,'data/plugins'),{recursive:true})
  writeEntry({...entry,previousNpm:['@owner/old']},join(dir,'data/plugins'))
  const put=(name,value)=>writeFileSync(join(dir,'data',name),JSON.stringify(value))
  put('added-dates.json',{[entry.url]:'2026-01-01T00:00:00Z'})
  put('npm-map.json',{[entry.url]:{npm:'new',version:'1.0.0'}})
  const run=(...args)=>{try{return execFileSync(process.execPath,args,{cwd:dir,stdio:'pipe',env:{...process.env,SKIP_PUBLISH_CHECKS:'1'}})}catch(error){throw new Error(String(error.stderr || error.message))}}
  run(join(root,'scripts/generate-readme.mjs'))
  execFileSync('git',['init','-q'],{cwd:dir})
  execFileSync('git',['add','.'],{cwd:dir})
  execFileSync('git',['-c','user.name=CatalogTest','-c','user.email=catalog-test@example.invalid','commit','-qm','fixture'],{cwd:dir})
  const built=()=>JSON.parse(readFileSync(join(dir,'docs/plugins.json'),'utf8')).plugins[0]
  run(join(root,'scripts/build-site.mjs'))
  assert.equal(built().npm,'new')
  assert.deepEqual(built().previousNpm,['@owner/old'])
  put('npm-map.json',{})
  run(join(root,'scripts/build-site.mjs'))
  assert.equal(built().npm,null)
  assert.equal(Object.hasOwn(built(),'previousNpm'),false)
})
