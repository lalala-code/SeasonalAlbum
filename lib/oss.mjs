// Private OSS GET requests only. Sign paths generated from the unlocked manifest,
// never a bucket name or object supplied by the browser.
import {createHash,createHmac} from 'node:crypto'
import {gzipSync} from 'node:zlib'

const hash=value=>createHash('sha256').update(value).digest('hex')
const hmac=(key,value)=>createHmac('sha256',key).update(value).digest()
const escape=value=>encodeURIComponent(value).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase())

export function configureOSS(env=process.env){
 if(env.OSS_ENABLED!=='1')return null
 const bucket=env.OSS_BUCKET,region=env.OSS_REGION
 const id=env.OSS_ACCESS_KEY_ID,secret=env.OSS_ACCESS_KEY_SECRET,token=env.OSS_SECURITY_TOKEN
 const prefix=env.OSS_PREFIX??'albums'
 if(!id?.trim()||!secret?.trim())throw Error('Missing OSS credentials')
 if(!bucket||!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket))throw Error('Invalid OSS_BUCKET')
 if(!region||!(/^[a-z][a-z0-9-]{1,47}$/).test(region)||region.startsWith('oss-'))throw Error('Invalid OSS_REGION')
 if(prefix.length>256||prefix.split('/').some(s=>!/^[a-zA-Z0-9_-]+$/.test(s)))throw Error('Invalid OSS_PREFIX')
 const origin=env.OSS_ORIGIN||`https://${bucket}.oss-${region}.aliyuncs.com`
 if(!/^https:\/\/[a-z0-9.-]+$/.test(origin)||new URL(origin).origin!==origin)throw Error('Invalid OSS_ORIGIN')
 return {origin,bucket,region,prefix,id,secret,token}
}

// OSS V4 query authentication. These GETs have neither a body nor signed headers.
export function makeSigner(config,now=new Date()){
 const {origin,bucket,region,id,secret,token}=config
 const time=now.toISOString().replace(/[-:]|\.\d{3}/g,''),day=time.slice(0,8)
 const scope=day+'/'+region+'/oss/aliyun_v4_request'
 const key=scope.split('/').reduce((key,part)=>hmac(key,part),Buffer.from('aliyun_v4'+secret))
 const params={
  'x-oss-credential':id+'/'+scope,
  'x-oss-date':time,
  'x-oss-expires':'300',
  'x-oss-signature-version':'OSS4-HMAC-SHA256'
 }
 if(token)params['x-oss-security-token']=token
 const query=Object.keys(params).sort().map(k=>k+'='+escape(params[k])).join('&')
 return object=>{
  const path=object.split('/').map(escape).join('/')
  const canonical='GET\n/'+bucket+'/'+path+'\n'+query+'\n\n\nUNSIGNED-PAYLOAD'
  const signature=hmac(key,'OSS4-HMAC-SHA256\n'+time+'\n'+scope+'\n'+hash(canonical)).toString('hex')
  return origin+'/'+path+'?'+query+'&x-oss-signature='+signature
 }
}

export function sendLinks(config,session,res){
 const now=Date.now()
 if(!session.links||session.links.until<=now){
  const sign=makeSigner(config,new Date(now))
  const prefix=config.prefix+'/'+session.album.id+'/'
  const urls=Array.from({length:3+2*session.album.photos.length},(_,i)=>sign(prefix+i+'.bin'))
  const data=gzipSync(JSON.stringify({key:session.mediaKey,urls}),{level:1})
  session.links={until:now+30000,data}
 }
 res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'gzip',
  'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'})
 res.end(session.links.data)
}
