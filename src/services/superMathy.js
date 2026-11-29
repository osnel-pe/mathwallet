import { supabase, supabaseConfigured } from '../lib/supabase'
function uuid() {
  return (
    globalThis.crypto?.randomUUID?.() ||
    'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.floor(Math.random() * 16)
      return (c === 'x' ? r : (r & 3) | 8).toString(16)
    })
  )
}
export function operationId() {
  return uuid()
}
export function createSuperMathyApi(studentId) {
  let token = null,
    version = 0
  const key = `super-mathy:session:${studentId}`
  return {
    async connect() {
      if (!supabaseConfigured) throw Error('Configura Supabase antes de entrar a Super Mathy.')
      try {
        const value = localStorage.getItem(key)
        if (/^[a-f0-9-]{36}$/i.test(value || '')) token = value
      } catch {}
      const { data, error } = await supabase.rpc('super_mathy_acceso', {
        p_alumno_id: Number(studentId),
        p_token: token,
      })
      if (error) throw error
      if (!data?.estado?.diamantes || !Number.isInteger(data.estado.diamantes_total)) {
        throw Error(
          'El servidor todavía no tiene activo el guardado de diamantes. Ejecuta 20261115_super_mathy_diamantes.sql y vuelve a entrar.',
        )
      }
      if (data?.estado?.reglas_preguntas !== 3)
        throw Error(
          'Falta instalar el SQL 20261129_super_mathy_preguntas_tres_intentos.sql. Tu avance se conserva.',
        )
      token = data.token
      version = data.estado.version
      try {
        localStorage.setItem(key, token)
      } catch {}
      return data.estado
    },
    prepare(type, level, gate = null, answer = null) {
      return { token, operation: uuid(), version, type, level, gate, answer }
    },
    async send(op) {
      // Se fija la versión en el primer envío real, después de las recogidas previas.
      // Los reintentos conservan operación y versión originales.
      if (!op.sent) {
        op.version = version
        op.sent = true
      }
      const { data, error } =
        op.type === 'gems'
          ? await supabase.rpc('super_mathy_diamantes', {
              p_token: token,
              p_operacion: op.operation,
              p_version: op.version,
              p_nivel: op.level,
              p_diamantes: op.answer,
            })
          : await supabase.rpc('super_mathy_evento', {
              p_token: token,
              p_operacion: op.operation,
              p_version: op.version,
              p_tipo: op.type,
              p_nivel: op.level,
              p_puerta: op.gate,
              p_respuesta: op.answer == null ? null : String(op.answer),
            })
      if (error) throw error
      version = data.estado.version
      return data
    },
  }
}
// Solo se usa si la demo recibe explícitamente un banco de práctica externo.
// No comparte progreso, tokens ni movimientos con la API real.
export function createPracticeApi(questions, grade = 1) {
  let state = {
      reglas_preguntas: 3,
      sin_premio: [],
      grado: grade,
      abiertas: [],
      completados: [],
      desbloqueado: 0,
      activo: 0,
      corazones: 3,
      reinicio: false,
      version: 0,
      ganados: 0,
      ganados_diamantes: 0,
      diamantes_total: 0,
      diamantes: {},
      perdidos: 0,
      saldo: 50,
      saldo_acumulado: 50,
      nivel: 1,
      ciclo: 'DEMO',
    },
    done = new Map(),
    attempts = new Map()
  const serialize = () => {
    const q = questions.find((q) => q.grade === grade && q.id === state.abiertas.length + 1)
    return {
      ...state,
      diamantes: Object.fromEntries(Object.entries(state.diamantes).map(([k, v]) => [k, [...v]])),
      abiertas: [...state.abiertas],
      completados: [...state.completados],
      pregunta: q
        ? {
            id: q.id,
            topic: q.topic,
            question: q.question,
            options: q.options,
            hint: q.hint,
            blocked: false,
            intentos_usados: attempts.get(q.id)?.used || 0,
            intentos_restantes: 3 - (attempts.get(q.id)?.used || 0),
            fallidas: [...(attempts.get(q.id)?.failed || [])],
          }
        : null,
    }
  }
  return {
    async connect() {
      return serialize()
    },
    prepare(type, level, gate, answer) {
      return { operation: uuid(), type, level, gate, answer }
    },
    async send(op) {
      if (done.has(op.operation))
        return {
          ...done.get(op.operation),
          repetido: true,
          version_operacion: done.get(op.operation).estado.version,
          delta: 0,
          delta_original: done.get(op.operation).delta,
          estado: serialize(),
        }
      let correct = false,
        restart = false,
        delta = 0,
        explanation = '',
        opened = false,
        exhausted = false,
        correctAnswer = null,
        lostHeart = false,
        attempt = { used: 0, failed: [] }
      if (op.type === 'begin') state.activo = op.level
      if (op.type === 'answer') {
        const q = questions.find((q) => q.grade === grade && q.id === op.gate)
        if (!q) throw Error('Falta esta pregunta')
        const correctValue = q.options.includes(q.correct)
          ? q.correct
          : q.options[Number(q.correct)]
        attempt = attempts.get(op.gate) || { used: 0, failed: [] }
        if (state.abiertas.includes(op.gate)) {
          opened = true
          exhausted = state.sin_premio.includes(op.gate)
          correct = !exhausted
          correctAnswer = correctValue
          explanation = q.explanation
        } else {
          if (op.gate !== state.abiertas.length + 1 || !q.options.includes(op.answer))
            throw Error('Pregunta u opción no válida')
          if (attempt.used >= 3 || attempt.failed.includes(op.answer))
            throw Error('Ya probaste esa opción')
          attempt = { used: attempt.used + 1, failed: [...attempt.failed] }
          correct = String(op.answer) === correctValue
          if (!correct) attempt.failed.push(op.answer)
          attempts.set(op.gate, attempt)
          exhausted = !correct && attempt.used === 3
          opened = correct || exhausted
          explanation = opened ? q.explanation : q.hint
          if (opened) {
            correctAnswer = correctValue
            state.abiertas.push(op.gate)
            state.reinicio = false
            if (correct) {
              delta = 4
              state.ganados += 4
            } else {
              state.sin_premio.push(op.gate)
              lostHeart = true
            }
          }
        }
      }
      if (op.type === 'gems') {
        const before = state.diamantes_total
        const collected = new Set(state.diamantes[op.level] || [])
        for (const id of op.answer) collected.add(id)
        state.diamantes[op.level] = [...collected]
        state.diamantes_total = Object.values(state.diamantes).reduce((sum, v) => sum + v.length, 0)
        delta = Math.floor(state.diamantes_total / 2) - Math.floor(before / 2)
        state.ganados_diamantes += delta
        state.ganados += delta
      }
      if (op.type === 'damage' || lostHeart) {
        state.corazones--
        if (state.corazones === 0) {
          state.corazones = 3
          state.reinicio = true
          restart = true
          delta = state.saldo > 0 ? -1 : 0
          state.perdidos += Math.abs(delta)
        }
      }
      if (op.type === 'finish' && !state.completados.includes(op.level)) {
        state.completados.push(op.level)
        state.desbloqueado = Math.max(state.desbloqueado, Math.min(9, op.level + 1))
        state.corazones = 3
        state.reinicio = false
      }
      state.version++
      state.saldo = Math.max(0, state.saldo + delta)
      state.saldo_acumulado = Math.max(0, state.saldo_acumulado + delta)
      const result = {
        correcto: correct,
        puerta_abierta: opened,
        agotado: exhausted,
        respuesta_correcta: correctAnswer,
        corazon_perdido: lostHeart,
        intentos_usados: attempt.used,
        intentos_restantes: 3 - attempt.used,
        fallidas: [...attempt.failed],
        reinicio: restart,
        delta,
        delta_original: delta,
        explicacion: explanation,
        estado: serialize(),
      }
      done.set(op.operation, result)
      return result
    },
  }
}
export async function getSuperMathyLocks() {
  const { data, error } = await supabase.from('sm_puertas').select('id,bloqueado').order('id')
  if (error) throw error
  return (data || []).map((row) => ({ aventura: 3, nivel: row.id, bloqueado: row.bloqueado }))
}
export async function setSuperMathyLocks(from, to, blocked) {
  const { error } = await supabase.rpc('super_mathy_docente', {
    p_desde: Number(from),
    p_hasta: Number(to),
    p_bloqueado: blocked,
  })
  if (error) throw error
}
export async function setSuperMathyGrade(student, grade) {
  const { error } = await supabase.rpc('super_mathy_asignar', {
    p_alumno: Number(student),
    p_grado: Number(grade),
  })
  if (error) throw error
}

// Realtime para reaccionar al bloqueo; consulta periódica como respaldo.
export function watchSuperMathyLocks(onState) {
  if (!supabaseConfigured || !supabase) {
    onState([], true)
    return () => {}
  }
  let live = true,
    reading = false,
    revision = 0
  const rows = new Map()
  const emit = () => onState([...rows.values()], false)
  async function refresh() {
    if (!live || reading) return
    reading = true
    const started = revision
    try {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 4000)
      let result
      try {
        result = await supabase.rpc('super_mathy_bloqueos').abortSignal(controller.signal)
      } finally {
        clearTimeout(timeout)
      }
      const { data, error } = result
      if (error) throw error
      if (!Array.isArray(data) || data.length !== 50) throw Error('Estado de bloqueo incompleto')
      if (live && revision === started) {
        rows.clear()
        data.forEach((row) => rows.set(row.id, row))
        emit()
      }
    } catch {
      if (live) onState([], true)
    } finally {
      reading = false
    }
  }
  const channel = supabase
    .channel(`super-mathy-locks-${uuid()}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'sm_puertas' },
      ({ new: row }) => {
        if (!live) return
        revision++
        rows.set(row.id, row)
        if (rows.size === 50) emit()
        else refresh()
      },
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') refresh()
      else if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(status) && live) onState([], true)
    })
  refresh()
  const timer = setInterval(refresh, 2000)
  const focus = () => {
    if (live) {
      onState([], true)
      refresh()
    }
  }
  window.addEventListener('focus', focus)
  window.addEventListener('online', focus)
  window.addEventListener('offline', focus)
  return () => {
    live = false
    clearInterval(timer)
    supabase.removeChannel(channel)
    window.removeEventListener('focus', focus)
    window.removeEventListener('online', focus)
    window.removeEventListener('offline', focus)
  }
}
