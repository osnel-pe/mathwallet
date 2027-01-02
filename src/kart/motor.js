// Motor y efectos a partir de una grabación original. Sin oscilador continuo.
const source='/kart/drive.mp3'
let cache
export function motor(){
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)return null
 const ctx=new Audio(),bus=ctx.createGain(),compressor=ctx.createDynamicsCompressor()
 bus.gain.value=.67;bus.connect(compressor);compressor.connect(ctx.destination)
 const eng=ctx.createBufferSource(),amp=ctx.createGain()
 amp.gain.value=0;eng.connect(amp);amp.connect(bus)
 let sample,dead=false,prev=0,last=-1
 ctx.resume().catch(()=>{})
 cache??=fetch(source).then(r=>r.arrayBuffer())
 cache.then(b=>ctx.decodeAudioData(b.slice(0))).then(b=>{
  if(dead)return
  sample=b;eng.buffer=b;eng.loop=true;eng.loopStart=.87;eng.loopEnd=3.48;eng.start(0,.87)
 }).catch(()=>{cache=undefined})
 function play(at,len,vol,speed=1){
  if(!sample||dead)return
  const t=ctx.currentTime,g=ctx.createGain(),s=ctx.createBufferSource()
  s.buffer=sample;s.playbackRate.value=speed;s.connect(g);g.connect(bus)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012)
  g.gain.setValueAtTime(vol,t+len/speed*.55);g.gain.linearRampToValueAtTime(0,t+len/speed)
  s.start(t,at,len)
 }
 function update(h){
  if(!sample||dead)return
  const t=ctx.currentTime
  eng.playbackRate.setTargetAtTime(.66+h.v*.0031+(h.boost?.12:0),t,.22)
  amp.gain.setTargetAtTime(h.v?.46:.17,t,.22)
  const count=Math.ceil(h.delay)
  if(count!==last&&count>=0&&count<=3)play(6.12,.34,3,count===0?1.42:.87)
  last=count
  if(h.eventId&&h.eventId!==prev){
   const args={gift:[6.12,.68,10],boost:[8.22,.75,12],pad:[4.1,1.68,.74],turbo:[4.18,1.49,.76],block:[7.12,.59,2.4],bump:[7.12,.39,2.5,1.22],push:[4.1,.62,.85,1.23],sea:[7.12,.74,1.3,.71],river:[7.12,.74,1.3,.71],return:[8.22,.65,5]}[h.effect]
   if(args)play(...args)
   prev=h.eventId
  }
 }
 return {update,stop:()=>{dead=true;ctx.close().catch(()=>{})}}
}
