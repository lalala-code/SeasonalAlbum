import {createServer} from 'node:http'
import {createReadStream,readFileSync,writeFileSync,existsSync,mkdirSync,statSync} from 'node:fs'
import {randomBytes,createDecipheriv,createCipheriv} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {join,resolve,extname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {pipeline} from 'node:stream/promises'
import {watchSession,unlock,deliver} from './lib/archive.mjs'
import {setupVisits} from './lib/visits.mjs'
import {configureOSS,sendLinks} from './lib/oss.mjs'

const root=fileURLToPath(new URL('./',import.meta.url))
const web=join(root,'web')
const data=resolve(process.env.ALBUM_DATA||join(root,'data'))
const file=join(data,'album.enc'),folder=join(data,'state')
const port=Number(process.env.PORT||3000)
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT')
const local='http://127.0.0.1:'+port
const origin=process.env.SITE_ORIGIN||local
const secure=origin!==local
if(secure&&(!origin.startsWith('https://')||new URL(origin).origin!==origin))throw Error('SITE_ORIGIN must be an HTTPS origin without a path')
const oss=configureOSS()
const demo=!existsSync(file)
if(demo&&(oss||secure||process.env.ALBUM_DATA||process.env.REQUIRE_ALBUM==='1')){
 throw Error('Missing album.enc. Build it before deployment.')
}
const visitLog=!demo&&process.env.VISIT_LOG==='1'
const template=readFileSync(join(web,'index.html'),'utf8')
const allowed=new Set([
 'meadow.png','blossom.png','traveler-flat.png','starlight.svg','starlight-active.svg','demo.js','oss-client.js',
 ...Array.from(template.matchAll(/(?:src|href)="\/assets\/([\w.-]+)"/g),match=>match[1])
])
const mime={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png'}
function render(session){
 const scripts=demo?'<script src="/assets/demo.js"></script>':
  '<script>window.photoAlbum='+JSON.stringify(session.album).replaceAll('<','\\u003c')+';('+watchSession.toString()+')('+Math.max(0,session.until-Date.now())+')</script>'+(session.visit?.script||'')
 const loader=oss&&session?.mediaKey?'<script src="/assets/oss-client.js"></script>':''
 return template.replace('<!--album-->',()=>scripts+loader)
}
function openMessages(){
 mkdirSync(folder,{recursive:true,mode:0o700})
 const keyFile=join(folder,'messages.key')
 const dbFile=join(folder,'messages.db')
 if(!existsSync(keyFile)&&!existsSync(dbFile)&&!existsSync(join(folder,'visits.db'))){
  writeFileSync(keyFile,randomBytes(32),{flag:'wx',mode:0o600})
 }
 const mailKey=readFileSync(keyFile)
 if(mailKey.length!==32)throw Error('Invalid state key')
 const db=new DatabaseSync(dbFile)
 db.exec('CREATE TABLE IF NOT EXISTS mail(id INTEGER PRIMARY KEY, data BLOB NOT NULL)')
 const insert=db.prepare('INSERT INTO mail(data) VALUES (?)')
 const list=db.prepare('SELECT id,data FROM mail WHERE id>? ORDER BY id LIMIT 100')
 return {mailKey,insert,list}
}
const {mailKey,insert,list}=demo?{}:openMessages()
let version=demo?0:statSync(file).mtimeMs
const page=readFileSync(join(root,'lib','login.html'),'utf8').replace('<!--visit-notice-->',visitLog?
 '<p>此相册记录登录 IP、时间、打开的栏目和照片及翻面情况，仅管理员可见，保留至手动删除。</p>':'')
const cookie=secure?'__Host-private':'private_local'
const duration=30*60
const flags='; Path=/; HttpOnly; SameSite=Strict'+(secure?'; Secure':'')
const token=()=>randomBytes(32).toString('hex')
const attempts=[]
const sessions=new Map()
const visits=visitLog?setupVisits({folder,mailKey,origin,secure}):null
let busy=false
function clear(session){
 if(session){clearTimeout(session.timer);session.key.fill(0);sessions.delete(session.id)}
}
let active=0
async function handle(req,res){
 const send=(code,body='')=>{res.writeHead(code);res.end(body)}
 const login=(code,msg)=>send(code,page.replace('<!--message-->',msg))
 res.setHeader('Content-Type','text/html; charset=utf-8')
 res.setHeader('Cache-Control','private, no-store, max-age=0')
 res.setHeader('Referrer-Policy','same-origin')
 res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive, nosnippet')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cross-Origin-Resource-Policy','same-origin')
 res.setHeader('Content-Security-Policy',"default-src 'none'; manifest-src 'self'; style-src 'unsafe-inline'; img-src data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
 if(req.headers.host!==new URL(origin).host||secure&&req.headers['x-forwarded-proto']!=='https')return send(403)
 if(req.url==='/visits'||req.url.startsWith('/visits?')||req.url==='/visits/logout'||req.url==='/visits/delete'){
  return visits?visits.admin(req,res,send):send(404)
 }
 if(req.method==='GET'&&req.url.startsWith('/assets/')){
  const name=req.url.slice(8)
  if(!allowed.has(name))return send(404)
  res.setHeader('Content-Type',mime[extname(name)])
  res.setHeader('Cache-Control','private, max-age=3600')
  return pipeline(createReadStream(join(web,name)),res)
 }
 const albumPage=session=>{
  const cloud=oss&&session?.mediaKey?' '+oss.origin:''
  res.setHeader('Content-Security-Policy',"default-src 'none'; manifest-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src data: blob:; connect-src 'self'"+cloud+"; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
  return send(200,render(session))
 }
 if(req.method==='GET'&&req.url==='/')return demo?albumPage():send(200,page)
 if(req.method==='GET'&&req.url==='/app.webmanifest'){
  res.setHeader('Content-Type','application/manifest+json')
  return send(200,JSON.stringify({name:'四季相册',short_name:'相册',start_url:'/',scope:'/',display:'standalone',background_color:'#171a2a',theme_color:'#302a42'}))
 }
 if(demo)return send(404)
 const stamp=statSync(file).mtimeMs
 if(version!==stamp){
  version=stamp
  for(const s of sessions.values())clear(s)
 }
 const sid=(req.headers.cookie||'').split(/; */).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1)
 let session=sessions.get(sid)
 const auth=session&&session.until>Date.now()
 // Only album documents return to the password page. Media and API requests
 // must never receive login HTML in place of the requested data.
 const albumPath=/^(\/[a-f0-9]{64})\/?(?:\?.*)?$/i.exec(req.url)?.[1]
 if(albumPath){
  const valid=auth&&albumPath===session.path
  if(req.method==='HEAD')return send(valid?204:404)
  if(req.method==='GET'&&!valid){
   res.setHeader('Referrer-Policy','no-referrer')
   res.setHeader('Location','/')
   return send(303)
  }
 }
 if(req.url==='/visit-event'){
  if(!auth||!session.visit?.nonce)return send(404)
  return visits.record(req,session,send,()=>sessions.has(sid)&&session.until>Date.now())
 }
 if(req.url==='/messages'){
  if(!auth)return send(404)
  if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return send(403)
  const length=Number(req.headers['content-length'])
  if(!Number.isInteger(length)||length>16384)return send(413)
  let raw='',data
  req.setEncoding('utf8')
  for await(const chunk of req)raw+=chunk
  try{data=JSON.parse(raw)}catch{return send(400)}
  if(!sessions.has(sid)||!Number.isSafeInteger(data?.after)||data.after<0)return send(400)
  if(data.text!==undefined){
   if(typeof data.text!=='string'||!data.text.trim()||data.text.length>1000||typeof data.name!=='string'||data.name.length>20||!Number.isInteger(data.photo)||data.photo< -1||data.photo>(session.entries.length-1)/2)return send(400)
   if(Date.now()-session.last<1500)return send(429)
   const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',mailKey,iv)
   const bytes=cipher.update(JSON.stringify({name:data.name.trim(),text:data.text.trim(),photo:data.photo,photoId:session.album.photos[data.photo-1]?.id,time:Date.now()}))
   cipher.final()
   insert.run(Buffer.concat([iv,cipher.getAuthTag(),bytes]))
   session.last=Date.now()
  }
  const order=new Map(session.album.photos.map((m,i)=>[m.id,i+1]))
  const rows=list.all(data.after).map(({id,data})=>{
   const d=createDecipheriv('aes-256-gcm',mailKey,data.slice(0,12))
   d.setAuthTag(data.slice(12,28))
   const message=JSON.parse(Buffer.concat([d.update(data.slice(28)),d.final()]).toString())
   if(message.photo>0)message.photo=order.get(message.photoId)??-1
   delete message.photoId
   return {id,...message}
  })
  res.setHeader('Content-Type','application/json')
  return send(200,JSON.stringify(rows))
 }
 if(auth&&req.method==='GET'){
  if(oss&&session.mediaKey&&req.url==='/oss-links/'+session.album.id)return sendLinks(oss,session,res)
  const match=/^\/(photo|thumb)\/(\d{1,5})$/.exec(req.url)
  const id=albumPath===session.path?1:match?2+2*Number(match[2])+Number(match[1]==='thumb'):0
  if(!id||id>session.entries.length)return send(404)
  if(active>=16)return send(503)
  if(id===1)return albumPage(session)
  active++
  try{await deliver(file,session,id,res)}finally{active--}
  return
 }
 if(req.method!=='POST'||req.url!=='/')return send(404)
 if(req.headers.origin!==origin||!req.headers['content-type']?.startsWith('application/x-www-form-urlencoded'))return send(403)
 const length=Number(req.headers['content-length'])
 if(!Number.isInteger(length)||length<1||length>1024)return send(413)
 let body=''
 for await(const chunk of req)body+=chunk
 if(body==='lock=1'){
  if(auth)clear(session)
  res.setHeader('Set-Cookie',cookie+'=; Max-Age=0'+flags)
  res.setHeader('Location','/');return send(303)
 }
 const fields=new URLSearchParams(body)
 const password=fields.get('password')||''
 while(attempts.length&&attempts[0]<Date.now()-60000)attempts.shift()
 if(busy||attempts.length>=5)return login(429,'请稍等一分钟再试。')
 attempts.push(Date.now());busy=true
 try{
  let unlocked
  try{unlocked=await unlock(file,password)}catch{return login(401,'密码不正确，请再试一次。')}
  if(version!==stamp||req.destroyed&&res.destroyed){unlocked.key.fill(0);return send(409)}
  if(auth)clear(session)
  if(sessions.size>=8)clear(sessions.values().next().value)
  session={...unlocked,id:token(),path:'/'+token(),until:Date.now()+duration*1000,last:0}
  if(oss&&!session.mediaKey)console.warn('未找到 OSS 资源清单，本次使用本机图片。请使用 --oss 打包。')
  session.visit=visits?.start(req)
  sessions.set(session.id,session)
  session.timer=setTimeout(()=>clear(session),duration*1000)
  res.setHeader('Set-Cookie',cookie+'='+session.id+'; Max-Age='+duration+flags)
  res.setHeader('Location',session.path)
  send(303)
 }finally{busy=false}
}
const server=createServer({requestTimeout:15000,headersTimeout:10000,keepAliveTimeout:4000},(req,res)=>handle(req,res).catch(()=>{
 if(!res.headersSent&&!res.destroyed){res.removeHeader('Content-Length');res.removeHeader('Content-Encoding');res.writeHead(500);res.end()}
 else res.destroy()
}))
server.maxConnections=40
server.setTimeout(30000)
server.listen(port,'127.0.0.1',()=>console.log(demo?'Seasonal Album · demo':'Seasonal Album · private',origin))
