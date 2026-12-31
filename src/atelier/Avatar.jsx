import {useEffect,useRef} from 'react'
import {paint} from './retrato'
import {lookOf,modelOf} from './catalogo'
import './atelier.css'

export default function Avatar({student,model,look,zoom,large=false,className=''}) {
  const ref=useRef(null)
  const shape=model||student?.avatar?.modelo||modelOf(student?.sexo)||'H'
  const outfit=lookOf(shape,look||student?.avatar?.look)
  const signature=JSON.stringify(outfit)
  const size=large?800:zoom?192:220
  useEffect(()=>{
    paint(ref.current?.getContext('2d'),shape,JSON.parse(signature),zoom)
  },[shape,signature,zoom,size])
  return <canvas className={'at-portrait '+className} ref={ref} width={size} height={size} aria-hidden="true"/>
}
