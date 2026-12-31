import React,{useEffect,useRef,useState,useLayoutEffect} from 'react'
import {ArrowLeft,ArrowRight,ChevronLeft,ChevronRight,Check,Flag,Globe2,Users,CarFront,Play,MessageCircle,Send,Timer,Volume2,VolumeX,X,Zap,ShieldCheck,Trophy,RotateCcw,Radio,MapPin} from 'lucide-react'
import {cars,tracks,clock,rank,makeTrack,clamp} from './world.js'
import {renderer,carSprite,landscape,pilot} from './paint.js'
import {faces} from './league.js'
import {practice,online} from './connect.js'
import {getAvatar,useAvatars} from '../atelier/api'
import {supabase} from '../lib/supabase'
import {createClient} from '@supabase/supabase-js'
import {motor} from './motor.js'
import {timeline} from './timeline.js'
import {ready} from './art.js'
import './kart.css'
const url=import.meta.env.VITE_MATHYKART_WS||''
const period=Number(import.meta.env.VITE_MATHYKART_PERIOD||0)
const pad=n=>String(n).padStart(2,'0')
function Art({avatar,car,track}){
 const ref=useRef(null)
 useLayoutEffect(()=>{
  const c=ref.current.getContext('2d')
  c.clearRect(0,0,620,520)
  if(track!=null)c.drawImage(landscape(tracks[track],true),0,0,620,520)
  else if(car!=null)c.drawImage(carSprite(car,avatar),0,0)
  else c.drawImage(pilot(avatar),50,0,520,520)
 },[car,track,avatar])
 return <canvas aria-hidden="true" ref={ref} width="620" height="520"/>
}
function Prompt({q,send,tip,final=false}){
 const [den,setDen]=useState(''),[choice,setChoice]=useState(-1)
 return <div className="mk-prompt">
  <small>{final?'Reto de meta · 4 Mc':'Pregunta de acceso'}</small>
  <h2>{q.title}</h2>
  {q.line&&<div className="mk-line">{Array.from({length:q.line.parts*2+1},(_,i)=><span key={i} style={{left:100*i/(q.line.parts*2)+'%'}}>{i===q.line.mark&&<b>P</b>}{i%q.line.parts===0&&<em>{i/q.line.parts}</em>}</span>)}</div>}
  {q.shape&&<div className={'mk-figure mk-f'+q.shape.type}><div/><strong>{q.shape.sides[0]}</strong><b>{q.shape.sides[1]}</b>{q.shape.type===2&&<em>5x</em>}</div>}
  {q.needsCommon&&<label>Mínimo común denominador<input inputMode="numeric" type="text" maxLength={3} placeholder="MCM" value={den} onChange={e=>setDen(e.target.value.replace(/\D/g,''))}/></label>}
  <div className="mk-options">{q.choices.map((v,i)=><button type="button" key={v} aria-pressed={choice===i} onClick={()=>setChoice(i)}>{v}</button>)}</div>
  <p role="status">{tip||q.tip}</p>
  <button className="mk-go" disabled={choice<0||(q.needsCommon&&!den)} onClick={()=>send({type:final?'final':'answer',den,choice})}>Confirmar respuesta <ArrowRight/></button>
 </div>
}
function Garage({selection,set,me,close}){
 const [tab,choose]=useState(selection)
 const [search,filter]=useState('')
 const [chosen,select]=useState(set[tab])
 const isCar=tab==='car'
 const items=isCar?cars:tracks.filter(t=>(t.country+' '+t.name).toLowerCase().includes(search.toLowerCase()))
 return <div className="mk-panel">
  <div className="mk-row"><h2>{isCar?'Elige tu coche':'Elige tu circuito'}</h2><button aria-label="Cerrar" onClick={close}><X/></button></div>
  <div className="mk-tabs"><button aria-pressed={!isCar} onClick={()=>{choose('track');select(set.track)}}>50 circuitos</button><button aria-pressed={isCar} onClick={()=>{choose('car');select(set.car)}}>15 coches</button></div>
  {!isCar&&<input value={search} onChange={e=>filter(e.target.value)} placeholder="Buscar país o pista" aria-label="Buscar país o pista"/>}
  <div className="mk-grid">
   {items.map(v=><button key={v.id} aria-pressed={chosen===v.id} onClick={()=>select(v.id)}>
    {isCar?<Art car={v.id} avatar={me.avatar}/>:<Art track={v.id}/>}
    <small>{isCar?pad(v.id+1):v.country}</small><strong>{v.name}</strong>
   </button>)}
  </div>
  <button className="mk-go" onClick={()=>{set.update(tab,chosen);close()}}>Elegir {isCar?cars[chosen].name:tracks[chosen].country}<Check/></button>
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
function Road({race,player,packet,send,live,messages,quit}){
 const screen=useRef(null),ctrl=useRef(0),[hud,set]=useState({place:1,energy:46,coins:0,v:0,delay:5,progress:0,time:0})
 const [chat,toggle]=useState(false),[sound,volume]=useState(false)
 const [notice,show]=useState(null)
 const engine=useRef(null)
 useEffect(()=>()=>{engine.current?.stop();engine.current=null},[])
 useEffect(()=>{engine.current?.update(hud)},[hud])
 useEffect(()=>{
  if(!hud.eventId)return
  const name={gift:hud.delta?'+1 Mc':'3 Mc · límite alcanzado',boost:hud.delta?'+'+hud.delta+' de energía':'Energía completa',pad:'¡Impulso!',block:'¡Impacto! · Frena',turbo:'¡Turbo!'}[hud.effect]
  show({name,kind:hud.effect,id:hud.eventId})
  if(navigator.vibrate&&navigator.userActivation?.hasBeenActive)navigator.vibrate(hud.effect==='block'?[35,30,45]:18)
  const timer=setTimeout(()=>show(null),950)
  return ()=>clearTimeout(timer)
 },[hud.eventId])
 function audio(){
  if(engine.current){engine.current.stop();engine.current=null}
  else engine.current=motor()
  volume(!!engine.current)
 }
 const track=tracks[race.track]
 const control=(b,on)=>{
  const value=on?ctrl.current|b:ctrl.current&~b
  if(value!==ctrl.current){ctrl.current=value;send({type:'input',value})}
 }
 useEffect(()=>{
  const keys={ArrowLeft:1,KeyA:1,ArrowRight:2,KeyD:2,Space:4,ArrowDown:8,KeyS:8}
  function change(e){if(e.target.tagName==='INPUT'||!keys[e.code])return;e.preventDefault();control(keys[e.code],e.type==='keydown')}
  const reset=()=>{ctrl.current=0;send({type:'input',value:0})}
  window.addEventListener('keydown',change);window.addEventListener('keyup',change);window.addEventListener('blur',reset)
  return ()=>{window.removeEventListener('keydown',change);window.removeEventListener('keyup',change);window.removeEventListener('blur',reset)}
 },[send])
 useEffect(()=>{
  const players=race.players.map(x=>({...x})),me=players.find(x=>x.id===player.id)
  const view=renderer(screen.current,makeTrack(race.track),players)
  let id,last=0,frame=-1
  const buffer=timeline(players,live?115:65)
  function draw(t){
   const data=packet.current
   if(data&&data.frame!==frame){
    frame=data.frame;buffer.packet(data,t)
   }
   const delay=(race.start-performance.now())/1000
   const time=buffer.read(t)
   view.road(me,players,t/1000,delay)
   if(t-last>65){
    last=t;set({place:rank(players).indexOf(me)+1,energy:Math.floor(me.energy),coins:me.coins,v:Math.floor(me.v*3.6),delay,progress:clamp(me.d/track.length,0,1),time,hit:me.hit,boost:me.boost,eventId:me.eventId,effect:me.effect,delta:me.delta})
   }
   id=requestAnimationFrame(draw)
  }
  id=requestAnimationFrame(draw)
  return ()=>{cancelAnimationFrame(id);view.dispose()}
 },[race,player.id])
 const touch=b=>({onPointerDown:e=>{e.currentTarget.setPointerCapture(e.pointerId);control(b,true)},onPointerUp:()=>control(b,false),onPointerCancel:()=>control(b,false),onLostPointerCapture:()=>control(b,false)})
 return <div className="mk-road">
  <canvas ref={screen} aria-label="Carrera en curso"/>
  <div className="mk-hud">
   <div className="mk-pos"><div className="mk-driver"><Art avatar={player.avatar}/></div><b>{hud.place}º</b><span>/ 20</span></div>
   <div className="mk-meter"><span><em>{track.country}</em><strong>{clock(hud.time)}</strong></span><div><i style={{width:hud.progress*100+'%'}}/></div></div>
   <div className="mk-coin">◆ {hud.coins} Mc</div>
   <button onClick={quit} aria-label="Abandonar"><X/></button>
  </div>
  {notice&&<div role="status" className={'mk-pickup mk-'+notice.kind} key={notice.id}>{notice.name}</div>}
  {hud.delay>0&&<div className="mk-count">{hud.delay>3.8?track.country:hud.delay>3?cars[player.car].name:Math.ceil(hud.delay)}</div>}
  {hud.delay<=0&&hud.time<.75&&<div className="mk-count">¡YA!</div>}
  <div className="mk-speed"><button onClick={audio} aria-label={sound?"Silenciar":"Activar sonido"}>{sound?<Volume2/>:<VolumeX/>}</button><span>{hud.v} km/h</span>{hud.hit>0?'¡Impacto!':hud.boost>0?'¡Turbo!':''}</div>
  {live&&<div className="mk-talk"><button onClick={()=>toggle(!chat)} aria-label="Chat">{chat?<X/>:<MessageCircle/>}</button>{chat?<Chat send={send} messages={messages}/>:messages.slice(-1).map((m,i)=><span key={i}>{m.name}: {m.text}</span>)}</div>}
  <div className="mk-controls">
   <button {...touch(1)} aria-label="Izquierda"><ChevronLeft/></button>
   <button {...touch(2)} aria-label="Derecha"><ChevronRight/></button>
   <button {...touch(8)} aria-label="Frenar">Freno</button>
   <button className="mk-turbo" {...touch(4)} aria-label="Turbo"><Zap/> {hud.energy>=28?'Turbo':hud.energy+'%'}<i style={{width:hud.energy+'%'}}/></button>
  </div>
 </div>
}
function Lobby({state,scope,choose,join,create,close}){
 const peers=state.online.filter(p=>p.id!==state.me.id&&(scope==='grade'||state.me.group===p.group))
 const rooms=state.rooms.filter(r=>scope==='grade'||r.scope==='group')
 return <div className="mk-panel">
  <div className="mk-row"><h2>Jugar en grupo</h2><button aria-label="Cerrar" onClick={close}><X/></button></div>
  <div className="mk-tabs"><button aria-pressed={scope==='group'} onClick={()=>choose('group')}>Mi salón</button><button aria-pressed={scope==='grade'} onClick={()=>choose('grade')}>Mi grado</button></div>
  <h3>En línea · {peers.length}</h3>
  <div className="mk-people">{peers.map(p=><span key={p.id}><Art avatar={p.avatar}/>{p.name} · {p.group}</span>)}</div>
  {!peers.length&&<p>Cuando tus compañeros entren a MathyKart, aparecerán aquí.</p>}
  {rooms.length>0&&<h3>Salas para unirse</h3>}
  {rooms.map(r=><button className="mk-choice" key={r.id} onClick={()=>join(r.id)}><span><small>{r.host} · {r.count}/20</small><strong>{tracks[r.track].country} · {tracks[r.track].name}</strong></span><ArrowRight/></button>)}
  <button className="mk-go" onClick={create}>Crear sala · {tracks[state.track].country}<Users/></button>
 </div>
}
export default function MathyKart({student,onBack,config,preview=false}){
 const portraits=useAvatars([student.id])
 const [loaded,loadedArt]=useState(false)
 useEffect(()=>{let active=true;ready.then(()=>{if(active)loadedArt(true)});return ()=>{active=false}},[])
 const [grade,setGrade]=useState(Number(String(student.grupo).trim()[0])||1)
 const [state,update]=useState({me:null,online:[],rooms:[],room:null,used:0,track:0,car:0,view:'home',scope:'group',messages:[]})
 const socket=useRef(null),frame=useRef(null),[mode,setMode]=useState('local')
 const login=useRef(null),auth=useRef(null)
 const [err,error]=useState(''),[load,refresh]=useState(0)
 const active=Number(config?.periodo_actual||0)
 const localRoom=preview&&location.hostname==='127.0.0.1'&&location.protocol==='http:'
 const available=localRoom||/^wss:\/\/[^/]+\/kart$/.test(url)&&!!period&&active===period&&!preview
 const patch=data=>update(s=>({...s,...data}))
 const send=React.useCallback(a=>{error('');socket.current?.send(a)},[])
 useEffect(()=>{
  let cancelled=false
  const receive=m=>{
   if(cancelled)return
   if(m.type==='connected')patch({recovering:false})
   if(m.type==='reconnecting')patch({recovering:true})
   if(m.type==='frame'){frame.current=m;return}
   if(m.type==='error'){error(m.message);return}
   if(m.type==='lost'){error(e=>e||'Se cerró la conexión. Vuelve a entrar para revisar tu avance.');patch({view:'lost',recovering:false});return}
   if(m.type==='status')patch({me:m.me,used:m.used,live:m.live,grade:m.grade,view:m.live?'lobby':'home'})
   if(m.type==='lobby')patch({online:m.online,rooms:m.rooms,room:m.room})
   if(m.type==='gate')patch({view:'gate',q:m.q,tip:'',track:m.track})
   if(m.type==='retry')patch({tip:'Revisa tu respuesta. '+m.tip})
   if(m.type==='ready')patch({view:'ready'})
   if(m.type==='start'){frame.current=null;patch({view:'road',race:{...m,start:performance.now()+m.delay},messages:[]})}
   if(m.type==='chat')update(s=>({...s,messages:[...s.messages.slice(-4),m]}))
   if(m.type==='finish')patch({view:m.q?'challenge':'waiting',result:m,q:m.q,tip:''})
   if(m.type==='result')patch({view:'result',result:m})
  }
  async function connect(){
   error('');patch({view:'home',me:null,room:null,recovering:false})
   const avatar=getAvatar(student.id,student.avatar)||{modelo:'H',look:{}}
   if(mode==='local'){socket.current=practice(student,avatar,grade,active||'demo',receive);return}
   try{
    if(localRoom){socket.current=online('ws://'+location.host+'/kart',student,'demo',receive);return}
    const token=login.current||(await supabase?.auth.getSession())?.data?.session?.access_token
    if(!token){patch({view:'login'});return}
    if(!cancelled&&available)socket.current=online(url,student,token,receive)
   }catch(e){if(!cancelled){error(e.message);patch({view:'lost',recovering:false})}}
  }
  connect()
  return ()=>{cancelled=true;socket.current?.close();socket.current=null}
 },[student.id,mode,grade,load,active])
 const {view,car,track,me,used,room,live,scope,result}=state
 const avatar=live?me?.avatar:portraits[student.id]||me?.avatar
 const back=()=>{if(view==='challenge'||view==='waiting'){send({type:'final'});return}if(room)send({type:'leave'});patch({view:'home',tip:''});error('')}
 const create=solo=>send({type:'create',car,track,scope,solo})
 const quit=()=>{if(confirm('¿Abandonar la carrera? Cuenta como un intento.'))refresh(x=>x+1)}
 const close=()=>{if(view==='login'||view==='lost'){setMode('local');return}if(view==='home'&&live){setMode('local');return}if(view==='home')onBack?.();else if(view==='road')quit();else back()}
 const change=(key,value)=>patch({[key]:value})
 async function identify(e){
  e.preventDefault();error('')
  const f=new FormData(e.currentTarget)
  try{
   auth.current??=createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'mk-school-session'}})
   const {data,error:err}=await auth.current.auth.signInWithPassword({email:f.get('email'),password:f.get('password')})
   if(err||!data.session)throw Error()
   login.current=data.session.access_token;refresh(n=>n+1)
  }catch{error('No pudimos iniciar la sesión de alumno. Revisa tu cuenta.')}
 }
 const panel=view==='track'||view==='car'
 if(!loaded)return <main className="mk-shell mk-loading"><p>Preparando la pista…</p></main>
 return <main className="mk-shell">
 {view==='road'?<Road race={state.race} player={me} packet={frame} send={send} live={live} messages={state.messages} quit={quit}/>:<>
 <div className="mk-bg"/>
 <header>
  <button aria-label="Volver" onClick={close}><ArrowLeft/></button>
  <div className="mk-brand">Mathy<span>Kart</span></div>
  <div className="mk-badge"><Flag/>{used} / 50</div>
 </header>
 {view==='home'&&<div className="mk-home">
  <section className="mk-copy">
   <div className="mk-kicker"><i/> MATHY 4 · {grade}º DE SECUNDARIA</div>
   <h1>Mathy<span>Kart</span></h1>
   <p>20 pilotos. Una meta.<br/>Queda entre los 5 primeros y desbloquea el reto final.</p>
   <div className="mk-profile"><Art avatar={avatar}/><span><strong>{student.nombre}</strong><small>{preview&&!localRoom?grade+'A':student.grupo} · {live&&!localRoom?'En línea':'Práctica sin Mc reales'}</small></span>
   {preview&&!localRoom&&<button onClick={()=>setGrade(g=>3-g)}>{grade===1?'Probar 2º':'Probar 1º'}</button>}</div>
  </section>
  <section className="mk-dock">
   <div className="mk-choicebox">
   <button className="mk-choice" onClick={()=>change('view','track')}><div className="mk-thumb"><Art track={track}/></div><span><small>{tracks[track].country} · {pad(track+1)}/50</small><strong>{tracks[track].name}</strong></span><ChevronRight/></button>
   <button className="mk-choice" onClick={()=>change('view','car')}><div className="mk-thumb"><Art car={car} avatar={avatar}/></div><span><small>Mi coche · {pad(car+1)}/15</small><strong>{cars[car].name}</strong></span><ChevronRight/></button>
   </div>
   <div className="mk-actions">
    <button className="mk-go" disabled={!me||used>=50} onClick={()=>create(true)}><Play fill="currentColor"/>{used>=50?'Límite alcanzado':live?'Correr en solitario':'Correr ahora'}</button>
    <button className="mk-party" disabled={!available||used>=50} onClick={()=>live?change('view','lobby'):setMode('live')}><Users/>{live?'Sala de grupo':'Jugar en grupo'}</button>
   </div>
   {preview&&!localRoom?<small>Demo individual · 19 rivales automáticos</small>:!available?<small>{period&&active!==period?'Disponible en el periodo '+period:'Salas sin configurar. Solo práctica.'}</small>:!live?<small>Para competir por Mc, entra al modo en línea.</small>:null}
  </section>
 </div>}
 {view!=='home'&&<div className="mk-center">
  {panel&&<Garage selection={view} set={{car,track,update:change}} close={back} me={{...me,avatar}}/>}
  {view==='login'&&<form className="mk-panel" onSubmit={identify}><h2>Cuenta de alumno</h2><p>Entra con la cuenta vinculada a tu perfil. Solo se usa para las salas y los premios.</p><input type="email" name="email" autoComplete="username" placeholder="Correo escolar" required/><input type="password" name="password" autoComplete="current-password" placeholder="Contraseña" required/><button className="mk-go">Entrar a las salas</button></form>}
  {view==='lobby'&&<Lobby state={state} scope={scope} choose={x=>change('scope',x)} join={id=>send({type:'join',id,car})} create={()=>create(false)} close={back}/>}
  {view==='gate'&&<Prompt q={state.q} send={send} tip={state.tip}/>}
  {view==='ready'&&<div className="mk-panel">
    <h2>{tracks[track].name}</h2>
    <p>{room?.players.length||1} de 20 · El resto serán rivales automáticos.</p>
    {room?.players.map(p=><div key={p.id} className="mk-row"><b>{p.name}</b><span>{room.ready.includes(p.id)?'Listo':'Resolviendo…'}</span></div>)}
    {room?.owner===me?.id?<button className="mk-go" disabled={room.starting||room.ready.length!==room.players.length} onClick={()=>send({type:'start'})}>Empezar carrera <Flag/></button>:<p>Esperando a quien creó la sala…</p>}
    <button onClick={back}>Salir de la sala</button>
  </div>}
  {view==='challenge'&&<div className="mk-panel"><div className="mk-row"><h2>{result.place}º de 20</h2><b>{clock(result.seconds)} · {result.coins} Mc</b></div><Prompt final q={state.q} send={send} tip={state.tip}/></div>}
  {view==='waiting'&&<div className="mk-panel"><h2>Registrando tu carrera…</h2><button onClick={()=>send({type:'final'})}>Reintentar</button></div>}
  {view==='result'&&<div className="mk-panel mk-result">
    <Trophy size={52}/><h2>{result.seconds?result.place+'º de 20':'Tiempo agotado'}</h2>
    <p>{tracks[result.track].country} · {result.seconds?clock(result.seconds):'2:00'}</p>
    <strong>+{result.amount} Mc {live&&!localRoom?'':'de práctica'}</strong>
    <p>{result.coins} en pista · {result.win?'4 por el reto final':result.correct?'Respuesta correcta: '+result.correct:'El reto final se abre al quedar entre los 5 primeros.'}</p>
    <button className="mk-go" onClick={back}>Volver al garaje <ArrowRight/></button>
  </div>}
  {view==='lost'&&<div className="mk-panel"><h2>Conexión de MathyKart</h2><p>{err}</p><button onClick={()=>{login.current=null;patch({view:'login'});error('')}}>Usar otra cuenta</button><button className="mk-go" onClick={()=>{login.current=null;setMode('local')}}>Entrar a práctica</button></div>}
 </div>}
 </>}
 {state.recovering&&<div className="mk-reconnect" role="status"><Radio/> Reconectando a la sala…</div>}
 {err&&view!=='lost'&&<button className="mk-error" onClick={()=>error('')}>{err} <X/></button>}
 </main>
}
