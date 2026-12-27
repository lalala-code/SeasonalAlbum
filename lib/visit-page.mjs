const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const stamp=t=>new Date(t+8*3600000).toISOString().slice(0,19).replace('T',' ')
const names={
 garden:'走进花径',album:'打开树下相册',sky:'打开回忆星河',letter:'打开相册序言',tree:'打开满树星光',messages:'打开留言',
 flower:'花径',flowerBack:'花径 · 翻到背面',albumPhoto:'树下相册',albumBack:'树下相册 · 翻到背面',skyPhoto:'回忆星河',treePhoto:'满树星光'
}
const shell=(content,login=false)=>`<!doctype html>
<html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>访客记录</title><link rel="icon" href="data:,">
<style>
*{box-sizing:border-box}
:root{color-scheme:dark;--ink:#f6e9dc;--gold:#efca99;--muted:#bdb7c4;--line:#ecd3b52b}
body{margin:0;color:var(--ink);background:radial-gradient(ellipse at 5% 0,#493648,transparent 68%),#151722;background-attachment:fixed;font:15px/1.65 system-ui,"PingFang SC","Microsoft Yahei",sans-serif;font-variant-numeric:tabular-nums}
main{width:min(840px,91%);margin:auto;padding:clamp(26px,7vh,80px) 0}
h1{font:400 30px/1.5 "Songti SC",SimSun,serif;letter-spacing:.15em;margin:0}
h1:before{content:"✦";font-size:17px;color:var(--gold);vertical-align:4px;margin-right:10px}
header,nav,.row,.summary{display:flex;align-items:center;gap:14px;justify-content:space-between}
a,button{color:var(--gold);text-decoration:none;font:inherit}
button{background:none;border:0;padding:9px;cursor:pointer}
a:hover,button:hover{color:white}
:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
p,small,footer{color:var(--muted);font-size:13px}
p{margin:8px 0 24px}
nav{justify-content:start;gap:24px;border-bottom:1px solid var(--line);margin:6px 0 20px}
nav a{padding:10px 0;color:var(--muted)}
nav [aria-current]{color:var(--gold);border-bottom:2px solid}
nav a:last-child{margin-left:auto}
details,.row{background:#ffffff07;border:1px solid var(--line);margin:10px 0;border-radius:12px}
details[open]{background:#ffffff0b}
summary{display:block;list-style:none;cursor:pointer}
summary::-webkit-details-marker{display:none}
.summary,.row{padding:16px 20px}
.summary:after,.row:after{content:"›";font-size:23px;color:var(--gold)}
details[open] .summary:after{transform:rotate(90deg)}
b{font-weight:500;overflow-wrap:anywhere}
.summary span,.row span{min-width:0;flex:1}
small{display:block;margin-top:3px}
strong{font-size:14px;font-weight:400;color:var(--gold)}
section{padding:0 20px 16px}
.actions{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:13px}
.danger{color:#ffbdb0}
.confirm{margin:24px 0;padding:20px;border:1px solid var(--line);border-radius:12px}
.confirm button{background:#853f42;color:white;border-radius:6px;padding:10px 20px}
ol{margin:12px 0;padding:9px 0 0;list-style:none;border-top:1px solid var(--line);max-height:50vh;overflow:auto;scrollbar-width:thin}
li{display:flex;align-items:baseline;gap:13px;padding:6px 0;font-size:14px}
li small{display:inline;margin-left:10px}
time{color:var(--muted);font-size:13px}
li:before{content:"";height:6px;width:6px;border-radius:100%;background:var(--gold);flex:none}
footer{margin-top:32px;padding-top:15px;border-top:1px solid var(--line)}
.more{display:inline-block;padding:10px 0}
.auth{display:grid;align-content:center;min-height:95dvh;width:min(340px,88%)}
.auth h1{text-align:center;margin-bottom:32px}
input,.submit{display:block;font-size:16px;color:inherit;border:1px solid var(--line);padding:13px;width:100%;border-radius:7px;margin:10px 0 16px;background:#19172680}
.submit,.submit:hover{color:#422e38;background:#f3d7b0;letter-spacing:.15em}
@media(max-width:580px){.summary,.row{padding:14px;gap:8px;display:grid;grid-template-columns:1fr auto}
.summary:after,.row:after{grid-column:2;grid-row:1/3}strong{grid-column:1}
li{gap:9px}li small{display:block;margin:1px 0 0}section{padding:0 14px 14px}h1{font-size:26px}}
</style>
<main class="${login?'auth':''}">${content}</main></html>`

export function adminLogin(message=''){
 return shell(`<h1>访客记录</h1>
  <form action="/visits" method="post">
  <label>管理密码<input name="password" type="password" autocomplete="current-password" required maxlength="128"></label>
  <button class="submit">查看记录</button><p role="alert">${escape(message)}</p></form>`,true)
}
function ipText(row,read){
 const {ip,source}=read(row.address,'ip/'+row.tag+'/'+row.started)
 return escape(ip||'未知')+(source==='missing'?' · 代理地址待核对':'')
}
function timeline(row,events,read,open){
 const photos=new Set()
 let flips=0,letter=false
 const lines=events.all(row.id).map(({at,data})=>{
  const {kind,photo,date}=read(data,'event/'+row.id+'/'+at)
  if(photo)photos.add(photo)
  if(kind==='albumBack'||kind==='flowerBack')flips++
  if(kind==='letter')letter=true
  const detail=photo?`第 ${escape(photo)} 张 <small>${escape(date)} · ${names[kind]}</small>`:names[kind]
  return `<li><time>${stamp(at).slice(11)}</time><span>${detail}</span></li>`
 })
 const counts=[photos.size+' 张照片',flips+' 次翻面']
 if(letter)counts.push('打开过序言')
 const status=row.detailed?(lines.length?counts.join(' · '):'暂无浏览明细'):'仅记录登录'
 return `<details${open?' open':''}>
  <summary><div class="summary"><span><b>${ipText(row,read)}</b><small>${stamp(row.started)} 登录</small></span><strong>${status}</strong></div></summary>
  <section>${lines.length?'<ol>'+lines.join('')+'</ol>':''}
   <div class="actions"><a href="/visits?ip=${row.id}">查看这个 IP 的所有登录 ›</a>
    <a class="danger" href="/visits?delete=${row.id}">删除这次记录</a></div>
  </section>
 </details>`
}
export function report(db,read,params,csrf){
 if(params.has('delete')){
  const id=Number(params.get('delete'))
  const row=Number.isSafeInteger(id)&&id>0&&db.prepare('SELECT * FROM visits WHERE id=?').get(id)
  if(!row)return shell('<p>这次登录记录已不存在。</p><a href="/visits">返回访客记录</a>')
  return shell(`<h1>删除这次记录？</h1>
   <form method="post" action="/visits/delete" class="confirm">
    <b>${ipText(row,read)}</b><small>${stamp(row.started)} 登录</small>
    <p>本次登录和全部浏览明细将永久删除，其他登录、相册和留言不受影响。</p>
    <input type="hidden" name="csrf" value="${escape(csrf)}">
    <input type="hidden" name="id" value="${row.id}">
    <div class="actions"><a href="/visits">取消</a><button name="confirm" value="yes">确认删除</button></div>
   </form>`)
 }
 const {logins,ips}=db.prepare('SELECT COUNT(*) logins, COUNT(DISTINCT tag) ips FROM visits').get()
 const byIP=params.get('view')==='ip'
 const group=params.get('ip')
 const before=Number(params.get('before'))||Number.MAX_SAFE_INTEGER
 const filter=group&&db.prepare('SELECT tag FROM visits WHERE id=?').get(Number(group)||0)
 const limit=byIP?25:8
 let rows
 if(byIP){
  rows=db.prepare(`SELECT v.*,g.total FROM visits v JOIN (
   SELECT MAX(id) latest,COUNT(*) total FROM visits GROUP BY tag
  ) g ON v.id=g.latest WHERE v.id<? ORDER BY v.id DESC LIMIT ?`).all(before,limit+1)
 }else if(group){
  rows=filter?db.prepare('SELECT * FROM visits WHERE tag=? AND id<? ORDER BY id DESC LIMIT ?').all(filter.tag,before,limit+1):[]
 }else{
  rows=db.prepare('SELECT * FROM visits WHERE id<? ORDER BY id DESC LIMIT ?').all(before,limit+1)
 }
 const events=db.prepare('SELECT at,data FROM activity WHERE visit=? ORDER BY id')
 const content=rows.slice(0,limit).map((r,i)=>byIP?
  `<a class="row" href="/visits?ip=${r.id}"><span><b>${ipText(r,read)}</b><small>最近登录　${stamp(r.started)}</small></span><strong>${r.total} 次登录</strong></a>`:
  timeline(r,events,read,i===0)).join('')
 const prefix=byIP?'view=ip&amp;':filter?'ip='+Number(group)+'&amp;':''
 return shell(`<header><h1>访客记录</h1><form action="/visits/logout" method="post"><button name="exit" value="1">退出管理</button></form></header>
 <p>${ips} 个 IP　·　${logins} 次登录　·　北京时间</p>
 <nav><a href="/visits"${!byIP&&!group?' aria-current="page"':''}>最近登录</a>
 <a href="/visits?view=ip"${byIP||group?' aria-current="page"':''}>按 IP 查看</a><a href="">刷新</a></nav>
 ${!byIP&&group?'<p><a href="/visits?view=ip">‹ 所有 IP</a>　当前仅显示同一 IP 的登录</p>':''}
 ${content||'<p>暂无登录记录</p>'}
 ${rows.length>limit?`<a class="more" href="/visits?${prefix}before=${rows[limit-1].id}">更早的记录 ›</a>`:''}
 <footer>同一 IP 可能由多人使用。照片在前台停留约 1 秒才计入，张数按本次登录去重。</footer>`)
}
