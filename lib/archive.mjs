import {openSync,readSync,closeSync,fstatSync} from 'node:fs'
import {createDecipheriv,pbkdf2} from 'node:crypto'
import {promisify} from 'node:util'
import {Readable} from 'node:stream'
import {pipeline} from 'node:stream/promises'

const derive=promisify(pbkdf2)
const blockSize=65536,headerSize=4096
export function watchSession(remaining){
 const deadline=Date.now()+remaining
 let leaving=false,checking=false
 function login(){
  if(leaving)return
  leaving=true
  document.documentElement.style.display='none'
  location.replace('/')
 }
 async function check(){
  if(leaving||document.hidden)return
  if(Date.now()>=deadline)return login()
  if(checking)return
  checking=true
  try{
   const response=await fetch(location.pathname,{method:'HEAD',cache:'no-store',
    referrerPolicy:'no-referrer',signal:window.AbortSignal?.timeout?.(8000)})
   if(response.status===404)login()
  }catch{} // A temporary network outage is not evidence of expiry.
  finally{checking=false}
 }
 setTimeout(login,remaining)
 document.addEventListener('visibilitychange',check)
 window.addEventListener('focus',check)
 window.addEventListener('online',check)
 // Detect invalidation after a server restart or a lock in another tab.
 setInterval(check,60000)
}
// One salt per archive. Entry 0 is the index, entry 1 is the JSON manifest.
function readAt(fd,dest,offset){
 let done=0
 while(done<dest.length){
  const n=readSync(fd,dest,done,dest.length-done,offset+done)
  if(!n)throw Error('Incomplete archive')
  done+=n
 }
}
function unseal(key,index,chunk,data){
 const nonce=Buffer.alloc(12)
 nonce.writeUInt32BE(index,4)
 nonce.writeUInt32BE(chunk,8)
 const decipher=createDecipheriv('aes-256-gcm',key,nonce)
 decipher.setAuthTag(data.subarray(-16))
 const bytes=decipher.update(data.subarray(0,-16))
 decipher.final()
 return bytes
}
export async function unlock(file,password){
 const fd=openSync(file,'r')
 let key
 try{
  const header=Buffer.alloc(16+headerSize+16)
  readAt(fd,header,0)
  key=await derive(password,header.subarray(0,16),600000,32,'sha256')
  const sizes=JSON.parse(unseal(key,0,0,header.subarray(16)).toString())
  let offset=header.length
  const entries=sizes.map(size=>{
   if(!Number.isSafeInteger(size)||size<=0||size>64*1024*1024)throw Error('Invalid length')
   const start=offset
   offset+=size+16*Math.ceil(size/blockSize)
   return {start,size}
  })
  if(offset!==fstatSync(fd).size||entries.length<3||entries.length%2!==1)throw Error('Invalid index')
  if(entries[0].size>2*1024*1024)throw Error('Manifest too large')
  const manifest=JSON.parse(Buffer.concat([...blocks(file,key,1,entries[0])]).toString('utf8'))
  if(!Array.isArray(manifest.photos)||manifest.photos.length*2+1!==entries.length)throw Error('Invalid album')
  const photos=manifest.photos.map(({id,date,note},i)=>({id,date,note,src:'/photo/'+i,thumb:'/thumb/'+i}))
  const mediaKey=manifest.mediaKey
  if(mediaKey!==undefined&&(!/^[a-f0-9]{24}$/.test(manifest.id)||typeof mediaKey!=='string'||
     !/^[A-Za-z0-9+/]{43}=$/.test(mediaKey)))throw Error('Invalid media manifest')
  return {key,entries,mediaKey,album:{id:manifest.id,title:manifest.title,intro:manifest.intro,photos}}
 }catch(e){key?.fill(0);throw e}
 finally{closeSync(fd)}
}

function* blocks(file,key,id,{size,start}){
 const fd=openSync(file,'r')
 try{
  const buffer=Buffer.allocUnsafe(blockSize+16)
  for(let i=0;size>0;i++){
   const n=Math.min(blockSize,size)
   const frame=buffer.subarray(0,n+16)
   readAt(fd,frame,start)
   yield unseal(key,id,i,frame)
   size-=n;start+=frame.length
  }
 }finally{closeSync(fd)}
}
export async function deliver(file,session,id,res){
 const entry=session.entries[id-1]
 const stream=Readable.from(blocks(file,session.key,id,entry),{objectMode:false,highWaterMark:blockSize})
 res.setHeader('Content-Length',entry.size)
 res.setHeader('Content-Type','image/jpeg')
 await pipeline(stream,res)
}
