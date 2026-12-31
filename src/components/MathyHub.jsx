import { lazy, Suspense, useEffect, useState } from 'react'
import MathyLocks from './MathyLocks'
import '../mathy3/mathy3.css'
import MathyGame from './MathyGame'
import Mathy2Game from './Mathy2Game'
import { accederMathy2 } from '../services/mathy2'
import { MathyHeader } from './Mathy2UI'
import { ArrowRight,LockKeyhole,RefreshCw } from 'lucide-react'
import { useKartStatus } from './KartControl'
import './MathyHub.css'
import '../mathy.css'
import '../mathy2.css'

const MathyKart = lazy(() => import("../kart/MathyKart"))
const Mathy3Game = lazy(() => import('./Mathy3Game'))

export default function MathyHub({ student, onBack, onStudentUpdated, config }) {
  const kart=useKartStatus()
  const [locks, setLocks] = useState([])
  const allClosed = (n) =>
    locks.filter((r) => r.aventura === n && r.bloqueado).length === (n === 1 ? 100 : 50)
  const [view, setView] = useState('menu')
  const [status, setStatus] = useState(null)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (view !== 'menu') return
    kart.reload()
    let cancelled = false
    setLoading(true)
    setError('')
    accederMathy2(student.id)
      .then(({ estado }) => {
        if (!cancelled) setStatus(estado)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [student.id, view, reload, kart.reload])

  if (view === 'kart') return (<Suspense fallback={<p>Cargando MathyKart…</p>}><MathyKart student={student} config={config} onBack={()=>setView('menu')}/></Suspense>)
  if (view === 'three')
    return (
      <Suspense
        fallback={
          <main className="m3-app">
            <div className="m3-map-content" role="status">
              <p>Preparando tu aventura…</p>
            </div>
          </main>
        }
      >
        <Mathy3Game
          key={`three-${student.id}`}
          student={student}
          onBack={() => setView('menu')}
          onStudentUpdated={onStudentUpdated}
        />
      </Suspense>
    )

  if (view === 'one')
    return (
      <MathyGame
        key={`one-${student.id}`}
        student={student}
        onBack={() => setView('menu')}
        onStudentUpdated={onStudentUpdated}
      />
    )
  if (view === 'two')
    return (
      <Mathy2Game
        key={`two-${student.id}`}
        student={student}
        onBack={() => setView('menu')}
        onStudentUpdated={onStudentUpdated}
      />
    )

  const unlocked = status && !status.bloqueado && !error
  const games = [
    {id:'one', title:'Mathy 1', cover:'/mathy/aventura-1.webp',
      info:status?.mathy1_completados!=null?status.mathy1_completados+' de 100 retos':'100 retos',
      progress:status?.mathy1_completados, total:100, closed:allClosed(1),
      label:status?.mathy1_completados===100?'Ver resultados':status?.mathy1_completados?'Continuar':'Jugar'},
    {id:'two', title:'Mathy 2', cover:'/mathy/aventura-2.webp',
      info:unlocked?status.completados+' de 50 niveles · '+status.ganados+' Mc':'50 niveles · 4 Mc por acierto',
      progress:unlocked?status.completados:null,total:50,closed:allClosed(2),
      reason:loading?'Comprobando tu avance…':error?'No se pudo comprobar el acceso.':!unlocked?status?.motivo||'Revisa los requisitos de Mathy 1.':null,
      label:status?.completados===50?'Ver resultados':'Jugar'},
    {id:'three', title:'Super Mathy',cover:'/mathy/aventura-3.webp',
      info:'5 mundos · 50 puertas', closed:allClosed(3),label:'Jugar'},
    {id:'kart', title:'MathyKart',cover:'/kart/cover.webp',info:'50 circuitos · 15 coches',
      closed:kart.value?.abierto===false,reason:kart.error||(!kart.value?'Comprobando disponibilidad…':null),label:'Correr'}
  ]
  return (
    <main className="app-shell mathy-game mathy2 mh-library">
      <MathyHeader onBack={onBack} label="Universo Mathy" backLabel="Perfil" />
      <div className="mh-content">
        <h1>Elige tu juego</h1>
        <div className="mh-grid">
          {games.map(game=>{
            const reason=game.closed?'Cerrado por tu maestro':game.reason
            return <article key={game.id} className={'mh-card mh-'+game.id+(reason?' is-locked':'')}>
              <img alt="" src={game.cover} className="mh-cover" />
              <div className="mh-detail">
                <h2>{game.title}</h2>
                <span className="mh-meta">{game.info}</span>
                {game.progress!=null&&!reason&&<progress max={game.total} value={game.progress} aria-label={'Avance de '+game.title}/>}
                {reason?<div className="mh-reason" role="status"><LockKeyhole aria-hidden="true"/><span>{reason}</span></div>:
                  <button className="mh-action" type="button" aria-label={game.label+' '+game.title} onClick={()=>setView(game.id)}>
                    {game.label}<ArrowRight aria-hidden="true"/>
                  </button>}
              </div>
            </article>
          })}
        </div>
        {(error||kart.error)&&<button type="button" className="mh-retry" onClick={()=>{kart.reload();setReload(n=>n+1)}}><RefreshCw/>Volver a comprobar</button>}
        <MathyLocks onChange={setLocks} />
      </div>
    </main>
  )
}
