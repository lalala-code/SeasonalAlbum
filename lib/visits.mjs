import {createCipheriv,createDecipheriv,createHmac,hkdfSync,randomBytes,timingSafeEqual} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {isIP} from 'node:net'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {adminLogin,report} from './visit-page.mjs'

const scenes=new Set(['garden','album','sky','letter','tree','messages'])
const photos=new Set(['flower','flowerBack','albumPhoto','albumBack','skyPhoto','treePhoto'])

function address(value){
 if(typeof value!=='string'||value.includes('%'))return ''
 const ip=value.trim().toLowerCase().replace(/^::ffff:(?=\d+\.)/,'')
 if(isIP(ip)===4)return ip
 if(isIP(ip)===6)return new URL('http://['+ip+']/').hostname.slice(1,-1)
 return ''
}
export function loginAddress(req,peers,secure){
 const peer=address(req.socket.remoteAddress)
 if(peers.has(peer)){
  const forwarded=address(req.headers['x-real-ip'])||address(req.headers['x-forwarded-for']?.split(',').at(-1))
  if(forwarded)return {ip:forwarded,source:'proxy'}
  if(secure)return {ip:peer,source:'missing'}
 }
 const privatePeer=/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|f[cd][0-9a-f]{2}:|fe80:)/.test(peer)
 return {ip:peer,source:secure&&privatePeer?'missing':'direct'}
}

function openStore(folder,mailKey){
 const path=join(folder,'visits-admin.txt')
 if(!existsSync(path))writeFileSync(path,randomBytes(24).toString('base64url')+'\n',{flag:'wx',mode:0o600})
 const password=Buffer.from(readFileSync(path,'utf8').trim())
 if(password.length<16||password.length>128)throw Error('Invalid admin credential')
 const client=readFileSync(new URL('./visit-client.js',import.meta.url),'utf8')
 const dbPath=join(folder,'visits.db')
 if(!existsSync(dbPath))writeFileSync(dbPath,'',{flag:'wx',mode:0o600})
 const db=new DatabaseSync(dbPath)
 db.exec(`PRAGMA foreign_keys=ON;
  PRAGMA secure_delete=ON;
  CREATE TABLE IF NOT EXISTS visits(
   id INTEGER PRIMARY KEY AUTOINCREMENT, started INTEGER NOT NULL,
   tag TEXT NOT NULL, address BLOB NOT NULL, detailed INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS visit_time ON visits(started);
  CREATE INDEX IF NOT EXISTS visit_group ON visits(tag,id);
  CREATE TABLE IF NOT EXISTS activity(
   id INTEGER PRIMARY KEY, visit INTEGER NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
   at INTEGER NOT NULL, data BLOB NOT NULL
  );
  CREATE INDEX IF NOT EXISTS visit_order ON activity(visit,id)`)
 // This flag distinguishes detailed visits from sign-in-only records.
 const insert=db.prepare('INSERT INTO visits(started,tag,address,detailed) VALUES(?,?,?,1)')
 // A removed login may still have an open tab. Ignore its later events.
 const add=db.prepare('INSERT INTO activity(visit,at,data) SELECT id,?,? FROM visits WHERE id=?')
 const remove=db.prepare('DELETE FROM visits WHERE id=?')

 // Separate keys from the existing mail encryption key. Never store raw IPs,
 // session cookies, passwords, archive URLs or text from the album in SQLite.
 const derive=label=>Buffer.from(hkdfSync('sha256',mailKey,'visits-v1',label,32))
 const key=derive('records'),groupKey=derive('grouping')
 function seal(data,context){
  const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv)
  c.setAAD(Buffer.from(context))
  const bytes=Buffer.concat([c.update(JSON.stringify(data)),c.final()])
  return Buffer.concat([iv,c.getAuthTag(),bytes])
 }
 function read(bytes,context){
  const c=createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12))
  c.setAAD(Buffer.from(context))
  c.setAuthTag(bytes.subarray(12,28))
  return JSON.parse(Buffer.concat([c.update(bytes.subarray(28)),c.final()]).toString())
 }
 function start(address){
  const tag=createHmac('sha256',groupKey).update(address.ip).digest('hex')
  const now=Date.now()
  const id=insert.run(now,tag,seal(address,'ip/'+tag+'/'+now)).lastInsertRowid
  // This identifier binds events from stale tabs to the original login.
  // It cannot authorize requests without the album's HttpOnly cookie.
  const nonce=randomBytes(16).toString('hex')
  const script='<script>('+client.trim()+')("'+nonce+'")</script>'
  return {id,nonce,script,window:now,requests:0,total:0}
 }
 function record(id,event){
  const at=Date.now()
  return add.run(at,seal(event,'event/'+id+'/'+at),id).changes===1
 }
 return {password,start,record,remove:id=>remove.run(id),page:(params,csrf)=>report(db,read,params,csrf)}
}

async function body(req,limit){
 const length=Number(req.headers['content-length'])
 if(!Number.isSafeInteger(length)||length<1||length>limit)return null
 let data=''
 req.setEncoding('utf8')
 for await(const chunk of req)data+=chunk
 return data
}
function parseEvent(data,count){
 if(!data||typeof data!=='object'||Array.isArray(data))return null
 const {kind,photo,date}=data
 if(scenes.has(kind)&&Object.keys(data).length===1)return {kind}
 if(!photos.has(kind)||Object.keys(data).length!==3||!Number.isInteger(photo)||photo<1||photo>count)return null
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return null
 const t=Date.parse(date)
 if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==date)return null
 return {kind,photo,date}
}
export function setupVisits({folder,mailKey,origin,secure}){
 // Only a same-host HTTPS reverse proxy may provide a client address.
 const peers=new Set(secure?['127.0.0.1','::1']:[])
 const cookie=secure?'__Secure-visit_admin':'visit_admin_local'
 const flags='; Path=/visits; HttpOnly; SameSite=Strict'+(secure?'; Secure':'')
 const sessions=new Map(),attempts=[]
 const lifetime=900
 let store,warned=false
 function warn(){
  if(!warned)console.warn('访客记录不可用，请检查数据目录下的 state 目录权限、管理密码和访客记录文件。')
  warned=true
 }
 try{store=openStore(folder,mailKey)}catch{warn()}
 function start(req){
  try{return store?.start(loginAddress(req,peers,secure))}
  catch{warn();return null}
 }
 async function record(req,session,send,valid){
  if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return send(403)
  const visit=session.visit
  if(req.headers['x-visit']!==visit.nonce)return send(403)
  const now=Date.now()
  if(now-visit.window>=60000){visit.requests=0;visit.window=now}
  if(++visit.requests>150||visit.total>=2400)return send(429)
  const raw=await body(req,512)
  if(!valid())return send(404)
  if(!raw)return send(413)
  let event
  try{event=parseEvent(JSON.parse(raw),(session.entries.length-1)/2)}catch{}
  if(!event)return send(400)
  try{
   if(!store.record(visit.id,event))return send(404)
   visit.total++
  }
  catch{warn();return send(503)}
  return send(204)
 }
 async function admin(req,res,send){
  if(!store)return send(503,'访客记录暂不可用')
  const now=Date.now()
  for(const [id,session] of sessions)if(session.until<=now)sessions.delete(id)
  const sid=(req.headers.cookie||'').split(/; */).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1)
  if(req.method==='GET'&&(req.url==='/visits'||req.url.startsWith('/visits?'))){
   if(!sessions.has(sid))return send(200,adminLogin())
   try{return send(200,store.page(new URL(req.url,origin).searchParams,sessions.get(sid).csrf))}
   catch{warn();return send(503,'暂时无法读取记录')}
  }
  if(req.method!=='POST'||req.headers.origin!==origin||!req.headers['content-type']?.startsWith('application/x-www-form-urlencoded'))return send(403)
  const raw=await body(req,1024)
  if(!raw)return send(413)
  if(req.url==='/visits/delete'){
   const admin=sessions.get(sid),fields=new URLSearchParams(raw)
   if(!admin||admin.until<=Date.now()||fields.get('csrf')!==admin.csrf)return send(403)
   const id=Number(fields.get('id'))
   if(!Number.isSafeInteger(id)||id<1||fields.get('confirm')!=='yes')return send(400)
   try{store.remove(id)}catch{return send(503,'无法删除记录，请稍后重试。')}
   res.setHeader('Location','/visits')
   return send(303)
  }
  let value='',age=0
  if(req.url==='/visits'){
   while(attempts.length&&attempts[0]<=Date.now()-60000)attempts.shift()
   if(attempts.length>=5)return send(429,adminLogin('请稍等一分钟再试。'))
   const password=Buffer.from(new URLSearchParams(raw).get('password')||'')
   if(password.length!==store.password.length||!timingSafeEqual(password,store.password)){
    attempts.push(Date.now())
    return send(401,adminLogin('管理密码不正确。'))
   }
   if(sessions.size>=4)sessions.delete(sessions.keys().next().value)
   value=randomBytes(32).toString('hex');age=lifetime
   sessions.set(value,{until:Date.now()+age*1000,csrf:randomBytes(24).toString('hex')})
  }
  sessions.delete(sid)
  res.setHeader('Set-Cookie',cookie+'='+value+'; Max-Age='+age+flags)
  res.setHeader('Location','/visits')
  return send(303)
 }
 return {start,record,admin}
}
