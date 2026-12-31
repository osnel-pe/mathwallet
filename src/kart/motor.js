// Efectos de carrera generados en el dispositivo. No requiere archivos de sonido.
export function motor(){
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)return null
 const ctx=new Audio(),out=ctx.createGain(),eng=ctx.createOscillator(),filter=ctx.createBiquadFilter()
 eng.type='sawtooth';filter.frequency.value=510;out.gain.value=.034
 eng.connect(filter);filter.connect(out);out.connect(ctx.destination);eng.start();ctx.resume().catch(()=>{})
 let last=-1,coins=0,boost=0,hit=0
 function fx(a,b,length){
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime
  o.type='sine';o.frequency.value=a;o.frequency.exponentialRampToValueAtTime(b,t+length)
  g.gain.value=.12;g.gain.exponentialRampToValueAtTime(.001,t+length)
  o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+length)
 }
 function update(h){
  const t=ctx.currentTime
  eng.frequency.setTargetAtTime(56+h.v*.8+(h.boost?38:0),t,.08)
  filter.frequency.setTargetAtTime(h.boost?1300:420,t,.08)
  const count=Math.ceil(h.delay)
  if(count!==last&&count>=0&&count<=3)fx(count===0?850:480,count===0?1150:455,.15)
  if(h.coins>coins)fx(900,2200,.25)
  if(h.boost&&!boost)fx(190,1250,.52)
  if(h.hit&&!hit)fx(95,23,.4)
  coins=h.coins;last=count;boost=h.boost;hit=h.hit
 }
 return {update,stop:()=>ctx.close()}
}
