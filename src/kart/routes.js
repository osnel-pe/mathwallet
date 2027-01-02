// Un solo plano para la simulación y el dibujo. Distancias en metros.
export const roadRules=4
export const routeNames={beach:'Playa',city:'Calles',river:'Ribera',bridge:'Puente',hills:'Lomas'}
export function routeFor(t){
 const start={costa:'beach',ciudad:'city',neon:'city',selva:'river',sakura:'river',nieve:'hills',aurora:'hills',sierra:'hills',desierto:'hills',sabana:'hills'}[t.land]
 const ocean=['costa','ciudad','neon','sabana','desierto'].includes(t.land)
 const shore=ocean?'beach':'river',sign=t.id%2?1:-1
 const modes=[start,shore,'bridge','hills','city',shore,'bridge',start,'hills','city']
 const order=[0,1,2,3,4,5,6,7,8,9]
 if(t.id%3===1)order.splice(2,6,3,4,6,7,1,2)
 if(t.id%3===2)order.splice(1,7,4,2,3,5,6,7,1)
 const sections=order.map((n,i)=>{
  const kind=modes[n],side=kind==='bridge'?2:kind==='beach'||kind==='river'?sign*(i<5?1:-1):0
  return {kind,side,from:i*t.length/10,to:(i+1)*t.length/10,sea:kind==='beach'||kind==='bridge'&&ocean}
 })
 return sections
}
export function segment(t,d){
 return t.route[Math.max(0,Math.min(9,Math.floor(d*10/t.length)))]
}
// Entradas y salidas protegidas. La franja amarilla marca la orilla abierta.
export function openEdge(t,d,side){
 const a=segment(t,d)
 return d>68&&d<t.length-205&&d>a.from+22&&d<a.to-24&&(a.side===2||a.side===side)
}
export function climb(t,d){
 if(d<60||d>t.length-210)return 0
 const a=segment(t,d),u=(d-a.from)/(a.to-a.from)
 const waves=a.kind==='hills'?2:a.kind==='bridge'?1:1.5
 const gain=a.kind==='hills'?1:a.kind==='bridge'?.52:.28
 return Math.sin(2*Math.PI*waves*u)*Math.sin(Math.PI*u)**2*gain
}
