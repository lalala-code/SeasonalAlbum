// Spatial audio, initialized only by the sound button.
(()=>{
 const $=q=>document.querySelector(q),button=$('#sound')
 if(!button||!(window.AudioContext||window.webkitAudioContext))return
 const controls=$('#settings .settingsActions')
 controls.insertAdjacentHTML('beforebegin','<label for="quietVolume">音乐与环境声<output id="quietLabel"></output></label><input id="quietVolume" type="range" min="0" max="100" value="55">')
 const slider=$('#quietVolume')
 try{slider.value=localStorage.getItem('garden.volume')??55}catch{}
 let ctx,master,space,room,wind,water,reed,noise,enabled=false,scheduler,stop,previous
 let phase='garden',beat=0,nextNote=0,nextBird=0,lastStep=0,lastPage=0,steps=0,season=0
 const score=[55,62,69,0,71,69,64,0,52,59,62,66,69,0,62,0,50,57,64,0,66,69,74,0,47,54,62,66,64,0,57,0]
 const hz=n=>440*2**((n-69)/12)
 const level=()=>.66*(Number(slider.value)/100)**1.3
 function volume(){
  $('#quietLabel').textContent=slider.value+'%'
  if(ctx&&enabled)master.gain.setTargetAtTime(level(),ctx.currentTime,.075)
 }
 volume()
 slider.oninput=e=>{e.stopPropagation();volume();try{localStorage.setItem('garden.volume',slider.value)}catch{}}
 $('#defaults').addEventListener('click',()=>{slider.value=55;slider.dispatchEvent(new Event('input'))})
 function bus(parent,gain=0){
  const node=ctx.createGain();node.gain.value=gain;node.connect(parent);return node
 }
 function stereo(parent,value){
  if(!ctx.createStereoPanner)return parent
  const pan=ctx.createStereoPanner();pan.pan.value=value;pan.connect(parent);return pan
 }
 function filter(type,freq,q=1){
  const f=ctx.createBiquadFilter()
  f.type=type;f.frequency.value=freq;f.Q.value=q;return f
 }
 function air(freq,pan,offset){
  const sound=ctx.createBufferSource(),b=filter('bandpass',freq,.66),p=stereo(space,pan)
  const mix=bus(p);sound.buffer=noise;sound.loop=true
  sound.connect(b).connect(mix);sound.start(0,offset)
  return {mix:mix.gain,frequency:b.frequency,pan:p.pan}
 }
 function build(){
  ctx=new (window.AudioContext||window.webkitAudioContext)()
  master=bus(ctx.destination)
  space=bus(master,1)
  // A short, damped stereo tail for the plucked overtones.
  const delay=ctx.createDelay(),low=filter('lowpass',1750)
  delay.delayTime.value=.328
  room=bus(space,.21);delay.connect(low).connect(room);room.connect(delay)
  noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*3.8),ctx.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  water=air(1350,-.36,0);reed=air(2400,.48,1.45);wind=air(365,.12,2.1)
 }
 function envelope(source,parent,at,attack,length,gain){
  const g=bus(parent),a=g.gain
  a.setValueAtTime(0,at);a.linearRampToValueAtTime(gain,at+attack)
  a.exponentialRampToValueAtTime(.00001,at+length)
  source.connect(g)
 }
 function note(n,gain,dur=2.5,pan=0,wait=0,sweep=0){
  const at=ctx.currentTime+wait,st=stereo(space,pan)
  if(st!==space)st.connect(room)
  for(const [mult,level] of [[1,1],[2.003,.13],[3.005,.045]]){
   const source=ctx.createOscillator()
   source.frequency.setValueAtTime(hz(n)*mult,at)
   if(sweep)source.frequency.exponentialRampToValueAtTime(hz(n+sweep)*mult,at+dur*.55)
   envelope(source,st,at,Math.min(.025,dur*.18),dur/(mult**.38),gain*level)
   source.start(at);source.stop(at+dur+.02)
  }
 }
 function brush(freq,gain,dur,pan=0){
  const src=ctx.createBufferSource(),b=filter('bandpass',freq,1.15)
  src.buffer=noise;src.connect(b)
  envelope(b,stereo(space,pan),ctx.currentTime,dur*.16,dur,gain)
  src.start(0,Math.random()*2);src.stop(ctx.currentTime+dur)
 }
 function mix(){
  if(!enabled||document.hidden)return
  const now=ctx.currentTime,j=window.journey,home=phase==='garden'&&!!j
  const reading=!!$('#letters[open],#viewer[open] #paper:not([hidden])')
  const [x,,z]=j?.traveler||[0,0,15],k=x-1
  const near=Math.exp(-Math.abs(z-6.53-.94*Math.sin(k*.53)-.46*Math.sin(k*.97))*.36)
  const seasons=j?.season||[1,0,0,0],winter=seasons[3]
  const gain=home?1:phase==='album'?.24:.05
  space.gain.setTargetAtTime(reading?.28:1,now,.26)
  water.mix.setTargetAtTime(gain*(.024+.116*near)*(1-winter*.67),now,.38)
  water.pan?.setTargetAtTime(Math.tanh((1-x)*.4)*.79,now,.4)
  water.frequency.setTargetAtTime(940+640*near+180*Math.sin(now*1.3),now,.29)
  reed.mix.setTargetAtTime(gain*(.012+.035*near)*(.85+.15*Math.sin(now*2.1)),now,.3)
  wind.mix.setTargetAtTime((.053+.056*winter+.014*Math.cos(now*.71))*(home?1:.35),now,.67)
  wind.frequency.setTargetAtTime(305+165*seasons[2]+90*Math.sin(now*.33),now,.5)
  if(home&&!reading&&!j.paused&&previous){
   const dist=Math.hypot(previous.x-x,previous.z-z)
   if(dist<1.2)steps+=dist
   if(steps>.69&&now-lastStep>.26){
    steps=0;lastStep=now
    const p=Math.tanh(x*.15)*.48
    brush(j.bridge?670:winter>.55?2600:1480,.17,.17,p)
    if(j.bridge)note(46+Math.random()*2,.15,.18,p,0,-7)
   }
  }
  previous=home?{x,z}:null
  if(now>=nextNote){
   const n=score[beat%score.length]
   if(n)note(n+(phase==='stars'?12:0),beat%8===0?.116:.084,phase==='stars'?4.2:3.1,.38*Math.sin(beat*1.93))
   beat++
   nextNote=now+(reading?1.47:phase==='stars'?1.24:.93)
  }
  if(now>nextBird&&home&&!reading&&!j.paused){
   const side=Math.random()>.5?.58:-.58
   if(seasons[0]>.55){
    note(89,.013,.26,side,0,6);note(96,.009,.23,side,.21,-5)
   }else if(winter>.55)note(88,.024,3.6,side)
   else if(seasons[1]>.48)note(91,.009,.28,side,0,1.7)
   else brush(1900,.036,.77,side)
   nextBird=now+6+Math.random()*8
  }
 }
 function cue(type,s){
  if(s!=null)season=s
  if(['album','garden','stars'].includes(type))phase=type
  if(!ctx||!enabled||document.hidden)return
  if(type==='page'){
   if(ctx.currentTime-lastPage<.3)return
   lastPage=ctx.currentTime
   note([74,76,71,69][season],.048,1.55,.29)
  }else if(type==='paper'||type==='fold'){
   brush(1880,.14,.31,-.18)
   if(type==='fold'){note(81,.052,2,.22,.12);note(86,.041,2,.44,.38)}
  }else{
   const shape=type==='stars'?[69,76,81,86]:type==='garden'?[76,69,62]:[62,69,74]
   shape.forEach((n,i)=>note(n,.064,2.9,-.38+i*.25,.17*i))
  }
 }
 const buttons=[button]
 function labels(){
  for(const btn of buttons){
   btn.setAttribute('aria-pressed',String(enabled))
   btn.setAttribute('aria-label',enabled?'关闭音乐与环境声':'开启音乐与环境声')
  }
 }
 function control(parent){
  if(!parent||parent.querySelector('.listen'))return
  const btn=document.createElement('button')
  btn.className='listen';btn.type='button'
  btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 17V6l12-3v11M8 9l12-3"/><ellipse cx="5" cy="17.5" rx="3.1" ry="2.5"/><ellipse cx="17" cy="14.5" rx="3.1" ry="2.5"/></svg>'
  btn.onclick=()=>button.click()
  parent.prepend(btn);buttons.push(btn);labels()
 }
 function activate(){
  clearTimeout(stop);clearInterval(scheduler)
  const on=enabled&&!document.hidden
  labels()
  if(!ctx)return
  master.gain.cancelScheduledValues(ctx.currentTime)
  master.gain.setTargetAtTime(on?level():0,ctx.currentTime,on?.18:.055)
  if(on){
   ctx.resume().catch(()=>{enabled=false;activate()})
   previous=null;nextBird=ctx.currentTime+4
   mix();scheduler=setInterval(mix,115)
  }else if(document.hidden)ctx.suspend()
  else stop=setTimeout(()=>ctx.suspend(),340)
 }
 button.onclick=()=>{
  if(!ctx)build()
  enabled=!enabled;activate()
 }
 document.addEventListener('visibilitychange',()=>{if(ctx)activate()})
 labels()
 window.fourWinds={cue,control}
})()
