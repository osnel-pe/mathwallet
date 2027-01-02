import {capsules,aura} from './powerArt.js'
import {gantry,board,finishBurst} from './finish.js'
import {projection} from './projection.js'
import {segment,openEdge} from './routes.js'
import {roadArt} from './roadArt.js'
import {signLayout} from './arrival.js'
import {scenery,chassis,artworkReady} from './art.js'
import {paint} from '../atelier/retrato'
import {lookOf} from '../atelier/catalogo'
import {cars,curve,random,clamp} from './world.js'
const pi=Math.PI
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
const grad=(c,x,y,u,v,...colors)=>{
 const a=c.createLinearGradient(x,y,u,v)
 colors.forEach((z,i)=>a.addColorStop(i/(colors.length-1),z));return a
}
const box=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
const circle=(c,x,y,r,col,h=r)=>{
 c.beginPath();c.ellipse(x,y,Math.max(0,r),Math.max(0,h),0,0,2*pi);c.fillStyle=col;c.fill()
}
const poly=(c,col,...p)=>{
 c.beginPath();c.moveTo(p[0],p[1])
 for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
 c.closePath();c.fillStyle=col;c.fill()
}
const path=(c,d,col,outline,width=1)=>{
 const p=new Path2D(d)
 c.fillStyle=col;c.fill(p)
 if(outline){c.lineWidth=width;c.strokeStyle=outline;c.stroke(p)}
}
const ink='#10142a',white='#f6ffff',cyan='#64ffff'
export function pilot(avatar){
 const s=canvas(360,360),model=avatar?.modelo||'H'
 paint(s.getContext('2d'),model,lookOf(model,avatar?.look))
 return s
}
export function carSprite(id,avatar,front=true){
 const render=chassis(id,avatar,pilot,front)
 if(render)return render
 const {style,body,trim}=cars[id],s=canvas(620,520),c=s.getContext('2d')
 c.scale(2,2);c.translate(155,0)
 const paint=grad(c,0,128,0,228,white,body,body,ink,body,ink)
 const chrome=grad(c,0,130,0,220,'#9ea2c2',ink,'#454c64',ink)
 const metal=grad(c,0,150,0,189,white,body,'#252347',body)
 const tread=grad(c,0,144,0,236,'#697190','#262941','#0b0c16','#22253b')
 const wheel=style===3?93:82
 for(let i=0;i<2;i++){
  c.save();c.scale(i?-1:1,1)
  path(c,'M61 140L74 108Q91 100 107 108L126 177H80Z',chrome)
  circle(c,102,131,21,ink,30)
  path(c,'M91 139Q117 126 137 148L148 205Q150 233 135 237L95 237Q84 232 85 211Z',tread,ink,3)
  for(let b=0;b<4;b++)path(c,'M'+(94+b*11)+' 152l4 -4 6 69 -4 5Z','#03081488')
  path(c,'M80 158Q96 121 138 151L127 158Q112 143 89 172Z',paint,ink,2)
  path(c,'M89 211L86 173L91 159L105 151L101 209Z',chrome)
  path(c,'M96 152L115 141L131 150L112 147Z',trim)
  c.restore()
 }
 path(c,'M-97 209L-83 133Q-70 107 0 117Q66 107 83 133L97 209L74 230H-74Z',chrome,ink,3)
 path(c,'M-77 139L-62 76Q0 35 62 76L77 139Z',ink)
 if(avatar){
  c.save()
  c.beginPath();c.ellipse(0,79,64,69,0,0,pi*2);c.clip()
  c.drawImage(pilot(avatar),-80,0,160,160)
  c.restore()
 }else{
  circle(c,0,79,49,paint);path(c,'M-44 65Q0 50 44 65L45 93Q0 104 -45 93Z',ink)
  for(let n of [-1,1])circle(c,n*14,78,4,cyan,8)
 }
 for(let i=0;i<2;i++){
  c.save();c.scale(i?-1:1,1)
  path(c,'M31 110Q51 102 80 86L93 103L75 143L34 132Z',paint,ink,3)
  path(c,'M49 123L79 94L85 101L70 129Z',trim)
  path(c,'M85 119L116 106L124 115L88 128Z',chrome,ink,2)
  path(c,'M96 108L120 100L131 110L101 116Z',paint,ink,2)
  c.restore()
 }
 path(c,'M-91 163L-62 132L0 126L62 132L91 163L84 210L0 222L-84 210Z',paint,ink,3)
 path(c,'M-51 134L-25 126H25L51 134L20 152H-20Z',ink)
 for(let n=0;n<4;n++)box(c,-34+n*3,134+n*4,68-n*6,1.8,'#63748b')
 path(c,'M-84 166L-61 158L61 158L84 166L83 208L0 217L-83 208Z',chrome)
 for(let i=0;i<2;i++){
  c.save();c.scale(i?-1:1,1)
  path(c,'M66 142L76 137L82 159L71 159Z',ink)
  if(style!==2)path(c,'M64 144L73 110L81 109L74 144Z',chrome,ink,2)
  const light=['M20 171L75 164L69 176L35 181Z','M29 167L73 165L75 175L31 176Z','M29 173L63 163L74 170L55 184Z','M19 170L65 164L78 171L69 174L25 177Z','M25 165L72 163L75 176L60 183L65 171L32 175Z'][style]
  c.shadowBlur=12;c.shadowColor='#ff2020';path(c,light,'#ff2b42','#ff6a2a',2);c.shadowBlur=0
  path(c,'M34 171L64 167L69 170L40 174Z','#fff4d4')
  path(c,'M76 186L83 172L81 199L59 208Z',metal)
  path(c,'M13 206L29 216L26 228L14 221Z',ink)
  circle(c,49,197,15,'#0b0c16');circle(c,49,197,12,'#8894a8');circle(c,49,197,9,ink)
  circle(c,49,197,6,'#1e6784')
  c.restore()
 }
 const wing=style===2?138:style===4?104:115
 path(c,'M-105 '+wing+'Q0 '+(wing+14)+' 105 '+wing+'L96 '+(wing+13)+'Q0 '+(wing+26)+' -96 '+(wing+13)+'Z',metal,ink,2)
 path(c,'M-100 '+(wing+2)+'Q0 '+(wing+16)+' 100 '+(wing+2)+'Q0 '+(wing+20)+' -100 '+(wing+2)+'Z',trim)
 path(c,'M-85 207L-74 211L0 219L74 211L85 207L83 222L0 233L-83 222Z',ink)
 path(c,'M-85 216L0 227L85 216L79 225L0 237L-79 225Z',body,ink,2)
 for(let i=-2;i<=2;i++)path(c,'M'+(i*16-2)+' 218l6 1 0 15 -6 -2Z',ink)
 path(c,'M-9 167L0 164L9 167L0 176Z',trim)
 return s
}
const skies={
 costa:['#179de5','#7aebff','#feedd4','#4067a1','#1cba9e','#a2fbff'],
 sakura:['#936fff','#ffb9db','#ffea9f','#624a93','#da689b','#f2beef'],
 desierto:['#227de1','#f5a96e','#ffed96','#bd5947','#e28a4e','#fbd392'],
 ciudad:['#1668ba','#94cef8','#ffd7b3','#455897','#479795','#c6e8ef'],
 neon:['#201960','#5c20b6','#ff79ab','#282158','#40326e','#802ec5'],
 nieve:['#226beb','#73d7ff','#f9ffff','#415f99','#a1c3ec','#ffffff'],
 selva:['#399fee','#76e9e5','#fff6bf','#25656c','#12816a','#47bf75'],
 sierra:['#1778ea','#50c3fc','#fff8d4','#5464a4','#5caa46','#b3e471'],
 aurora:['#070923','#0d2562','#95ffe6','#40518a','#6e9dbf','#e2faff'],
 sabana:['#6f4fc3','#ff8756','#ffd461','#8a3c53','#cb6e37','#f1c251']
}
function thumbnail(s){const t=canvas(620,520);t.getContext("2d").drawImage(s,500,0,1150,600,0,0,620,520);return t}
export function landscape(track,preview=false){
 if(artworkReady())return scenery(track,preview?canvas(620,520):canvas(2200,600),preview)
 const s=canvas(2200,600),c=s.getContext('2d'),r=random(track.id*27+25)
 const [top,mid,sky,hill,ground,lit]=skies[track.land],night=['neon','aurora'].includes(track.land)
 box(c,0,0,2200,600,grad(c,0,0,0,570,top,mid,sky))
 if(night)for(let j=0;j<500;j++)circle(c,r()*2200,r()*430,1+r()*2,'#ffffffb9')
 const sun=520+r()*990,sy=295+r()*75
 let glow=c.createRadialGradient(sun,sy,7,sun,sy,280)
 glow.addColorStop(0,'#fffcd5');glow.addColorStop(1,'#ffb34600')
 circle(c,sun,sy,280,glow);circle(c,sun,sy,65,'#ffffe3')
 if(track.land==='aurora')for(let j=0;j<22;j++){
  c.strokeStyle='#61fbd013';c.lineWidth=45;c.beginPath();c.moveTo(0,80+j*4);c.bezierCurveTo(700,560,780,-420,2200,255+j*4);c.stroke()
 }
 for(let i=0;i<46;i++){
  const x=r()*2200,y=r()*330,w=35+r()*90
  for(let m=0;m<5;m++)circle(c,x+m*24,y-15*r(),w*(.5+r()*.35),'#ffffff44',6+r()*15)
 }
 for(let j=0;j<3;j++){
  for(let i=0;i<21;i++){
   const x=i*115-60,w=120+r()*300,y=225+j*81+r()*150
   poly(c,j===0?hill+'85':j===1?hill:ground,x-w,560,x-w/2,y+66,x,y,x+w*.23,y+31,x+w,560)
   poly(c,lit+'46',x,y,x+w*.23,y+31,x+w,560,x+24,y+88)
   if(['nieve','sierra','aurora'].includes(track.land))poly(c,'#e2ffff',x-w/2,y+66,x,y,x+w*.23,y+31,x+86,y+112,x-1,y+74,x-19,y+98,x-55,y+50)
  }
 }
 const urban=track.land==='neon'||track.land==='ciudad'
 if(urban){
  for(let i=0;i<60;i++){
   const x=r()*2200,y=170+r()*300,w=30+r()*76
   box(c,x,y,w,550-y,hill);box(c,x+w*.7,y,w*.3,550-y,'#1724569a')
   box(c,x+w*.5,y-40,3,40,lit)
   for(let a=5;a<w-6;a+=9)for(let b=y+5;b<540;b+=18)if(r()>.35)box(c,x+a,b,4,10,night?(r()>.55?'#6afaff':'#fe80b6'):'#9afeff88')
  }
 }
 if(track.land==='desierto')for(let j=0;j<4;j++)poly(c,'#cb723c',j*536,530,j*536+190,245,j*536+390,530)
 box(c,0,505,2200,95,grad(c,0,505,0,600,ground,lit))
 if(track.land==='costa'){
  box(c,0,510,2200,90,grad(c,0,510,0,600,'#437aca','#22dccd'))
  for(let i=0;i<480;i++)box(c,r()*2200,510+r()*87,r()*35,2,'#dbffff75')
 }
 return preview?thumbnail(s):scenery(track,s)
}
function tree(track,order){
 const s=canvas(250,380),c=s.getContext('2d'),r=random(order*81+track.id)
 const {land}=track,[a,b,d,hill,ground,lit]=skies[land]
 c.translate(125,370)
 if(land==='ciudad'||land==='neon'){
  box(c,-5,-325,10,330,ink);box(c,-80,-310,160,180,hill)
  for(let j=0;j<6;j++)box(c,-77,-300+27*j,150,7,j%2?cyan:lit)
  box(c,-85,-317,170,7,white);return s
 }
 if(land==='desierto'||land==='sabana'){
  for(let k=-1;k<=1;k++){
   const x=k*28,y=k?-155:-237
   box(c,x-11,y,22,-y,ground);circle(c,x,y,11,ground)
   box(c,x-7,y,3,-y,lit)
  }
  return s
 }
 if(land==='nieve'||land==='aurora'||land==='sierra'){
  box(c,-10,-265,20,266,'#533c48')
  for(let i=0;i<4;i++){
   const y=-341+66*i,w=36+21*i
   poly(c,'#184a58',-w,y+120,0,y,w,y+120,0,y+107)
   poly(c,(land==='sierra'?ground:lit),-w,y+110,0,y,w,y+110,0,y+90)
  }
  return s
 }
 if(land==='costa'||land==='selva'){
  path(c,'M-16 0Q6 -128 -5 -241L7 -241Q31 -100 17 0Z','#79402c')
  for(let j=0;j<9;j++){
   c.save();c.translate(0,-240);c.rotate((j-4)*.54)
   path(c,'M0 0Q55 -86 110 -15Q57 -23 0 0Z',j%2?'#0e7359':'#18aa69')
   path(c,'M0 0Q65 -66 110 -15Q35 -60 0 0Z','#a9df6b')
   c.restore()
  }
  for(let k=0;k<10;k++)circle(c,r()*70-35,-20*r(),14+r()*12,k%2?'#ff3f88':'#c7167a')
 }else{
  path(c,'M-10 0L-10 -142L-70 -240L1 -169L76 -254L14 -134L14 0Z','#653b50')
  for(let k=0;k<32;k++){
   let x=174*r()-87,y=-220-r()*83
   circle(c,x,y,18+r()*28,k%3===0?'#fff3e7':k%2?'#ff82bd':'#ef5fa4')
  }
 }
 return s
}
function pickup(kind){
 const s=canvas(144,144),c=s.getContext('2d')
 c.translate(72,72)
 if(kind==='gift'){
  c.shadowColor='#ffbe1b';c.shadowBlur=20
  circle(c,0,0,53,grad(c,0,-55,12,54,'#fffa99','#fff6bc','#ff9600','#fff19d'))
  c.shadowBlur=0
  circle(c,0,0,45,'#f09504');circle(c,0,0,40,'#ffd448')
  c.fillStyle='#904313';c.textAlign='center';c.font='1000 40px Arial';c.fillText('Mc',0,14)
 }else if(kind==='block'){
  box(c,-60,-54,120,108,'#b01e39')
  box(c,-60,-54,120,92,'#ff413e')
  for(let i=0;i<3;i++)poly(c,'#fff3c7',-55+40*i,22,-35+40*i,22,-15+40*i,-28,-35+40*i,-28)
  box(c,-60,-55,120,9,'#ffadb3')
 }else{
  c.shadowBlur=24;c.shadowColor='#2affff'
  poly(c,'#03c4ed',0,-60,50,-34,50,34,0,60,-50,34,-50,-34)
  poly(c,white,8,-52,-34,8,-4,8,-16,52,35,-13,5,-13)
 }
 return s
}
export function renderer(screen,track,players){
 const display=screen.getContext('2d',{alpha:false}),buffer=canvas(1,1)
 const c=buffer.getContext('2d',{alpha:false}),sky=landscape(track),art=roadArt(track)
 let low=false,quality=1,slowFrames=0
 const water=c.createPattern(art.water,'repeat'),sand=c.createPattern(art.sand,'repeat')
 const sprites=players.map(p=>carSprite(p.car,p.avatar,false))
 if(!display||!c)throw Error('Canvas no disponible')
 const gates=[gantry(true),gantry()]
 const roadside=canvas(512,512),edge=roadside.getContext('2d')
 const edgeNoise=random(150)
 for(let i=0;i<9000;i++)box(edge,edgeNoise()*512,edgeNoise()*512,2+edgeNoise()*6,1,i%2?'#ffffff10':'#00203910')
 const verge=c.createPattern(roadside,'repeat')
 const signs=[50,100,150].map(board)
 const contacts=new Map()
 const labels=players.map(p=>{
  if(p.bot||!p.name)return null
  const a=canvas(330,54),g=a.getContext('2d')
  g.font='bold 23px Arial';g.textAlign='center'
  const name=p.name.slice(0,23),len=Math.min(322,g.measureText(name).width+39)
  g.fillStyle='#07142aeb';g.beginPath();g.moveTo(165-len/2+22,3);g.arc(165+len/2-22,25,22,-pi/2,pi/2);g.arc(165-len/2+22,25,22,pi/2,pi*1.5);g.closePath();g.fill()
  g.fillStyle='#fff';g.fillText(name,165,33,len-21)
  return {a,len}
 })
 const gravel=canvas(260,260),g=gravel.getContext('2d'),rng=random(284)
 for(let i=0;i<24000;i++)box(g,rng()*260,rng()*260,1+rng()*1.7,1,rng()<.5?'#ffffff0d':'#030b2015')
 let fx=null,lastEvent=0
 const texture=c.createPattern(gravel,'repeat')
 const trees=[tree(track,0),tree(track,1),tree(track,2)]
 const orbs=capsules()
 const pickups=Object.fromEntries(['block','boost','gift'].map(k=>[k,pickup(k)]))
 const dark=track.land==='neon'||track.land==='aurora'
 const tint=dark?'#6a89d3':'#e9fff8'
 const ground=skies[track.land][4],light=skies[track.land][5]
 const image=(s,x,y,w,h)=>c.drawImage(s,x-w/2,y-h,w,h)
 let w=0,h=0
 let scale=0
 function size(){
  const W=screen.clientWidth,H=screen.clientHeight
  if(!W||!H)return false
  const maxPixels=(W<920?1380000:2650000)*quality
  const d=Math.min(window.devicePixelRatio||1,3840/W,2160/H,Math.sqrt(maxPixels/(W*H)),low?1:2.3)
  if(w===W&&h===H&&d===scale)return true
  w=W;h=H;scale=d
  buffer.width=Math.max(1,Math.round(w*d));buffer.height=Math.max(1,Math.round(h*d))
  c.setTransform(buffer.width/w,0,0,buffer.height/h,0,0)
  return true
 }
 function road(me,others,time,intro,end=0,ms=16){
  if(ms>32&&++slowFrames>=20&&!low){low=true;quality=.6}
  if(ms<24)slowFrames=Math.max(0,slowFrames-2)
  if(!size())return false
  if(display.isContextLost?.()||c.isContextLost?.())return false
  const {gap,portrait,focus,horizon,pieces,project:proj}=projection(track,me,w,h,intro,end,low)
  const zone=segment(track,me.d)
  const panAngle=curve(track,me.d)
  const pan=clamp(panAngle*.22+Math.sin(me.d/479)*.16,-.45,.45)

  const crop=portrait?1140:1810
  c.drawImage(sky,(2200-crop)*(.5+pan),0,crop,600,0,0,w,horizon*1.14)
  const horizonTint=grad(c,0,horizon*.75,0,horizon+28,'#ffffff00',tint+'4c')
  box(c,0,horizon*.75,w,horizon*.25+30,horizonTint)
  const atSea=zone.kind==='bridge'||zone.kind==='beach'||zone.kind==='river'
  const floor=atSea?water:zone.kind==='city'?(dark?'#233554':'#8296aa'):ground
  // No hace falta recalcular la textura del agua para animar el oleaje.
  if(atSea&&water.setTransform&&typeof DOMMatrix!=='undefined'){
   water.setTransform(new DOMMatrix().translate(Math.sin(time*.7)*18,me.d*.45%480))
  }
  box(c,0,horizon,w,h-horizon,floor)
  const glow=grad(c,0,horizon,0,horizon+90,'#eafaff22','#eafaff00')
  box(c,0,horizon,w,90,glow)
  const objects=new Map()
  let finishSign=null
 function add(d,cb){
  let p=proj(d)
  if(!p)return
  const i=p.i
  if(!objects.has(i))objects.set(i,[])
  objects.get(i).push({p,cb})
 }
 const drawSprite=(sprite,x,y,width,height,side=1)=>{
  if(x+width*.5<0||x-width*.5>w||height<2)return
  if(side===1)image(sprite,x,y,width,height)
  else{c.save();c.translate(x,0);c.scale(-1,1);image(sprite,0,y,width,height);c.restore()}
 }
 for(let d=Math.ceil((focus+5)/14)*14;d<focus+247;d+=14){
  if(d<12||Math.abs(d-track.length)<25)continue
  const n=Math.floor(d/14),a=segment(track,d)
  if(a.kind==='beach'&&n%5===0)add(d,p=>{
   const s=p.half
   drawSprite(art.sails[(n+track.id)%3],p.mid+a.side*s*(2.45+.28*Math.sin(n)),p.y,s*.74,s*.96,a.side)
  })
  if(a.kind==='bridge'){
   if(n%6===0)add(d,p=>{
    for(const k of [-1,1]){
     const s=p.half,x=p.mid+k*1.28*s
     drawSprite(art.pier,x,p.y,s*.32,s*1.6)
     if(!low)drawSprite(art.flags[n%2],x+k*.15*s,p.y,s*.2,s*.63,k)
     const to=proj(d+84)
     if(to){
      const x2=to.mid+k*1.28*to.half
      c.strokeStyle='#d3f6ff';c.lineWidth=Math.max(1,s*.016);c.beginPath()
      c.moveTo(x,p.y-s*1.55);c.quadraticCurveTo((x+x2)*.5,(p.y+to.y)*.5-s*.23,x2,to.y-to.half*1.55);c.stroke()
      if(!low)for(let j=1;j<7;j++){
       const q=proj(d+12*j);if(!q)continue
       c.strokeStyle='#ccfaffb7';c.lineWidth=Math.max(.7,q.half*.009);c.beginPath()
       c.moveTo(x,p.y-s*1.55);c.lineTo(q.mid+k*q.half*1.21,q.y-q.half*.08);c.stroke()
      }
     }
    }
   })
  }else if(a.kind==='city'){
   add(d,p=>{
    const s=p.half
    for(const k of [-1,1]){
     const j=(n*3+track.id+(k===1?1:0))%4
     const tall=1.72+.5*j+.45*Math.sin(n*.7)
     drawSprite(art.towers[j],p.mid+s*k*(1.98+.28*Math.sin(n)),p.y,s*1.23,s*tall,k)
     if(n%2===0)drawSprite(art.light,p.mid+s*k*1.31,p.y,s*.55,s*.97,-k)
    }
   })
  }else{
   if(n%2===0)add(d,p=>{
    const s=p.half
    for(const k of [-1,1]){
     if(k===a.side)continue
     const beach=a.kind==='beach'
     const taller=a.kind==='hills'||a.kind==='river'
     const height=taller?1.02+.54*Math.sin(n*.43):.48+.26*Math.sin(n*.84)
     const sprite=art.dunes[beach||art.dry?1:0]
     drawSprite(sprite,p.mid+k*s*2.41,p.y,s*3.28,s*height,k)
     if(!low&&!beach)drawSprite(art.garden,p.mid+k*s*1.69,p.y,s*1.39,s*.38,k)
     const plant=art.cold||beach||a.kind==='river'?art.trees[n%2]:trees[n%3]
     if(n%4===0||taller)drawSprite(plant,p.mid+k*s*(1.45+.19*Math.sin(n)),p.y,s*(beach?.89:.66),s*(1.11+.15*Math.sin(n*.65)),k)
    }
   })
  }
  const bend=curve(track,d)
  if(n%2===0&&Math.abs(bend)>.51)add(d+3,p=>{
   const k=bend<0?1:-1,s=p.half
   drawSprite(art.signs,p.mid+k*s*1.19,p.y-s*.09,s*.28,s*.16,-k)
  })
 }
 // Banderas de referencia: se colocan fuera de la trayectoria y no tapan la meta.
 for(let j=0;j<4;j++)add(track.length-36-j*39,p=>{
  for(const k of [-1,1]){
   const s=p.half
   drawSprite(art.flags[j%2],p.mid+k*1.42*s,p.y,s*.29,s*.88,k)
  }
 })
 for(const d of [28,track.length])add(d,p=>{
  const s=p.half
  c.save()
  // El arco se dibuja a escala del circuito, no desaparece al acercarse.
  // Solo se recorta el travesaño cuando pasa sobre la cámara.
  const start=d===28
  if(!start&&gap<=180){
   const sign=signLayout(p,w,h,gap)
   const base=sign.y+sign.height*.42
   // Mantener los pilares unidos al asfalto, incluso si el coche va por la orilla.
   const pillar=Math.min(.24*s,w*.09)
   for(const side of [-1,1]){
    const x=p.mid+side*1.19*s-pillar*.5
    c.drawImage(gates[1],side<0?0:1280,242,256,460,x,base,pillar,Math.max(1,p.y-base))
   }
   finishSign=sign
   c.restore()
   return
  }
  const gate=gates[start?0:1],width=2.37*s,height=width*702/1536
  const left=p.mid-width*.5
  // El piloto pasa por debajo del panel, con la cámara a ras de pista.
  const near=clamp((28-p.z)/18,0,1)
  const top=p.y-height-near*near*(portrait?1.4:1.05)*s
  const head=height*242/702
  for(const sx of [0,1280]){
   c.drawImage(gate,sx,242,256,460,left+width*sx/1536,top+head,width/6,p.y-top-head)
  }
  c.drawImage(gate,0,0,1536,242,left,top,width,head)
  c.restore()
 })
 for(let i=0;i<3;i++)add(track.length-(i+1)*50,p=>{
  for(const side of [-1,1]){
   const s=p.half,x=p.mid+side*s*1.25
   box(c,x-.017*s,p.y-s*.51,.034*s,.5*s,ink)
   image(signs[i],x,p.y-s*.35,s*.38,s*.222)
  }
 })
 for(let n=0;n<track.items.length;n++){
  const it=track.items[n]
  if(it.kind==='power'&&track.taken?.includes(n+1))continue
  if(it.d<me.d-1||it.d>focus+250)continue
  add(it.d,p=>{
   const pull=me.magnet&&it.kind==='gift'?clamp((28-it.d+me.d)/28,0,1):0
   const x=p.mid+p.half*(it.x+(me.x-it.x)*pull),s=p.half*.37
   if(it.kind==='power'){
    if(it.d<=me.d)return
    const a=s*1.19
    circle(c,x,p.y,s*.37,'#06152a98',s*.085)
    const {orb,plate}=orbs[it.power]
    const top=p.y-s*(.14+.06*Math.sin(time*3+it.d))
    image(orb,x,top,a,a)
    if(it.d-me.d<74&&it.d-me.d>1){
     const size=clamp(s*1.54,88,142)
     image(plate,clamp(x,size*.5+2,w-size*.5-2),top-a+3,size,size*66/246)
    }
    return
   }
   if(it.kind==='pad'){
    const gl=grad(c,0,p.y-s*.44,0,p.y+s*.65,'#17ffff22','#4ffdfead','#0ae8ff42')
    poly(c,gl,x-s*.51,p.y-s*.44,x+s*.51,p.y-s*.44,x+s*.8,p.y+s*.63,x-s*.8,p.y+s*.63)
    for(let k=0;k<3;k++){
     const y=p.y+(k-1)*s*.24
     poly(c,white,x-s*.68,y,x,y-s*.19,x+s*.68,y,x+s*.68,y+s*.1,x,y-s*.06,x-s*.68,y+s*.1)
    }
   }else{
    circle(c,x,p.y,s*.48,'#11183366',s*.1)
    const t=it.kind==='block'?0:.2+.06*Math.sin(time*3+it.d)
    image(pickups[it.kind],x,p.y-s*t,s*(it.kind==='gift'?(.76+.24*Math.abs(Math.sin(time*2+it.d))):1),s)
   }
  })
 }
 const tags=[]
 let local
 for(const p of others){
  const own=p.id===me.id
  if(p.quit||(p.finished&&!own)||(!own&&end>0))continue
  add(own?me.d:p.d,q=>{
   const drop=p.fall?clamp(1-p.fall/25,0,1):0
   const x=q.mid+q.half*(p.x+(p.edge||0)*drop*.9),s=q.half*.45,y=q.y+drop*q.half*.45
   if(drop>.12){
    const wave=drop*s*1.4
    circle(c,x,y,wave,'#d4ffff94',wave*.33)
    circle(c,x,y,wave*.84,'#1acbcc99',wave*.23)
    for(let j=0;j<15;j++)circle(c,x+Math.cos(j*2.4)*wave,y-wave*(.2+Math.sin(j*3.1)**2),s*.036,'#edffffb9')
    if(drop>.72)return
   }
   if(x<-s||x>w+s||y>h+s*.65)return
   if(own)local={x,y,s}
   c.save();c.translate(x,y)
   if(drop)c.globalAlpha=clamp(1-drop*1.35,0,1)
   circle(c,0,-s*.036,s*.48,'#091630b2',s*.085)
   if(p.boost||p.comet){
    c.globalCompositeOperation='lighter'
    for(let k of [-1,1]){
     const length=p.comet?.63:.25
     let g=grad(c,0,-.13*s,0,s*length,white,cyan,'#008cff00')
     poly(c,g,k*.15*s-s*.054,-.13*s,k*.15*s+s*.054,-.13*s,k*.15*s,s*length)
    }
    c.globalCompositeOperation='source-over'
   }
   c.rotate(-p.turn*.036+drop*(p.edge||0)*.85)
   image(sprites[p.slot],0,0,s,s*.84)
   aura(c,p,s,time,low)
   c.restore()
   if(labels[p.slot]&&s>14&&(!end||own))tags.push({p,x,y:y-s*.86,s,own})
   const hit=contacts.get(p.id)
   if(p.effect==='bump'||p.effect==='push'){
    if(!hit||hit.id!==p.eventId)contacts.set(p.id,{id:p.eventId,at:time})
    const age=(time-contacts.get(p.id).at)*3.6
    if(age<1){
     c.save();c.globalAlpha=1-age;c.translate(x,y-s*.28)
     for(let k=0;k<14;k++){
      const len=s*(.25+age*(.44+.03*k))
      c.rotate(2.39)
      poly(c,k%2?'#fff7be':'#ff892b',len,-1,len+s*.13,0,len,2)
     }
     c.restore()
    }
   }
  })
 }
 for(let i=pieces.length-2;i>=0;i--){
  const a=pieces[i],b=pieces[i+1],m=a.mid,n=b.mid,l=a.half,r=b.half,y=a.y,z=b.y
  function strip(s,t,col,high=0){
   const pad=high?.42:.85
   poly(c,col,m+l*s,y-high*l+pad,m+l*t,y-high*l+pad,n+r*t,z-high*r,n+r*s,z-high*r)
  }
  // Solape subpíxel de las bases: evita que el cielo o el agua asomen
  // por el antialiasing entre dos polígonos contiguos.
  function baseStrip(s,t,col){
   poly(c,col,m+l*s,y+1.25,m+l*t,y+1.25,n+r*t,z-.25,n+r*s,z-.25)
  }
  const stripe=Math.floor(a.d/6)%2===0
  const section=segment(track,a.d),kind=section.kind,bridge=kind==='bridge',city=kind==='city'
  const d=(a.d+b.d)*.5
  const far=a.z>178
  if(bridge||kind==='river'||kind==='beach'){
   if(!atSea)baseStrip(-20,20,water)
   if(!bridge){
    const k=-section.side
    baseStrip(k*.92,k*20,kind==='beach'?sand:ground)
    if(kind==='river')strip(k*.92,k*20,verge)
    const wave=1.31+.11*Math.sin(d/7+time*1.6)
    if(kind==='beach'){
     baseStrip(-k*.91,-k*wave,sand)
     strip(-k*wave,-k*(wave+.13),'#e2ffffb3')
     strip(-k*(wave+.13),-k*(wave+.32),'#8bfcde85')
    }else strip(-k*.98,-k*1.12,'#328d96')
   }
  }else{
   if(kind!==zone.kind||city)baseStrip(-20,20,city?(dark?'#233554':'#8296aa'):ground)
   if(!city&&!low)strip(-20,20,verge)
   if(stripe)strip(-20,20,light+'0e')
  }
  baseStrip(-1.03,1.03,city?'#84909e':'#47536a')
  baseStrip(-.91,.91,dark?'#272940':city?'#303946':'#384352')
  if(!low&&!far)strip(-.91,.91,texture)
  // Acentos longitudinales en lugar de líneas horizontales entre tramos.
  if(!low&&!far&&city)for(const k of [-1,1]){
   strip(k*.53,k*.72,dark?'#6279fd12':'#c9f6ff08')
   strip(k*.7,k*.73,dark?'#ac9dff12':'#d2feff0a')
  }
  if(far&&!bridge){
   if(objects.has(i))for(const e of objects.get(i).sort((a,b)=>b.p.z-a.p.z))e.cb(e.p)
   continue
  }
  if(!low)strip(-.12,.12,'#ffffff05')
  for(const k of [-1,1]){
   const risk=openEdge(track,d,k)
   strip(k*.65,k*.84,'#08111f12')
   strip(k*.84,k*.86,white)
   if(!low&&!far&&!risk)strip(k*.79,k*.802,dark?'#7cedff77':'#eaebdc56')
   strip(k*.9,k*.96,risk?'#ffc126':stripe?'#f04d46':white)
   if(risk){
    strip(k*.96,k*.995,stripe?'#151e2b':'#ffe454')
    strip(k*.88,k*.9,'#151b2d')
   }else{
    strip(k*.96,k*1.08,city?'#b2bac0':'#23394a')
    strip(k*1.01,k*1.105,'#14283c',.055)
    strip(k*1.015,k*1.1,'#c7d5de',.076)
    strip(k*1.012,k*1.096,stripe?cyan:'#e7f5ff',.088)
   }
   if(bridge){
    baseStrip(k*1.03,k*1.21,'#354560')
    strip(k*1.13,k*1.18,'#c6f8ff',.18)
    if(Math.floor(a.d/2)%3===0){
     strip(k*1.13,k*1.18,'#7292a9',.1)
     const px=m+k*l*1.155
     box(c,px-.016*l,y-l*.18,l*.032,l*.18,'#e7fbff')
    }
   }
   if(city){
    baseStrip(k*1.08,k*1.43,dark?'#576398':'#abb9c9')
    strip(k*1.4,k*1.43,'#394963')
    if(!low&&stripe)strip(k*1.18,k*1.39,dark?'#b1aff532':'#d2ecfb37')
   }
   if(stripe)strip(k*.32,k*.337,'#eef8ffcb')
   if(d>track.length-150){strip(k*.9,k*.925,'#ffdb62');strip(k*.936,k*.974,stripe?'#fdfcff':'#18263b')}
  }
  if(city||bridge){
   strip(-.012,.012,'#f4b831')
   strip(-.025,-.018,'#ffda56');strip(.018,.025,'#ffda56')
  }
  // La franja se proyecta desde la distancia exacta de llegada, no desde
  // el múltiplo de dos más próximo. Cada baldosa conserva su posición.
  for(const line of [28,track.length]){
   if(a.d>line+.8||b.d<line-2.8)continue
   for(let row=0;row<4;row++){
    const lo=Math.max(a.d,line-2.8+row*.9),hi=Math.min(b.d,line-1.9+row*.9)
    if(lo>=hi)continue
    const near=proj(lo),far=proj(hi)
    if(!near||!far)continue
    for(let j=0;j<18;j++){
     const x=j*.1-.9,u=x+.1
     poly(c,(j+row)%2?white:'#081222',near.mid+near.half*x,near.y,near.mid+near.half*u,near.y,far.mid+far.half*u,far.y,far.mid+far.half*x,far.y)
    }
   }
  }

  if(objects.has(i)){
   for(const e of objects.get(i).sort((a,b)=>b.p.z-a.p.z))e.cb(e.p)
  }

 }
 const rects=[]
 for(const tag of tags.sort((a,b)=>Number(b.own)-Number(a.own)||b.s-a.s)){
  const {p,x,y,s,own}=tag
  const label=labels[p.slot],size=own?15:clamp(s*.18,9,13)
  const width=Math.min(w*.45,label.len*size/23),height=2.25*size
  let px=clamp(x,width/2+4,w-width/2-4),py=y-5
  if(py<h*.24||py>h*.91)continue
  if(finishSign&&py-height<finishSign.y+finishSign.height*.5+4)continue
  for(let j=0;j<3&&rects.some(a=>Math.abs(a.x-px)<(a.w+width)*.5+5&&Math.abs(a.y-py)<height);j++)py-=height
  if(py<h*.235||y-py>height*2.5)continue
  rects.push({x:px,y:py,w:width})
  c.drawImage(label.a,165-label.len/2,0,label.len,54,px-width/2,py-height,width,height)
  if(own){
   poly(c,cyan,px-6,py-3,px+6,py-3,px,py+4)
   box(c,px-width*.24,py-height+1,width*.48,2,cyan)
  }
 }
 if(me.eventId&&lastEvent!==me.eventId){
  lastEvent=me.eventId;fx={at:time,kind:me.effect,delta:me.delta}
 }
 if(local&&fx&&time-fx.at<.85){
  const a=(time-fx.at)/.85,{x,y,s}=local
  const col=fx.kind==='gift'?'#ffda43':['block','bump'].includes(fx.kind)?'#ff5a39':cyan
  c.save();c.globalAlpha=1-a
  const halo=c.createRadialGradient(x,y-s*.35,0,x,y-s*.35,s*1.4)
  halo.addColorStop(0,col+'66');halo.addColorStop(1,col+'00')
  circle(c,x,y-s*.35,s*1.4,halo)
  for(let k=0;k<24;k++){
   const t=k*2.39,u=s*(.34+a*(.3+(k%5)*.17))
   const dx=x+Math.cos(t)*u,dy=y-s*.3+Math.sin(t)*u*.6-a*64
   c.save();c.translate(dx,dy);c.rotate(t+a*4)
   poly(c,k%2?white:col,-2,0,0,-10,2,0,0,10);c.restore()
  }
  c.restore()
 }
 if(me.boost||me.comet||me.hit){
  c.save();c.globalAlpha=.34
  const r=random(115)
  for(let i=0;i<24;i++){
   const a=r()*2*pi,u=(r()*.45+time*1.45)%1.2+.24
   c.strokeStyle=me.hit?'#ffcc39':white;c.lineWidth=.6+r()*1.6
   c.beginPath();c.moveTo(w/2+Math.cos(a)*u*w,h*.45+Math.sin(a)*u*h)
   c.lineTo(w/2+Math.cos(a)*(u+.1)*w,h*.45+Math.sin(a)*(u+.1)*h);c.stroke()
  }
  c.restore()
 }
 // El letrero de meta no puede quedar detrás de un rival, fuera de la
 // pantalla ni cortado por un segmento del asfalto.
 if(finishSign){
  const {x,y,width,height}=finishSign
  c.save()
  const left=x-width*.5,top=y-height*.5
  c.shadowBlur=12;c.shadowColor='#04102299'
  box(c,left+1,top+height*.14,width-2,height*.84,'#06132b')
  c.shadowBlur=0
  c.drawImage(gates[1],0,0,1536,242,left,top,width,height)
  c.restore()
 }
 if(end>0)finishBurst(c,w,h,end)
 // Publicar únicamente un cuadro terminado. Cambiar la resolución del
 // lienzo visible y copiar el cuadro en la misma tarea, sin ResizeObserver.
 if(screen.width!==buffer.width)screen.width=buffer.width
 if(screen.height!==buffer.height)screen.height=buffer.height
 display.drawImage(buffer,0,0)
 return true
 }
 return {road,simplify:()=>{low=true;quality=.54},dispose:()=>{buffer.width=buffer.height=1}}
}
