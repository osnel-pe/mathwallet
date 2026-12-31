import {
  useEffect,
  useRef,
  useState
} from 'react'

import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  ChevronRight,
  Coins,
  Eye,
  EyeOff,
  LogOut,
  Search,
  ShieldCheck,
  Target,
  Trophy
} from 'lucide-react'

import * as XLSX from 'xlsx'

import Grupal from './bonos/Grupal'
import Vestidor from './atelier/Vestidor'
import Avatar from './atelier/Avatar'
import Acceso from './atelier/Acceso'
import {atelier, useAvatars} from './atelier/api'
import Calendario from './bonos/Calendario'
import Juego from './bonos/Juego'
import {api as bonosApi} from './bonos/api'
import MathyControl from './components/MathyControl'
import StarJourney from './components/StarJourney'
import './upgrade.css'
import MathyHub from './components/MathyHub'
import './mathy.css'
import ScannerQR from './components/ScannerQR'
import History from './components/History'
import TeacherDashboard from './components/TeacherDashboard'
import RankingView from './components/RankingView'

import {
  cambiarPeriodoMathWallet,
  cerrarSesion,
  iniciarSesion,
  obtenerAlumno,
  obtenerAlumnos,
  obtenerConfiguracionMathWallet,
  obtenerMetasMathCoins,
  obtenerMovimientos,
  registrarMovimiento
} from './services/mathwallet'

import {
  supabase,
  supabaseConfigured,
  supabaseConfigError
} from './lib/supabase'

const CODIGO_MAESTRO =
  import.meta.env.VITE_CODIGO_MAESTRO ||
  '2026'

const CODIGO_ALUMNO =
  import.meta.env.VITE_CODIGO_ALUMNO ||
  '1234'

function nombreCompleto(alumno = {}) {
  return [
    alumno.nombre,
    alumno.apellido_paterno,
    alumno.apellido_materno
  ]
    .filter(Boolean)
    .join(' ')
}

export default function App() {
  const [screen, setScreen] =
    useState('access')

  const profileRequest = useRef(0)
  const historyRequest = useRef(0)
  const [profileRefreshing, setProfileRefreshing] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState('')
  const [profileOrigin, setProfileOrigin] = useState('teacher-scan')

  const [role, setRole] =
    useState(null)

  const [user, setUser] =
    useState(null)

  const [students, setStudents] =
    useState([])

  const [student, setStudent] =
    useState(null)

  const [movements, setMovements] =
    useState([])

  const [period, setPeriod] =
    useState('dia')

  const [loading, setLoading] =
    useState(false)

  const [notice, setNotice] =
    useState('')

  const [checkingSession, setCheckingSession] =
    useState(true)

  const [confirmLogout, setConfirmLogout] =
    useState(false)

  const [walletConfig, setWalletConfig] =
    useState({
      periodo_actual: 1,
      ciclo_escolar: '2026-2027'
    })

  const [goals, setGoals] =
    useState([])

  useEffect(() => {
    if (!supabase) {
      setCheckingSession(false)
      return
    }

    let mounted = true

    async function recoverAccess() {
      try {
        const { data } =
          await supabase.auth.getSession()

        if (!mounted) return

        if (data.session?.user) {
          const [
            allowedStudents,
            config
          ] = await Promise.all([
            obtenerAlumnos(),
            obtenerConfiguracionMathWallet()
          ])

          if (!mounted) return

          setUser(data.session.user)
          setRole('teacher')
          setStudents(allowedStudents)
          setWalletConfig(config)
          setScreen('teacher-home')

          return
        }

        const savedStudentId =
          localStorage.getItem(
            'mathwallet_student_id'
          )

        if (savedStudentId) {
          try {
            const [
              savedStudent,
              savedMovements,
              allowedStudents
            ] = await Promise.all([
              obtenerAlumno(savedStudentId),
              obtenerMovimientos(
                savedStudentId,
                'dia'
              ),
              obtenerAlumnos()
            ])

            if (!mounted) return

            setStudent(savedStudent)
            setMovements(savedMovements)
            setStudents(allowedStudents)
            setPeriod('dia')
            setRole('student')
            setScreen('student-profile')
          } catch {
            localStorage.removeItem(
              'mathwallet_student_id'
            )
          }
        }
      } catch (error) {
        console.error(
          'No se pudo recuperar la sesión:',
          error
        )
      } finally {
        if (mounted) {
          setCheckingSession(false)
        }
      }
    }

    recoverAccess()

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (
          event === 'SIGNED_IN' &&
          session?.user
        ) {
          setUser(session.user)
          setRole('teacher')
        }
      }
    )

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  function go(nextScreen) {
    if (!['teacher-student', 'student-profile'].includes(nextScreen)) {
      profileRequest.current += 1
      historyRequest.current += 1
      setProfileRefreshing(false)
      setHistoryLoading(false)
      setLoading(false)
    }
    setNotice('')
    setScreen(nextScreen)
  }

  function showNotice(text) {
    setNotice(text)

    window.setTimeout(() => {
      setNotice('')
    }, 3600)
  }

  async function loadStudents() {
    setLoading(true)

    try {
      const [
        allowedStudents,
        config
      ] = await Promise.all([
        obtenerAlumnos(),
        obtenerConfiguracionMathWallet()
      ])

      setStudents(allowedStudents)
      setWalletConfig(config)
    } catch (error) {
      showNotice(
        error.message ||
        'No fue posible cargar los alumnos.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function loadGoals() {
    setLoading(true)

    try {
      const [
        records,
        config
      ] = await Promise.all([
        obtenerMetasMathCoins(),
        obtenerConfiguracionMathWallet()
      ])

      setGoals(records)
      setWalletConfig(config)
    } catch (error) {
      showNotice(
        error.message ||
        'No fue posible cargar las metas.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function openStudent(id, destination = 'student-profile', origin = 'teacher-scan') {
    // La sesión del maestro ya se recuperó al entrar en la aplicación.
    // La base de datos sigue comprobando la autorización al registrar cambios.
    if (destination === 'teacher-student' && !user) {
      setRole('teacher')
      go('teacher-login')
      return false
    }
    const request = ++profileRequest.current
    const history = ++historyRequest.current
    const cached = students.find(item => String(item.id) === String(id))
      || (String(student?.id) === String(id) ? student : null)
    setProfileOrigin(origin)
    setPeriod('dia')
    setMovements([])
    setProfileError('')
    setHistoryError('')
    setProfileRefreshing(true)
    setHistoryLoading(true)
    function displayProfile(foundStudent) {
      setStudent(foundStudent)
      if (destination === 'student-profile') {
        localStorage.setItem('mathwallet_student_id', String(foundStudent.id))
        setRole('student')
      }
      go(destination)
    }
    // No espera la red para abrir un alumno presente en la lista.
    if (cached) displayProfile(cached)
    else setLoading(true)

    // Historial y perfil se consultan en paralelo; una respuesta antigua nunca
    // puede reemplazar al alumno o filtro que el usuario eligió después.
    const historyTask = obtenerMovimientos(id, 'dia').then(records => {
      if (history === historyRequest.current) setMovements(records)
    }).catch(() => {
      if (history === historyRequest.current) setHistoryError('No se pudo actualizar el historial. Selecciona un periodo para reintentar.')
    }).finally(() => {
      if (history === historyRequest.current) setHistoryLoading(false)
    })
    // La promesa gestiona sus errores y puede continuar tras abrir la pantalla.
    void historyTask
    try {
      const latest = await obtenerAlumno(id)
      if (request !== profileRequest.current) return false
      if (!cached) displayProfile(latest)
      else setStudent(latest)
      setStudents(items => items.map(item => String(item.id) === String(latest.id) ? latest : item))
      return true
    } catch (error) {
      if (request !== profileRequest.current) return false
      if (cached) setProfileError('No se pudo confirmar el saldo actualizado. Reintenta antes de registrar movimientos.')
      else showNotice(error.message || 'No encontramos un alumno con ese código.')
      return false
    } finally {
      if (request === profileRequest.current) {
        setProfileRefreshing(false)
        setLoading(false)
      }
    }
  }

  async function changeHistoryPeriod(value) {
    if (!student) return
    const request = ++historyRequest.current
    setPeriod(value)
    setHistoryLoading(true)
    setHistoryError('')
    setMovements([])
    try {
      const records = await obtenerMovimientos(student.id, value)
      if (request === historyRequest.current) setMovements(records)
    } catch (error) {
      if (request === historyRequest.current) setHistoryError(error.message || 'No se pudo cargar el historial.')
    } finally {
      if (request === historyRequest.current) setHistoryLoading(false)
    }
  }

  async function logout() {
    if (role === 'student' && student) {
      await atelier.close(student.id).catch(() => {})
    }
    localStorage.removeItem(
      'mathwallet_student_id'
    )

    await cerrarSesion()

    setUser(null)
    setRole(null)
    setStudent(null)
    setStudents([])
    setMovements([])
    setGoals([])
    setConfirmLogout(false)

    go('access')
  }

  if (checkingSession) {
    return (
      <main className="session-loader">
        <img
          src="/logo.png"
          alt="MathWallet"
        />

        <div className="loader-ring" />

        <p>Abriendo MathWallet…</p>
      </main>
    )
  }

  const protectedTeacherScreen =
    [
      'bono-grupal',
      'calendario-juego',
      'mathy-control',
      'teacher-home',
      'teacher-scan',
      'teacher-student',
      'groups',
      'goals'
    ].includes(screen) ||
    (
      screen === 'ranking' &&
      role === 'teacher'
    )

  if (
    protectedTeacherScreen &&
    (
      role !== 'teacher' ||
      !user
    )
  ) {
    return (
      <TeacherLogin
        onBack={() => {
          setRole(null)
          go('access')
        }}
        onSuccess={(authenticatedUser) => {
          setUser(authenticatedUser)
          setRole('teacher')
          go('teacher-home')
          loadStudents()
        }}
      />
    )
  }

  if (screen === 'access') {
    return (
      <Access
        notice={notice}
        onEnter={(code) => {
          if (code === CODIGO_MAESTRO) {
            setRole('teacher')
            go('teacher-login')
            return
          }

          if (code === CODIGO_ALUMNO) {
            setRole('student')
            go('student-scan')
            return
          }

          showNotice(
            'Código incorrecto. Inténtalo nuevamente.'
          )
        }}
      />
    )
  }

  if (screen === 'teacher-login') {
    return (
      <TeacherLogin
        onBack={() => go('access')}
        onSuccess={(authenticatedUser) => {
          setUser(authenticatedUser)
          setRole('teacher')
          go('teacher-home')
          loadStudents()
        }}
      />
    )
  }

  if (screen === 'student-scan') {
    return (
      <Shell
        title="Acceso de alumno"
        onBack={() => go('access')}
      >
        <ScannerQR
          title="Escanea tu tarjeta"
          allowManual={false}
          onRead={(id) =>
            openStudent(
              id,
              'student-profile'
            )
          }
        />

        {notice && (
          <Toast text={notice} />
        )}
      </Shell>
    )
  }

  if (screen === 'teacher-home') {
    return (
      <>
        <TeacherDashboard
          students={students}
          loading={loading}
          period={
            walletConfig.periodo_actual
          }
          onGrupal={() => go('bono-grupal')}
          onCalendario={() => go('calendario-juego')}
          onMathy={() => go('mathy-control')}
          onGroups={() => go('groups')}
          onScan={() => go('teacher-scan')}
          onRanking={() => go('ranking')}
          onGoals={() => {
            /*
              Primero abre la pantalla.
              Después consulta Supabase.
            */
            go('goals')
            loadGoals()
          }}
          onLogout={() =>
            setConfirmLogout(true)
          }
        />

        {confirmLogout && (
          <ConfirmLogout
            onCancel={() =>
              setConfirmLogout(false)
            }
            onConfirm={logout}
          />
        )}
      </>
    )
  }

  if (screen === 'bono-grupal') return (
    <Shell title="MC grupales" onBack={() => {go('teacher-home');loadStudents()}}>
      <Grupal api={bonosApi} docente={user.id} students={students} onBack={() => {go('teacher-home');loadStudents()}}/>
    </Shell>
  )
  if (screen === 'calendario-juego') return (
    <Shell title="Control del juego" onBack={() => go('teacher-home')}>
      <Calendario api={bonosApi}/>
    </Shell>
  )
  if (screen === 'juego-imagenes' && role === 'student' && student) {
    const volver = () => openStudent(student.id, 'student-profile')
    return <Shell title="Las cinco imágenes" onBack={volver}>
      <Juego api={bonosApi} key={student.id} student={student}/>
    </Shell>
  }

  if (screen === 'mathy-control') return <Shell title="Control de Mathy" onBack={() => go('teacher-home')}><MathyControl /></Shell>

  if (screen === 'teacher-scan') {
    return (
      <Shell
        title="Escáner del maestro"
        onBack={() =>
          go('teacher-home')
        }
      >
        <ScannerQR
          title="Escanear alumno"
          students={students}
          allowManual
          onRead={(id) =>
            openStudent(
              id,
              'teacher-student'
            )
          }
        />

        {notice && (
          <Toast text={notice} />
        )}
      </Shell>
    )
  }

  if (screen === 'groups') {
    return (
      <Groups
        students={students}
        onBack={() =>
          go('teacher-home')
        }
        onOpen={(id) =>
          openStudent(
            id,
            'teacher-student',
            'groups'
          )
        }
      />
    )
  }

  if (screen === 'goals') {
    return (
      <GoalsPanel
        students={students}
        goals={goals}
        config={walletConfig}
        loading={loading}
        notice={notice}
        onBack={() =>
          go('teacher-home')
        }
        onAdvance={async (
          nextPeriod,
          confirmation
        ) => {
          setLoading(true)

          try {
            await cambiarPeriodoMathWallet(
              nextPeriod,
              confirmation
            )

            const [
              updatedStudents,
              updatedGoals,
              updatedConfig
            ] = await Promise.all([
              obtenerAlumnos(),
              obtenerMetasMathCoins(),
              obtenerConfiguracionMathWallet()
            ])

            setStudents(updatedStudents)
            setGoals(updatedGoals)
            setWalletConfig(updatedConfig)

            showNotice(
              nextPeriod === 1 ? 'Nuevo curso iniciado. Historial conservado y saldos en 50 MC.' : `Periodo ${nextPeriod} activado correctamente.`
            )

            return true
          } catch (error) {
            showNotice(
              error.message ||
              'No fue posible cambiar el periodo.'
            )

            return false
          } finally {
            setLoading(false)
          }
        }}
      />
    )
  }

  if (screen === 'ranking') {
    return (
      <>
        <RankingView
          students={students}
          student={student}
          role={role}
          onBack={() =>
            go(
              role === 'teacher'
                ? 'teacher-home'
                : 'student-profile'
            )
          }
          onLogout={() =>
            setConfirmLogout(true)
          }
        />

        {confirmLogout && (
          <ConfirmLogout
            onCancel={() =>
              setConfirmLogout(false)
            }
            onConfirm={logout}
          />
        )}
      </>
    )
  }

  if (screen === 'teacher-student') {
    return (
      <StudentProfile
        student={student}
        movements={movements}
        period={period}
        loading={loading || profileRefreshing || !!profileError}
        historyLoading={historyLoading || loading}
        historyError={historyError}
        profileRefreshing={profileRefreshing}
        profileError={profileError}
        onRefresh={() => openStudent(student.id, 'teacher-student', profileOrigin)}
        teacher
        onBack={() =>
          go(profileOrigin)
        }
        onPeriod={changeHistoryPeriod}
        onMove={async (
          cantidad,
          causa,
          tipo
        ) => {
          const request = profileRequest.current
          const history = ++historyRequest.current
          setHistoryLoading(false)
          setLoading(true)

          try {
            await registrarMovimiento({
              alumnoId: student.id,
              cantidad,
              causa,
              tipo
            })

            const updatedStudent =
              await obtenerAlumno(
                student.id
              )

            if (request === profileRequest.current) setStudent(updatedStudent)

            setStudents(
              (currentStudents) =>
                currentStudents.map(
                  (currentStudent) =>
                    currentStudent.id ===
                    updatedStudent.id
                      ? updatedStudent
                      : currentStudent
                )
            )

            if (request !== profileRequest.current) return

            if (tipo === 'recompensa') {
              showNotice(
                `Se agregaron ${cantidad} MathCoins.`
              )
            } else if (tipo === 'compra') {
              showNotice(
                `Compra registrada: se restaron ${Math.abs(
                  cantidad
                )} MathCoins del saldo disponible.`
              )
            } else {
              showNotice(
                `Falta registrada: se restaron ${Math.abs(
                  cantidad
                )} MathCoins del saldo disponible y acumulado.`
              )
            }

            /*
              Después del movimiento vuelve
              automáticamente al escáner.
            */
            if (profileOrigin === 'teacher-scan') {
              setScreen('teacher-scan')
            } else {
              const records = await obtenerMovimientos(student.id, period)
              if (history === historyRequest.current) setMovements(records)
            }
          } catch (error) {
            if (request !== profileRequest.current) return
            showNotice(
              error.message ||
              'No fue posible registrar el movimiento.'
            )
          } finally {
            if (request === profileRequest.current) setLoading(false)
          }
        }}
        notice={notice}
      />
    )
  }

  if (screen === 'mathy-game' && role === 'student' && student) {
  return (
    <MathyHub
      key={student.id}
      student={student}
      onBack={() => {
        go('student-profile')
        // Recupera el perfil y el historial al regresar, incluso si salió
        // mientras un premio se estaba guardando en el servidor.
        openStudent(student.id, 'student-profile')
      }}
      onStudentUpdated={(updatedStudent) => {
        setStudent(updatedStudent)
        setStudents((current) =>
          current.map((item) =>
            item.id === updatedStudent.id
              ? updatedStudent
              : item
          )
        )
      }}
    />
  )
}

  if (screen === 'vestidor' && role === 'student' && student) {
    return <Vestidor student={student} key={student.id}
      onSave={data => {
        const avatar = { modelo: data.modelo, look: data.look }
        setStudent(prev => ({ ...prev, avatar, saldo: data.saldo }))
        setStudents(list => list.map(row => String(row.id) === String(student.id)
          ? { ...row, avatar, saldo: data.saldo } : row))
      }}
      onBack={() => openStudent(student.id, 'student-profile')}/>
  }

  if (screen === 'student-profile') {
    return (
      <>
        <StudentProfile
          onJuego={() => go('juego-imagenes')}
          onAvatar={() => go('vestidor')}
          onPlay={() => go('mathy-game')}
          student={student}
          movements={movements}
          period={period}
          loading={loading}
          historyLoading={historyLoading || loading}
          historyError={historyError}
          profileRefreshing={profileRefreshing}
          profileError={profileError}
          onRefresh={() => openStudent(student.id, 'student-profile')}
          onPeriod={
            changeHistoryPeriod
          }
          studentHeader
          onLogout={() =>
            setConfirmLogout(true)
          }
          onRanking={() => {
            go('ranking')
            loadStudents()
          }}
          notice={notice}
        />

        {confirmLogout && (
          <ConfirmLogout
            onCancel={() =>
              setConfirmLogout(false)
            }
            onConfirm={logout}
          />
        )}
      </>
    )
  }

  return null
}

function Access({
  onEnter,
  notice
}) {
  const [code, setCode] =
    useState('')

  return (
    <main className="access-page">
      <section className="access-card">
        <div className="brand-mark logo-mark">
          <img
            src="/logo.png"
            alt="Logo de MathWallet"
          />
        </div>

        <span className="eyebrow">
          SISTEMA ESCOLAR
        </span>

        <h1>MathWallet</h1>

        <p>
          Convierte tu esfuerzo en MathCoins.
        </p>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            onEnter(code)
            setCode('')
          }}
        >
          <label htmlFor="access-code">
            Código de acceso
          </label>

          <input
            id="access-code"
            className="access-input"
            type="password"
            inputMode="numeric"
            enterKeyHint="go"
            value={code}
            onChange={(event) =>
              setCode(
                event.target.value.replace(
                  /\D/g,
                  ''
                )
              )
            }
            placeholder="••••"
            autoFocus
          />

          <button
            className="primary large"
            type="submit"
          >
            Continuar
            <ChevronRight size={20} />
          </button>
        </form>

        {!supabaseConfigured && (
          <small className="setup-note">
            {supabaseConfigError ||
              'No fue posible iniciar la conexión con Supabase.'}
          </small>
        )}

        {notice && (
          <Toast text={notice} />
        )}
      </section>
    </main>
  )
}

function TeacherLogin({
  onBack,
  onSuccess
}) {
  const [email, setEmail] =
    useState('')

  const [password, setPassword] =
    useState('')

  const [
    showPassword,
    setShowPassword
  ] = useState(false)

  const [busy, setBusy] =
    useState(false)

  const [error, setError] =
    useState('')

  function translateLoginError(message) {
    const text = String(
      message || ''
    ).toLowerCase()

    if (
      text.includes(
        'invalid login credentials'
      )
    ) {
      return 'El correo o la contraseña son incorrectos.'
    }

    if (
      text.includes(
        'email not confirmed'
      )
    ) {
      return 'Debes confirmar tu correo antes de iniciar sesión.'
    }

    if (
      text.includes(
        'failed to fetch'
      )
    ) {
      return 'No se pudo conectar con el servidor.'
    }

    return 'No fue posible iniciar sesión. Verifica tus datos.'
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (busy) return

    setError('')
    setBusy(true)

    try {
      const authenticatedUser =
        await iniciarSesion(
          email.trim(),
          password
        )

      onSuccess(authenticatedUser)
    } catch (loginError) {
      setError(
        translateLoginError(
          loginError.message
        )
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="access-page">
      <section className="access-card teacher-login-card">
        <button
          type="button"
          className="back-link"
          onClick={onBack}
        >
          <ArrowLeft size={18} />
          Volver
        </button>

        <div className="brand-mark">
          <ShieldCheck size={32} />
        </div>

        <span className="eyebrow">
          ACCESO PROTEGIDO
        </span>

        <h1>Maestro</h1>

        <p>
          Inicia sesión con tu cuenta autorizada.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="teacher-email">
            Correo electrónico
          </label>

          <input
            id="teacher-email"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              setError('')
            }}
            autoComplete="email"
            inputMode="email"
            placeholder="correo@escuela.com"
            required
            autoFocus
          />

          <label htmlFor="teacher-password">
            Contraseña
          </label>

          <div className="password-field">
            <input
              id="teacher-password"
              type={
                showPassword
                  ? 'text'
                  : 'password'
              }
              value={password}
              onChange={(event) => {
                setPassword(
                  event.target.value
                )

                setError('')
              }}
              autoComplete="current-password"
              enterKeyHint="go"
              placeholder="Escribe tu contraseña"
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() =>
                setShowPassword(
                  (current) => !current
                )
              }
              aria-label={
                showPassword
                  ? 'Ocultar contraseña'
                  : 'Mostrar contraseña'
              }
            >
              {showPassword
                ? <EyeOff size={20} />
                : <Eye size={20} />}
            </button>
          </div>

          {error && (
            <div
              className="login-error"
              role="alert"
            >
              <AlertCircle size={20} />

              <div>
                <strong>
                  No pudimos iniciar sesión
                </strong>

                <span>{error}</span>
              </div>
            </div>
          )}

          <button
            className="primary large"
            type="submit"
            disabled={busy}
          >
            {busy
              ? 'Verificando…'
              : 'Entrar'}
          </button>
        </form>
      </section>
    </main>
  )
}

function Groups({
  students,
  onBack,
  onOpen
}) {
  const [query, setQuery] =
    useState('')

  const [group, setGroup] =
    useState('Todos')

  const groups = [
    'Todos',
    ...new Set(
      students.map(
        (item) => item.grupo
      )
    )
  ]

  const visibleStudents =
    students.filter((item) => {
      const matchesGroup =
        group === 'Todos' ||
        item.grupo === group

      const matchesSearch =
        nombreCompleto(item)
          .toLowerCase()
          .includes(
            query
              .trim()
              .toLowerCase()
          )

      return (
        matchesGroup &&
        matchesSearch
      )
    })

  return (
    <Shell
      title="Alumnos"
      onBack={onBack}
    >
      <div className="search-box">
        <Search size={19} />

        <input
          placeholder="Buscar por nombre"
          value={query}
          onChange={(event) =>
            setQuery(event.target.value)
          }
        />
      </div>

      <div className="chips">
        {groups.map((groupName) => (
          <button
            type="button"
            className={
              groupName === group
                ? 'active'
                : ''
            }
            onClick={() =>
              setGroup(groupName)
            }
            key={groupName}
          >
            {groupName}
          </button>
        ))}
      </div>

      <div className="student-list">
        {visibleStudents.map(
          (item) => (
            <button
              type="button"
              key={item.id}
              onClick={() =>
                onOpen(item.id)
              }
            >
              <span className="avatar">
                {item.nombre?.[0]}
                {item.apellido_paterno?.[0]}
              </span>

              <div>
                <strong>
                  {nombreCompleto(item)}
                </strong>
                <StarJourney student={item} compact />

                <small>
                  {item.grupo} · ID {item.id}
                </small>
              </div>

              <b>
                {Number(
                  item.saldo || 0
                ).toLocaleString('es-MX')}{' '}
                MC
              </b>

              <ChevronRight size={18} />
            </button>
          )
        )}
      </div>
    </Shell>
  )
}

function StudentProfile({
  student,
  movements,
  period,
  loading,
  historyLoading = loading,
  historyError,
  profileRefreshing,
  profileError,
  onRefresh,
  teacher,
  studentHeader,
  onBack,
  onPeriod,
  onMove,
  onRanking,
  onLogout,
  onPlay,
  onJuego,
  onAvatar,
  notice
}) {
  const avatars = useAvatars([student?.id])
  if (!student) return null
  const portrait = { ...student, avatar: avatars[student.id] || student.avatar }

  return (
    <Shell
      title={
        teacher
          ? 'Perfil del alumno'
          : 'Mi MathWallet'
      }
      onBack={onBack}
      walletHeader={studentHeader}
      onLogout={onLogout}
    >

      <section className="profile-hero">
        {studentHeader && onAvatar ?
          <button className="at-profile" type="button" aria-label="Editar mi avatar" onClick={onAvatar}>
            <Avatar student={portrait}/>
          </button> :
          <Avatar student={portrait} className="at-profile"/>}

        <div>
          <h2>
            {nombreCompleto(student)}
          </h2>

          <p>
            {student.grupo} · ID {student.id}
          </p>
          {studentHeader && onAvatar && <button className="at-edit" type="button" onClick={onAvatar}>
            Editar avatar <ChevronRight size={15}/>
          </button>}
        </div>
      </section>
      {teacher && <Acceso key={student.id} id={student.id}/>}

      {profileRefreshing && <p className="mw-ranking-note" role="status">Actualizando saldo…</p>}
      {profileError && <div role="alert" className="mw-error"><p>{profileError}</p><button type="button" className="secondary" onClick={onRefresh}>Reintentar actualización</button></div>}
      <StarJourney student={student} />

      <section className="wallet-balance-card">
        <span className="wallet-balance-label">
          SALDO DISPONIBLE
        </span>

        <strong className="wallet-main-balance">
          <Coins />

          {Number(
            student.saldo || 0
          ).toLocaleString('es-MX')}
        </strong>

        <small>
          MathCoins disponibles · Nivel{' '}
          {student.nivel || 1}
        </small>

        <div className="wallet-accumulated-row">
          <div>
            <Target size={19} />

            <span>
              Acumulado del periodo
            </span>
          </div>

          <strong>
            {Number(
              student.saldo_acumulado || 0
            ).toLocaleString('es-MX')}{' '}
            MC
          </strong>
        </div>
      </section>

            {studentHeader && onPlay && (
        <button
          type="button"
          className="main-dashboard-action goals-action"
          onClick={onPlay}
        >
          <span className="dashboard-action-icon" aria-hidden="true">🎮</span>
          <span className="dashboard-action-copy">
            <strong>Jugar con Mathy</strong>
            <small>Tres aventuras · Aprende, avanza y gana MathCoins</small>
          </span>
        </button>
      )}

      {studentHeader && onJuego && (
        <button type="button" className="main-dashboard-action goals-action" onClick={onJuego}>
          <span className="dashboard-action-icon"><Coins size={25}/></span>
          <span className="dashboard-action-copy">
            <strong>Las cinco imágenes</strong>
            <small>Un giro al día</small>
          </span>
        </button>
      )}
      {teacher && (
        <CoinForm
          onMove={onMove}
          disabled={loading}
          busyLabel={profileRefreshing ? 'Actualizando saldo…' : profileError ? 'Actualiza el saldo para continuar' : 'Guardando…'}
        />
      )}

      {!teacher && (
        <button
          type="button"
          className="ranking-link"
          onClick={onRanking}
        >
          <Trophy />

          Ver mi posición en el ranking

          <ChevronRight />
        </button>
      )}

      <section className="history-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">
              ACTIVIDAD
            </span>

            <h2>Historial</h2>
          </div>

          <BarChart3 />
        </div>

        <div className="tabs">
          {[
            ['dia', 'Día'],
            ['semana', 'Semana'],
            ['mes', 'Mes'],
            ['curso', 'Curso']
          ].map(([value, label]) => (
            <button
              type="button"
              className={
                period === value
                  ? 'active'
                  : ''
              }
              onClick={() =>
                onPeriod(value)
              }
              key={value}
            >
              {label}
            </button>
          ))}
        </div>

        {historyError ? <p role="alert" className="mw-error">{historyError}</p> : <History
          items={movements}
          loading={historyLoading}
        />}
      </section>

      {notice && (
        <Toast text={notice} />
      )}
    </Shell>
  )
}

function CoinForm({ onMove, disabled, busyLabel = 'Guardando…' }) {
  const [type, setType] = useState('recompensa')
  const [amount, setAmount] = useState(20)
  const [custom, setCustom] = useState('')
  const [reason, setReason] = useState('Participación en clases')
  const [other, setOther] = useState('')
  const presets = type === 'compra' ? [40, 200, 600, 1200] : type === 'recompensa' ? [20, 40, 50, 75, 100] : [5, 10, 20, 50, 100]
  const reasons = type === 'compra' ? ['Quiz', 'Inciso del examen', 'Cambio de equipo', 'Crear equipo', 'Otro'] : type === 'recompensa' ? ['Participación en clases', 'Trabajo en el salón', 'Sobresaliente (Quiz)', 'Sobresaliente (Examen)', 'Otro'] : ['Otro']
  const value = custom === '' ? amount : Number(custom)
  const cause = reason === 'Otro' ? other.trim() : reason
  const valid = Number.isInteger(value) && value > 0 && value <= 100000 && !!cause
  function changeType(next) {
    setType(next); setAmount(next === 'compra' ? 40 : next === 'recompensa' ? 20 : 5)
    setCustom(''); setOther(''); setReason(next === 'compra' ? 'Quiz' : next === 'recompensa' ? 'Participación en clases' : 'Otro')
  }
  return <section className="coin-form">
    <div className="section-heading compact-heading"><div><span className="eyebrow">MOVIMIENTO</span><h2>Modificar MathCoins</h2></div><Coins /></div>
    <div className="movement-types">{[['recompensa','Recompensa'],['compra','Compra'],['falta','Falta']].map(([key,label]) => <button key={key} type="button" disabled={disabled} className={type === key ? 'active' : ''} onClick={() => changeType(key)}>{label}</button>)}</div>
    <p className="movement-help">{type === 'compra' ? 'Resta solamente del saldo disponible.' : type === 'falta' ? 'Resta del saldo disponible y del acumulado.' : 'Suma al saldo disponible y al acumulado.'}</p>
    <form onSubmit={(event) => { event.preventDefault(); if (valid && !disabled) onMove(type === 'recompensa' ? value : -value, cause, type) }}>
      <fieldset disabled={disabled} className="mw-fields"><legend className="eyebrow">CANTIDAD</legend>
        <div className="amounts">{presets.map(n => <button type="button" key={n} className={custom === '' && amount === n ? 'active' : ''} onClick={() => { setAmount(n); setCustom('') }}>{n}</button>)}</div>
        <label>Otra cantidad<input type="number" min="1" max="100000" step="1" value={custom} placeholder="Escribe una cantidad personalizada" onChange={e => setCustom(e.target.value)} /></label>
        <label>{type === 'compra' ? 'Concepto de compra' : 'Motivo'}<select value={reason} onChange={e => setReason(e.target.value)}>{reasons.map(r => <option key={r}>{r}</option>)}</select></label>
        {reason === 'Otro' && <label>Especifica el motivo<input required maxLength="250" value={other} onChange={e => setOther(e.target.value)} placeholder="¿Por qué se realiza este movimiento?" /></label>}
      </fieldset>
      <button className="primary mw-submit" disabled={disabled || !valid}>{disabled ? busyLabel : `Registrar ${value > 0 ? value.toLocaleString('es-MX') : '—'} MC`}</button>
    </form>
  </section>
}

function GoalsPanel({
  students = [],
  goals,
  config,
  loading,
  onBack,
  onAdvance,
  notice
}) {
  const [query, setQuery] =
    useState('')

  const [group, setGroup] =
    useState('Todos')

  const [
    selectedPeriod,
    setSelectedPeriod
  ] = useState(
    Number(config.periodo_actual || 1)
  )

  const [target, setTarget] =
    useState('Todas')

  const [
    showAdvance,
    setShowAdvance
  ] = useState(false)

  const [
    confirmation,
    setConfirmation
  ] = useState('')

  const groups = [
    ...new Set(
      goals
        .map(
          (item) =>
            item.alumno?.grupo
        )
        .filter(Boolean)
    )
  ].sort((a, b) =>
    a.localeCompare(
      b,
      'es',
      {
        numeric: true,
        sensitivity: 'base'
      }
    )
  )

  const visibleGoals =
    goals.filter((item) => {
      const completeName =
        nombreCompleto(
          item.alumno || {}
        ).toLowerCase()

      const matchesPeriod =
        Number(item.periodo) ===
        Number(selectedPeriod)

      const matchesGroup =
        group === 'Todos' ||
        item.alumno?.grupo === group

      const matchesTarget =
        target === 'Todas' ||
        Number(item.meta) ===
        Number(target)

      const matchesSearch =
        completeName.includes(
          query
            .trim()
            .toLowerCase()
        )

      return (
        matchesPeriod &&
        matchesGroup &&
        matchesTarget &&
        matchesSearch
      )
    })

  const groupsToShow =
    group === 'Todos'
      ? groups
      : [group]

  const groupedGoals =
    groupsToShow
      .map((groupName) => [
        groupName,
        visibleGoals.filter(
          (item) =>
            item.alumno?.grupo ===
            groupName
        )
      ])
      .filter(
        ([, records]) =>
          records.length > 0
      )

  const esPeriodoActivo =
  Number(selectedPeriod) ===
  Number(config.periodo_actual)

const exportableGoals = students.map((alumno) => ({
  alumno,
  alumno_id: alumno.id,
  acumulado_alcanzado: alumno.saldo_acumulado
}))

function descargarExcelPeriodo() {
    if (loading || exportableGoals.length === 0) return

  if (!esPeriodoActivo) {
    window.alert(
      'Esta descarga utiliza el acumulado del período activo. Selecciona ese período para descargar.'
    )
    return
  }

  try {
    const comparador = new Intl.Collator('es', {
      sensitivity: 'base',
      numeric: true
    })

    const registrosPorGrupo = new Map()

    for (const registro of exportableGoals) {
      const nombreGrupo =
        String(registro.alumno.grupo || '').trim() ||
        'Sin grupo'

      if (!registrosPorGrupo.has(nombreGrupo)) {
        registrosPorGrupo.set(nombreGrupo, [])
      }

      registrosPorGrupo.get(nombreGrupo).push(registro)
    }

    const libro = XLSX.utils.book_new()
    const nombresHojas = new Set()

    const gruposOrdenados = [
      ...registrosPorGrupo.keys()
    ].sort(comparador.compare)

    for (const nombreGrupo of gruposOrdenados) {
      const registros = [
        ...registrosPorGrupo.get(nombreGrupo)
      ].sort((a, b) => {
        for (const campo of [
          'apellido_paterno',
          'apellido_materno',
          'nombre'
        ]) {
          const resultado = comparador.compare(
            String(a.alumno[campo] || '').trim(),
            String(b.alumno[campo] || '').trim()
          )

          if (resultado !== 0) return resultado
        }

        return comparador.compare(
          String(a.alumno_id),
          String(b.alumno_id)
        )
      })

      const filas = [
        ['Nombre completo', 'MathCoins alcanzados'],
        ...registros.map((registro) => {
          const alumno = registro.alumno
          const cantidad = Number(
            registro.acumulado_alcanzado
          )

          if (
            registro.acumulado_alcanzado == null ||
            !Number.isFinite(cantidad)
          ) {
            throw new Error(
              'Hay un registro sin una cantidad válida de MathCoins.'
            )
          }

          return [
            [
              alumno.apellido_paterno,
              alumno.apellido_materno,
              alumno.nombre
            ]
              .filter(Boolean)
              .map((parte) => String(parte).trim())
              .filter(Boolean)
              .join(' '),
            cantidad
          ]
        })
      ]

      const hoja = XLSX.utils.aoa_to_sheet(filas)

      hoja['!cols'] = [
        { wch: 55 },
        { wch: 24 }
      ]

      hoja['!autofilter'] = {
        ref: hoja['!ref']
      }

      // Excel limita los nombres de hoja a 31 caracteres.
      const base =
        nombreGrupo
          .replace(/[\\/?*[\]:]/g, '-')
          .replace(/^'+|'+$/g, '')
          .slice(0, 31) || 'Grupo'

      let nombreHoja = base
      let numero = 2

      while (
        nombresHojas.has(nombreHoja.toLowerCase())
      ) {
        const sufijo = ` (${numero++})`
        nombreHoja =
          base.slice(0, 31 - sufijo.length) + sufijo
      }

      nombresHojas.add(nombreHoja.toLowerCase())

      XLSX.utils.book_append_sheet(
        libro,
        hoja,
        nombreHoja
      )
    }

    const ciclo = String(config.ciclo_escolar)
      .replace(/[^a-zA-Z0-9_-]/g, '-')

    const fecha = new Intl.DateTimeFormat(
      'en-CA',
      {
        timeZone: 'America/Hermosillo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }
    ).format(new Date())

    XLSX.writeFile(
      libro,
      `MathWallet_Metas_${ciclo}_Periodo-${selectedPeriod}_${fecha}.xlsx`,
      { compression: true }
    )
  } catch (error) {
    window.alert(
      `No se pudo descargar el Excel: ${error.message}`
    )
  }
}

  const nextPeriod =
    Number(
      config.periodo_actual || 1
    ) % 6 + 1

  const requiredPhrase =
    nextPeriod === 1 ? 'CAMBIAR DE CURSO' : `CAMBIAR AL PERIODO ${nextPeriod}`

  return (
    <Shell
      title="Metas por periodo"
      onBack={onBack}
    >
      <section className="goals-summary">
        <div>
          <span>Periodo activo</span>

          <strong>
            {config.periodo_actual}
          </strong>
        </div>

        <div>
          <span>Meta actual</span>

          <strong>
            {Number(
              config.periodo_actual
            ) % 2 === 1
              ? '500'
              : '1,000'}{' '}
            MC
          </strong>
        </div>

        <div>
          <span>Ciclo</span>

          <strong>
            {config.ciclo_escolar}
          </strong>
        </div>
      </section>

      <section className="goals-tools">
        <div className="search-box">
          <Search size={19} />

          <input
            value={query}
            onChange={(event) =>
              setQuery(
                event.target.value
              )
            }
            placeholder="Buscar alumno"
          />
        </div>

        <div className="goal-selects">
          <select
            value={selectedPeriod}
            onChange={(event) =>
              setSelectedPeriod(
                Number(
                  event.target.value
                )
              )
            }
          >
            {[1, 2, 3, 4, 5, 6].map(
              (value) => (
                <option
                  value={value}
                  key={value}
                >
                  Periodo {value}
                </option>
              )
            )}
          </select>

          <select
            value={group}
            onChange={(event) =>
              setGroup(
                event.target.value
              )
            }
          >
            <option value="Todos">
              Todos los salones
            </option>

            {groups.map(
              (groupName) => (
                <option
                  value={groupName}
                  key={groupName}
                >
                  {groupName}
                </option>
              )
            )}
          </select>

          <select
            value={target}
            onChange={(event) =>
              setTarget(
                event.target.value
              )
            }
          >
            <option value="Todas">
              Todas las metas
            </option>

            <option value="500">
              Meta 500
            </option>

            <option value="1000">
              Meta 1,000
            </option>
          </select>
        </div>
      </section>

      <button
        type="button"
        className="advance-period-button"
        onClick={descargarExcelPeriodo}
        disabled={
          loading ||
          students.length === 0 ||
          !esPeriodoActivo
        }
      >
        Descargar Excel completo
      </button>

      {!esPeriodoActivo && (
        <p>
          Para descargar a todos los alumnos, selecciona
          el período activo: {config.periodo_actual}.
        </p>
      )}

      <section className="goal-results">
        {loading ? (
          <p className="empty">
            Cargando metas…
          </p>
        ) : groupedGoals.length > 0 ? (
          groupedGoals.map(
            ([groupName, records]) => (
              <div
                className="goal-group"
                key={groupName}
              >
                <h2>
                  {groupName}

                  <span>
                    {records.length}{' '}
                    {records.length === 1
                      ? 'alumno'
                      : 'alumnos'}
                  </span>
                </h2>

                {records.map(
                  (record) => (
                    <article key={record.id}>
                      <span className="avatar">
                        {
                          record.alumno
                            ?.nombre?.[0]
                        }

                        {
                          record.alumno
                            ?.apellido_paterno?.[0]
                        }
                      </span>

                      <div>
                        <strong>
                          {nombreCompleto(
                            record.alumno
                          )}
                        </strong>

                        <small>
                          Periodo{' '}
                          {record.periodo}
                          {' · '}
                          Alcanzó{' '}
                          {Number(
                            record
                              .acumulado_alcanzado
                          ).toLocaleString(
                            'es-MX'
                          )}{' '}
                          MC
                        </small>
                      </div>

                      <b>
                        {Number(
                          record.meta
                        ).toLocaleString(
                          'es-MX'
                        )}
                      </b>
                    </article>
                  )
                )}
              </div>
            )
          )
        ) : (
          <div className="goals-empty-state">
            <Target size={38} />

            <strong>
              Todavía no hay alumnos
            </strong>

            <p>
              Ningún alumno ha alcanzado la
              meta seleccionada en este periodo.
            </p>
          </div>
        )}
      </section>

      {Number(config.periodo_actual) <= 6 && (
        <button
          type="button"
          className="advance-period-button"
          onClick={() => {
            setConfirmation('')
            setShowAdvance(true)
          }}
        >
          <Target />

          {nextPeriod === 1 ? 'Finalizar curso e iniciar el siguiente' : `Avanzar al periodo ${nextPeriod}`}
        </button>
      )}

      {showAdvance && (
        <div className="dialog-overlay">
          <section className="confirm-dialog period-dialog">
            <div className="confirm-icon">
              <Target />
            </div>

            <h2>
              {nextPeriod === 1 ? '¿Finalizar este curso?' : `¿Cambiar al periodo ${nextPeriod}?`}
            </h2>

            <p>
              {nextPeriod === 1 ? 'Se entregará la tercera estrella a quienes estén en el Top 10 del grado, incluidos los empates. Se conservará el historial y todos comenzarán el nuevo curso con 50 MC y cero estrellas actuales.' : [3, 5].includes(nextPeriod)
                ? 'Se entregará una estrella al Top 10 de cada grado, incluidos los empates. Reinicio: ranking 150 MC; demás con 1,000 o más, 100 MC; menos de 1,000, 50 MC.'
                : 'Se conservarán los saldos y el acumulado continuará hacia la siguiente meta.'}
            </p>

            <label>
              Escribe{' '}
              <strong>
                {requiredPhrase}
              </strong>
            </label>

            <input
              value={confirmation}
              onChange={(event) =>
                setConfirmation(
                  event.target.value
                    .toUpperCase()
                )
              }
              placeholder={
                requiredPhrase
              }
              autoComplete="off"
            />

            <div className="confirm-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={() =>
                  setShowAdvance(false)
                }
              >
                Cancelar
              </button>

              <button
                type="button"
                className="logout-button"
                disabled={
                  confirmation.trim() !==
                    requiredPhrase ||
                  loading
                }
                onClick={async () => {
                  const completed =
                    await onAdvance(
                      nextPeriod,
                      confirmation
                    )

                  if (completed) {
                    setShowAdvance(false)
                    setSelectedPeriod(
                      nextPeriod
                    )
                  }
                }}
              >
                {loading
                  ? 'Procesando…'
                  : 'Confirmar cambio'}
              </button>
            </div>
          </section>
        </div>
      )}

      {notice && (
        <Toast text={notice} />
      )}
    </Shell>
  )
}

function Shell({
  title,
  onBack,
  action,
  children,
  walletHeader,
  onLogout
}) {
  if (walletHeader) {
    return (
      <main className="app-shell">
        <header className="teacher-topbar">
          <div className="header-logo">
            <img
              src="/logo.png"
              alt="MathWallet"
            />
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

        <div className="page-content">
          {children}
        </div>
      </main>
    )
  }

  return (
    <main className="app-shell">
      <header>
        {onBack ? (
          <button
            type="button"
            className="icon-button"
            onClick={onBack}
            aria-label="Volver"
          >
            <ArrowLeft />
          </button>
        ) : (
          <span className="mini-logo">
            <Coins />
          </span>
        )}

        <h1>{title}</h1>

        {action || (
          <span className="header-spacer" />
        )}
      </header>

      <div className="page-content">
        {children}
      </div>
    </main>
  )
}

function Toast({ text }) {
  return (
    <div className="toast">
      {text}
    </div>
  )
}

function ConfirmLogout({
  onCancel,
  onConfirm
}) {
  return (
    <div
      className="dialog-overlay"
      role="presentation"
      onMouseDown={onCancel}
    >
      <section
        className="confirm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-title"
        onMouseDown={(event) =>
          event.stopPropagation()
        }
      >
        <div className="confirm-icon">
          <LogOut size={27} />
        </div>

        <h2 id="logout-title">
          ¿Cerrar sesión?
        </h2>

        <p>
          Tendrás que volver a introducir tus
          datos para entrar nuevamente.
        </p>

        <div className="confirm-actions">
          <button
            type="button"
            className="cancel-button"
            onClick={onCancel}
          >
            Cancelar
          </button>

          <button
            type="button"
            className="logout-button"
            onClick={onConfirm}
          >
            Sí, cerrar sesión
          </button>
        </div>
      </section>
    </div>
  )
}