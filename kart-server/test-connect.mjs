// No se contacta a Render ni a Supabase. Se simula el reloj del navegador.
import assert from 'node:assert/strict'
import {online,serverUrl,defaultServer,startupMs} from '../src/kart/connect.js'
import {roadRules} from '../src/kart/routes.js'
import {coursePath} from '../src/kart/course.js'
import {tracks} from '../src/kart/world.js'
import {segment} from '../src/kart/routes.js'
assert.equal(serverUrl(),defaultServer)
assert.equal(serverUrl('https://mathykart-salas.onrender.com/'),defaultServer)
assert.equal(serverUrl('wss://TU-SERVIDOR/kart'),'')
assert.equal(serverUrl('https://example.org/other'),'')
let now=0,counter=0,ws,events,request,session
const timers=new Map()
Date.now=()=>now
globalThis.setTimeout=(fn,ms)=>{timers.set(++counter,{fn,time:now+ms});return counter}
globalThis.clearTimeout=id=>timers.delete(id)
globalThis.setInterval=globalThis.setTimeout
globalThis.clearInterval=globalThis.clearTimeout
function advance(ms){
 const end=now+ms
 while(timers.size){
  const [id,t]=[...timers].sort((a,b)=>a[1].time-b[1].time)[0]
  if(t.time>end)break
  now=t.time;timers.delete(id);t.fn()
 }
 now=end
}
globalThis.WebSocket=class{
 constructor(){ws=this;this.readyState=0}
 open(){this.readyState=1;this.onopen()}
 reply(m){this.onmessage({data:JSON.stringify(m)})}
 send(m){this.last=JSON.parse(m)}
 close(){this.readyState=3;this.onclose({code:1006})}
}
async function launch(status=200,rules=roadRules){
 events=[]
 globalThis.fetch=async(url,opt)=>{
  request={url,opt}
  if(!status)throw Error('sin CORS')
  return {ok:status===200,status,json:async()=>({service:'MathyKart',roadRules:rules})}
 }
 session=online(defaultServer,{id:12},e=>events.push(e))
 await Promise.resolve();await Promise.resolve();await Promise.resolve()
 assert.equal(request.opt.credentials,'omit')
 assert.equal(request.url,'https://mathykart-salas.onrender.com/health')
}
const last=()=>events.at(-1)
await launch()
assert.equal(last().health,'ready')
const initial=ws
advance(55000)
assert.equal(ws,initial)
ws.open()
assert.equal(last().phase,'profile')
const tab=ws.last.tab
assert.match(tab,/^[a-f0-9]{32}$/)
assert.deepEqual(ws.last,{type:'perfil',id:12,version:3,roadRules,tab})
ws.reply({type:'status',me:{id:12},version:3,gridRules:1,roadRules})
assert.equal(last().type,'status')
session.close()
assert.equal(ws.last.type,'exit')
await launch(0)
ws.open()
ws.reply({type:'error',message:'MathyKart está cerrado por el maestro.'})
assert.match(last().message,/cerrado/)
await launch(403)
assert.match(last().message,/MATHYKART_ORIGIN/)
await launch(200,roadRules+1)
assert.match(last().message,/versión/)
await launch()
ws.open()
advance(19000)
assert.match(last().message,/perfil/)
await launch(0)
advance(startupMs)
assert.equal(last().type,'lost')
assert.equal(timers.size,0)
await launch()
ws.close()
session.close()
advance(startupMs)
assert.equal(timers.size,0)
assert.equal(events.some(x=>x.type==='lost'),false)
// Un cierre tardío se recupera. La conexión sustituida no se vuelve a abrir.
await launch()
ws.open()
ws.reply({type:'error',code:'pilot_busy',message:'Este piloto ya tiene MathyKart abierto.'})
assert.equal(last().phase,'releasing')
advance(900)
ws.open()
assert.equal(ws.last.tab,tab)
ws.reply({type:'status',me:{id:12},version:3,gridRules:1,roadRules})
assert.equal(last().type,'status')
ws.reply({type:'replaced'})
assert.equal(last().type,'lost')
assert.match(last().message,/otra pestaña/)
assert.equal(timers.size,0)
await launch()
ws.open()
ws.reply({type:'error',message:'Este piloto ya tiene MathyKart abierto.'})
for(let i=0;i<10&&last().type!=='lost';i++){
 advance(4600)
 if(ws.readyState===0){ws.open();ws.reply({type:'error',code:'pilot_busy'})}
}
assert.equal(last().type,'lost');assert.match(last().message,/otra pestaña/)
assert.equal(timers.size,0)
const pageEvents=new EventTarget()
globalThis.addEventListener=pageEvents.addEventListener.bind(pageEvents)
globalThis.removeEventListener=pageEvents.removeEventListener.bind(pageEvents)
await launch()
ws.open()
ws.reply({type:'status',me:{id:12},version:3,gridRules:1,roadRules})
const closing=ws
pageEvents.dispatchEvent(new Event('pagehide'))
assert.equal(closing.readyState,3)
assert.notEqual(closing.last.type,'exit')
pageEvents.dispatchEvent(Object.assign(new Event('pageshow'),{persisted:true}))
ws.open()
assert.equal(ws.last.tab,tab)
ws.reply({type:'status',me:{id:12},version:3,gridRules:1,roadRules})
session.close()
assert.equal(ws.last.type,'exit')
assert.equal(timers.size,0)
console.log('OK · pestaña estable, reintento acotado, sin bucle al sustituir y restauración sin abandono')
for(const t of tracks){
 const pts=coursePath(t.id)
 assert.equal(pts.length,161)
 assert.ok(pts.every((p,i)=>p.kind===segment(t,i*t.length/160).kind&&p.x>=0&&p.x<=620&&p.y>0&&p.y<520))
}
console.log('OK: arranque lento, cierre, origen, versión, perfil, límite, cancelación y 50 trazados.')
