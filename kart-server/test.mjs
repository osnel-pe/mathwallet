import {spawn} from 'node:child_process'
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {WebSocket} from 'ws'
import assert from 'node:assert/strict'
import {league,positionPrize} from '../src/kart/league.js'
import {question,correct} from '../src/kart/questions.js'
import {grid,makeTrack,step,curve,rank,tracks,carWidth,carLength} from '../src/kart/world.js'
import {timeline} from '../src/kart/timeline.js'
import {randomUUID} from 'node:crypto'
for(const [kind,delta] of [['gift',1],['boost',38],['block',0],['pad',0]]){
 const tr=makeTrack(0),a=grid([{id:'1',name:'Alex',car:0}],45)[0]
 tr.items=[{d:1,x:0,kind}];a.v=30
 step(tr,[a],0)
 assert.equal(a.eventId,1);assert.equal(a.effect,kind);assert.equal(a.delta,delta)
 if(kind==='gift')assert.equal(a.coins,1)
 if(kind==='boost')assert.ok(a.energy>84)
 if(kind==='block')assert.equal(a.hit,30)
 if(kind==='pad')assert.equal(a.boost,34)
}
// Contacto físico y registro del cruce de meta.
{
 const road=makeTrack(0);road.items=[]
 const pair=()=>grid([{id:'a',car:0,name:'A'},{id:'b',car:1,name:'B'}],1,0)
 const [a,b]=pair()
 Object.assign(a,{v:46,d:0,x:0,control:4})
 Object.assign(b,{v:16,d:4,x:0,control:8})
 step(road,[a,b],0)
 assert.equal(a.effect,'bump');assert.equal(b.effect,'push')
 assert.ok(a.v<40&&b.v>16&&b.d-a.d>=carLength-1e-6)
 for(let i=1;i<40;i++){
  step(road,[a,b],i)
  assert.ok(b.d-a.d>=carLength-1e-6)
 }
 const [u,v]=pair()
 Object.assign(u,{v:35,d:0,x:-.2,control:2})
 Object.assign(v,{v:35,d:0,x:.2,control:1})
 for(let i=0;i<14;i++){
  step(road,[u,v],i)
  assert.ok(v.x-u.x>=carWidth-1e-6||Math.abs(v.d-u.d)>=carLength-1e-6)
 }
 assert.ok(u.eventId&&v.eventId)
 const [cross]=pair();cross.d=road.length-1;cross.v=38
 step(road,[cross],1800)
 assert.equal(cross.d,road.length);assert.ok(cross.finished>90&&cross.finished<90.05)
 console.log('OK · colisión frontal y lateral, impulso, frenado y cruce exacto de meta')
}
const players=grid([{id:'1',name:'Alex',car:0}],1)
players.forEach(p=>p.d=0)
const buffer=timeline(players,115)
let last=0
for(let time=0;time<5000;time+=10){
 if(time%50===0&&time%350!==0){
  const frame=time/50
  buffer.packet({frame,players:players.map(()=>[frame*1.9,0,38,0,0,0,50,0,0,false,0,null,0])},time)
 }
 buffer.read(time)
 assert.ok(players[0].d>=last)
 assert.ok(players.every(p=>p.d===players[0].d))
 last=players[0].d
}
console.log('OK · 4 objetos, misma interpolación para todos y sin retrocesos con cuadros omitidos')
const times=[]
for(const t of tracks){
 const tr=makeTrack(t.id),p=grid([{id:'a',car:0}],75)
 for(let i=0;i<2400;i++){
  const b=curve(tr,p[0].d)*.5-p[0].x*2;p[0].control=(b>.1?2:b<-.1?1:0)|4;step(tr,p,i)
 }
 assert.ok(p[0].finished);times.push(p[0].finished)
}
console.log('Pistas: 50 · segundos: ',Math.min(...times),times.reduce((a,b)=>a+b)/50,Math.max(...times))
for(let g=1;g<=2;g++)for(let i=0;i<10000;i++){
 const q=question(g,i*137,i)
 assert.equal(q.choices.length,4);assert(correct(q,{choice:q.answer,den:q.common}))
}
assert.deepEqual([1,2,3,4,5,6,20,null].map(positionPrize),[10,8,6,4,2,0,0,0])
const unlimited=grid([{id:'x',car:0}],1)[0],testTrack=makeTrack(0)
testTrack.items=Array.from({length:32},(_,i)=>({d:i+1,x:0,kind:'gift'}))
for(let i=0;i<100;i++)step(testTrack,[unlimited],i)
assert.equal(unlimited.coins,32)
let now=1,received=[],paid=0,attempts=0
const sim=league({seed:()=>88,uuid:randomUUID,reserve:async()=>{paid+=20},reward:async(_,p,n,a)=>{
 if(++attempts===1)throw Error('interrupción')
 paid+=a+positionPrize(n);return paid
}},()=>now)
let user=sim.add({id:1,grade:2,group:'2A',name:'Ana',period:3,used:49},m=>received.push(m))
await sim.act(user,{type:'create',car:0,track:0,solo:true,bots:19})
await sim.act(user,{type:'answer',choice:(user.q.answer+1)%4})
assert.equal(user.used,49);assert.equal(paid,0)
await sim.act(user,{type:'answer',choice:user.q.answer})
assert.equal(user.used,50);assert.equal(paid,20);assert.equal(user.race.players.length,20)
user.race.track.items=Array.from({length:12},(_,i)=>({d:i+1,x:0,kind:'gift'}))
for(let t=0;t<2400&&user.race;t++){
 const me=user.race.players[0],b=curve(user.race.track,me.d)*.5-me.x*2
 await sim.act(user,{type:'input',value:(b>.1?2:b<-.1?1:0)|4})
 now+=50;sim.pulse()
}
await new Promise(setImmediate)
const finishAt=received.findIndex(m=>m.type==='finish')
assert.equal(received[finishAt-1].type,'frame')
assert.equal(received[finishAt-1].players[0][0],tracks[0].length)
assert.equal(received[finishAt].total,20)
assert.equal(user.pending.coins,12);assert.equal(user.pending.bonus,positionPrize(user.pending.place))
now+=1100;sim.pulse();await new Promise(setImmediate)
assert.equal(paid,32+user.receipt.bonus)
assert.equal(received.filter(m=>m.type==='gate').length,1)
await sim.act(user,{type:'retryPayment'})
assert.equal(attempts,2);assert.equal(paid,32+user.receipt.bonus)
await assert.rejects(sim.act(user,{type:'create',car:0,track:0,solo:true,bots:19}))
console.log('OK · 20 Mc, 32 monedas sin tope, bonos 10/8/6/4/2, una pregunta, reintento y límite de 50')
let open=false,charges=0
const control=league({seed:()=>44,uuid:randomUUID,access:async()=>({abierto:open}),reserve:async()=>{charges++},reward:async(_,p,n,a)=>20+positionPrize(n)+a})
const pilot=control.add({id:4,name:'Mar',group:'2A',grade:2,period:'2026:1',used:0},()=>{})
const create={type:'create',track:0,car:0,solo:true,bots:19}
await assert.rejects(control.act(pilot,create),/cerrado/)
open=true;await control.act(pilot,create)
open=false;await assert.rejects(control.act(pilot,{type:'answer',choice:pilot.q.answer}),/cerrado/)
assert.equal(charges,0);assert.equal(pilot.used,0)
open=true;await control.act(pilot,{type:'start'})
assert.equal(charges,1);assert.ok(pilot.race)
open=false;control.pulse();assert.ok(pilot.race)
control.remove(pilot);await new Promise(setImmediate);assert.equal(pilot.receipt.amount,20)
console.log('OK · cierre, bloqueo de sala previa, reapertura y liquidación de carrera iniciada')
const port=Number(process.env.TEST_PORT||17937),origin='https://app.example.invalid'
const temp=mkdtempSync(join(tmpdir(),'mk-test-')),shim=join(temp,'mock.mjs')
// Solo para el proceso hijo de pruebas; no se incorpora al servidor de producción.
writeFileSync(shim,`
import crypto from 'node:crypto'
import {syncBuiltinESMExports} from 'node:module'
// Solo en el proceso hijo: fijar el sorteo para probar una recogida real con websockets.
crypto.randomInt=()=>6
syncBuiltinESMExports()
const ledger=new Map()
globalThis.fetch=async(url,opts)=>{
 const json=Response.json
 if(opts.headers.apikey!=='sb_secret_test-only')throw Error('Falta clave de servicio')
 if(!url.endsWith('/auth/v1/user')&&opts.headers.Authorization)throw Error('No enviar la clave privada como JWT')
 if(url.endsWith('/auth/v1/user'))throw Error('No debe pedir sesión escolar')
 const data=JSON.parse(opts.body)
 if(url.endsWith('mw_kart_estado'))return json({abierto:true,revision:1})
 if(url.endsWith('v3_perfil_directo')){
  if(!Number.isSafeInteger(data.p_alumno)||data.p_alumno<1||data.p_alumno===21||Object.keys(data).length!==1)return json({}, {status:403})
  const id=String(data.p_alumno)
  return json({id,name:'Piloto '+id,group:'1A',grade:1,period:'2026:4',periodNumber:4,cycle:'2026',used:ledger.get(id)||0,avatar:{modelo:'H',look:{}}})
 }
 if(url.endsWith('v3_inicio_directo')){
  if(data.p_periodo!==4||(!data.p_solo&&data.p_alumnos.length<3))return json({}, {status:403})
  data.p_alumnos.forEach(x=>ledger.set(String(x),1));return json(true)
 }
 if(url.endsWith('v3_cierre'))return json(20+data.p_monedas+(data.p_puesto>0&&data.p_puesto<=5?12-2*data.p_puesto:0))
 throw Error('Solicitud no prevista')
}
`)
const child=spawn(process.execPath,['--import',shim,'server.mjs'],{cwd:import.meta.dirname,env:{PORT:String(port),MATHYKART_ORIGIN:origin,SUPABASE_URL:'https://test.supabase.co',SUPABASE_SECRET_KEY:'sb_secret_test-only'}})
child.stderr.pipe(process.stderr)
const timeout=setTimeout(()=>{child.kill();rmSync(temp,{recursive:true,force:true});process.exit(2)},32000)
await new Promise(res=>child.stdout.once('data',res))
const client=(id,rules=4,tab)=>{
 let queue=[],waits=[]
 const ws=new WebSocket('ws://127.0.0.1:'+port+'/kart',{origin})
 const send=m=>ws.send(JSON.stringify(m))
 ws.on('open',()=>send({type:'perfil',version:3,roadRules:rules,id,tab}))
 ws.on('message',r=>{let m=JSON.parse(r),i=waits.findIndex(w=>w.f(m));if(i>-1)waits.splice(i,1)[0].resolve(m);else queue.push(m)})
 const get=(type,ok=()=>true)=>new Promise(resolve=>{
  const f=m=>m.type===type&&ok(m),i=queue.findIndex(f)
  if(i>=0)resolve(queue.splice(i,1)[0]);else waits.push({f,resolve})
 })
 return {send,get,ws}
}
try{
 const route='http://127.0.0.1:'+port+'/health'
 const health=await fetch(route,{headers:{origin}})
 assert.equal(health.headers.get('access-control-allow-origin'),origin)
 assert.deepEqual(await health.json(),{service:'MathyKart',roadRules:4})
 const wrong=await fetch(route,{headers:{origin:'https://other.example.invalid'}})
 assert.equal(wrong.status,403)
 assert.match(await (await fetch(route)).text(),/pistas 4/)
 console.log('OK · diagnóstico del origen y versión de pistas')
 const stale=client(1,3)
 assert.match((await stale.get('error')).message,/Actualiza/)
 const refused=client(21),bad=client(-1)
 for(const test of [refused,bad]) assert.equal((await test.get('error')).type,'error')
 console.log('OK · no admite perfiles inexistentes o ID no válido')
 const tab='a'.repeat(32)
 const a=client(1,4,tab),b=client(2)
 await Promise.all([a.get('status'),b.get('status')])
 a.send({type:'create',car:1,track:14,scope:'group',bots:5})
 const room=await b.get('lobby',m=>m.rooms.length===1)
 assert.equal(room.rooms[0].bots,5)
 b.send({type:'join',car:6,id:room.rooms[0].id})
 const gates=await Promise.all([a.get('gate'),b.get('gate')])
 const answer=(cl,q)=>{
  const [x,v,y]=q.title.split(' '),[n,d]=x.split('/').map(Number),[u,z]=y.split('/').map(Number)
  let den=d;while(den%z)den+=d
  const choice=q.choices.findIndex(o=>{const [a,b=1]=o.split('/').map(Number);return a/b===n/d+u/z||Math.abs(a/b-(n/d+u/z))<1e-8})
  cl.send({type:'answer',den,choice})
 }
 const solo=client(99)
 await solo.get('status')
 for(const bots of [0,8,20,9.5,'9']){
  solo.send({type:'create',track:4,car:1,solo:true,bots})
  assert.match((await solo.get('error')).message,/9 y 19/)
 }
 solo.send({type:'create',track:4,car:1,solo:true,bots:9})
 answer(solo,(await solo.get('gate')).q)
 assert.equal((await solo.get('start')).players.length,10)
 solo.ws.close()
 console.log('OK · carrera individual desde el perfil sin credenciales')
 answer(a,gates[0].q)
 await a.get('ready')
 a.send({type:'start'});await a.get('error')
 answer(b,gates[1].q);await b.get('ready');a.send({type:'start'})
 assert.match((await a.get('error')).message,/3 alumnos/)
 const third=client(3);await third.get('status')
 third.send({type:'join',car:3,id:room.rooms[0].id})
 const gate=await third.get('gate')
 third.send({type:'bots',bots:0});assert.match((await third.get('error')).message,/Solo quien/)
 a.send({type:'bots',bots:18});assert.match((await a.get('error')).message,/espacio/)
 a.send({type:'bots',bots:17});await b.get('lobby',m=>m.room?.bots===17)
 const extra=client(54);await extra.get('status')
 extra.send({type:'join',car:4,id:room.rooms[0].id})
 assert.match((await extra.get('error')).message,/no está disponible/);extra.ws.close()
 a.send({type:'bots',bots:5});await b.get('lobby',m=>m.room?.bots===5)
 a.send({type:'start'});assert.match((await a.get('error')).message,/Todos/)
 answer(third,gate.q);await third.get('ready');a.send({type:'start'})
 const fromThird=await third.get('start')
 console.log('OK · mínimo 3 alumnos y todos con respuesta correcta')
 const [p,q]=await Promise.all([a.get('start'),b.get('start')])
 assert.deepEqual(p.players,q.players);assert.equal(p.players.length,8)
 assert.deepEqual(p.track,q.track);assert.deepEqual(fromThird.track,p.track)
 assert.deepEqual(p.players.filter(x=>!x.bot).map(x=>x.name),['Piloto 1','Piloto 2','Piloto 3'])
 assert.ok(p.track.items.some(x=>x.kind==='power'))
 assert.equal(p.players.filter(x=>x.bot&&!x.name).length,5)
 a.send({type:'chat',text:'¡Vamos!'});assert.equal((await b.get('chat')).text,'¡Vamos!')
 b.send({type:'chat',text:'🏁'});assert.equal((await a.get('chat',m=>m.text==='🏁')).text,'🏁')
 a.send({type:'input',value:4});a.send({type:'input',value:0})
 const [f,g]=await Promise.all([a.get('frame',m=>m.players[0][3]>0&&m.players[0][6]<30),b.get('frame',m=>m.players[0][3]>0&&m.players[0][6]<30)])
 assert.deepEqual(f.players,g.players)
 assert.ok(f.players[0][3]>0&&f.players[0][3]<=29);assert.ok(f.players[0][6]<30)
 console.log('OK · tres clientes, preguntas independientes, misma parrilla, chat, emoji, turbo y estado compartido')
 const pickup=await a.get('frame',m=>m.players[0][15]?.some(Boolean))
 const item=pickup.players[0][15].find(Boolean)
 assert.equal(item[1],'pulse')
 const sharedPickup=await b.get('frame',m=>m.frame===pickup.frame)
 assert.deepEqual(sharedPickup.taken,pickup.taken)
 assert.ok(sharedPickup.taken.includes(item[0]))
 assert.equal(sharedPickup.players.flatMap(x=>x[15]).filter(x=>x?.[0]===item[0]).length,1)
 assert.ok((await third.get('frame',m=>m.frame===pickup.frame)).taken.includes(item[0]))
 a.send({type:'use',race:'distinta',id:item[0]})
 b.send({type:'use',race:p.id,id:item[0]})
 const following=await a.get('frame',m=>m.frame>pickup.frame)
 assert.deepEqual(following.players[0][15][0],item)
 a.send({type:'use',race:p.id,id:item[0]})
 const updated=await a.get('frame',m=>m.frame>following.frame&&['miss','pulse','defended'].includes(m.players[0][22]?.[1]))
 const saved=updated.players[0][22][1]==='miss'?item:null;assert.deepEqual(updated.players[0][15][0],saved)
 console.log('OK · cápsula recogida, ID de sala y dueño verificados y uso sincronizado')
 const stranger=client(1,4,'b'.repeat(32))
 assert.equal((await stranger.get('error')).code,'pilot_busy')
 const replaced=a.get('replaced')
 const c=client(1,4,tab),back=await c.get('start')
 await replaced
 await new Promise(r=>setTimeout(r,120))
 assert.equal(a.ws.readyState,3)
 assert.ok((await c.get('frame',m=>m.frame>following.frame)).id===p.id)
 assert.ok(back.track.taken.includes(item[0]));assert.ok(back.resumed);assert.equal(back.id,p.id);assert.equal((await c.get('status')).used,1)
 assert.ok((await c.get('frame')).frame>f.frame);assert.deepEqual(back.players[0].belt[0],saved)
 c.ws.close();b.ws.close();third.ws.close()
 const first=client(92,4,tab)
 await first.get('status')
 const fresh=client(92,4,tab)
 await fresh.get('status');await first.get('replaced')
 fresh.send({type:'create',track:0,car:0,solo:true,bots:9})
 answer(fresh,(await fresh.get('gate')).q)
 await fresh.get('start');fresh.send({type:'exit'})
 await new Promise(resolve=>fresh.ws.once('close',resolve))
 const next=client(92,4,tab)
 assert.equal((await next.get('status')).used,1)
 next.ws.close()
 console.log('OK · reconexión a la misma carrera sin gastar un intento adicional')
 const all=Array.from({length:20},(_,i)=>client(i+101))
 await Promise.all(all.map(v=>v.get('status')))
 all[0].send({type:'create',track:0,car:0,scope:'group',bots:0})
 const room2=await all[1].get('lobby',m=>m.rooms.length===1)
 all.slice(1).forEach((v,i)=>v.send({type:'join',id:room2.rooms[0].id,car:(i+1)%15}))
 const gates2=await Promise.all(all.map(v=>v.get('gate')))
 all.forEach((v,i)=>answer(v,gates2[i].q))
 await Promise.all(all.map(v=>v.get('ready')))
 all[0].send({type:'start'})
 const cars=await Promise.all(all.map(v=>v.get('start')))
 assert.equal(cars[0].players.length,20)
 assert.ok(cars[0].players.every(v=>!v.bot))
 cars.forEach(m=>assert.deepEqual(m.players,cars[0].players))
 const shared=await Promise.all(all.map(v=>v.get('frame',m=>m.frame>=3)))
 shared.forEach(m=>assert.deepEqual(m,shared[0]))
 all.forEach(v=>v.ws.close())
 console.log('OK · 20 clientes WebSocket, 20 pilotos reales y estado idéntico')
}finally{child.kill();clearTimeout(timeout);rmSync(temp,{recursive:true,force:true})}
