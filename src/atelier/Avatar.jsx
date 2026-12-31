import {useLayoutEffect,useRef} from 'react'
import {paint} from './retrato'
import {lookOf,modelOf} from './catalogo'
import {getAvatar} from './api'
import './atelier.css'

export default function Avatar({student,model,look,zoom,large=false,className=''}) {
  const ref=useRef(null)
  const saved=student?getAvatar(student.id,student.avatar):null
  const shape=model||saved?.modelo||modelOf(student?.sexo)||'H'
  // Si todavía no sabemos qué lleva puesto, no dibujamos una camiseta provisional.
  const ready=!!(look||saved?.look)
  const signature=ready?JSON.stringify(lookOf(shape,look||saved.look)):''
  const size=large?800:zoom?192:220
  useLayoutEffect(()=>{
    if(signature)paint(ref.current?.getContext('2d'),shape,JSON.parse(signature),zoom)
  },[shape,signature,zoom,size])
  return <canvas className={'at-portrait '+className+(ready?'':' at-pending')} ref={ref} width={size} height={size} aria-hidden="true"/>
}
