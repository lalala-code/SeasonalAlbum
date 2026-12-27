import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm,cp} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'

test('clean checkout runs offline and only serves listed assets',async t=>{
 const cwd=await mkdtemp(join(tmpdir(),'seasonal-test-'))
 const children=[]
 t.after(async()=>{
  for(const child of children){
   if(child.exitCode===null&&child.signalCode===null){
    const exit=once(child,'exit')
    child.kill()
    await exit
   }
  }
  await rm(cwd,{recursive:true,force:true,maxRetries:3})
 })
 for(const name of ['server.mjs','lib','web']){
  await cp(new URL('../'+name,import.meta.url),join(cwd,name),{recursive:true})
 }
 const probe=createServer()
 probe.listen(0,'127.0.0.1')
 await once(probe,'listening')
 const port=probe.address().port
 await new Promise(resolve=>probe.close(resolve))
 const origin='http://127.0.0.1:'+port
 const env={...process.env,PORT:String(port),ALBUM_DATA:'',SITE_ORIGIN:'',REQUIRE_ALBUM:'0',VISIT_LOG:'0',OSS_ENABLED:'0'}
 const child=spawn(process.execPath,['server.mjs'],{cwd,env})
 children.push(child)
 await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('server stopped')})])
 const html=await (await fetch(origin)).text()
 assert.match(html,/\/assets\/demo\.js/)
 assert.doesNotMatch(html,/observeVisit/)
 const paths=[...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m=>m[1])
 assert.ok(paths.length>15)
 for(const path of paths){
  const response=await fetch(origin+path)
  assert.equal(response.status,200,path)
  await response.arrayBuffer()
 }
 for(const path of ['/data/album.enc','/content/album.json','/lib/login.html','/server.mjs','/photo/0','/visits','/assets/server.mjs']){
  assert.equal((await fetch(origin+path)).status,404,path)
 }
 const denied=spawn(process.execPath,['server.mjs'],{cwd,env:{...env,REQUIRE_ALBUM:'1'}})
 children.push(denied)
 assert.notEqual((await once(denied,'exit'))[0],0)
})
