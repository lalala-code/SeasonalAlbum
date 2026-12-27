import test from 'node:test'
import assert from 'node:assert/strict'
import {configureOSS,makeSigner} from '../lib/oss.mjs'

// Synthetic fixtures generated offline with Alibaba Cloud OSS SDK for Python v2 (1.4.2).
const fixture={OSS_ENABLED:'1',OSS_BUCKET:'sample-photos',OSS_REGION:'cn-hangzhou',
 OSS_ACCESS_KEY_ID:'testId',OSS_ACCESS_KEY_SECRET:'testKey'}

test('OSS is opt-in and misconfigured origins are rejected',()=>{
 assert.equal(configureOSS({...fixture,OSS_ENABLED:'0'}),null)
 for(const bad of [{OSS_ORIGIN:'http://invalid.example.org'},{OSS_ORIGIN:'https://example.org/path'},
  {OSS_REGION:'oss-cn-hangzhou'},{OSS_BUCKET:'wrong / bucket'},{OSS_PREFIX:'a/../b'},{OSS_ACCESS_KEY_SECRET:''}]){
  assert.throws(()=>configureOSS({...fixture,...bad}))
 }
})

test('OSS V4 matches SDK signatures with RAM and STS, also on a custom domain',()=>{
 const when=new Date('2024-06-01T09:10:11Z')
 for(const [token,expected] of [
  ['','c119c75994695aa5662861c4f4bb25ff4c510fca8bef0c1868e35fa0cf4c5eda'],
  ['temporary+/=test','e547efa338e7bab0b687850c4e3a5319f1f0153998f28abebe9fb5b70c9fb5d8']
 ]){
  const cfg=configureOSS({...fixture,OSS_SECURITY_TOKEN:token})
  assert.equal(cfg.origin,'https://sample-photos.oss-cn-hangzhou.aliyuncs.com')
  for(const origin of [cfg.origin,'https://assets.example.org']){
   const url=new URL(makeSigner({...cfg,origin},when)('albums/9ac/12.bin'))
   assert.equal(url.origin,origin)
   assert.equal(url.searchParams.get('x-oss-signature'),expected)
   assert.equal(url.searchParams.get('x-oss-expires'),'300')
   assert.ok(!url.href.includes(cfg.secret))
  }
 }
})
