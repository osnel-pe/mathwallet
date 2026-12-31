import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  Award,
  Coins,
  LogOut,
  Medal,
  Trophy
} from 'lucide-react'
import StarJourney from './StarJourney'
import Avatar from '../atelier/Avatar'
import { useAvatars } from '../atelier/api'
import { obtenerGrado } from '../services/mathwallet'

function nombreCompleto(student) {
  return [
    student.nombre,
    student.apellido_paterno,
    student.apellido_materno
  ]
    .filter(Boolean)
    .join(' ')
}

function ordenarRanking(a, b) {
  const diferencia =
    Number(b.saldo_acumulado || 0) - Number(a.saldo_acumulado || 0)

  if (diferencia !== 0) {
    return diferencia
  }

  const alphabetical = nombreCompleto(a).localeCompare(
    nombreCompleto(b),
    'es',
    {
      sensitivity: 'base'
    }
  )
  return alphabetical || Number(a.id) - Number(b.id)
}

export default function RankingView({
  students,
  student,
  role,
  onBack,
  onLogout
}) {
  const isStudent = role === 'student'

  const [rankingType, setRankingType] =
    useState('salon')

  const [selectedGroup, setSelectedGroup] =
    useState('')

  const [selectedGrade, setSelectedGrade] =
    useState(1)

  const groups = useMemo(() => {
    return [...new Set(
      students
        .map((item) => item.grupo)
        .filter(Boolean)
    )].sort((a, b) =>
      a.localeCompare(b, 'es', {
        numeric: true,
        sensitivity: 'base'
      })
    )
  }, [students])

  useEffect(() => {
    if (!selectedGroup && groups.length) {
      setSelectedGroup(groups[0])
    }
  }, [groups, selectedGroup])

  const activeGroup = isStudent
    ? student?.grupo
    : selectedGroup

  const activeGrade = isStudent
    ? obtenerGrado(student?.grupo)
    : selectedGrade

  const completeRanking = useMemo(() => {
    return students
      .filter((item) => {
        if (rankingType === 'salon') {
          return item.grupo === activeGroup
        }

        return obtenerGrado(item.grupo) === activeGrade
      })
      .sort(ordenarRanking)
  }, [
    students,
    rankingType,
    activeGroup,
    activeGrade
  ])

  const avatars = useAvatars([...completeRanking.slice(0, 10).map(row => row.id), student?.id])
  const topTen = completeRanking.slice(0, 10)
    .map(row => ({...row, avatar: avatars[row.id] || row.avatar}))
  const rankOf = item => completeRanking.findIndex(other => String(other.id) === String(item.id)) + 1
  const podium = topTen.slice(0, 3)
  const remaining = topTen.slice(3)

  const studentPosition = isStudent
    ? (completeRanking.some(item => String(item.id) === String(student?.id)) ? rankOf(student) : 0)
    : 0

  return (
    <main className="app-shell ranking-page">
      {isStudent ? (
        <header className="teacher-topbar">
          <div className="header-logo">
            <img src="/logo.png" alt="MathWallet" />
          </div>

          <h1>MathCoins</h1>

          <button
            type="button"
            className="logout-header-button"
            onClick={onLogout}
            aria-label="Cerrar sesión"
          >
            <LogOut size={21} />
          </button>
        </header>
      ) : (
        <header>
          <button
            type="button"
            className="icon-button"
            onClick={onBack}
            aria-label="Volver"
          >
            <ArrowLeft size={21} />
          </button>

          <h1>Ranking MathCoins</h1>

          <span className="header-trophy">
            <Trophy size={21} />
          </span>
        </header>
      )}

      <div className="page-content">
        {isStudent && (
          <button
            type="button"
            className="ranking-back-button"
            onClick={onBack}
          >
            <ArrowLeft size={18} />
            Volver a mi perfil
          </button>
        )}

        <section className="ranking-controls-card">
          <p className="mw-ranking-note">MathCoins acumulados · empates por nombre completo en orden alfabético.</p>
          <div className="ranking-type-buttons">
            <button
              type="button"
              className={
                rankingType === 'salon'
                  ? 'active'
                  : ''
              }
              onClick={() => setRankingType('salon')}
            >
              {isStudent ? 'Mi salón' : 'Por salón'}
            </button>

            <button
              type="button"
              className={
                rankingType === 'grado'
                  ? 'active'
                  : ''
              }
              onClick={() => setRankingType('grado')}
            >
              {isStudent ? 'Mi año' : 'Por año'}
            </button>
          </div>

          {isStudent ? (
            <div className="student-ranking-scope">
              <span>
                {rankingType === 'salon'
                  ? 'Ranking seleccionado'
                  : 'Año escolar seleccionado'}
              </span>

              <strong>
                {rankingType === 'salon'
                  ? student?.grupo
                  : activeGrade === 1
                    ? 'Primero de secundaria'
                    : 'Segundo de secundaria'}
              </strong>
            </div>
          ) : rankingType === 'salon' ? (
            <label className="ranking-select-field">
              <span>Selecciona el salón</span>

              <select
                value={selectedGroup}
                onChange={(event) =>
                  setSelectedGroup(event.target.value)
                }
              >
                {groups.map((group) => (
                  <option value={group} key={group}>
                    {group}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="ranking-select-field">
              <span>Selecciona el año escolar</span>

              <select
                value={selectedGrade}
                onChange={(event) =>
                  setSelectedGrade(
                    Number(event.target.value)
                  )
                }
              >
                <option value={1}>
                  Primero de secundaria
                </option>

                <option value={2}>
                  Segundo de secundaria
                </option>
              </select>
            </label>
          )}
        </section>

        {podium.length ? (
          <>
            <section className="podium">
              {podium[1] && (
                <PodiumStudent
                  student={podium[1]}
                  position={2} rank={rankOf(podium[1])}
                />
              )}

              {podium[0] && (
                <PodiumStudent
                  student={podium[0]}
                  position={1} rank={rankOf(podium[0])}
                />
              )}

              {podium[2] && (
                <PodiumStudent
                  student={podium[2]}
                  position={3} rank={rankOf(podium[2])}
                />
              )}
            </section>

            {remaining.length > 0 && (
              <section className="ranking-rest-card">
                <div className="ranking-section-title">
                  <Award size={20} />
                  <h2>Top 10</h2>
                </div>

                <div className="ranking-results-list">
                  {remaining.map((item, index) => (
                    <article key={item.id}>
                      <span className="ranking-number">
                        {rankOf(item)}
                      </span>

                      <Avatar className="ranking-avatar at-ranked" student={item}/>

                      <div>
                        <strong>
                          {nombreCompleto(item)}
                        </strong>

                        <small>{item.grupo}</small><StarJourney student={item} compact />
                      </div>

                      <b>
                        {Number(
                          item.saldo_acumulado || 0
                        ).toLocaleString('es-MX')}

                        <small> MC</small>
                      </b>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {isStudent && studentPosition > 0 && (
              <section className="my-ranking-position">
                <span className="at-own-rank">
                  <Avatar className="at-ranked" student={{...student, avatar: avatars[student.id] || student.avatar}}/>
                  <b>{studentPosition}</b>
                </span>

                <div>
                  <small>Tu posición actual</small>

                  <strong>
                    {nombreCompleto(student)}
                  </strong>

                  <span>
                    {rankingType === 'salon'
                      ? student.grupo
                      : `${activeGrade}° de secundaria`}
                  </span>
                </div>

                <b>
                  {Number(
                    student.saldo_acumulado || 0
                  ).toLocaleString('es-MX')}

                  <small> MC</small>
                </b>
              </section>
            )}
          </>
        ) : (
          <div className="ranking-empty">
            No hay alumnos disponibles para este ranking.
          </div>
        )}
      </div>
    </main>
  )
}

function PodiumStudent({
  student,
  position,
  rank
}) {
  return (
    <article
      className={`podium-place podium-${position}`}
    >
      <div className="podium-medal">
        {position === 1
          ? <Trophy size={25} />
          : <Medal size={23} />}
      </div>

      <Avatar className="podium-avatar at-ranked" student={student}/>

      <strong>{nombreCompleto(student)}</strong>
      <small>{student.grupo}</small>
      <StarJourney student={student} compact />

      <b>
        <Coins size={16} />

        {Number(
          student.saldo_acumulado || 0
        ).toLocaleString('es-MX')}
      </b>

      <div className="podium-base">
        {rank}
      </div>
    </article>
  )
}