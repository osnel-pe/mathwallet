import {cars,random} from './world.js'
import {lookOf} from '../atelier/catalogo.js'
const assets={}
export const ready=Promise.all(['bahia','mundos','chassis'].map(name=>new Promise(resolve=>{
 const image=new Image()
 image.onload=()=>{assets[name]=image;resolve()}
 image.onerror=resolve
 image.src=({bahia:'/kart/bahia.webp',mundos:'/kart/mundos.webp',chassis:'/kart/chassis.webp'})[name]
})))
const surface=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})
const gradient=(c,x,y,u,v,...colors)=>{
 const g=c.createLinearGradient(x,y,u,v)
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
 return g
}
const dot=(c,x,y,r,color,v=r)=>{
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,v,0,0,Math.PI*2);c.fill()
}
const path=(c,d,col)=>{c.fillStyle=col;c.fill(new Path2D(d))}
const palette={
 despeinado:['#6a3724','#c68c54'],raya:['#30202b','#7a4836'],fade:['#302437','#655568'],rizo:['#3a2028','#9a5a37'],fleco:['#8a4617','#f1c75e'],plata:['#706680','#fffdee'],bob:['#963e24','#f6ad49'],coleta:['#221b3b','#776891'],ondas:['#781f28','#eba677'],afro:['#362032','#946549'],rosa:['#b03271','#ffa8d3']
}
const fabrics={basica:'#c4c2c0',marin:'#2a4b7b',polo:'#17975f',denim:'#5e85c4',bomber:'#9235c0',cuero:'#312639',abrigo:'#c68d56',sastre:'#282f4f',blazer:'#ffeff0',hoodie:'#d22b43'}
function driver(c,avatar,trim){
 const model=avatar?.modelo||'H',look=lookOf(model,avatar?.look)
 const [dark,light]=palette[look.pelo],skin={blanco:'#ffcd99',trigueno:'#ce8958',verde:'#8cce64'}[look.piel]
 const hair=gradient(c,-50,-50,49,40,light,dark,'#100e1d')
 c.save();c.translate(155,73)
 dot(c,0,37,60,gradient(c,-52,0,56,35,fabrics[look.ropa],'#18182a'),27)
 dot(c,0,10,18,skin,36)
 for(const k of [-1,1]){
  dot(c,k*37,1,7,skin,11)
  if(model==='M'&&look.aretes!=='nada')dot(c,k*39,12,4,'#ffe786')
  dot(c,k*47,20,9,'#152137',8)
 }
 if(look.pelo==='coleta'){dot(c,17,-31,19,hair,23);dot(c,19,-21,11,trim,5);dot(c,28,4,17,hair,36)}
 if(['ondas','rosa','bob','afro'].includes(look.pelo))dot(c,0,10,41,hair,look.pelo==='bob'?37:53)
 dot(c,0,-11,38,hair,36)
 if(look.pelo==='rizo'||look.pelo==='afro'||look.pelo==='despeinado'){
  const r=random(31)
  for(let j=0;j<14;j++){
   let a=j*Math.PI/13
   const x=34*Math.cos(a),y=-10-Math.sin(a)*32
   dot(c,x,y,8+r()*7,gradient(c,x-5,y-12,x,y+11,light,dark))
  }
 }
 if(look.pelo==='fade')dot(c,0,6,34,gradient(c,0,-5,0,22,dark,'#403749'),19)
 if(['ondas','rosa','coleta','bob'].includes(look.pelo)){
  for(let i=-3;i<=3;i++)path(c,'M'+(i*8)+' -39q17 17 4 60q5 -40 -4 -60Z',light+'62')
 }
 path(c,'M-35 -22Q-15 -48 18 -41Q-18 -37 -35 -22Z','#fffef54d')
 for(const k of [-1,1]){
  dot(c,k*40,-6,7,'#131b2b',13);dot(c,k*41,-7,5,trim,10)
  dot(c,k*41,-8,3,'#051426',7)
 }
 c.restore()
}
const bases=new Map()
export function chassis(id,avatar,pilot,front){
 if(!assets.chassis)return null
 const {body,trim,style}=cars[id]
 const s=surface(620,520),c=s.getContext('2d')
 c.scale(2,2)
 if(!bases.has(id)){
  const a=surface(620,380),g=a.getContext('2d')
  g.drawImage(assets.chassis,0,0,620,380)
  const im=g.getImageData(0,0,620,380),v=im.data
  const rgb=body.slice(1).match(/../g).map(z=>parseInt(z,16))
  for(let i=0;i<v.length;i+=4){
   const r=v[i],green=v[i+1],b=v[i+2],diff=Math.max(0,Math.min(green,b)-r)
   if(diff<12)continue
   const w=diff/255
   for(let k=0;k<3;k++)v[i+k]=Math.min(255,r+rgb[k]*w*1.22)
  }
  g.putImageData(im,0,0)
  bases.set(id,a)
 }
 c.drawImage(bases.get(id),0,69,310,190)
 for(const n of [-1,1]){
  c.save();c.translate(155,0);c.scale(n,1)
  if(style===1||style===3)path(c,'M77 118L103 91L122 94L112 135L88 148Z',gradient(c,95,92,98,132,trim,body,'#20283c'))
  if(style===4)path(c,'M68 152L103 145L120 172L80 162Z',trim)
  if(style===2)path(c,'M48 90L80 74L81 100L56 110Z',body)
  if(style===3)path(c,'M61 175L81 178L99 169L98 183L80 189L62 186Z',trim)
  c.restore()
 }
 if(front&&avatar)c.drawImage(pilot(avatar),78,-12,154,154)
 else driver(c,avatar,trim)
 c.drawImage(bases.get(id),0,127,620,82,0,132.5,310,41)
 if(style!==0){
  const y=style===2?111:style===4?122:136
  path(c,'M58 '+y+'L252 '+y+'L246 '+(y+8)+'H65Z',gradient(c,0,y,0,y+8,trim,body,'#151830'))
  if(y<130)for(let x of [83,218]){c.fillStyle='#212334';c.fillRect(x,y+7,8,138-y)}
 }
 return s
}
export function scenery(track,s,preview=false){
 const beach=['costa','selva','sakura'].includes(track.land)
 const a=beach?assets.bahia:assets.mundos
 if(!a)return s
 const c=s.getContext('2d'),idx=['neon','ciudad'].includes(track.land)?0:['sabana','desierto'].includes(track.land)?1:2
 const h=beach?a.height:a.height/3
 c.drawImage(a,preview?a.width*500/2200:0,beach?0:idx*h+4,preview?a.width*1150/2200:a.width,h-8,0,0,s.width,s.height)
 const tint={ciudad:'#12a5ff24',sakura:'#ee66a83c',selva:'#078c5438',aurora:'#06295b9f',sierra:'#2d8e7038',sabana:'#bc2e151f'}[track.land]
 if(tint){c.fillStyle=tint;c.fillRect(0,0,s.width,s.height)}
 return s
}

export const artworkReady=()=>!!(assets.bahia&&assets.mundos)
