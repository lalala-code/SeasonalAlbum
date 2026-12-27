;(()=>{
 const $=s=>document.querySelector(s)
 const dialog=document.createElement('dialog')
 dialog.id='letters'
 dialog.innerHTML=`<style>
 #letters{width:min(440px,94vw);padding:22px;background:#fff8ec;color:#593b3b;border-radius:9px;max-height:90dvh;scrollbar-width:none}
 #letters::backdrop{background:#211a2bb0;backdrop-filter:blur(9px)}
 #letters header{position:static;display:flex;align-items:center;justify-content:space-between;color:inherit;text-shadow:none}
 #letters button,#replyLetter,#replyPhoto,#replyAll{font-size:14px;letter-spacing:.08em}
 #letters h2{margin:0;font:24px KaiTi,serif}
 #letters .thread{max-height:33dvh;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;margin:14px 0;line-height:1.8;overflow-wrap:anywhere}
 #letters article{border-top:1px solid #dac6ac;padding:10px 0;white-space:pre-wrap;font-size:16px}
 #letters article button{display:block;padding:0;color:#965f41;text-align:left;font-size:13px}
 #letters input,#letters textarea{width:100%;padding:10px;color:inherit;background:#fffdf7;border:1px solid #dfcab5;border-radius:3px;font:16px/1.6 Georgia,serif;cursor:text;user-select:text}
 #letters textarea{margin:8px 0;resize:vertical}
 #letters .actions{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px}
 #letters .send{background:#784838;color:white;border-radius:4px;white-space:nowrap}
 #letters img{width:80px;height:65px;object-fit:contain}
 #replyPhoto{position:absolute;z-index:8;top:3%;left:50%;transform:translateX(-50%);white-space:nowrap}
 #branches.flipped #replyPhoto{color:#fff8e5}
 #replyAll{position:fixed;top:3%;left:50%;transform:translateX(-50%);color:#fff6e5;text-shadow:0 1px 5px #3b252b;z-index:8}
 #replyLetter{margin:12px 0;padding:10px 14px;border:1px solid #aa8467}
 @media(max-width:600px){#replyPhoto,#replyAll{font-size:12px;padding:9px 4px}#replyAll{top:10%}}
 </style><header><h2>相册留言</h2><button aria-label="关闭留言">×</button></header>
 <div class="actions"><img hidden alt="所选照片"><button class="scope">全部留言</button></div>
 <div class="thread"></div>
 <input maxlength="20" placeholder="落款（可不填）" aria-label="落款">
 <textarea rows="3" maxlength="1000" placeholder="写下这一刻想说的话…" aria-label="留言"></textarea>
 <div class="actions"><output>登录后都能看到留言</output><button class="send">寄出</button></div>`
 document.body.append(dialog)
 const field=$('#letters textarea'),name=$('#letters input'),list=$('#letters .thread'),status=$('#letters output'),send=$('#letters .send')
 const messages=[],drafts=new Map()
 let photo=-1,busy=false
 function entry(parent,id,text,fn){
  const b=document.createElement('button')
  b.id=id;b.textContent=text;b.onclick=fn;parent.append(b);return b
 }
 const all=entry($('main'),'replyAll','留言',()=>show(-1))
 entry($('#branches'),'replyPhoto','留言',()=>show(parseInt($('#volume').textContent,10)))
 const letter=entry($('#paper'),'replyLetter','写留言',()=>show(0))
 $('#stars').before(letter)
 function render(){
  const selected=messages.filter(m=>photo<0||photo===m.photo)
  list.replaceChildren()
  if(!selected.length)list.textContent='还没有留言。'
  for(const m of selected){
   const a=document.createElement('article')
   a.dataset.letter=m.id
   const link=document.createElement('button')
   link.textContent=(m.name||'未署名')+' · '+(m.photo<0?'留言':m.photo?'照片 '+m.photo:'相册留言')+' · '+new Date(m.time).toLocaleString('zh-CN',{dateStyle:'short',timeStyle:'short'})+'　回复'
   link.onclick=()=>{
    show(m.photo)
    if(m.name&&!field.value)field.value='回复 '+m.name+'：'
    field.focus()
   }
   a.append(link,document.createTextNode(m.text));list.append(a)
  }
  list.scrollTop=list.scrollHeight
 }
 function show(n){
  drafts.set(photo,field.value);photo=n;field.value=drafts.get(n)||''
  $('#letters h2').textContent=n<0?'相册留言':n===0?'写留言':memories[n-1].date+' · '+n
  $('#letters .scope').hidden=n<0
  const img=$('#letters img');img.hidden=n<=0
  if(n>0)window.albumImage(img,memories[n-1].src)
  else window.cancelAlbumImage(img)
  status.textContent=window.demoMode?'示例留言仅在本页保留':'持有密码的人都能看到留言'
  if(!dialog.open)dialog.showModal()
  render();sync()
 }
 $('#letters header button').onclick=()=>dialog.close()
 $('#letters .scope').onclick=()=>show(-1)
 dialog.onwheel=e=>e.stopPropagation()
 dialog.onkeydown=e=>e.stopPropagation()
 dialog.onpointerdown=e=>e.stopPropagation()
 async function sync(post=false){
  if(busy)return
  busy=true;send.disabled=true
  const target=photo,text=field.value
  try{
   if(window.demoMode){
    if(post){
     const id=messages.length+1
     messages.push({id,photo:target,text,name:name.value,time:Date.now()})
     field.value='';drafts.set(target,'');render()
     all.textContent='留言 · '+id
     window.dispatchEvent(new CustomEvent('lettersupdated'))
     window.dispatchEvent(new CustomEvent('paperfold',{detail:{id,photo:target}}))
    }
    return
   }
   let more=true,changed=false
   while(more){
    const payload={after:messages.at(-1)?.id||0}
    if(post)Object.assign(payload,{photo:target,text,name:name.value})
    const r=await fetch('/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
    if(!r.ok)throw Error(r.status===429?'稍等两秒再寄出。':r.status===404?'登录已过期，请复制草稿后重新登录。':'暂时无法连接，请稍后再试。')
    const rows=await r.json()
    messages.push(...rows);changed||=rows.length>0;more=rows.length===100
    if(post){
     if(target===photo&&field.value===text)field.value=''
     if(drafts.get(target)===text)drafts.delete(target)
     status.textContent='已寄出';post=false
     const sent=rows.findLast(m=>m.photo===target&&m.text===text)
     if(sent)window.dispatchEvent(new CustomEvent('paperfold',{detail:{id:sent.id,photo:target}}))
    }
   }
   if(changed){
    all.textContent='留言 · '+messages.length
    if(dialog.open)render()
    window.dispatchEvent(new CustomEvent('lettersupdated'))
   }
  }catch(e){status.textContent=e.message}
  finally{busy=false;send.disabled=false}
 }
 send.onclick=()=>field.value.trim()?sync(true):field.focus()
 window.albumLetters={
  list:()=>messages.map(({id,photo})=>({id,photo})),
  open(id){
   const item=messages.find(m=>m.id===id)
   if(!item)return
   show(item.photo)
   const note=list.querySelector('[data-letter="'+item.id+'"]')
   if(note){note.classList.add('addressed');note.scrollIntoView({block:'nearest'});note.querySelector('button').focus({preventScroll:true})}
  }
 }
 if(!window.demoMode)setInterval(()=>{if(!document.hidden)sync()},10000)
 sync()
})()
