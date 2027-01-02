import assert from 'node:assert/strict'
import {grid,step,makeTrack,tracks} from '../src/kart/world.js'
import {items,kinds,usePower,powerNotice} from '../src/kart/powers.js'
import {motor} from '../src/kart/motor.js'
const road=makeTrack(0)
const drivers=()=>grid(['A','B','C','D'].map((name,i)=>({id:String(i+1),name,car:i})),11,0)
const [a,b,c,d]=drivers()
function give(p,key,id){p.belt[0]=[id,key];p.cooldown=0}
for(const t of tracks){
 const fixed=makeTrack(t.id,41)
 assert.deepEqual(fixed,makeTrack(t.id,41))
 assert.notDeepEqual(fixed.items,makeTrack(t.id,42).items)
 for(let seed=1;seed<=100;seed++){
  const tr=makeTrack(t.id,seed)
  const powers=tr.items.filter(it=>it.kind==='power')
  assert.ok(powers.length>=10&&powers.length<=18)
  assert.deepEqual(new Set(powers.slice(0,5).map(it=>it.power)),new Set(kinds))
  assert.ok(powers.every((it,i)=>it.d>=125&&it.d<tr.length-145&&items[it.power]&&(!i||it.d-powers[i-1].d>=190&&it.x!==powers[i-1].x)))
  assert.deepEqual(tr.bends,fixed.bends)
  assert.deepEqual(tr.items.filter(it=>it.kind!=='power'),fixed.items.filter(it=>it.kind!=='power'))
 }
}
console.log('OK · 5.000 sorteos, un objeto por zona, sin filas ni cambios en monedas y curvas')
const [winner,follower]=drivers()
const course=makeTrack(0)
course.items=[{kind:'power',d:1,x:0,power:'nova'}]
winner.v=follower.v=35;follower.x=0;follower.d=-4
for(let i=0;i<6;i++)step(course,[follower,winner],i)
assert.deepEqual(winner.belt[0],[1,'nova'])
assert.deepEqual(follower.belt,[null,null,null])
assert.deepEqual(course.taken,[1]);assert.equal(follower.lap,1)
assert.match(powerNotice(winner.fx).hint,/Aturde/)
const [full,next]=drivers()
const shared=makeTrack(0)
shared.items=[{kind:'power',d:1,x:0,power:'shield'},{kind:'power',d:2,x:0,power:'magnet'},{kind:'power',d:3,x:0,power:'comet'}]
full.v=next.v=35;next.x=0;next.d=-4
full.belt=[[25,'nova'],[26,'pulse'],[27,'nova']]
step(shared,[full,next],0)
assert.deepEqual(shared.taken,[]);assert.match(powerNotice(full.fx).hint,/Sigue en la pista/)
step(shared,[full,next],1)
assert.ok(full.magnet&&full.comet)
assert.equal(full.belt.filter(Boolean).length,3)
for(let i=2;i<6;i++)step(shared,[full,next],i)
assert.deepEqual(shared.taken,[2,3,1])
assert.deepEqual(next.belt[0],[1,'shield'])
assert.equal(next.magnet+next.comet,0)
assert.match(powerNotice(full.fx).hint,/Automático/)
const bot=grid([],11,1)[0]
const botRoad=makeTrack(0)
botRoad.items=[{kind:'power',d:1,x:0,power:'shield'}]
bot.v=35
step(botRoad,[bot],0)
assert.equal(bot.belt[0][1],'shield')
step(botRoad,[bot],29)
assert.equal(bot.shield,100)
assert.ok(!bot.name)
console.log('OK · recogida exclusiva, tres huecos, automáticos con inventario lleno y bot sin nombre')
const [mid]=drivers()
mid.x=0.185;mid.v=35
road.items=[{kind:"power",x:0,d:1,power:"shield"},{kind:"power",x:0.37,d:1,power:"comet"}]
step(road,[mid],0)
assert.equal(mid.belt.filter(Boolean).length,1)
road.taken=[]
road.items=['nova','pulse','shield','pulse','nova'].map((power,i)=>({d:i+1,x:0,kind:'power',power}))
a.v=35
for(let j=0;j<5;j++)step(road,[a],j)
assert.deepEqual(a.belt,[[1,'nova'],[2,'pulse'],[3,'shield']])
assert.equal(a.fx[1],'full')
assert.equal(usePower(a,[a],1),false)
assert.equal(a.belt[0][1],'nova')
assert.equal(a.fx[1],'miss')
a.cooldown=0
assert.equal(usePower(a,[a],3),true)
assert.equal(a.shield,100)
assert.equal(usePower(a,[a],3),false)
road.items=[]
for(let j=0;j<100;j++)step(road,[a],j)
assert.equal(a.shield,0)
a.d=0;b.d=28;c.d=35;d.d=46
give(b,'shield',5);assert.ok(usePower(b,[a,b],5))
assert.ok(usePower(a,[a,b,c,d],1))
assert.equal(b.stun,0);assert.equal(b.shield,0);assert.equal(c.stun,0)
assert.equal(b.fx[1],'blocked')
a.cooldown=0
assert.ok(usePower(a,[a,b,c,d],2))
assert.equal(c.slow,40);assert.equal(d.slow,40);assert.equal(b.slow,0)
assert.equal(a.belt.filter(Boolean).length,0)
const [u,v]=drivers()
u.d=40;v.d=96;give(u,'nova',90)
assert.equal(usePower(u,[u,v],90),false)
v.d=72;u.cooldown=0
assert.equal(usePower(u,[u,v],90),true)
assert.equal(v.stun,30)
v.control=2
const x=v.x
for(let j=0;j<29;j++)step(road,[v],j)
assert.equal(v.x,x);assert.equal(v.stun,1)
step(road,[v],29)
assert.equal(v.stun,0);assert.notEqual(v.x,x)
const [p]=drivers()
p.v=35;road.taken=[]
road.items=[{kind:'power',x:0,d:1,power:'magnet'},{kind:'gift',x:-.74,d:1.2},{kind:'gift',x:.74,d:1.2}]
step(road,[p],0)
assert.equal(p.coins,2)
give(p,'shield',3);p.use=3
road.items.push({kind:'block',x:0,d:3})
step(road,[p],1)
assert.equal(p.hit,0);assert.equal(p.shield,0)
road.items.push({kind:'power',x:0,d:4,power:'comet'})
const energy=p.energy
step(road,[p],2)
assert.equal(p.comet,50);assert.ok(p.energy>=energy)
for(let i=0;i<50;i++)step(road,[p],i)
assert.equal(p.comet,0);assert.equal(p.coins,2)
console.log('OK · cinco objetos, inventario, defensa, alcance, duración, daño, monedas y 50 pistas')
// Prueba de la secuencia de audio aun sin descargar el MP3.
const signals=[]
const param=()=>({value:0,setValueAtTime(){},setTargetAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}})
const node=()=>({gain:param(),frequency:param(),playbackRate:param(),connect(){},start(){},stop(){}})
class FakeContext{
 sampleRate=44100;currentTime=0;state='running'
 createGain(){return node()}
 createDynamicsCompressor(){return node()}
 createBufferSource(){return {...node(),start(){signals.push(this.loop?'motor':'salida')}}}
 createOscillator(){return {...node(),start(){signals.push('tono')}}}
 createBuffer(_,size){const x=new Float32Array(size);return {getChannelData:()=>x}}
 close(){return Promise.resolve()}
}
globalThis.window={AudioContext:FakeContext}
globalThis.fetch=async()=>{throw Error('offline')}
const sound=motor()
for(const delay of [5,3.21,3,2.9,2,1.5,1,.8,.1,0,-.01,-.3])sound.update({race:10,v:0,delay})
assert.deepEqual(signals,['motor','tono','tono','tono','salida'])
sound.update({race:11,v:0,delay:-1})
sound.stop();sound.update({race:12,v:0,delay:2})
assert.equal(signals.length,5)
console.log('OK · 3 señales + una salida, sin duplicar ni depender del MP3')
