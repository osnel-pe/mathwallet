// Miniatura de la ruta real, sin cargar un segundo escenario ni crear otra simulación.
import {makeTrack,curve} from './world.js'
import {segment,routeNames} from './routes.js'
const tones={beach:'#ffdf72',city:'#c3baff',river:'#57e6ff',bridge:'#fc9970',hills:'#a2f682'}
const pathCache=new Map()
export function coursePath(id){
 if(pathCache.has(id))return pathCache.get(id)
 const t=makeTrack(id),pts=[]
 let x=0,lo=0,hi=0
 for(let i=0;i<=160;i++){
  const d=i*t.length/160
  x+=curve(t,d)*.1
  lo=Math.min(x,lo);hi=Math.max(x,hi)
  pts.push({x,y:478-i*2.56,kind:segment(t,d).kind})
 }
 for(const p of pts)p.x=310+(p.x-(lo+hi)*.5)*Math.min(155,478/Math.max(1,hi-lo))
 pathCache.set(id,pts)
 return pts
}
export function card(c,t,sky){
 c.drawImage(sky,0,0,620,520)
 const shadow=c.createLinearGradient(0,0,0,520)
 shadow.addColorStop(0,'#06132f40');shadow.addColorStop(1,'#06112cf2')
 c.fillStyle=shadow;c.fillRect(0,0,620,520)
 const pts=coursePath(t.id)
 c.lineCap='round';c.lineJoin='round'
 const draw=(i,j,color,width)=>{
  c.beginPath();c.moveTo(pts[i].x,pts[i].y)
  for(let k=i+1;k<=j;k++)c.lineTo(pts[k].x,pts[k].y)
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 draw(0,160,'#081126cb',34)
 for(let j=0;j<10;j++)draw(j*16,j*16+16,tones[pts[j*16].kind],16)
 for(const i of [0,160]){
  const p=pts[i];c.fillStyle='#fff';c.beginPath();c.arc(p.x,p.y,16,0,2*Math.PI);c.fill()
  if(i===160)for(let j=0;j<4;j++)for(let k=0;k<4;k++)if((j+k)%2===0){
   c.fillStyle='#09122c';c.fillRect(p.x+j*9-18,p.y+k*9-18,9,9)
  }
 }
}
export function courseLabel(t){
 return [...new Set(t.route.map(a=>routeNames[a.kind]))].join(' · ')
}
export const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
