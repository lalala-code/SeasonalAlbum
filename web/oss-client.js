// Loaded only after unlock, with both an OSS-enabled package and server configuration.
;(()=>{
 if(!window.crypto?.subtle||!window.AbortController)return
 const id=window.photoAlbum.id
 const scenes=['/assets/meadow.png','/assets/blossom.png','/assets/traveler-flat.png']
 const targets=new WeakMap(),pending=new Map(),cache=new Map()
 const queue=[]
 let links,renewAt=0,localUntil=0,active=0,used=0

 function indexFor(path){
  const match=/^\/(photo|thumb)\/(\d+)$/.exec(path)
  if(!match)return scenes.indexOf(path)
  return scenes.length+2*Number(match[2])+Number(match[1]==='thumb')
 }
 async function fetchData(url,local,timeout){
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),timeout)
  try{
   const response=await fetch(url,{credentials:local?'same-origin':'omit',
    referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',signal:controller.signal})
   if(!response.ok)throw Error('Resource unavailable')
   return local?await response.json():await response.arrayBuffer()
  }finally{clearTimeout(timer)}
 }
 async function authorize(){
  const {urls,key}=await fetchData('/oss-links/'+id,true,4500)
  const raw=Uint8Array.from(atob(key),c=>c.charCodeAt(0))
  return {urls,key:await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt'])}
 }
 async function read(index){
  if(Date.now()<localUntil)return null
  if(!links||Date.now()>=renewAt){
   renewAt=Date.now()+210000
   links=authorize()
  }
  const grant=links
  try{
   const {urls,key}=await grant
   const data=new Uint8Array(await fetchData(urls[index],false,index===0?10000:6500))
   const additionalData=new TextEncoder().encode(id+'/'+index)
   const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.subarray(0,12),additionalData},
    key,data.subarray(12))
   const blob=new Blob([bytes],{type:index<scenes.length?'image/png':'image/jpeg'})
   cache.set(index,blob);used+=blob.size
   while(used>20*1024*1024){
    const oldest=cache.keys().next().value
    used-=cache.get(oldest).size;cache.delete(oldest)
   }
   return blob
  }catch{
   if(links===grant){
    links=null;localUntil=Date.now()+5000
    console.warn('OSS 资源暂不可用，已切换到本站。')
   }
   return null
  }
 }

 // Ignore abandoned rail previews before they hit the network. Multiple views
 // requesting the same object share one download, even during transitions.
 function pump(){
  while(queue.length&&active<6){
   const job=queue.shift()
   if(!job.users.some(current=>current())){
    pending.delete(job.index);job.resolve(null);continue
   }
   active++
   read(job.index).then(job.resolve).finally(()=>{
    active--;pending.delete(job.index);pump()
   })
  }
 }
 function resource(index,current,priority){
  if(cache.has(index)){
   const blob=cache.get(index)
   cache.delete(index);cache.set(index,blob)
   return blob
  }
  let job=pending.get(index)
  if(job){job.users.push(current);return job.result}
  job={index,users:[current]}
  job.result=new Promise(resolve=>{job.resolve=resolve})
  pending.set(index,job)
  if(priority)queue.unshift(job)
  else queue.push(job)
  pump()
  return job.result
 }

 window.cancelAlbumImage=img=>{
  const target=targets.get(img)
  targets.delete(img)
  target?.release?.()
  img.removeAttribute('src')
 }
 window.albumImage=async(img,path)=>{
  window.cancelAlbumImage(img)
  const target={},current=()=>targets.get(img)===target
  targets.set(img,target)
  const index=indexFor(path)
  const blob=index<0?null:await resource(index,current,img.fetchPriority==='high')
  if(!current())return false
  if(!blob){img.src=path;return true}
  const url=URL.createObjectURL(blob)
  const release=()=>{
   img.removeEventListener('load',release)
   img.removeEventListener('error',release)
   URL.revokeObjectURL(url)
   target.release=null
  }
  target.release=release
  img.addEventListener('load',release)
  img.addEventListener('error',release)
  img.src=url
  return true
 }
})()
