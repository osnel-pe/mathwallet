export function online(url,user,token,receive){
 let active=true,socket,delay=450,retry,deadline=0,timeout,started=false,latency=0,control=0
 const transmit=a=>{if(socket?.readyState===1)socket.send(JSON.stringify(a))}
 const heartbeat=setInterval(()=>{
  if(!active||socket?.readyState!==1)return
  transmit({type:'ping',at:performance.now()})
  if(control)transmit({type:'input',value:control})
 },550)
 function connect(){
  if(!active)return
  const ws=new WebSocket(url);socket=ws
  timeout=setTimeout(()=>ws.close(),23000)
  ws.onopen=()=>transmit({type:'login',version:3,id:user.id,token})
  ws.onmessage=e=>{
   if(!active||ws!==socket)return
   const m=JSON.parse(e.data)
   if(m.type==='pong'){
    latency=performance.now()-m.at
    return
   }
   if(m.type==='status'){
    if(m.version!==3){receive({type:'error',message:'El servidor de carreras necesita la versión 3.'});ws.close(1008);return}
    clearTimeout(timeout);started=true;deadline=0;delay=450
    receive({type:'connected'})
   }
   if(m.type==='start')m.delay=Math.max(0,m.delay-Math.min(300,latency/2))
   receive(m)
  }
  ws.onclose=e=>{
   if(!active||ws!==socket)return
   clearTimeout(timeout);control=0
   if(!deadline)deadline=Date.now()+23500
   if(!started||Date.now()>deadline||e.code===1008){receive({type:'lost'});return}
   receive({type:'reconnecting'})
   retry=setTimeout(connect,delay);delay=Math.min(3000,delay*1.7)
  }
 }
 connect()
 return {send:a=>{if(a.type==='input')control=a.value;transmit(a)},close:()=>{
  active=false;clearInterval(heartbeat);clearTimeout(retry);clearTimeout(timeout)
  transmit({type:'exit'});socket?.close()
 }}
}
