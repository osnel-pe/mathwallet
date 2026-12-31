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
export function carSprite(id,avatar){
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
export function landscape(track){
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
 return s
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
export function renderer(canvas,track,players){
 const c=canvas.getContext('2d',{alpha:false}),sky=landscape(track)
 const sprites=players.map(p=>carSprite(p.car,p.avatar))
 const trees=[tree(track,0),tree(track,1),tree(track,2)]
 const pickups=Object.fromEntries(['block','boost','gift'].map(k=>[k,pickup(k)]))
 const dark=track.land==='neon'||track.land==='aurora'
 const ground=skies[track.land][4],light=skies[track.land][5]
 const image=(s,x,y,w,h)=>c.drawImage(s,x-w/2,y-h,w,h)
 let w=0,h=0
 function size(){
  const W=canvas.clientWidth,H=canvas.clientHeight
  if(!W||!H)return
  if(w===W&&h===H)return
  w=W;h=H
  const d=Math.min(window.devicePixelRatio||1,3840/w,2160/h,Math.sqrt(8300000/(w*h)))
  canvas.width=w*d;canvas.height=h*d;c.setTransform(d,0,0,d,0,0)
 }
 const observer=new ResizeObserver(size);observer.observe(canvas);size()
 function road(me,others,time,intro){
  if(!w||!h)return
  const portrait=w<h
  const shot=intro>3.8?2:intro>3?1:0
  const horizon=h*(portrait?.365:.375)
  const carWidth=Math.min(w*.45,h*.51)
  const focus=me.d-(shot===2?21:shot===1?9:7.6)
  const side=shot===2?.55:shot===1?-.92:me.x*.78
  const base=h*(portrait?.78:.86)
  const pitch=(base-horizon)*7.6
  const rw=(portrait?w*.56:Math.min(w*.44,h*.83))*7.6
  const pan=clamp(curve(track,me.d)*.32+Math.sin(me.d/479)*.18,-.45,.45)
  const mist=dark?'#816dff':'#d1f8ff'
  c.drawImage(sky,590+pan*780,0,1020,600,0,0,w,horizon*1.22)
  box(c,0,horizon,w,h-horizon,ground)
  const pieces=[],objects=new Map()
  let bend=0,dir=0
  const view=155,unit=2
  for(let i=2;i<=view;i++){
   let z=i*unit,d=z+focus
   dir+=curve(track,d)*.0065;bend+=dir
   const half=rw/z,mid=w/2+half*(bend-side)
   const y=horizon+pitch/z+Math.sin(d/56)*h*.018*clamp((z-8)/65,0,1)
   pieces.push({z,d,y,mid,half})
 }
 const proj=d=>{
  const z=d-focus
  if(z<4||z>=view*unit-2)return null
  const i=Math.floor(z/2)-2,a=pieces[i],b=pieces[i+1],t=z/2-2-i
  if(!a||!b)return null
  return {z,d,y:a.y+(b.y-a.y)*t,mid:a.mid+(b.mid-a.mid)*t,half:rw/z}
 }
 function add(d,cb){
  let p=proj(d)
  if(!p)return
  const i=Math.floor(p.z/2)
  if(!objects.has(i))objects.set(i,[])
  objects.get(i).push({p,cb})
 }
 for(let d=Math.ceil((focus+4)/14)*14;d<focus+view*2-3;d+=14){
  const n=Math.floor(d/14)
  if(d<15)continue
  add(d,p=>{
   for(let k of [-1,1]){
    const x=p.mid+k*p.half*(1.52+Math.abs(Math.sin(n*.56))*.44)
    const size=p.half*(.84+(n%4)*.1)
    image(trees[(n+4)%3],x,p.y,size*.72,size)
   }
  })
  if(n%3===0)add(d+4,p=>{
   for(let k of [-1,1]){
    const x=p.mid+k*p.half*1.16,s=p.half
    box(c,x-.012*s,p.y-s*.63,.024*s,s*.63,ink)
    poly(c,track.id%2?'#ff3a84':'#08bbcc',x-.04*s,p.y-.69*s,x+.21*s*k,p.y-.61*s,x+.21*s*k,p.y-.43*s,x-.04*s,p.y-.49*s)
    box(c,x-.02*s,p.y-.66*s,.04*s,.04*s,white)
   }
  })
 }
 for(const d of [20,track.length])add(d,p=>{
  let s=p.half
  for(let k of [-1,1]){
   box(c,p.mid+k*s*1.07-s*.07,p.y-s*.8,s*.14,s*.8,ink)
   box(c,p.mid+k*s*1.07-s*.025,p.y-s*.8,s*.05,s*.8,cyan)
  }
  box(c,p.mid-s*1.14,p.y-s*.93,2.28*s,s*.3,ink)
  for(let j=0;j<16;j++)for(let l=0;l<2;l++)if((l+j)%2)box(c,p.mid-s*1.12+j*.14*s,p.y-s*.93+l*s*.07,s*.14,s*.07,white)
  c.fillStyle=white;c.font='italic 1000 '+Math.max(1,s*.133)+'px Arial';c.textAlign='center'
  c.fillText(d===20?'MATHYKART':'META',p.mid,p.y-.65*s)
 })
 for(const it of track.items){
  if(it.d<me.d-1||it.d>focus+view*2)continue
  add(it.d,p=>{
   const x=p.mid+p.half*it.x,s=p.half*.29
   if(it.kind==='pad'){
    for(let k=0;k<3;k++){
     const y=p.y+k*s*.16
     poly(c,cyan,x-s*.68,y,x,y-s*.19,x+s*.68,y,x+s*.68,y+s*.1,x,y-s*.06,x-s*.68,y+s*.1)
    }
   }else{
    circle(c,x,p.y,s*.48,'#11183366',s*.1)
    const t=it.kind==='block'?0:.35+.08*Math.sin(time*4+it.d)
    image(pickups[it.kind],x,p.y-s*t,s*(it.kind==='gift'?(.56+.44*Math.abs(Math.sin(time*3+it.d))):1),s)
   }
  })
 }
 for(const p of others){
  if(p.id===me.id||p.quit||p.finished)continue
  add(p.d,q=>{
   let x=q.mid+q.half*p.x,s=q.half*.47
   circle(c,x,q.y,s*.45,'#11172a99',s*.098)
   image(sprites[p.slot],x,q.y,s,s*.84)
   if(!p.bot&&s>45){
    c.fillStyle=white;c.textAlign='center';c.font='bold 12px Arial';c.fillText(p.name,x,q.y-s*.9)
   }
  })
 }
 for(let i=pieces.length-2;i>=0;i--){
  const a=pieces[i],b=pieces[i+1],m=a.mid,n=b.mid,l=a.half,r=b.half,y=a.y,z=b.y
  function strip(s,t,col,high=0){
   poly(c,col,m+l*s,y-high*l,m+l*t,y-high*l,n+r*t,z-high*r,n+r*s,z-high*r)
  }
  const stripe=Math.floor(a.d/4)%2===0
  strip(-20,20,ground)
  if(stripe)strip(-20,20,light+'16')
  strip(-1,1,stripe?'#48536b':'#434e65')
  strip(-.91,.91,dark?'#252045':'#384359')
  for(let k of [-1,1]){
   strip(k*.9,k*.915,white);strip(k*.915,k*1.01,stripe?'#f04546':white)
   strip(k*1.01,k*1.09,ink)
   strip(k*1.045,k*1.13,'#17263d',.08);strip(k*1.055,k*1.13,'#a1c0de',.11)
   strip(k*1.04,k*1.12,stripe?cyan:'#fefeff',.124)
   if(Math.floor(a.d/6)%2===0)strip(k*.37,k*.38,'#f5f9ff62')
  }
  if(Math.abs(a.d-track.length)<6||Math.abs(a.d-18)<5)for(let j=0;j<18;j++)if((j+i)%2===0)strip(-.9+j*.1,-.8+j*.1,white)
  if(i<40&&i%3===0)strip(-.9,.9,'#0c193514')
  if(objects.has(i+2)){
   for(const e of objects.get(i+2).sort((a,b)=>b.p.z-a.p.z))e.cb(e.p)
  }
  if(i>23)box(c,0,z,w,y-z+1,mist+'28')
 }
 const q=proj(me.d)
 const x=shot?q.mid+me.x*q.half:w/2+me.x*(portrait?w*.125:w*.09)
 const y=shot?q.y:base
 const s=shot===2?carWidth*.4:shot===1?carWidth*.85:carWidth
 c.save();c.translate(x,y);c.rotate(-me.turn*.06+Math.sin(time*24)*.004)
 circle(c,0,-s*.02,s*.45,'#11162695',s*.068)
 if(me.boost){
  c.globalCompositeOperation='lighter'
  for(let k of [-1,1]){
   let g=grad(c,0,-.2*s,0,s*.28,white,cyan,'#008cff00')
   poly(c,g,k*.16*s-s*.04,-.2*s,k*.16*s+s*.04,-.2*s,k*.16*s,s*(.21+.09*Math.sin(time*39)))
  }
  c.globalCompositeOperation='source-over'
 }
 image(sprites[me.slot],0,0,s,s*.84);c.restore()
 if(me.boost||me.hit){
  c.save();c.globalAlpha=.42
  const r=random(Math.floor(time*20))
  for(let i=0;i<40;i++){
   const a=r()*2*pi,u=r()*.48+.3
   c.strokeStyle=me.hit?'#ffcc39':white;c.lineWidth=1+r()*2
   c.beginPath();c.moveTo(w/2+Math.cos(a)*u*w,h*.45+Math.sin(a)*u*h)
   c.lineTo(w/2+Math.cos(a)*(u+.14)*w,h*.45+Math.sin(a)*(u+.14)*h);c.stroke()
  }
  c.restore()
 }
 }
 return {road,dispose:()=>observer.disconnect()}
}
