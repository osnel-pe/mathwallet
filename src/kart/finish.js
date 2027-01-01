// Elementos de pista de alta resolución, generados solo al montar la carrera.
const paint=(w,h,draw)=>{
 const s=document.createElement('canvas');s.width=w;s.height=h
 const c=s.getContext('2d')
 draw(c);return s
}
function fill(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function grad(c,x,y,a,b,...colors){
 const g=c.createLinearGradient(x,y,a,b)
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
 return g
}
function checks(c,x,y,size,cols,rows){
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)fill(c,x+i*size,y+j*size,size,size,(i+j)%2?'#f8ffff':'#101831')
}
export function gantry(start=false){
 return paint(1536,702,c=>{
  const lit=start?'#64fff3':'#ffdc72',blue='#06132b',ice='#24e7f0'
  const metal=grad(c,0,0,0,240,'#cbe6f6','#546778','#0c203d','#091122','#476678','#e1f6ff')
  for(const x of [65,1351]){
   fill(c,x,184,120,518,grad(c,x,0,x+120,0,'#192338','#526e89','#18273e','#071328','#98a9b9'))
   fill(c,x+12,206,96,465,blue)
   fill(c,x+26,224,7,427,ice);fill(c,x+87,224,7,427,ice)
   fill(c,x+40,252,40,287,grad(c,0,251,0,540,lit,'#fff',lit))
   for(let n=0;n<12;n++)fill(c,x+40,261+24*n,40,4,blue)
   checks(c,x+12,547,24,4,4)
   fill(c,x-10,665,140,37,metal)
  }
  fill(c,0,34,1536,209,metal)
  fill(c,8,42,1520,191,blue)
  fill(c,14,49,1508,7,lit)
  fill(c,14,220,1508,6,ice)
  fill(c,366,61,804,152,grad(c,366,0,1170,0,'#152f52','#071023','#152f52'))
  for(const x of [30,1218])checks(c,x,66,32,9,4)
  for(const side of [-1,1]){
   c.save();c.translate(768,140);c.scale(side,1)
   for(let i=0;i<3;i++){
    c.beginPath();c.moveTo(311+i*26,-40);c.lineTo(328+i*26,-40);c.lineTo(350+i*26,0);c.lineTo(328+i*26,40);c.lineTo(311+i*26,40);c.lineTo(334+i*26,0);c.fillStyle=i===0?lit:ice;c.fill()
   }
   c.restore()
  }
  c.textAlign='center';c.font='italic 1000 '+(start?89:132)+'px Arial,sans-serif'
  c.shadowColor=lit;c.shadowBlur=22;c.fillStyle='#fbffff'
  c.fillText(start?'MATHYKART':'META',768,start?168:184,604);c.shadowBlur=0
  for(let n=0;n<36;n++){
   const x=30+n*42
   fill(c,x,16,23,15,'#10233a');fill(c,x+2,18,19,7,n%2?ice:lit)
  }
 })
}
export function board(n){
 return paint(250,146,c=>{
  fill(c,0,0,250,146,'#09152b');fill(c,0,0,250,7,'#5bf6ff')
  fill(c,0,139,250,7,'#ffdb54');c.textAlign='center'
  c.fillStyle='#faffff';c.font='italic 900 85px Arial';c.fillText(n,113,102)
  c.font='bold 35px Arial';c.fillStyle='#ffda62';c.fillText('m',209,101)
 })
}
export function finishBurst(c,w,h,phase){
 c.save()
 c.globalAlpha=Math.min(1,phase*9)
 const colors=['#fff','#5dffff','#ffdf36','#ff4a97','#ff8b32']
 for(let i=0;i<134;i++){
  const t=i*2.39996,u=(i%17)/17,side=i%2?1:-1
  const x=w*(.5+side*(.47-phase*(.09+u*.52)))+Math.sin(t+phase*6)*w*.02
  const y=h*(.56-phase*(.46+Math.abs(Math.sin(t))*.78)+phase*phase*1.13)+Math.cos(t)*h*.05
  c.save();c.translate(x,y);c.rotate(t+phase*9);fill(c,-2,-5,4,9+Math.cos(t+phase*21)*5,colors[i%5]);c.restore()
 }
 c.restore()
}
