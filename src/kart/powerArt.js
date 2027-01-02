import {items,kinds} from './powers.js'
// Un atlas pequeño por carrera: los símbolos y el brillo no se recalculan por cuadro.
const pi=Math.PI
function ring(c,x,y,r,color,w=0,ry=r){
 c.beginPath();c.ellipse(x,y,r,ry,0,0,pi*2)
 if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}else{c.fillStyle=color;c.fill()}
}
function path(c,d,fill,stroke,width=1){
 const p=new Path2D(d)
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
}
function halo(c,color,r){
 const g=c.createRadialGradient(0,0,0,0,0,r)
 g.addColorStop(0,color+'ba');g.addColorStop(.54,color+'50');g.addColorStop(1,color+'00')
 ring(c,0,0,r,g)
}
function icon(c,k,color){
 const dark='#07142c',light='#f4ffff'
 c.lineJoin='round';c.lineCap='round'
 if(k==='nova'){
  ring(c,-5,7,29,dark,0);ring(c,-5,7,29,light,3)
  path(c,'M5 -16 L17 -28 L26 -18 L15 -6Z',dark,light,3)
  path(c,'M21 -25 Q16 -46 35 -42',null,dark,5)
  path(c,'M41 -52 L45 -42 L54 -40 L45 -35 L42 -25 L37 -35 L26 -39 L37 -43Z','#ffec83')
  ring(c,-14,-3,7,light)
 }else if(k==='pulse'){
  ring(c,0,0,9,dark)
  for(const side of [-1,1]){
   c.save();c.scale(side,1)
   path(c,'M15 -17 Q32 0 15 17 M27 -30 Q54 0 27 30',null,dark,8)
   c.restore()
  }
 }else if(k==='shield'){
  path(c,'M0 -37 Q16 -27 33 -26 L30 1 Q25 22 0 37 Q-25 22 -30 1 L-33 -26 Q-16 -27 0 -37Z',dark,light,3)
  path(c,'M-16 -1 L-5 11 L17 -12',null,color,7)
 }else if(k==='comet'){
  path(c,'M-42 31 L-14 -7 L-7 -6 L-16 -14 L8 -23 L4 -17 L23 -20 L15 -9 L23 -6 L-2 29 L-4 18 L-28 34 L-18 17Z',dark)
  ring(c,15,-13,22,dark,0);ring(c,15,-13,21,light,3);ring(c,21,-21,8,color)
 }else{
  path(c,'M-32 -25 L-32 3 C-32 48 32 48 32 3 L32 -25 M-15 -25 L-15 2 C-15 25 15 25 15 2 L15 -25',null,dark,7)
  path(c,'M-23 -29 L-23 1 C-23 36 23 36 23 1 L23 -29',null,dark,14)
  path(c,'M-23 -30 V-14 M23 -30 V-14',null,light,14)
 }
}
export function capsules(){
 return Object.fromEntries(kinds.map(k=>{
  const s=document.createElement('canvas');s.width=s.height=192
  const c=s.getContext('2d'),color=items[k].color
  c.translate(96,96);halo(c,color,96)
  for(let i=0;i<6;i++){
   c.save();c.rotate(i*pi/3)
   path(c,'M0 -82 L63 -42 L64 -30 L0 -61 L-64 -30 L-63 -42Z',i%2?color:'#f3ffff')
   c.restore()
  }
  ring(c,0,0,65,'#06162c');ring(c,0,0,61,'#efffff',3)
  const g=c.createLinearGradient(-40,-58,30,60)
  g.addColorStop(0,'#ffffff');g.addColorStop(.45,color);g.addColorStop(1,color+'cb')
  ring(c,0,0,54,g);icon(c,k,color)
  // Rótulo legible antes del contacto, sin generar texto en cada cuadro.
  const plate=document.createElement('canvas')
  plate.width=246;plate.height=66
  const g2=plate.getContext('2d')
  g2.fillStyle='#07152cf5';g2.strokeStyle=color;g2.lineWidth=3
  path(g2,'M25 2H221Q244 2 244 31Q244 59 221 59H139L123 65L107 59H25Q2 59 2 31Q2 2 25 2Z',g2.fillStyle,color,3)
  g2.textAlign='center';g2.font='bold 31px Arial';g2.fillStyle='white'
  g2.fillText(items[k].name,123,29)
  g2.fillStyle=color;g2.font='bold 19px Arial'
  g2.fillText(items[k].auto?'AUTOMÁTICO':'GUARDAR',123,51)
  return [k,{orb:s,plate}]
 }))
}
export function aura(c,p,s,t,low){
 const color=p.stun?'#ff5c79':p.slow?'#bd91ff':p.shield?'#5fffd9':p.magnet?'#ffd64a':p.comet?'#4bdeff':null
 const fx=p.fx?.[1],blast=fx==='dazed'||fx==='drained'||fx==='blocked'||fx==='pulse'||fx==='nova'
 if(!color&&!blast)return
 c.save();c.translate(0,-s*.36)
 if(p.shield){
  const g=c.createRadialGradient(0,0,s*.15,0,0,s*.71)
  g.addColorStop(0,'#27ffdc05');g.addColorStop(.84,'#6cfff739');g.addColorStop(1,'#76ffeaad')
  ring(c,0,0,s*.68,g);ring(c,0,0,s*.68,'#8effe7',s*.023)
  c.rotate(t*1.7);ring(c,0,0,s*.76,'#adfff0ac',s*.017,s*.25);c.rotate(-t*1.7)
 }
 if(p.magnet||p.slow){
  for(let j=0;j<3;j++){
   const f=(t*1.3+j/3)%1
   ring(c,0,s*(.22-f*.55),s*(.55+f*.22),p.slow?'#be82ffcc':'#ffde5ecc',s*.025,s*.19)
  }
 }
 if(p.stun){
  for(let j=0;j<5;j++){
   const u=t*5+j*pi*.4
   c.save();c.translate(Math.cos(u)*s*.54,Math.sin(u)*s*.13-s*.45);c.rotate(u)
   c.scale(s*.003,s*.003);path(c,'M0 -26 L7 -7 L26 0 L7 7 L0 26 L-7 7 L-26 0 L-7 -7Z','#fff58b','#ff623f',3);c.restore()
  }
 }
 if(blast){
  const phase=Math.min(1,Math.max(0,(23-(p.flash||0))/13))
  const tint=fx==='blocked'?'#6cfff5':fx==='pulse'||fx==='drained'?'#d088ff':'#ff7552'
  if(phase<1){
   c.globalAlpha=1-phase
   ring(c,0,0,s*(.55+phase*.8),tint,s*.06)
   if(!low)for(let j=0;j<16;j++){
    c.rotate(2.4);const x=s*(.32+phase*(.57+j%4*.2))
    c.fillStyle=j%2?tint:'#fffbbb';c.fillRect(x,-s*.025,s*.18,s*.05)
   }
  }
 }
 c.restore()
}
