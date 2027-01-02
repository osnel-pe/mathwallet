// Reloj local y premios simulados. No se usa una cuenta ni Supabase.
import assert from 'node:assert/strict'
import {league,positionPrize} from '../src/kart/league.js'
import {curve} from '../src/kart/world.js'
const user={id:21,name:'Ana',group:'2A',grade:2,period:'2026:4',used:0}
const tab='1'.repeat(32),other='2'.repeat(32)
let now=12345,starts=0,attempts=0,resolvePayment
const ledger=new Map()
const game=league({
 seed:()=>7,uuid:()=>'folio-'+(starts+1),
 reserve:async()=>{starts++},
 reward:async(id,p,place,coins)=>{
  attempts++
  if(!ledger.has(id))ledger.set(id,20+coins+positionPrize(place))
  if(attempts===1)await new Promise(resolve=>{resolvePayment=resolve})
  return ledger.get(id)
 }
},()=>now)
const events=[]
const socket=()=>{const messages=[];events.push(messages);return m=>messages.push(m)}
const start={type:'create',car:0,track:0,solo:true,bots:9}
let current=socket()
const p=game.attach(user,current,tab)
await game.act(p,start)
await game.act(p,{type:'answer',choice:p.q.answer})
assert.ok(p.race)
const id=p.race.id
for(let i=0;i<2400&&p.race;i++){
 const me=p.race.players[0],bend=curve(p.race.track,me.d)*.5-me.x*2
 await game.act(p,{type:'input',value:(bend>.1?2:bend<-.1?1:0)|4})
 now+=50;game.pulse()
}
assert.ok(p.pending)
assert.equal(p.pending.id,id)
assert.equal(p.used,1)
assert.equal(ledger.size,1)
resolvePayment()
await new Promise(setImmediate)
assert.ok(p.receipt)
const after=socket()
assert.equal(game.attach(user,after,tab),p)
assert.equal(events.at(-1).at(-1).type,'result')
assert.equal(events.at(-1).at(-1).id,id)
assert.equal(events.at(-1).at(-1).amount,ledger.get(id))
assert.equal(starts,1);assert.equal(attempts,1)
console.log('OK · recarga después de la meta, mismo comprobante y sin volver a cobrar')
assert.equal(events[0].at(-1).type,'replaced')
await game.act(p,{type:'ackResult',id:'otra-carrera'})
assert.ok(p.receipt)
await game.act(p,{type:'ackResult',id})
assert.equal(p.receipt,null)
game.attach(user,socket(),tab)
assert.equal(events.at(-1).find(x=>x.type==='status').racing,false)
assert.ok(!events.at(-1).some(x=>x.type==='result'))
await game.act(p,start)
const question=p.q
game.attach(user,socket(),tab)
assert.equal(p.q,question);assert.equal(events.at(-1).at(-1).type,'gate')
await game.act(p,{type:'answer',choice:p.q.answer})
assert.equal(starts,2);assert.equal(p.used,2)
const second=p.race
await game.act(p,{type:'input',value:4})
assert.equal(second.players[0].control,4)
assert.throws(()=>game.attach(user,socket(),other),e=>e.code==='pilot_busy')
game.attach(user,socket(),tab)
assert.equal(second.players[0].control,0)
assert.equal(p.race,second)
assert.equal(events.at(-1).find(x=>x.type==='start').resumed,true)
assert.equal(starts,2);assert.equal(p.used,2)
game.detach(p);now+=5500;game.pulse()
game.attach(user,socket(),tab)
assert.equal(p.race,second)
console.log('OK · volver al garaje, no repetir resultado, otra carrera, misma pregunta y control único')
const extra={...user,id:22}
let pay,paidOnce=0
const waiting=league({
 seed:()=>2,uuid:()=>'pending-id',
 reserve:async()=>{},reward:async(id,p,place,coins)=>{
  paidOnce++
  await new Promise(r=>{pay=r})
  return 20+coins+positionPrize(place)
 }
},()=>now)
const q=waiting.attach(extra,socket(),tab)
await waiting.act(q,start)
await waiting.act(q,{type:'answer',choice:q.q.answer})
now+=130000;waiting.pulse()
assert.ok(q.pending)
assert.equal(q.used,1)
assert.equal(paidOnce,1)
waiting.attach(extra,socket(),tab)
assert.equal(events.at(-1).at(-1).type,'finish')
await waiting.act(q,{type:'retryPayment'})
assert.equal(paidOnce,1)
await assert.rejects(waiting.act(q,start),/curso/)
waiting.detach(q)
now+=31000;waiting.pulse()
assert.equal(paidOnce,1)
waiting.attach(extra,socket(),tab)
pay();await new Promise(setImmediate)
assert.equal(events.at(-1).filter(x=>x.type==='result').length,1)
assert.equal(q.used,1)
assert.equal(paidOnce,1)
assert.equal(q.pending,null)
await waiting.act(q,{type:'retryPayment'})
assert.equal(paidOnce,1)
console.log('OK · recuperación durante el abono, sin duplicarlo, sin cobrar una segunda entrada')
