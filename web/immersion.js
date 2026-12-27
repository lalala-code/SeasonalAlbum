// Scene transitions and the paper crane trail.
(()=>{
 const body=document.body,clamp=x=>Math.max(0,Math.min(1,x))
 const quiet=()=>body.classList.contains('still')||matchMedia('(prefers-reduced-motion:reduce)').matches
 const screen=(x,y)=>({x:innerWidth*x,y:innerHeight*y})
 const smooth=u=>u*u*(3-2*u)
 let source,tree,launch=null,timeout,particles,last=0
 // The same projected lantern starts the flight, wherever the visitor stopped.
 function place(lamp,branch){
  source=lamp.visible&&lamp.x>0&&lamp.x<innerWidth&&lamp.y>0&&lamp.y<innerHeight?lamp:screen(.48,.66)
  tree=branch.visible&&branch.x>0&&branch.x<innerWidth&&branch.y>0&&branch.y<innerHeight?branch:source
 }
 function arc(a,b,duration,spread=1){
  if(quiet())return
  particles?.remove()
  const box=document.createElement('div');box.className='silkFlight';box.ariaHidden='true'
  particles=box;body.append(box)
  for(let j=0;j<(innerWidth<650?18:30);j++){
   const point=document.createElement('i');box.append(point)
   const lead=j===0,lift=Math.min(140,innerHeight*.2)*spread
   const keys=[]
   for(let i=0;i<=16;i++){
    const u=i/16,f=Math.sin(u*Math.PI),p=j*2.39+u*5
    const float=lead?0:lift*(.13+j%7*.068)*f
    const x=a.x+(b.x-a.x)*u+lift*.44*f+Math.sin(p)*float
    const y=a.y+(b.y-a.y)*u-lift*f+Math.cos(p)*float
    keys.push({transform:'translate3d('+x+'px,'+y+'px,0) scale('+(lead?.75+f*1.5:.22+f*.52)+')',opacity:clamp(f*3)*(lead?1:.5+j%4*.16)})
   }
   point.animate(keys,{duration:duration*.76,delay:duration*.24*j/30,easing:'cubic-bezier(.32,.09,.3,.98)'})
  }
  setTimeout(()=>box.remove(),duration+30)
 }
 function cancel(){
  clearTimeout(timeout);launch=null;body.classList.remove('gathering')
  particles?.remove()
 }
 function depart(open){
  if(window.moonActive||launch!==null)return
  if(quiet()||!source||!window.journey){open();return}
  launch=performance.now()
  body.classList.add('gathering')
  arc(source,screen(.5,.46),1280)
  timeout=setTimeout(()=>{
   const ready=!document.querySelector('dialog[open]')&&body.dataset.place==='garden'
   if(!ready){cancel();return}
   launch=null;body.classList.remove('gathering');open()
  },620)
 }
 document.addEventListener('keydown',e=>{if(launch!==null&&e.key==='Escape'){e.stopImmediatePropagation();cancel()}},true)
 // Cache the four motifs once. Only two small layers usually overlap.
 const pigments=['#ed8eaf','#57ceb3','#f99c4f','#8bbdff']
 function motif(kind){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=72
  const g=canvas.getContext('2d')
  g.translate(36,36)
  if(kind===1||kind===3){
   const shine=g.createRadialGradient(0,0,0,0,0,34)
   shine.addColorStop(0,'#ffffee');shine.addColorStop(.13,kind===1?'#fbffa8':'#effdff')
   shine.addColorStop(.32,kind===1?'#c3fc6460':'#badeff77');shine.addColorStop(1,'transparent')
   g.fillStyle=shine;g.fillRect(-36,-36,72,72)
   if(kind===3){
    g.strokeStyle='#f8fdff';g.lineWidth=1.6
    for(let i=0;i<6;i++){g.rotate(Math.PI/3);g.stroke(new Path2D('M0 0 V-25 M-6 -18 L0 -13 6 -18'))}
   }
  }else{
   const tint=g.createLinearGradient(0,-26,9,24)
   tint.addColorStop(0,kind?'#ffed9d':'#fff9e8');tint.addColorStop(1,kind?'#da5623':'#ee789f')
   g.fillStyle=tint
   g.fill(new Path2D(kind?'M0 -31 L7 -12 14 -15 12 -3 28 -9 24 1 31 5 7 17 9 21 -9 21 -6 16 -29 5 -23 1 -28 -9 -11 -4 -13 -15 -6 -12Z':'M0 26 Q-29 8 -19 -17 Q-12 -32 -1 -20 Q8 -34 19 -18 Q25 3 0 26'))
   g.lineWidth=1.5;g.strokeStyle='#fff1cbab';g.stroke(new Path2D(kind?'M0 -25 V32 M0 12 L22 -3 M0 12 L-22 -3':'M0 25 Q6 3 -1 -17'))
  }
  return canvas
 }
 const sprites=pigments.map((_,i)=>motif(i))
 const weights=[0,0,0,0]
 let season=-1
 function seasonFor(date){
  const month=Number(date.slice(5,7))
  return month>=1&&month<=12?Math.floor(((month+9)%12)/3):0
 }
 function memory(m,date){
  const next=seasonFor(date)
  if(season===next)return
  if(season<0||quiet()){weights.fill(0);weights[next]=1}
  season=next;m.dataset.weather=['spring','summer','autumn','winter'][season]
  m.style.setProperty('--weather',pigments[season]);m.dataset.redraw='1'
 }
 function weather(g,w,h,t,pan,still){
  if(season<0)return
  const dt=Math.min(100,t-last);last=t
  const seconds=still?0:t*.001
  g.save();g.globalCompositeOperation='source-over'
  for(let i=0;i<4;i++){
   const a=weights[i]+=((i===season?1:0)-weights[i])*(still?1:1-Math.exp(-dt/540))
   if(a<.012)continue
   const count=(w<560?24:45)+(i===3?15:0)
   for(let j=0;j<count;j++){
    const k=j+1+i*61,f=(k*.381966)%1,phase=k*4.68,depth=.25+f*.75
    const x=(k*.70820393%1)*w+Math.sin(phase+seconds*(.24+f*.26))*w*.048+pan*depth*43
    const y=i===1?h*(.24+(k*.493%1)*.58+.06*Math.sin(seconds*.75+phase)):
      ((k*.34317%1+seconds*depth*(i===3?.052:.074))%1)*(h+48)-24
    const edge=clamp(Math.abs(x/w-.5)*3.8)
    const size=(i===1?29:i===3?18:16)*depth*(w<560?.84:1)
    g.globalAlpha=a*edge*clamp((.89-y/h)*8)*clamp((y/h-.06)*11)*(.31+f*.62)*(i===1?.53+.45*Math.sin(phase+seconds*1.6):1)
    if(!g.globalAlpha)continue
    g.save();g.translate(x,y);g.rotate(phase+seconds*(.5+f))
    if(i===0||i===2)g.scale(.24+.76*Math.abs(Math.cos(phase+seconds*1.42)),1)
    g.drawImage(sprites[i],-size/2,-size/2,size,size);g.restore()
   }
  }
  g.restore()
 }
 const swatch=document.createElement('canvas')
 swatch.width=swatch.height=12
 const paint=swatch.getContext('2d',{willReadFrequently:true}),palette=new Map()
 function tint(img,index){
  if(palette.has(index))return palette.get(index)
  try{
   paint.drawImage(img,0,0,12,12)
   const data=paint.getImageData(0,0,12,12).data
   const bins=new Map()
   for(let i=0;i<data.length;i+=4){
    const r=data[i],g=data[i+1],b=data[i+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b)
    if(hi<43||lo>217||data[i+3]<128)continue
    const color=(r>>6)*16+(g>>6)*4+(b>>6),v=bins.get(color)||[0,0,0,0,0]
    const vote=.15+((hi-lo)/150)**1.35
    v[0]+=vote;v[1]+=vote*r;v[2]+=vote*g;v[3]+=vote*b;v[4]++
    bins.set(color,v)
   }
   const best=[...bins.values()].sort((a,b)=>b[0]/b[4]**.4-a[0]/a[4]**.4)[0]
   const value=best?'rgb('+best.slice(1,4).map(v=>Math.round(v/best[0]*.8)).join(' ')+')':'#766481'
   palette.set(index,value);return value
  }catch{return '#766481'}
 }
 window.immersive={depart,place,memory,weather,tint,seasonFor,
  get season(){return season},
  approach(ms){return launch===null?0:smooth(clamp((ms-launch)/660))},
  yearGlow(start){arc(start,tree||screen(.5,.34),1040,.56)},
  home(){arc(screen(.5,.45),tree||screen(.5,.32),1190,.65)},
  returnFromStar(rect){
   if(!rect)return
   arc({x:rect.x+rect.width/2,y:rect.y+rect.height/2},screen(.5,.45),680,.29)
  }
 }
})()
