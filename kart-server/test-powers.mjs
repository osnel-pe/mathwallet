import assert from 'node:assert/strict'
import {grid,step,makeTrack,tracks} from '../src/kart/world.js'
import {items,kinds,usePower} from '../src/kart/powers.js'
import {motor} from '../src/kart/motor.js'
const road=makeTrack(0)
const drivers=()=>grid(['A','B','C','D'].map((name,i)=>({id:String(i+1),name,car:i})),11,0)
const [a,b,c,d]=drivers()
function give(p,key,id){p.belt[0]=[id,key];p.cooldown=0}
for(const t of tracks){
 const {items:all}=makeTrack(t.id)
 const powers=all.filter(it=>it.kind==='power')
 assert.ok(powers.length>100)
 assert.deepEqual(new Set(powers.slice(0,5).map(it=>it.power)),new Set(kinds))
 assert.ok(powers.every(it=>it.d<t.length-80&&items[it.power]))
}
const [mid]=drivers()
mid.x=0.185;mid.v=35
road.items=[{kind:"power",x:0,d:1,power:"shield"},{kind:"power",x:0.37,d:1,power:"comet"}]
step(road,[mid],0)
assert.equal(mid.belt.filter(Boolean).length,1)
road.items=kinds.map((power,i)=>({d:i+1,x:0,kind:'power',power}))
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
p.v=35;give(p,'magnet',2);p.use=2
road.items=[{kind:'gift',x:-.74,d:1},{kind:'gift',x:.74,d:1}]
step(road,[p],0)
assert.equal(p.coins,2)
give(p,'shield',3);p.use=3
road.items.push({kind:'block',x:0,d:3})
step(road,[p],1)
assert.equal(p.hit,0);assert.equal(p.shield,0)
give(p,'comet',4);p.use=4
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
 createBufferSource(){return {...node(),start(){signals.push('salida')}}}
 createOscillator(){return {...node(),start(){signals.push('tono')}}}
 createBuffer(_,size){const x=new Float32Array(size);return {getChannelData:()=>x}}
 close(){return Promise.resolve()}
}
globalThis.window={AudioContext:FakeContext}
globalThis.fetch=async()=>{throw Error('offline')}
const sound=motor()
for(const delay of [5,3.21,3,2.9,2,1.5,1,.8,.1,0,-.01,-.3])sound.update({race:10,v:0,delay})
assert.deepEqual(signals,['tono','tono','tono','salida'])
sound.update({race:11,v:0,delay:-1})
sound.stop();sound.update({race:12,v:0,delay:2})
assert.equal(signals.length,4)
console.log('OK · 3 señales + una salida, sin duplicar ni depender del MP3')
