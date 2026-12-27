// All demo prints are drawn locally. No stock images or external requests.
;(()=>{
const colors=[
 ['#849fc4','#ffe6c4','#cf6782','#774260'],
 ['#138695','#fff6cd','#69a771','#224f65'],
 ['#d47861','#ffe7a8','#c14b29','#71334a'],
 ['#243067','#c8dff8','#f6e9ca','#394069']
]
// Each illustration is drawn locally and is marked as a sample in the viewer.
function postcard(s,j,year){
 const c=document.createElement('canvas');c.width=c.height=660
 const p=c.getContext('2d'),[a,b,c1,d]=colors[s]
 let seed=year*17+j*603+s
 const rnd=()=> (seed=seed*16807%2147483647)/2147483647
 const spot=(x,y,r,color)=>{p.fillStyle=color;p.beginPath();p.arc(x,y,r,0,Math.PI*2);p.fill()}
 const grad=p.createLinearGradient(0,0,0,640);grad.addColorStop(0,a);grad.addColorStop(.68,b);grad.addColorStop(1,a)
 p.fillStyle=grad;p.fillRect(0,0,660,660)
 const sun=210+rnd()*255
 spot(sun,180+Math.floor(rnd()*115),j===1?98:58,'#fff4cf')
 for(let k=0;k<3;k++){
  p.fillStyle=d;p.globalAlpha=.19+.16*k;p.beginPath();p.moveTo(0,460)
  for(let x=0;x<=660;x++)p.lineTo(x,330+36*k+Math.sin(x*.011+k+year)*49+Math.cos(x*.008+k*13)*24+rnd()*4)
  p.lineTo(660,460);p.fill()
 }
 p.globalAlpha=1
 for(let i=0;i<380;i++){
  p.fillStyle='#fffbe29c';p.fillRect(sun+(rnd()-.5)*230,460+rnd()*210,rnd()*52,2)
 }
 if(j===1){
  p.fillStyle=d;p.beginPath();p.moveTo(182,503);p.lineTo(340,503);p.lineTo(315,523);p.lineTo(205,523);p.fill()
  p.fillStyle='#ffefda';p.beginPath();p.moveTo(262,343);p.lineTo(262,495);p.lineTo(191,495);p.fill()
  p.fillStyle=c1;p.beginPath();p.moveTo(269,365);p.lineTo(269,495);p.lineTo(335,495);p.fill()
 }else if(j===2){
  p.fillStyle=d;p.fillRect(0,562,660,98)
  p.fillStyle='#ba653a';p.beginPath();p.moveTo(207,395);p.lineTo(192,282);p.lineTo(262,329);p.lineTo(335,328);p.lineTo(408,285);p.lineTo(397,397);p.fill()
  spot(302,391,98,'#ba653a');spot(310,523,104,'#ba653a')
  p.strokeStyle='#ba653a';p.lineWidth=36;p.lineCap='round';p.beginPath();p.moveTo(358,595);p.bezierCurveTo(535,650,544,517,490,536);p.stroke()
  spot(490,536,19,b)
 }else{
  for(let i=0;i<122;i++){
   let x=rnd()*660,y=360+rnd()*340,r=rnd()*15+4
   p.strokeStyle=d;p.lineWidth=3;p.beginPath();p.moveTo(x-38,690);p.lineTo(x,y);p.stroke()
   const col=rnd()>.48?c1:'#fff1ce'
   for(let k=0;k<5;k++)spot(x+r*Math.cos(k*1.257),y+r*Math.sin(k*1.257),r*.82,col)
   spot(x,y,r*.55,'#eca442')
  }
 }
 for(let i=0;i<85;i++)spot(rnd()*660,rnd()*660,rnd()*3,'#fff9da85')
 const preview=document.createElement('canvas')
 preview.width=preview.height=210
 preview.getContext('2d').drawImage(c,0,0,210,210)
 return {src:c.toDataURL('image/jpeg',.9),thumb:preview.toDataURL('image/jpeg',.78)}
}

const notes=['柳枝发芽','湖心的风','沿岸野花','六月的云','水面微光','午后树荫','山间薄雾','帆影','落日余晖','雪线','冬日行舟','静静的湖']
window.demoMode=true
window.photoAlbum={
 title:'湖畔四季', id:'seasonal-demo',
 intro:'同一片湖，在不同的季节有不同的颜色。\n\n从花径走到树下，翻开相纸，可以看到每一幅风景的题记。\n\n这些风景由浏览器即时绘制。',
 photos:Array.from({length:36},(_,i)=>{
  const year=2022+Math.floor(i/12), month=i%12
  return {sample:true,date:new Date(Date.UTC(year,month+2,12)).toISOString().slice(0,10),note:notes[month],...postcard(Math.floor(month/3),month%3,year)}
 })
}
})()
