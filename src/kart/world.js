import {routeFor,segment,openEdge} from "./routes.js"
import {powers,tickPowers,kinds,collect,block} from './powers.js'
// MathyKart · catálogo y simulación compartidos por el cliente y el servidor.
export const cars=[
 ['Vértice','#05c9d5','#e7ffff',0],['Fuego','#fc3e32','#ffdc72',1],['Astra','#8e6aff','#ffffff',3],
 ['Nébula','#ff54a6','#ffdfeb',2],['Fénix','#ff9b0f','#fef6b2',4],['Rayo','#acf528','#d4ffff',1],
 ['Índigo','#3954fb','#24f5f5',0],['Mónaco','#fcffff','#d4a741',2],['Onix','#34344b','#ffc72c',3],
 ['Valkiria','#e9815c','#ffeed0',4],['Huracán','#27d7a0','#ffe771',1],['Polar','#9fd6ff','#eefafa',3],
 ['Cobalto','#355297','#ff495e',2],['Titanio','#9ca6b8','#51fff3',4],['Imperial','#c78822','#ffecaf',0]
].map(([name,body,trim,style],id)=>({id,name,body,trim,style}))
const places=[
 'México|Bahía de fuego|costa','Japón|Jardines de Kioto|sakura','Italia|Costa de Amalfi|costa','Egipto|Sol de Giza|desierto','Noruega|Fiordo de cristal|nieve',
 'Brasil|Selva de esmeralda|selva','Francia|Luz de París|ciudad','Canadá|Lago de hielo|nieve','España|Pasaje de azahar|costa','Australia|Ruta del coral|costa',
 'China|Puertas del dragón|sakura','Estados Unidos|Neón del cañón|neon','India|Palacio del alba|desierto','Argentina|Patagonia azul|nieve','Colombia|Montaña de café|selva',
 'Alemania|Autopista de luz|ciudad','Perú|Camino de los Andes|sierra','Reino Unido|Puente de Londres|ciudad','Costa Rica|Bosque de nubes|selva','Grecia|Islas blancas|costa',
 'Islandia|Aurora boreal|aurora','Marruecos|Dunas del Atlas|desierto','Corea del Sur|Seúl nocturno|neon','Chile|Valle de la luna|desierto','Tailandia|Templo de oro|selva',
 'Países Bajos|Molinos del norte|sakura','Kenia|Sabana roja|sabana','Suiza|Cumbre alpina|nieve','Vietnam|Bahía de jade|selva','Portugal|Puerta del Atlántico|costa',
 'Nueva Zelanda|Valle de los lagos|sierra','Turquía|Globos de Capadocia|desierto','Filipinas|Paso del océano|costa','Finlandia|Bosque del norte|aurora','Sudáfrica|Cabo del sol|sabana',
 'Cuba|Malecón dorado|costa','Indonesia|Volcán de Java|selva','Suecia|Estocolmo polar|nieve','Jamaica|Playa de turquesa|costa','Austria|Viena imperial|ciudad',
 'Nigeria|Lagos eléctrico|neon','Bolivia|Espejo de Uyuni|sierra','Irlanda|Pradera de tréboles|sierra','Singapur|Puerto brillante|neon','Tanzania|Sabana de fuego|sabana',
 'Emiratos Árabes Unidos|Torres de arena|desierto','Ecuador|Ecuador de cristal|selva','Uruguay|Costa de plata|costa','Polonia|Castillo de invierno|nieve','Guatemala|Corazón del volcán|selva'
]
export const tracks=places.map((s,id)=>{
 const [country,name,land]=s.split('|')
 const t={id,country,name,land,length:3500+id%7*31,turn:.85+id%6*.07}
 return {...t,route:routeFor(t)}
})
export const tick=0.05, maxTicks=2400
export function random(seed){
 let x=seed|0
 return ()=>{x=(Math.imul(x,1664525)+1013904223)|0;return (x>>>0)/4294967296}
}
export const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
export const lanes=[-.74,-.37,0,.37,.74]
export function makeTrack(id,seed=0){
 const t=tracks[id],r=random(571+id*731),items=[],bends=[]
 for(let i=0;i<22;i++)bends.push((i%2?-1:1)*(.52+.62*r())*t.turn)
 let section=0
 for(let d=76;d<t.length-40;d+=39+Math.floor(22*r())){
  const lane=section===0?2:Math.floor(r()*5)
  const kind=['pad','gift','boost','block','gift','pad','block','boost'][section++%8]
  items.push({d,x:lanes[lane],kind})
  if(kind==='boost'||kind==='gift')items.push({d,x:lanes[(lane+3)%5],kind})
  if(kind==='pad')items.push({d,x:lanes[(lane+2)%5],kind})
  if(kind==='block')items.push({d,x:lanes[(lane+2)%5],kind:'gift'})
 }
 // Un sorteo por carrera. No cambia las curvas, las monedas ni los obstáculos.
 const draw=random((seed^0x6e21a2db)+id*733)
 const bag=[]
 let previous=-1
 for(let d=125+Math.floor(draw()*95);d<t.length-145;d+=190+Math.floor(draw()*105)){
  // Despejar la aproximación a cada cápsula. Nunca se alinean dos en la misma fila.
  while(items.some(it=>Math.abs(it.d-d)<14))d+=3
  if(d>=t.length-145)break
  if(!bag.length)bag.push(...kinds)
  const power=bag.splice(Math.floor(draw()*bag.length),1)[0]
  const lane=(previous+1+Math.floor(draw()*(previous<0?5:4)))%5
  previous=lane
  items.push({d,x:lanes[lane],kind:'power',power})
 }
 items.sort((a,b)=>a.d-b.d)
 return {...t,bends,items,taken:[]}
}
export function curve(track,d){
 if(d<55||d>=track.length-198)return 0
 const w=(d-55)/(track.length-253)*track.bends.length
 const i=Math.min(track.bends.length-1,Math.floor(w))
 return track.bends[i]*Math.sin(Math.PI*(w-i))**2
}
export const maxGrid=20,minSoloBots=9
export const carWidth=.365,carLength=3.65
export function grid(humans,seed,bots=maxGrid-humans.length){
 if(!Number.isInteger(bots)||bots<0||bots+humans.length>maxGrid)throw RangeError('Parrilla no válida.')
 const r=random(seed)
 const all=humans.map(a=>({...a,bot:false}))
 const byName=new Map()
 for(const p of all)byName.set(p.name,(byName.get(p.name)||0)+1)
 for(const p of all)if(byName.get(p.name)>1)p.name+=' '+p.group+' · '+p.id.slice(-3)
 while(all.length<humans.length+bots){
  const n=all.length
  all.push({id:'cpu'+n,bot:true,name:'',car:n%15,avatar:{modelo:n%2?'H':'M',look:{pelo:n%2?'fade':'bob',ropa:'bomber',piel:n%3?'blanco':'trigueno'}}})
 }
 return all.map((p,i)=>({...p,...powers(),slot:i,d:-Math.floor(i/5)*6,x:lanes[(i+2)%5],v:0,energy:46,boost:0,hit:0,coins:0,lap:0,finished:0,turn:0,skill:33.6+r()*7.8,offset:r()*6,control:0,eventId:0,effect:null,delta:0,contact:0,fall:0,grace:0,edge:0}))
}
export function rank(players){
 return [...players].sort((a,b)=>a.quit!==b.quit&&(a.quit||b.quit)?a.quit?1:-1:a.finished&&b.finished?a.finished-b.finished:a.finished?-1:b.finished?1:b.d-a.d||a.slot-b.slot)
}
function event(p,kind,delta=0){
 p.eventId++;p.effect=kind;p.delta=delta
}
// El servidor resuelve la trayectoria por ejes. Un coche no puede saltar
// sobre otro ni con turbo: en un paso avanza menos que un largo de coche.
function impact(rear,front,side=false){
 const speed=rear.v-front.v
 if(rear.contact||front.contact||(!side&&speed<1.25))return
 rear.contact=front.contact=13
 const force=side?3:clamp(speed*.48+2,3,9)
 rear.v=Math.max(0,rear.v-force)
 front.v=Math.min(55,front.v+force*.58)
 rear.hit=Math.max(rear.hit,8)
 front.boost=Math.max(front.boost,9)
 event(rear,'bump');event(front,'push')
}
function moveSide(p,others,dx){
 const dest=clamp(p.x+dx,-1.06,1.06)
 let x=dest,hit=null
 for(const q of others){
  if(q===p||q.fall||Math.abs(q.d-p.d)>=carLength-.00001)continue
  if(dx>0&&q.x>p.x&&x>q.x-carWidth){x=q.x-carWidth;hit=q}
  if(dx<0&&q.x<p.x&&x<q.x+carWidth){x=q.x+carWidth;hit=q}
 }
 p.x=clamp(x,-1.06,1.06)
 if(hit){p.turn*=.25;impact(p,hit,true)}
}
export function step(track,players,frame){
 const active=players.filter(p=>!p.finished&&!p.quit).sort((a,b)=>b.d-a.d||a.slot-b.slot)
 tickPowers(active,frame)
 for(const p of active){
  p.contact=Math.max(0,(p.contact||0)-1)
  p.boost=Math.max(0,p.boost-1);p.hit=Math.max(0,p.hit-1)
 }
 for(const p of active){
  if(p.fall){
   p.fall--
   if(p.fall)continue
   // Reincorporación sin atravesar otro carro: elegir un carril libre
   // o retroceder detrás del grupo si todos están ocupados.
   const clear=x=>active.every(q=>p===q||q.fall||Math.abs(q.d-p.d)>=carLength||Math.abs(q.x-x)>=carWidth)
   const lane=[0,-.37,.37,-.74,.74].find(clear)
   if(lane===undefined){
    p.d=Math.min(p.d,...active.filter(q=>p!==q&&!q.fall).map(q=>q.d-carLength-.01))
    p.x=0
   }else p.x=lane
   p.v=14;p.turn=0;p.grace=25;p.hit=0;p.energy=Math.max(p.energy,20)
   event(p,'return')
  }
  p.grace=Math.max(0,(p.grace||0)-1)
  const bend=curve(track,p.d)
  let aim=p.bot?clamp(lanes[(p.slot+2)%5]+.12*Math.sin(p.offset+p.d/49)+bend*.08,-.85,.85):0
  if(p.bot){
   const slow=active.some(q=>q!==p&&!q.fall&&q.d>p.d&&q.d-p.d<10&&Math.abs(q.x-p.x)<carWidth+.05&&q.v<p.skill+1)
   if(slow){
    const free=lanes.filter(x=>active.every(q=>q===p||q.d-p.d< -5||q.d-p.d>12||Math.abs(q.x-x)>carWidth+.02))
    if(free.length)aim=free.reduce((a,b)=>Math.abs(a-p.x)<Math.abs(b-p.x)?a:b)
   }
  }
  const steering=p.stun?0:p.bot?(aim-p.x)*8:((p.control&1)?-1:0)+((p.control&2)?1:0)
  p.turn+=(steering-p.turn)*.25
  if(!p.stun)moveSide(p,active,tick*(1.25*p.turn-(p.bot?0:.48*bend)))
  if(!p.bot&&!p.grace&&Math.abs(p.x)>=1.025&&openEdge(track,p.d,Math.sign(p.x))){
   p.shield=p.magnet=p.comet=p.stun=p.slow=0;p.fall=25;p.edge=Math.sign(p.x);p.v=0;p.boost=0;p.hit=0;p.turn=0;p.control=0;p.turboQueued=false
   event(p,segment(track,p.d).sea?'sea':'river')
   continue
  }
  p.energy=Math.min(100,p.energy+.31)
  if(!p.bot&&!p.stun&&!p.slow&&(p.turboQueued||p.control&4)&&p.energy>=28&&p.boost<=0){p.energy-=28;p.boost=29;event(p,'turbo')}
  p.turboQueued=false
  if(p.bot&&!p.stun&&!p.slow&&frame%150===p.slot*5)p.boost=12
  const target=p.stun?6:p.slow?18:(p.bot?p.skill:38)+(p.comet?13:p.boost?10:0)-(p.hit?17:0)-(Math.abs(p.x)>.91?12:0)-(p.control&8?18:0)
  p.v+=clamp(target-p.v,-2.5,1.7)
 }
 // Primero avanza el de delante. Se limita al que viene detrás a su parachoques.
 for(let i=0;i<active.length;i++){
  const p=active[i],old=p.d
  if(p.fall)continue
  let dest=old+p.v*tick,obstacle=null
  for(let j=0;j<i;j++){
   const q=active[j]
   if(q.fall||q.finished||Math.abs(q.x-p.x)>=carWidth-.00001)continue
   if(dest>q.d-carLength){dest=q.d-carLength;obstacle=q}
  }
  if(obstacle){impact(p,obstacle);p.v=Math.min(p.v,obstacle.v)}
  p.d=Math.max(old,dest)
  while(p.lap<track.items.length&&track.items[p.lap].d<=p.d){
   const it=track.items[p.lap++]
   if(Math.abs(it.x-p.x)>.19&&!(it.kind==='gift'&&p.magnet))continue
   if(it.kind==='power'){
    // La cápsula es común a toda la parrilla, no una copia por piloto.
    if(!track.taken.includes(p.lap)&&collect(p,it))track.taken.push(p.lap)
    continue
   }
   if(it.kind==='block'&&block(p))continue
   if(it.kind==='block'){p.hit=30;p.boost=0;event(p,'block')}
   if(it.kind==='pad'){p.boost=34;p.energy=Math.min(100,p.energy+10);event(p,'pad')}
   if(it.kind==='boost'){const old=p.energy;p.energy=Math.min(100,p.energy+38);event(p,'boost',Math.round(p.energy-old))}
   if(it.kind==='gift'){p.coins++;event(p,'gift',1)}
  }
  if(p.d>=track.length){
   p.finished=(frame+(track.length-old)/(p.d-old))*tick
   p.d=track.length
  }
 }
}
export function clock(s){
 const centis=Math.round(s*100),min=Math.floor(centis/6000),sec=(centis%6000/100).toFixed(2).padStart(5,'0')
 return min+':'+sec
}
