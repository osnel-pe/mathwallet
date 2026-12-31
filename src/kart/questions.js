// Todas las soluciones se calculan con enteros. La recta tiene divisiones iguales.
import {random} from './world.js'
const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a)
const fraction=(n,d)=>{const f=gcd(n,d);return d===f?String(n/f):n/f+'/'+d/f}
export function question(grade,seed,round,final=false){
 const r=random(seed),pick=n=>Math.floor(r()*n)
 const k=(round+(final?3:0))%7
 const a=2+pick(6),b=2+pick(5),c=1+pick(5),d=2+pick(6)
 let title,opts,tip,line,shape,common
 if(grade===1){
  const u=1+pick(b-1),v=1+pick(d-1),den=b*d/gcd(b,d)
  if(k<4){
   if(k<2)common=den
   let x=u*den/b,y=v*den/d
   if(k===1&&x<y){[x,y]=[y,x]}
   const f1=k===1&&u*d<v*b?v+'/'+d:u+'/'+b,f2=k===1&&u*d<v*b?u+'/'+b:v+'/'+d
   title=f1+' '+['+','−','×','÷'][k]+' '+f2+' = ?'
   const n=[x+y,x-y,u*v,u*d][k],q=[den,den,b*d,b*v][k]
   opts=[fraction(n,q),fraction(u+v,b+d),fraction(x+y,den),fraction(u*v,b*d),fraction(u*d,b*v),fraction(n+1,q),fraction(n+2,q)]
   tip=k<2?'Usa el mínimo común múltiplo. Escribe fracciones equivalentes y opera los numeradores. Sin método mariposa.':k===2?'Simplifica factores comunes y multiplica numeradores y denominadores.':'Multiplica por el recíproco de la segunda fracción y simplifica.'
  }else if(k===4){
   const mark=1+pick(b*2-1)
   title='¿Qué fracción representa el punto P?'
   line={parts:b,mark}
   opts=[fraction(mark,b),fraction(mark+1,b),fraction(mark,b*2),fraction(mark+2,b),fraction(mark+3,b)]
   tip='Cuenta las divisiones de cada unidad y luego los pasos desde el cero.'
  }else{
   const mixed=(w,f,m)=>w+' '+f+'/'+m
   if(k===5){
    title='Convierte '+mixed(a,u,b)+' a fracción impropia.'
    opts=[fraction(a*b+u,b),fraction(a+u,b),fraction(a*b-u,b),fraction(a*u,b),fraction(a*b+u+1,b),fraction(a*b+u+2,b),fraction(a*b+u+3,b)]
    tip='Multiplica la parte entera por el denominador y suma el numerador.'
   }else{
    title='Escribe '+(a*b+u)+'/'+b+' como número mixto.'
    opts=[mixed(a,u,b),mixed(a+1,u,b),mixed(a-1,u,b),mixed(a,b-u,b),mixed(a+2,u,b)]
    tip='Divide y coloca el residuo sobre el denominador original.'
   }
  }
 }else{
  const type=k%3,area=k%2===0
  const dim=(m,n)=>m+'x + '+n
  const sides=[dim(a,b),dim(c,d)]
  const labels=['rectángulo','cuadrado','triángulo rectángulo']
  if(type===1)sides[1]=sides[0]
  if(type===2){sides[0]='3x';sides[1]='4x'}
  shape={type,sides}
  title='Calcula '+(area?'el área':'el perímetro')+' del '+labels[type]+'.'
  const exp=(l,m,n)=>[l?l+'x²':'',m?m+'x':'',n||''].filter(Boolean).join(' + ')
  const A=type===1?a:c,B=type===1?b:d
  const ar=type===2?'6x²':exp(a*A,a*B+b*A,b*B)
  const pe=type===2?'12x':exp(0,2*(a+A),2*(b+B))
  opts=[area?ar:pe,area?pe:ar,type===2?'7x':exp(0,a+A,b+B),type===2?'12x²':exp(a*A,0,b*B),type===2?'5x':exp(0,4*a,4*b),exp(0,a+A+1,b+B+1)]
  tip=type===2?(area?'Multiplica los catetos y divide entre 2.':'Suma los dos catetos y la hipotenusa de 5x.'):(area?'Multiplica las dos expresiones y reduce términos semejantes.':'Suma todos los lados y agrupa términos semejantes.')
 }
 const correct=opts[0],choices=[...new Set(opts)].slice(0,4)
 for(let i=choices.length-1;i>0;i--){const j=pick(i+1);[choices[i],choices[j]]=[choices[j],choices[i]]}
 return {title,choices,tip,shape,line,common,answer:choices.indexOf(correct)}
}
export function prompt(q){const {answer,common,...shown}=q;return {...shown,needsCommon:!!common}}
export function correct(q,a){
 return a?.choice===q.answer&&(!q.common||String(q.common)===String(a.den).trim())
}
