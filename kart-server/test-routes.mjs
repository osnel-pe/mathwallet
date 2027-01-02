import assert from 'node:assert/strict'
import {tracks,grid,makeTrack,step,carLength,carWidth} from '../src/kart/world.js'
import {openEdge,segment} from '../src/kart/routes.js'
import {projection} from '../src/kart/projection.js'
import {arrivalPose,signLayout} from '../src/kart/arrival.js'
import {timeline} from '../src/kart/timeline.js'
let count=0,crossings=0,falls=0
for(const track of tracks.map(t=>makeTrack(t.id))){
 const course=track.route
 assert.equal(course.length,10)
 for(const kind of ['city','bridge','hills'])assert.ok(course.some(s=>s.kind===kind))
 for(const part of course.filter(s=>s.side)){
  const at=(part.from+part.to)/2
  for(const k of [-1,1]){
   if(!openEdge(track,at,k))continue
   const [p,q]=grid([{id:'1',car:0},{id:'2',car:1}],42,0)
   Object.assign(p,{x:k*1.06,d:at,v:34,coins:8,control:k===1?2:1})
   Object.assign(q,{x:0,d:at,v:0,control:8})
   const d=p.d
   p.lap=q.lap=track.items.filter(it=>it.d<at).length
   if(track.items[p.lap]?.d<at+1)p.lap++
   step(track,[p,q],1)
   assert.equal(p.effect,part.sea?'sea':'river');assert.equal(p.fall,25)
   for(let i=2;i<=25;i++){step(track,[p],i);assert.equal(p.d,d)}
   q.d=d;step(track,[p,q],26)
   assert.equal(p.effect,'return');assert.equal(p.fall,0);assert.equal(p.coins,8)
   assert.ok(p.v>0&&p.v<22&&Math.abs(p.x)<=.74)
   assert.ok(Math.abs(p.x-q.x)>=carWidth||Math.abs(p.d-q.d)>=carLength)
   falls++
  }
 }
 for(const [w,h] of [[320,568],[393,852],[844,390],[1024,768],[1920,1080]]){
  for(const x of [-1.06,-.7,0,.7,1.06]){
   for(const gap of [track.length,track.length-65,track.length-144,track.length-802,track.length-1184,track.length-2355,212,180,120,85,43,12,3,1,0,-1,-4,-8]){
    for(const low of [true,false]){
     const d=track.length-gap
     const view=projection(track,{d,x},w,h,0,gap<0?.85:0,low)
     const {pieces,project}=view
     assert.ok(pieces[0].y>=h)
     assert.ok(pieces.at(-1).y<h*.5)
     for(let k=1;k<pieces.length;k++){
      const a=pieces[k],b=pieces[k-1]
      assert.ok(a.y<b.y&&a.d>b.d&&a.half>0&&Number.isFinite(a.mid))
     }
     const car=project(d)
     assert.ok(car&&car.y>h*.55&&car.y<h*.95)
     const cx=car.mid+car.half*x
     assert.ok(cx>=-car.half*.2&&cx<=w+car.half*.2)
     if(gap<=180){
      assert.ok(!openEdge(track,d,1)&&!openEdge(track,d,-1))
      const p=project(track.length)
      assert.ok(p&&p.i<pieces.length-1)
      const label=signLayout(p,w,h,gap)
      assert.ok(label.x-label.width/2>=0&&label.x+label.width/2<=w)
      assert.ok(label.y-label.height/2>=.15*h&&label.y+label.height/2<=.54*h)
      crossings++
     }
     count++
    }
   }
  }
 }
 for(const start of [1,4,24,90]){
  let prev=-Infinity
  for(let phase=0;phase<=2.7;phase+=.05){
   const p=arrivalPose(track,{d:track.length-start,x:1.06},phase)
   assert.ok(p.d>=prev&&p.d<=track.length+8)
   prev=p.d
  }
 }
}
console.log('OK · '+count+' proyecciones, '+crossings+' de llegada, '+falls+' caídas con vuelta al asfalto')
const [driver]=grid([{id:'1',car:0}],1,0)
const buffer=timeline([driver],115)
const packet=(frame,d)=>({frame,players:[[d,0,36,0,0,3,50,0,0,false,0,null,0,0,0]]})
for(let n=1;n<=20;n++){
 buffer.packet(packet(n,3300+n*1.8),n*50);buffer.read(n*50)
}
buffer.read(1200)
const before=driver.d
buffer.packet(packet(21,NaN),1220);buffer.read(1250)
assert.equal(driver.d,before)
buffer.packet(packet(97,3480),4900)
for(let t=4900;t<5550;t+=16){
 const last=driver.d;buffer.read(t);assert.ok(driver.d>=last&&driver.d<=3480)
}
assert.equal(driver.d,3480)
console.log('OK · paquetes retrasados, muestra inválida y retorno tras pausa')
