// Atrezzo original, rasterizado una vez por circuito. No se cargan
// imágenes ni se generan texturas durante la carrera.
import {random} from './world.js'
const make=(w,h,draw)=>{
 const s=document.createElement('canvas');s.width=w;s.height=h
 const c=s.getContext('2d');draw(c);return s
}
const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
function path(c,col,...p){
 c.fillStyle=col;c.beginPath();c.moveTo(p[0],p[1])
 for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1])
 c.closePath();c.fill()
}
function grad(c,y,z,...cols){
 const g=c.createLinearGradient(0,y,0,z)
 cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g
}
function tower(r,night,idx){
 return make(260,620,c=>{
  const body=night?'#18244b':'#89a5b1',side=night?'#0c1537':'#52697c'
  const trim=['#7cefff','#ffbe56','#fd458c','#48f8b6'][idx]
  const base=25+idx*21
  path(c,side,112,base,243,base+45,243,620,112,620)
  rect(c,body,13,base,154,620-base)
  rect(c,grad(c,base,610,night?'#423875':'#8be8ff',night?'#122146':'#376b97',night?'#293156':'#d1f7ff'),18,base+6,143,600-base)
  for(let j=0;j<10;j++)rect(c,body,20+j*15,base,2,605-base)
  for(let y=base+11;y<596;y+=16){
   rect(c,body,16,y,148,3)
   for(let j=0;j<10;j++){
    if(r()>.6)rect(c,night?(r()>.4?'#ffce6a':'#85faff'):'#ffffff4f',22+j*14,y+3,10,7)
   }
   path(c,'#ffffff17',168,y,243,y+20,243,y+30,168,y+10)
  }
  rect(c,trim,13,base,154,5);rect(c,trim,10,base,5,615-base)
  rect(c,trim,161,base,5,615-base)
  rect(c,side,85,6,6,base);rect(c,'#ff644d',85,4,6,7)
  rect(c,side,3,531,247,89)
  rect(c,trim,3,531,247,7)
  for(let i=0;i<6;i++)rect(c,'#6095b5',14+i*39,551,30,69)
 })
}
function dune(r,green,dark,cold){
 return make(680,315,c=>{
  const a=cold?'#94bbdb':dark?'#193654':green?'#729c5b':'#eaa851',b=cold?'#ffffff':dark?'#395b88':green?'#c2dd64':'#ffe8aa'
  const h=43+r()*75
  c.beginPath();c.moveTo(0,315);c.bezierCurveTo(175,312,226,h,388,h);c.bezierCurveTo(503,h,577,252,680,314);c.closePath()
  c.fillStyle=grad(c,h,315,b,a,cold?'#5882b9':green?'#286b56':'#c0814e');c.fill();c.clip()
  for(let i=0;i<900;i++){
   const x=r()*680,y=h+r()*(315-h)
   rect(c,r()>.5?'#ffffff17':'#43281914',x,y,1+r()*9,1+r()*3)
  }
  c.fillStyle='#25416d26';c.beginPath();c.moveTo(100,330);c.quadraticCurveTo(470,213,380,h);c.quadraticCurveTo(500,h+40,665,335);c.fill()
 })
}
function palm(r){
 return make(400,535,c=>{
  c.translate(194,530)
  const tilt=r()*45-18
  path(c,'#653723',-21,0,-12,-119,tilt-7,-336,tilt+8,-336,17,-132,24,0)
  for(let y=0;y<327;y+=11){
   const x=y/327*tilt,w=22-y*.043
   path(c,'#d5a171',x-w,-y,x+1,-y+2,x+w,-y-4,x-w,-y-6)
  }
  c.translate(tilt,-330)
  for(let i=0;i<13;i++){
   c.save();c.rotate((i-6)*.45)
   const h=99+66*r()
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(65,-89,h,-10);c.quadraticCurveTo(68,-54,0,0)
   c.fillStyle=grad(c,-65,0,'#cbe765','#2da652','#06595a');c.fill()
   for(let k=0;k<15;k++){
    const t=k/15,y=-150*t*(1-t)-10*t
    path(c,k%2?'#237548':'#1a8c4e',t*h,y,(t+.045)*h,y-3,(t+.11)*h,y+20*(1-t))
   }
   c.restore()
  }
  for(let j=0;j<7;j++){
   c.fillStyle='#815224';c.beginPath();c.arc(r()*40-20,r()*20,9,0,Math.PI*2);c.fill()
  }
 })
}
export function roadArt(t){
 const r=random(548+t.id*109),night=['neon','aurora'].includes(t.land)
 const water=make(768,480,c=>{
  rect(c,grad(c,0,480,night?'#324584':'#3f9cba',night?'#21538a':'#08bfc6',night?'#103260':'#30c8ce'),0,0,768,480)
  for(let i=0;i<2700;i++){
   const y=r()*480,x=r()*768,w=2+r()*35
   rect(c,r()>.63?'#caffff50':'#03639921',x,y,w,1.1+r()*1.6)
   if(i%4===0)rect(c,'#edfffd7f',x,y-1,w*.4,1)
  }
 })
 const sand=make(512,512,c=>{
  rect(c,night?'#474968':'#f5d694',0,0,512,512)
  for(let i=0;i<9000;i++)rect(c,r()>.4?'#fff6ce43':'#89592424',r()*512,r()*512,r()*3+1,1+r()*1.5)
 })
 const signs=make(210,140,c=>{
  rect(c,'#07142f',1,0,208,140);rect(c,'#ffdb61',6,6,198,128)
  for(const x of [25,99])path(c,'#172038',x,22,x+35,22,x+80,70,x+35,118,x,118,x+44,70)
 })
 const light=make(250,430,c=>{
  rect(c,'#0a1a2d',34,41,12,389);rect(c,'#8eacc1',35,43,4,386)
  path(c,'#1d3348',34,63,90,15,210,15,209,26,98,26,46,77)
  const g=c.createRadialGradient(167,32,1,167,32,74)
  g.addColorStop(0,'#fbffffd9');g.addColorStop(1,'#57ffff00')
  rect(c,g,90,0,160,115);rect(c,'#defeff',110,21,102,13)
  rect(c,'#ffcb62',34,354,12,18)
 })
 const pier=make(136,570,c=>{
  rect(c,'#182743',28,28,80,541);rect(c,'#4e6b85',38,38,54,531)
  rect(c,'#c4d7e6',42,43,14,524);rect(c,'#bddeff',11,9,112,40)
  rect(c,'#ffda58',3,3,130,13);rect(c,'#53fbff',69,59,8,510)
  for(let i=0;i<9;i++)rect(c,'#202d45',23,90+i*52,90,4)
 })
 const cold=['aurora','nieve'].includes(t.land)
 const dry=['desierto','sabana'].includes(t.land)
 const garden=grove(r,t.land)
 const sails=['#ff744f','#26e6cc','#ffcf39'].map(sail)
 const flags=['#17f0db','#ffb646'].map(pennant)
 return {night,cold,dry,garden,sails,flags,water,sand,signs,light,pier,trees:cold?[pine(r),pine(r)]:[palm(r),palm(r)],dunes:[dune(r,true,night,cold),dune(r,false,night,cold)],towers:[0,1,2,3].map(i=>tower(r,night,i))}
}

// Siluetas por clima: la vegetación y la orilla cambian sin alterar la física.
function pine(r){
 return make(320,460,c=>{
  rect(c,'#49363c',149,303,21,157)
  for(let j=7;j>=0;j--){
   const y=25+j*44,wide=25+j*17
   path(c,grad(c,y,y+100,'#428889','#163a51','#0d2a42'),160,y-24,160+wide,y+112,160,y+86,160-wide,y+112)
   for(const side of [-1,1]){
    const w=side*wide
    path(c,side<0?'#faffff':'#bedfeb',160,y-24,160+w,y+87,160+w*.64,y+77,160+w*.62,y+91,160+w*.28,y+69,160+w*.21,y+76,160,y+51)
    for(let i=0;i<5;i++){
     const h=r()
     rect(c,'#ffffff91',160+w*h,y-12+98*h,r()*6,3)
    }
   }
  }
 })
}
function sail(color){
 return make(290,380,c=>{
  rect(c,'#effffe',132,10,6,324)
  path(c,'#d5edfc',129,23,20,291,128,280)
  path(c,'#fffaf0',129,23,59,277,128,280)
  path(c,color,143,51,265,292,143,266)
  path(c,'#fffdf5',143,143,203,170,224,212,143,193)
  path(c,'#0c3044',8,300,146,313,278,299,225,340,56,340)
  path(c,'#f7f5e9',11,300,146,311,275,298,257,311,144,323,29,312)
  for(let i=0;i<8;i++)rect(c,'#cefeff8c',15+i*22,342+i%3*5,115-i*7,4)
 })
}
function pennant(color){
 return make(160,490,c=>{
  rect(c,'#142643',12,18,10,472);rect(c,'#ffffff9e',14,18,3,472)
  path(c,'#0a1423',22,14,154,14,154,304,22,362)
  path(c,color,23,18,150,18,150,270,23,327)
  path(c,'#fff',49,290,107,125,129,125,69,281)
  path(c,'#0a193c',46,242,92,125,63,125,46,157)
  for(let j=0;j<4;j++)for(let k=0;k<4;k++)if((j+k)%2===0)rect(c,'#ffffff',28+j*30,24+k*19,30,19)
 })
}
function grove(r,land){
 const cold=['aurora','nieve'].includes(land),dry=['desierto','sabana'].includes(land)
 return make(560,340,c=>{
  for(let i=0;i<65;i++){
   const x=r()*560,y=280-r()*82,h=15+r()*65
   const hues=cold?['#d3f8ff','#b7d2ea','#ffffff']:dry?['#c18445','#f1c968','#ffc96a']:['#196753','#88c64b','#f7ee94']
   c.fillStyle=grad(c,y-h,y,hues[2],hues[1],hues[0])
   c.beginPath();c.ellipse(x,y,25+r()*32,h,.03,0,Math.PI*2);c.fill()
  }
  for(let j=0;j<540;j++){
   const x=r()*560,y=250+r()*90,h=r()*44
   path(c,cold?'#f4ffff':dry?'#ffe387':j%3?'#68c34f':'#1d7160',x-6,y,x+5,y,x-7+r()*17,y-h)
  }
 })
}
