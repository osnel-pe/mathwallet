import {spawn} from 'node:child_process'
import {WebSocket} from 'ws'
import assert from 'node:assert/strict'
import {league} from '../src/kart/league.js'
import {question,correct} from '../src/kart/questions.js'
import {grid,makeTrack,step,curve,rank,tracks} from '../src/kart/world.js'
import {randomUUID} from 'node:crypto'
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
let now=1,received=[],paid=0
const sim=league({seed:()=>88,uuid:randomUUID,reserve:async()=>{},reward:async(_,p,n,a)=>{paid+=a;return a}},()=>now)
let user=sim.add({id:1,grade:2,group:'2A',name:'Ana',period:3,used:49},m=>received.push(m))
await sim.act(user,{type:'create',car:0,track:0,solo:true})
await sim.act(user,{type:'answer',choice:(user.q.answer+1)%4})
assert.equal(user.used,49)
await sim.act(user,{type:'answer',choice:user.q.answer})
assert.equal(user.used,50);assert.equal(user.race.players.length,20)
for(let t=0;t<2400&&user.race;t++){
 const me=user.race.players[0],b=curve(user.race.track,me.d)*.5-me.x*2
 await sim.act(user,{type:'input',value:(b>.1?2:b<-.1?1:0)|4})
 now+=50;sim.pulse()
}
assert.ok(user.pending.q)
await sim.act(user,{type:'final',choice:user.pending.q.answer,den:user.pending.q.common})
assert.ok(paid>=4&&paid<=7)
await assert.rejects(sim.act(user,{type:'final'}))
await assert.rejects(sim.act(user,{type:'create',car:0,track:0,solo:true}))
console.log('OK · acceso, puesto, premio único y límite 50')
const port=17937
const child=spawn(process.execPath,['server.mjs','--demo'],{cwd:import.meta.dirname,env:{...process.env,PORT:String(port)}})
const timeout=setTimeout(()=>{child.kill();process.exit(2)},14000)
await new Promise(res=>child.stdout.once('data',res))
const client=id=>{
 let queue=[],waits=[]
 const ws=new WebSocket('ws://127.0.0.1:'+port+'/kart',{origin:'http://127.0.0.1:'+port})
 const send=m=>ws.send(JSON.stringify(m))
 ws.on('open',()=>send({type:'login',id}))
 ws.on('message',r=>{let m=JSON.parse(r),i=waits.findIndex(w=>w.f(m));if(i>-1)waits.splice(i,1)[0].resolve(m);else queue.push(m)})
 const get=(type,ok=()=>true)=>new Promise(resolve=>{
  const f=m=>m.type===type&&ok(m),i=queue.findIndex(f)
  if(i>=0)resolve(queue.splice(i,1)[0]);else waits.push({f,resolve})
 })
 return {send,get,ws}
}
try{
 const a=client(1),b=client(2)
 await Promise.all([a.get('status'),b.get('status')])
 a.send({type:'create',car:1,track:14,scope:'group'})
 const room=await b.get('lobby',m=>m.rooms.length===1)
 b.send({type:'join',car:6,id:room.rooms[0].id})
 const gates=await Promise.all([a.get('gate'),b.get('gate')])
 const answer=(cl,q)=>{
  const [x,v,y]=q.title.split(' '),[n,d]=x.split('/').map(Number),[u,z]=y.split('/').map(Number)
  let den=d;while(den%z)den+=d
  const choice=q.choices.findIndex(o=>{const [a,b=1]=o.split('/').map(Number);return a/b===n/d+u/z||Math.abs(a/b-(n/d+u/z))<1e-8})
  cl.send({type:'answer',den,choice})
 }
 answer(a,gates[0].q)
 await a.get('ready')
 a.send({type:'start'});await a.get('error')
 answer(b,gates[1].q);await b.get('ready');a.send({type:'start'})
 const [p,q]=await Promise.all([a.get('start'),b.get('start')])
 assert.deepEqual(p.players,q.players);assert.equal(p.players.length,20)
 a.send({type:'chat',text:'¡Vamos!'});assert.equal((await b.get('chat')).text,'¡Vamos!')
 b.send({type:'chat',text:'🏁'});assert.equal((await a.get('chat',m=>m.text==='🏁')).text,'🏁')
 a.send({type:'input',value:4})
 const [f,g]=await Promise.all([a.get('frame'),b.get('frame')])
 assert.deepEqual(f.players,g.players)
 assert.equal(f.players[0][3],28)
 console.log('OK · dos clientes, preguntas independientes, misma parrilla, chat, emoji, turbo y estado compartido')
 a.ws.close();b.ws.close()
}finally{child.kill();clearTimeout(timeout)}
