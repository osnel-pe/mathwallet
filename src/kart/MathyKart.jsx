import React,{useEffect,useRef,useState,useLayoutEffect} from 'react'
import {ArrowLeft,ArrowRight,ChevronLeft,ChevronRight,Check,Flag,Globe2,Users,CarFront,Play,MessageCircle,Send,Timer,Volume2,VolumeX,X,Zap,ShieldCheck,Trophy,RotateCcw,Radio,MapPin,Minus,Plus} from 'lucide-react'
import {cars,tracks,clock,rank,makeTrack,clamp,maxGrid,minSoloBots} from './world.js'
import {renderer,carSprite,landscape,pilot} from './paint.js'
import {card,normalize,courseLabel} from './course.js'
import {faces} from './league.js'
import {online,serverUrl,startupMs} from './connect.js'
import {motor} from './motor.js'
import {StartLights,PowerBar,PowerGuide} from './PowerBar.jsx'
import {timeline} from './timeline.js'
import {arrivalDuration,arrivalPose} from './arrival.js'
import {segment,openEdge,routeNames} from './routes.js'

import {ready} from './art.js'
import './kart.css'
const url=serverUrl(import.meta.env.VITE_MATHYKART_WS)
const available=!!url
const pad=n=>String(n).padStart(2,'0')
function Art({avatar,car,track}){
 const ref=useRef(null)
 const [artLoaded,setArt]=useState(false)
 useEffect(()=>{let valid=true;ready.then(()=>{if(valid)setArt(true)});return ()=>{valid=false}},[])
 useLayoutEffect(()=>{
  const c=ref.current.getContext('2d')
  c.clearRect(0,0,620,520)
  if(track!=null)card(c,tracks[track],landscape(tracks[track],true))
  else if(car!=null)c.drawImage(carSprite(car,avatar),0,0)
  else c.drawImage(pilot(avatar),50,0,520,520)
 },[car,track,avatar,artLoaded])
 return <canvas aria-hidden="true" ref={ref} width="620" height="520"/>
}
function Prompt({q,send,tip}){
 const [den,setDen]=useState(''),[choice,setChoice]=useState(-1)
 return <div className="mk-prompt">
  <small>Pregunta de acceso · 20 Mc al arrancar</small>
  <h2>{q.title}</h2>
  {q.line&&<div className="mk-line">{Array.from({length:q.line.parts*2+1},(_,i)=><span key={i} style={{left:100*i/(q.line.parts*2)+'%'}}>{i===q.line.mark&&<b>P</b>}{i%q.line.parts===0&&<em>{i/q.line.parts}</em>}</span>)}</div>}
  {q.shape&&<div className={'mk-figure mk-f'+q.shape.type}><div/><strong>{q.shape.sides[0]}</strong><b>{q.shape.sides[1]}</b>{q.shape.type===2&&<em>5x</em>}</div>}
  {q.needsCommon&&<label>Mínimo común denominador<input inputMode="numeric" type="text" maxLength={3} placeholder="MCM" value={den} onChange={e=>setDen(e.target.value.replace(/\D/g,''))}/></label>}
  <div className="mk-options">{q.choices.map((v,i)=><button type="button" key={v} aria-pressed={choice===i} onClick={()=>setChoice(i)}>{v}</button>)}</div>
  <p role="status">{tip||q.tip}</p>
  <button className="mk-go" disabled={choice<0||(q.needsCommon&&!den)} onClick={()=>send({type:'answer',den,choice})}>Confirmar respuesta <ArrowRight/></button>
 </div>
}
function Garage({selection,set,me,close}){
 const [tab,choose]=useState(selection)
 const [search,filter]=useState('')
 const [chosen,select]=useState(set[tab])
 const isCar=tab==='car'
 const list=useRef(null)
 useEffect(()=>{if(list.current)list.current.scrollTop=0},[search,tab])
 const items=isCar?cars:tracks.filter(t=>normalize(t.country+' '+t.name+' '+courseLabel(t)).includes(normalize(search)))
 const candidate=items.some(i=>i.id===chosen)?chosen:items[0]?.id
 return <div className="mk-panel mk-garage">
  <div className="mk-row"><h2>{isCar?'Elige tu coche':'Elige tu circuito'}</h2><button aria-label="Cerrar" onClick={close}><X/></button></div>
  <div className="mk-tabs"><button aria-pressed={!isCar} onClick={()=>{choose('track');select(set.track)}}>50 circuitos</button><button aria-pressed={isCar} onClick={()=>{choose('car');select(set.car)}}>15 coches</button></div>
  {!isCar&&<input value={search} onChange={e=>filter(e.target.value)} placeholder="Buscar país, pista o terreno" aria-label="Buscar país, pista o terreno"/>}
  <div ref={list} className={isCar?"mk-grid":"mk-grid mk-courses"}>
   {!items.length&&<p role="status">No hay pistas con ese nombre o terreno.</p>}
   {items.map(v=><button key={v.id} aria-pressed={candidate===v.id} onClick={()=>select(v.id)}>
    {isCar?<Art car={v.id} avatar={me.avatar}/>:<Art track={v.id}/>}
    <small>{isCar?pad(v.id+1):v.country}</small><strong>{v.name}</strong>
    {!isCar&&<small className="mk-route-label">{v.length} m · {courseLabel(v)}</small>}
   </button>)}
  </div>
  <button className="mk-go" disabled={candidate==null} onClick={()=>{set.update(tab,candidate);close()}}>{candidate==null?'Sin resultados':'Elegir '+(isCar?cars[candidate].name:tracks[candidate].country)}<Check/></button>
 </div>
}
function Chat({send,messages}){
 const [text,set]=useState('')
 return <div className="mk-chat">
  <div>{messages.slice(-4).map((m,i)=><p key={i}><b>{m.name} </b>{m.text}</p>)}</div>
  <section>{faces.map(f=><button key={f} onClick={()=>send({type:'chat',text:f})}>{f}</button>)}</section>
  <form onSubmit={e=>{e.preventDefault();if(text.trim()){send({type:'chat',text});set('')}}}>
   <input value={text} onChange={e=>set(e.target.value)} placeholder="Mensaje al grupo" maxLength={80}/>
   <button aria-label="Enviar"><Send/></button>
  </form>
 </div>
}
function Road({race,player,packet,send,messages,quit,finish,complete,recovering,engine,prepare,muted}){
 const screen=useRef(null),ctrl=useRef(0),[hud,set]=useState({place:1,energy:46,coins:0,v:0,delay:5,progress:0,time:0})
 const [chat,toggle]=useState(false),[sound,volume]=useState(true)
 const [notice,show]=useState(null),[fault,setFault]=useState(false)
 const inventory=useRef([])
 useEffect(()=>{
  muted.current=false
  prepare()
  return ()=>engine.current?.idle()
 },[engine,prepare])
 useEffect(()=>{if(sound)engine.current?.update(hud)},[hud,sound,engine])
 useEffect(()=>{
  if(!hud.eventId)return
  const name={sea:'¡Al mar! · Regresando',river:'¡Al río! · Regresando',return:'De vuelta en pista',gift:'+1 Mc',boost:hud.delta?'+'+hud.delta+' de energía':'Energía completa',pad:'¡Impulso!',block:'¡Impacto! · Frena',turbo:'¡Turbo!',bump:'Choque · Pierdes velocidad',push:'¡Empujón!'}[hud.effect]
  show({name,kind:hud.effect,id:hud.eventId})
  if(navigator.vibrate&&navigator.userActivation?.hasBeenActive)navigator.vibrate(['block','bump'].includes(hud.effect)?[35,30,45]:18)
  const timer=setTimeout(()=>show(null),950)
  return ()=>clearTimeout(timer)
 },[hud.eventId])
 function audio(){
  muted.current=sound
  if(sound){engine.current?.stop();engine.current=null;volume(false)}
  else{prepare();volume(true)}
 }
 const track=tracks[race.track?.id??race.track],multiplayer=race.players.some(p=>!p.bot&&p.id!==player.id)
 useEffect(()=>{if(hud.remaining<=180&&chat)toggle(false)},[chat,hud.remaining])
 const final=useRef(null),done=useRef(null),activeRace=useRef(race)
 activeRace.current=race
 done.current=complete
 final.current=finish
 const control=(b,on)=>{
  if(final.current)return
  const value=on?ctrl.current|b:ctrl.current&~b
  if(value!==ctrl.current){ctrl.current=value;send({type:'input',value})}
 }
 function useItem(slot){
  const item=inventory.current[slot]
  if(!item||final.current)return
  send({type:'use',race:activeRace.current.id,id:item[0]})
 }
 useEffect(()=>{
  const keys={ArrowLeft:1,KeyA:1,ArrowRight:2,KeyD:2,Space:4,ArrowDown:8,KeyS:8}
  function change(e){
   if(e.target.tagName==='INPUT')return
   if(/^(Digit|Numpad)[123]$/.test(e.code)){
    if(e.type==='keydown'&&!e.repeat)useItem(Number(e.code.slice(-1))-1)
    return
   }
   if(!keys[e.code])return;e.preventDefault();control(keys[e.code],e.type==='keydown')}
  const reset=()=>{ctrl.current=0;send({type:'input',value:0})}
  window.addEventListener('keydown',change);window.addEventListener('keyup',change);window.addEventListener('blur',reset)
  return ()=>{window.removeEventListener('keydown',change);window.removeEventListener('keyup',change);window.removeEventListener('blur',reset)}
 },[send])
 useEffect(()=>{
  const players=race.players.map(x=>({...x})),me=players.find(x=>x.id===player.id)
  // Usar el trazado sorteado en el servidor, también al volver a la sala.
  const layout=typeof race.track==='object'?{...race.track}:makeTrack(race.track)
  let view
  try{view=renderer(screen.current,layout,players)}catch(e){console.error(e);setFault(true);return}
  let id,last=0,frame=-1,arrival=null,lastPaint=null,wasCrossed=false
  const buffer=timeline(players,115)
  let failures=0,paintedAt=0,interval=0,stopped=false,ema=16,lastPacket=0,missing=0
  function draw(t){
   if(stopped)return
   id=requestAnimationFrame(draw)
   if(paintedAt)ema=.93*ema+.07*Math.min(85,t-paintedAt)
   if(ema>36)interval=32
   else if(ema<24)interval=0
   if(t-paintedAt<interval-2)return
   paintedAt=t
   try{
   const data=packet.current
   if(data&&data.frame!==frame){
    frame=data.frame;buffer.packet(data,t);lastPacket=t
    if(Array.isArray(data.taken))layout.taken=data.taken
   }
   if(activeRace.current!==race&&activeRace.current.track?.taken?.length>layout.taken.length)
    layout.taken=activeRace.current.track.taken
   const delay=(activeRace.current.start-t)/1000
   const time=arrival?arrival.time:buffer.read(t)
   const result=final.current
   if(result?.seconds&&!arrival){
    // Conservar el último cuadro realmente visto, no el último que llegó por red.
    const source=lastPaint||me
    const d=Math.max(0,Math.min(source.d,track.length))
    arrival={at:{...source,d},time,elapsed:0,prev:t}
   }
   let end=0,focus=me,crossed=false
   if(arrival){
    // El reloj de la escena avanza solo con cuadros pintados. Si se oculta
    // la pestaña o el móvil tiene un tirón no se salta la línea de meta.
    arrival.elapsed+=clamp((t-arrival.prev)/1000,0,.085);arrival.prev=t
    const pose=arrivalPose(track,arrival.at,arrival.elapsed)
    end=pose.post;crossed=pose.crossed
    focus={...arrival.at,d:pose.d,x:pose.x,turn:0,boost:0,hit:0,v:0}
   }
   if(!view.road(focus,players,t/1000,delay,end,ema)){
    if(++missing>12)setFault(true)
    return
   }
   if(missing){missing=0;setFault(false)}
   if(failures){setFault(false);failures=0}
   lastPaint={...focus}
   if(t-last>65||crossed&&!wasCrossed){
    last=t;wasCrossed=crossed
    inventory.current=me.belt
    set({race:race.id,belt:me.belt,fx:me.fx,shield:me.shield,magnet:me.magnet,comet:me.comet,stun:me.stun,slow:me.slow,cooldown:me.cooldown,
     rivals:players.filter(p=>p!==me&&!p.finished&&!p.quit&&!p.fall&&!p.stun&&!p.guard).map(p=>p.d-me.d),
     place:rank(players).indexOf(me)+1,energy:Math.floor(me.energy),coins:crossed?result.coins:me.coins,v:Math.floor(me.v*3.6),delay,progress:clamp(focus.d/track.length,0,1),remaining:Math.max(0,Math.ceil(track.length-focus.d)),crossed,time,syncing:!result&&delay<-.75&&t-(lastPacket||activeRace.current.start)>700,zone:segment(track,focus.d).kind,edge:openEdge(track,focus.d,-1)?openEdge(track,focus.d,1)?2:-1:openEdge(track,focus.d,1)?1:0,fall:me.fall,hit:me.hit,boost:me.boost,eventId:me.eventId,effect:me.effect,delta:me.delta})
   }
   if(arrival&&arrival.elapsed>=arrivalDuration){stopped=true;cancelAnimationFrame(id);done.current(result.id)}
   }catch(e){
    if(!failures)console.warn('MathyKart: recuperación del cuadro',e)
    failures++
    if(failures>=2)view.simplify()
    if(failures>=4)setFault(true)
   }
  }
  id=requestAnimationFrame(draw)
  return ()=>{stopped=true;cancelAnimationFrame(id);view.dispose()}
 },[race.id,player.id])
 const touch=b=>({onPointerDown:e=>{e.currentTarget.setPointerCapture(e.pointerId);control(b,true)},onPointerUp:()=>control(b,false),onPointerCancel:()=>control(b,false),onLostPointerCapture:()=>control(b,false)})
 return <div className="mk-road">
  <canvas ref={screen} aria-label="Carrera en curso"/>
  <div className="mk-hud">
   <div className="mk-pos"><div className="mk-driver"><Art avatar={player.avatar}/></div><b>{hud.crossed&&finish?finish.place:hud.place}º</b><span>/ {race.players.length}</span></div>
   <div className="mk-meter"><span><em>{hud.crossed?'Meta':hud.remaining<=180?'Meta · '+hud.remaining+' m':hud.time>0?routeNames[hud.zone]:track.country}</em><strong>{clock(hud.crossed&&finish?finish.seconds:hud.time)}</strong></span><div><i style={{width:hud.progress*100+'%'}}/></div></div>
   <div className="mk-coin">◆ {20+hud.coins} Mc</div>
   {!finish&&<button onClick={quit} aria-label="Abandonar"><X/></button>}
  </div>
  {hud.syncing&&!fault&&!finish&&!recovering&&<div className="mk-signal" role="status">Sincronizando carrera…</div>}
  {fault&&<div className="mk-restore" role="status">Recuperando la imagen… <button onClick={quit}>Salir</button></div>}
  {!finish&&hud.remaining>180&&hud.delay<=0&&hud.time>.8&&hud.edge!==0&&<div className="mk-edge" role="status">{hud.edge===2?'Puente · ambos lados':hud.edge===1?'Agua a la derecha →':'← Agua a la izquierda'}</div>}
  {hud.crossed&&finish&&<div className="mk-finish" role="status"><Flag/><b>¡Meta!</b><span>{finish.place}º de {finish.total} · {clock(finish.seconds)}</span></div>}
  {!finish&&hud.remaining>45&&notice&&!hud.fx&&<div role="status"  className={'mk-pickup mk-'+notice.kind} key={notice.id}>{notice.name}</div>}
  {hud.delay>3&&<div className="mk-count">{hud.delay>3.8?track.country:cars[player.car].name}</div>}
  {!finish&&<StartLights delay={hud.delay} go={!race.resumed&&hud.delay>-.77}/>}
  {!finish&&<><div className="mk-speed"><button data-mk-volume onClick={audio} aria-pressed={!sound} aria-label={sound?"Silenciar":"Activar sonido"} title={sound?"Silenciar":"Activar sonido"}>{sound?<Volume2/>:<VolumeX/>}</button><span>{hud.v} km/h</span>{hud.hit>0?'¡Impacto!':hud.boost>0?'¡Turbo!':''}</div>
  {multiplayer&&hud.remaining>180&&<div className="mk-talk"><button onClick={()=>toggle(!chat)} aria-label="Chat">{chat?<X/>:<MessageCircle/>}</button>{chat?<Chat send={send} messages={messages}/>:messages.slice(-1).map((m,i)=><span key={i}>{m.name}: {m.text}</span>)}</div>}
  <PowerBar chat={chat} hud={hud} useItem={useItem} rivals={hud.rivals||[]}/>
  <div className="mk-controls">
   <button {...touch(1)} aria-label="Izquierda"><ChevronLeft/></button>
   <button {...touch(2)} aria-label="Derecha"><ChevronRight/></button>
   <button {...touch(8)} aria-label="Frenar">Freno</button>
   <button className="mk-turbo" {...touch(4)} aria-label="Turbo"><Zap/> {hud.energy>=28?'Turbo':hud.energy+'%'}<i style={{width:hud.energy+'%'}}/></button>
  </div></>}
 </div>
}
function GridPicker({solo=false,bots,set,humans=solo?1:3}){
 const min=solo?minSoloBots:0,max=maxGrid-Math.max(solo?1:3,humans)
 return <section className="mk-grid-picker">
  <div className="mk-row"><strong>Rivales virtuales</strong><small>{min}–{max} bots</small></div>
  {!solo&&<div className="mk-tabs">
   <button type="button" aria-pressed={!bots} onClick={()=>set(0)}>Sin bots</button>
   <button type="button" aria-pressed={bots>0} disabled={!max} onClick={()=>set(Math.min(max,bots||5))}>Con bots</button>
  </div>}
  {(solo||bots>0)&&<div className="mk-slider">
   <button aria-label="Quitar un bot" disabled={bots<=min} onClick={()=>set(bots-1)}><Minus/></button>
   <input type="range" min={min} max={max} value={bots} aria-label="Cantidad de bots" onChange={e=>set(Number(e.target.value))}/>
   <button aria-label="Añadir un bot" disabled={bots>=max} onClick={()=>set(bots+1)}><Plus/></button>
  </div>}
  <div className="mk-grid-total" aria-live="polite"><b>{bots} {bots===1?'bot':'bots'}</b><span>{solo?1+bots+' coches en pista':maxGrid-bots+' plazas para alumnos'}</span></div>
 </section>
}
function Lobby({state,scope,choose,join,create,close,setBots}){
 const peers=state.online.filter(p=>p.id!==state.me.id&&(scope==='grade'||state.me.group===p.group))
 const rooms=state.rooms.filter(r=>scope==='grade'||r.scope==='group')
 return <div className="mk-panel">
  <div className="mk-row"><h2>Jugar en grupo</h2><button aria-label="Cerrar" onClick={close}><X/></button></div>
  <div className="mk-tabs"><button aria-pressed={scope==='group'} onClick={()=>choose('group')}>Mi salón</button><button aria-pressed={scope==='grade'} onClick={()=>choose('grade')}>Mi grado</button></div>
  <p>Mínimo 3 alumnos. Todos deben acertar para arrancar.</p>
  <h3>En línea · {peers.length}</h3>
  <div className="mk-people">{peers.map(p=><span key={p.id}><Art avatar={p.avatar}/>{p.name} · {p.group}</span>)}</div>
  {!peers.length&&<p>Cuando tus compañeros entren a MathyKart, aparecerán aquí.</p>}
  {rooms.length>0&&<h3>Salas para unirse</h3>}
  {rooms.map(r=><button className="mk-choice" key={r.id} onClick={()=>join(r.id)}><span><small>{r.host} · {r.count}/{maxGrid-r.bots} alumnos · {r.bots} bots · {r.scope==='grade'?'Grado':'Salón'}</small><strong>{tracks[r.track].country} · {tracks[r.track].name}</strong></span><ArrowRight/></button>)}
  <GridPicker bots={state.groupBots} set={setBots}/>
  <button className="mk-go" onClick={create}>Crear sala · {tracks[state.track].country}<Users/></button>
 </div>
}
function Opening({state,back,retry}){
 const [seconds,set]=useState(0)
 useEffect(()=>{
  const start=Date.now()
  const clock=setInterval(()=>set(Math.floor((Date.now()-start)/1000)),1000)
  return ()=>clearInterval(clock)
 },[])
 const profile=state.phase==='profile'
 const ready=state.health==='ready'
 const title=state.phase==='releasing'?'Recuperando tu conexión':profile?'Verificando tu perfil':ready?'Abriendo la sala':seconds>=6?'Iniciando el servidor':'Conectando a MathyKart'
 return <section className="mk-panel mk-opening">
  <div className="mk-radio" aria-hidden="true"><Radio/></div>
  <h2 role="status">{title}</h2>
  <p>{state.phase==='releasing'?'Estamos esperando que se cierre la conexión anterior. No se iniciará otra carrera.':profile?'La sala ya respondió. Estamos consultando tu grupo y tus carreras.':ready?'El servidor está activo. Falta conectar con la sala.':'Si es la primera carrera después de una pausa, Render puede tardar alrededor de un minuto.'}</p>
  <div className="mk-conn-time"><Timer/>{seconds} s de {startupMs/1000} s · Intento {state.attempt||1}</div>
  <button onClick={back}>Volver a mis juegos</button>
  {seconds>=12&&<button onClick={retry}>Reintentar ahora</button>}
 </section>
}
export default function MathyKart({student,onBack}){
 const [state,update]=useState({me:null,online:[],rooms:[],room:null,used:0,track:0,car:0,soloBots:9,groupBots:0,finish:null,view:available?'connecting':'setup',scope:'group',messages:[]})
 const engine=useRef(null)
 const prepare=React.useCallback(()=>{
  try{if(!engine.current)engine.current=motor();engine.current?.resume()}catch{engine.current=null}
 },[])
 // En móvil la autorización de audio se obtiene con un gesto real, antes
 // de esperar al servidor. El silencio solo lo decide el botón de la carrera.
 const muted=useRef(false)
 useEffect(()=>{
  const unlock=e=>{
   if(e.isTrusted&&!muted.current&&!e.target.closest?.('[data-mk-volume]'))prepare()
  }
  const wake=()=>{if(!document.hidden&&!muted.current)engine.current?.resume()}
  const actions=['pointerup','touchend','keydown','click']
  for(const type of actions)document.addEventListener(type,unlock,{capture:true,passive:true})
  document.addEventListener('visibilitychange',wake)
  return ()=>{
   for(const type of actions)document.removeEventListener(type,unlock,true)
   document.removeEventListener('visibilitychange',wake)
   engine.current?.stop();engine.current=null
  }
 },[prepare])
 const socket=useRef(null),frame=useRef(null),arrival=useRef(null),currentRace=useRef(null)
 const [err,error]=useState(''),[load,refresh]=useState(0)
 const patch=data=>update(s=>({...s,...data}))
 const complete=id=>{
  const scene=arrival.current
  if(!scene||scene.id!==id)return
  arrival.current=null
  currentRace.current=null
  patch({view:scene.receipt?'result':'waiting',finish:null,result:scene.receipt||scene.result})
 }
 const send=React.useCallback(a=>{
  if(['join','create','answer','start'].includes(a.type)){muted.current=false;prepare()}
  error('');socket.current?.send(a)
 },[prepare])
 useEffect(()=>{
  let cancelled=false
  const receive=m=>{
   if(cancelled)return
   if(m.type==='connected')patch({recovering:false,warming:false})
   if(m.type==='phase')patch({phase:m.phase,attempt:m.attempt,health:m.health})
   if(m.type==='reconnecting')patch({recovering:true})
   if(m.type==='frame'){if(currentRace.current&&m.id===currentRace.current)frame.current=m;return}
   if(m.type==='error'){error(m.message);return}
   if(m.type==='lost'){arrival.current=null;frame.current=null;currentRace.current=null;error(m.message||'Se perdió la conexión. Vuelve a intentarlo.');patch({view:'lost',recovering:false,warming:false});return}
   if(m.type==='status'){
    const profile={me:m.me,used:m.used,grade:m.grade}
    if(m.racing)patch(profile)
    else{arrival.current=null;currentRace.current=null;frame.current=null;patch({...profile,view:'home',finish:null})}
   }
   if(m.type==='lobby')patch({online:m.online,rooms:m.rooms,room:m.room})
   if(m.type==='gate')patch({view:'gate',q:m.q,tip:'',track:m.track})
   if(m.type==='retry')patch({tip:'Revisa tu respuesta. '+m.tip})
   if(m.type==='ready')patch({view:'ready'})
   if(m.type==='start'){
    const race={...m,start:performance.now()+m.delay}
    error('')
    if(!m.resumed||m.id!==currentRace.current){arrival.current=null;frame.current=null}
    currentRace.current=m.id
    update(s=>({...s,view:'road',finish:null,race,messages:m.resumed?s.messages:[]}))
   }
   if(m.type==='chat')update(s=>({...s,messages:[...s.messages.slice(-4),m]}))
   if(m.type==='finish'){
    if(currentRace.current&&m.id!==currentRace.current)return
    if(!m.seconds||!frame.current){currentRace.current=null;patch({view:'waiting',result:m});return}
    // El abono sigue en el servidor, independientemente de la animación.
    const scene={id:m.id,receipt:null,result:m}
    arrival.current=scene
    patch({finish:m,result:m})
   }
   if(m.type==='result'){
    if(currentRace.current&&m.id!==currentRace.current)return
    error('')
    if(arrival.current?.id===m.id)arrival.current.receipt=m
    else if(m.seconds&&currentRace.current&&frame.current){
     arrival.current={id:m.id,receipt:m,result:m}
     patch({finish:m,result:m})
    }else{
     currentRace.current=null;frame.current=null
     patch({view:'result',result:m,finish:null})
    }
   }
  }
  function connect(){
   if(!available){patch({view:'setup'});return}
   error('');patch({view:'connecting',me:null,room:null,recovering:false,phase:'opening',attempt:1,health:'unknown'})
   const id=Number(student?.id)
   if(!Number.isSafeInteger(id)||id<1){
    error('Vuelve a abrir tu perfil de MathWallet.');patch({view:'lost'});return
   }
   socket.current=online(url,student,receive)
  }
  connect()
  return ()=>{cancelled=true;arrival.current=null;currentRace.current=null;frame.current=null;socket.current?.close();socket.current=null}
 },[student.id,load])
 const {view,car,track,me,used,room,grade,scope,result}=state
 const avatar=me?.avatar
 const back=()=>{
  if(view==='result'&&result)send({type:'ackResult',id:result.id})
  if(room)send({type:'leave'})
  patch({view:'home',tip:'',result:null,finish:null});error('')
 }
 const create=solo=>send({type:'create',car,track,scope,solo,bots:solo?state.soloBots:state.groupBots})
 const quit=()=>{if(confirm('¿Abandonar? Se conserva la pregunta y las monedas recogidas, sin bono de puesto.'))onBack?.()}
 const close=()=>{if(view==='road'&&!state.finish)quit();else if(['lost','setup','connecting','home','waiting'].includes(view))onBack?.();else back()}
 const change=(key,value)=>patch({[key]:value})
 const panel=view==='track'||view==='car'

 return <main className="mk-shell">
 {view==='road'?<Road engine={engine} muted={muted} prepare={prepare} race={state.race} player={me} packet={frame} send={send} messages={state.messages} quit={quit} finish={state.finish} complete={complete} recovering={state.recovering}/>:<>
 <div className="mk-bg"/>
 <header>
  <button aria-label="Volver" onClick={close}><ArrowLeft/></button>
  <div className="mk-brand">Mathy<span>Kart</span></div>
  <div className="mk-badge"><Flag/>{me?used+' / 50':'Oficial'}</div>
 </header>
 {view==='home'&&<div className="mk-home">
  <section className="mk-copy">
   <div className="mk-kicker"><i/> MATHY 4 · {grade}º DE SECUNDARIA</div>
   <h1>Mathy<span>Kart</span></h1>
   <p>20 Mc por acertar al inicio.<br/>1 Mc por moneda y bono para los cinco primeros.<br/>Línea amarilla: cuidado con el agua.</p>
   <div className="mk-profile"><Art avatar={avatar}/><span><strong>{me?.name}</strong><small>{me?.group} · Carrera oficial</small></span></div>
  </section>
  <section className="mk-dock">
   <div className="mk-choicebox">
   <button className="mk-choice" onClick={()=>change('view','track')}><div className="mk-thumb"><Art track={track}/></div><span><small>{tracks[track].country} · {pad(track+1)}/50</small><strong>{tracks[track].name}</strong></span><ChevronRight/></button>
   <button className="mk-choice" onClick={()=>change('view','car')}><div className="mk-thumb"><Art car={car} avatar={avatar}/></div><span><small>Mi coche · {pad(car+1)}/15</small><strong>{cars[car].name}</strong></span><ChevronRight/></button>
   </div>
   <div className="mk-actions">
    <button className="mk-go" disabled={!me||used>=50} onClick={()=>change('view','solo')}><Play fill="currentColor"/>{used>=50?'Límite alcanzado':'Correr en solitario'}</button>
    <button className="mk-party" disabled={!me||used>=50} onClick={()=>change('view','lobby')}><Users/>Jugar en grupo</button>
   </div>
   <small>Grupo: mínimo 3 alumnos. Todos deben acertar.</small>
   <PowerGuide/>
  </section>
 </div>}
 {view!=='home'&&<div className="mk-center">
  {view==='setup'&&<div className="mk-panel"><h2>Servidor de carreras sin configurar</h2><p>MathyKart necesita una dirección de servidor válida para registrar los Mc. Avisa al administrador de MathWallet.</p><button onClick={close}>Volver</button></div>}
  {view==='connecting'&&<Opening key={load} state={state} back={close} retry={()=>refresh(n=>n+1)}/>}
  {panel&&<Garage selection={view} set={{car,track,update:change}} close={back} me={{...me,avatar}}/>}
  {view==='solo'&&<div className="mk-panel mk-solo">
   <div className="mk-row"><h2>Correr en solitario</h2><button aria-label="Cerrar" onClick={back}><X/></button></div>
   <div className="mk-grid-preview"><Art track={track}/><span><small>{tracks[track].country}</small><b>{tracks[track].name}</b></span></div>
   <GridPicker solo bots={state.soloBots} set={n=>change('soloBots',n)}/>
   <button className="mk-go" onClick={()=>create(true)}>Responder y correr <ArrowRight/></button>
  </div>}
  {view==='lobby'&&<Lobby setBots={n=>change('groupBots',n)} state={state} scope={scope} choose={x=>change('scope',x)} join={id=>send({type:'join',id,car})} create={()=>create(false)} close={back}/>}
  {view==='gate'&&<div className="mk-panel"><Prompt q={state.q} send={send} tip={state.tip}/><button onClick={back}>Salir de la sala</button></div>}
  {view==='ready'&&<div className="mk-panel mk-roster">
    <h2>{tracks[track].name}</h2>
    <p>{room?.solo?'Preparando la salida…':(room?.ready.length||0)+' de '+(room?.players.length||1)+' listos · Mínimo 3 alumnos'}</p>
    <p>+20 Mc al iniciar. {room?.solo?'':'Todos deben acertar antes de arrancar.'}</p>
    {room&&!room.solo&&(room.owner===me?.id?<GridPicker humans={room.players.length} bots={room.bots} set={bots=>send({type:'bots',bots})}/>:<p>{room.bots} bots · {room.players.length+room.bots} coches en pista</p>)}
    {room?.players.map(p=><div key={p.id} className="mk-row"><b>{p.name}</b><span>{room.ready.includes(p.id)?'Listo':'Resolviendo…'}</span></div>)}
    {room?.owner===me?.id?<button className="mk-go" disabled={room.starting||(!room.solo&&room.players.length<3)||room.ready.length!==room.players.length} onClick={()=>send({type:'start'})}>{room?.solo?'Iniciar carrera':room?.players.length===2?'Falta 1 alumno':room?.players.length<3?'Faltan '+(3-room.players.length)+' alumnos':'Empezar carrera'} <Flag/></button>:<p>Esperando a quien creó la sala…</p>}
    <button disabled={room?.starting} onClick={back}>Salir de la sala</button>
  </div>}
  {view==='waiting'&&<div className="mk-panel"><h2>Registrando tu carrera…</h2><p>El servidor confirmará tu premio automáticamente.</p><button onClick={()=>send({type:'retryPayment'})}>Reintentar</button></div>}
  {view==='result'&&<div className="mk-panel mk-result">
    <Trophy size={52}/><h2>{result.seconds?result.place+'º de '+result.total:'Tiempo agotado'}</h2>
    <p>{tracks[result.track].country} · {result.seconds?clock(result.seconds):'2:00'}</p>
    <strong>+{result.amount} Mc</strong>
    <div className="mk-row">Pregunta inicial <b>+20 Mc</b></div>
    <div className="mk-row">Monedas de pista <b>+{result.coins} Mc</b></div>
    <div className="mk-row">Bono por puesto <b>+{result.bonus} Mc</b></div>
    <button className="mk-go" onClick={back}>Volver al garaje <ArrowRight/></button>
  </div>}
  {view==='lost'&&<div className="mk-panel"><h2>Conexión de MathyKart</h2><p>{err}</p>{!err.startsWith('MathyKart continúa')&&<button className="mk-go" onClick={()=>refresh(n=>n+1)}>Reintentar</button>}<button onClick={close}>Volver a mis juegos</button></div>}
 </div>}
 </>}
 {state.recovering&&<div className="mk-reconnect" role="status"><Radio/> Reconectando a la sala…</div>}
 {err&&view!=='lost'&&<button className="mk-error" onClick={()=>error('')}>{err} <X/></button>}
 </main>
}
