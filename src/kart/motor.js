// Motor grabado de MathyKart. Señales originales de salida y objetos
// independientes del MP3: la salida no espera al archivo del motor.
const source='/kart/drive.mp3'
let cache
export function motor(){
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)return null
 const ctx=new Audio(),bus=ctx.createGain(),compressor=ctx.createDynamicsCompressor()
 bus.gain.value=.88;bus.connect(compressor);compressor.connect(ctx.destination)
 const eng=ctx.createBufferSource(),amp=ctx.createGain()
 amp.gain.value=0;eng.connect(amp);amp.connect(bus)
 let sample,dead=false,prev=0,fx=0,race=null,count=4
 const resume=()=>{
  if(!dead&&ctx.state!=='running'&&ctx.state!=='closed')ctx.resume()?.catch(()=>{})
 }
 resume()
 // Motor de reserva local, audible aun si la descarga falla o tarda en decodificarse.
 const backup=ctx.createBufferSource(),backupGain=ctx.createGain()
 const rate=ctx.sampleRate,buffer=ctx.createBuffer(1,rate,rate),wave=buffer.getChannelData(0)
 for(let i=0;i<wave.length;i++){
  const angle=2*Math.PI*i/rate
  wave[i]=.38*Math.sin(angle*81)+.21*Math.sin(angle*162)+.12*Math.sin(angle*243)+.08*Math.sin(angle*324)+.06*Math.sin(angle*407)
 }
 backup.buffer=buffer;backup.loop=true;backupGain.gain.value=0
 backup.connect(backupGain);backupGain.connect(bus);backup.start()
 cache??=fetch(source).then(r=>{if(!r.ok)throw Error('Audio');return r.arrayBuffer()})
 cache.then(b=>ctx.decodeAudioData(b.slice(0))).then(b=>{
  if(dead||b.duration<3.5)return
  sample=b;eng.buffer=b;eng.loop=true;eng.loopStart=.87;eng.loopEnd=3.48;eng.start(0,.87)
 }).catch(()=>{cache=undefined})
 function play(at,len,vol,speed=1){
  if(!sample||dead||at>=sample.duration)return
  const t=ctx.currentTime,g=ctx.createGain(),s=ctx.createBufferSource()
  s.buffer=sample;s.playbackRate.value=speed;s.connect(g);g.connect(bus)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012)
  g.gain.setValueAtTime(vol,t+len/speed*.55);g.gain.linearRampToValueAtTime(0,t+len/speed)
  s.start(t,at,len)
 }
 const shot=ctx.createBuffer(1,Math.ceil(rate*.42),rate)
 const data=shot.getChannelData(0)
 // Transitorio de percusión, cuerpo grave y dos reflexiones cortas.
 let seed=73
 for(let i=0;i<data.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const t=i/rate,n=seed/2147483648-1
  const main=n*(.8*Math.exp(-t*110)+.26*Math.exp(-t*19))
  const thud=.48*Math.sin(2*Math.PI*(76*t+1.9*(1-Math.exp(-t*85))))*Math.exp(-t*23)
  const a=i-Math.round(rate*.084),b=i-Math.round(rate*.153)
  data[i]=Math.max(-.96,Math.min(.96,main+thud+(a>0?.28*data[a]:0)+(b>0?.15*data[b]:0)))
 }
 function burst(vol,speed=1){
  const node=ctx.createBufferSource(),gain=ctx.createGain()
  node.buffer=shot;node.playbackRate.value=speed;gain.gain.value=vol
  node.connect(gain);gain.connect(bus);node.start()
 }
 function signal(from,to,seconds=.14,vol=.25){
  const osc=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime
  osc.type='sine';osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+seconds)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.006)
  g.gain.exponentialRampToValueAtTime(.0001,t+seconds)
  osc.connect(g);g.connect(bus);osc.start(t);osc.stop(t+seconds+.01)
 }
 function update(h){
  if(dead)return
  const t=ctx.currentTime
  if(race!==h.race){race=h.race;prev=fx=0;count=h.delay>0?4:0}
  const speed=.66+h.v*.0031+((h.boost||h.comet)?.12:0)
  const level=h.crossed?0:h.v?.45:.21
  if(sample){
   eng.playbackRate.setTargetAtTime(speed,t,.22)
   amp.gain.setTargetAtTime(level,t,.12)
   backupGain.gain.setTargetAtTime(0,t,.06)
  }else{
   backup.playbackRate.setTargetAtTime(speed,t,.17)
   backupGain.gain.setTargetAtTime(level*.46,t,.09)
  }
  if(ctx.state!=='running')return
  const next=Math.max(0,Math.ceil(h.delay))
  if(next<count&&next<=3){
   if(next===0){if(h.delay>-.85)burst(.92)}
   else signal(660+(3-next)*110,660+(3-next)*110,.19,.38)
   count=next
  }
  if(h.fx&&h.fx[0]!==fx){
   const kind=h.fx[1]
   if(kind==='nova'||kind==='dazed'){burst(.65,.7);signal(450,90,.4)}
   else if(kind==='pulse'||kind==='drained')signal(1100,132,.37,.4)
   else if(kind==='shield'||kind==='blocked')signal(460,1300,.32,.33)
   else if(kind==='comet')signal(160,1040,.46,.31)
   else if(kind==='magnet')signal(780,1500,.24,.32)
   else if(kind==='store'){
    const hz={nova:510,pulse:720,shield:910}[h.fx[2]]||680
    signal(hz,hz*1.5,.18,.29)
   }
   else signal(270,175,.12,.15)
   fx=h.fx[0]
  }
  if(h.eventId&&h.eventId!==prev){
   const args={gift:[6.12,.68,2.2],boost:[8.22,.75,2.6],pad:[4.1,1.68,.74],turbo:[4.18,1.49,.76],block:[7.12,.59,1.2],bump:[7.12,.39,1.3,1.22],push:[4.1,.62,.85,1.23],sea:[7.12,.74,1.3,.71],river:[7.12,.74,1.3,.71],return:[8.22,.65,1.5]}[h.effect]
   if(args)play(...args)
   prev=h.eventId
  }
 }
 return {resume,update,idle:()=>{
  if(dead)return
  amp.gain.setTargetAtTime(0,ctx.currentTime,.04)
  backupGain.gain.setTargetAtTime(0,ctx.currentTime,.04)
 },stop:()=>{if(!dead){dead=true;ctx.close().catch(()=>{})}}}
}
