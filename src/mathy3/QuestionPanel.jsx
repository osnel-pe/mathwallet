import { useEffect, useRef } from 'react'

export default function QuestionPanel({
  question,
  answer,
  feedback,
  hearts,
  onSelect,
  onConfirm,
  onContinue,
  onBack,
}) {
  const status = useRef(null)
  const used = question.intentos_usados || 0
  const remaining = Math.max(0, 3 - used)
  const closed = !!feedback?.opened
  const rejected = question.fallidas || []
  const correctIndex =
    feedback?.correctAnswer == null ? -1 : question.options.indexOf(feedback.correctAnswer)
  useEffect(() => {
    if (feedback) {
      status.current?.focus({ preventScroll: true })
      status.current?.scrollIntoView?.({
        block: 'nearest',
        behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth',
      })
    }
  }, [feedback])
  return (
    <div className={`sm-question ${closed ? 'sm-question-resolved' : ''}`}>
      <header className="sm-question-header">
        <div className="sm-question-door" aria-hidden="true">
          {closed ? '✓' : '⌘'}
        </div>
        <div>
          <span className="sm-question-eyebrow">
            PUERTA {String(question.id).padStart(2, '0')} DE 50
          </span>
          <p>{question.topic}</p>
        </div>
        <span className="sm-question-reward">
          {closed && !feedback.correct ? 'Sin premio' : '+4 MC'}
        </span>
      </header>
      <div className="sm-question-body">
        <section className="sm-question-prompt">
          <h2 id="sm-question-text">{question.question}</h2>
        </section>
        <div className="sm-question-attempts">
          <span>
            <b>
              {closed
                ? `${used} de 3 intentos usados`
                : `${remaining} ${remaining === 1 ? 'oportunidad' : 'oportunidades'}`}
            </b>
            <small>Elige una opción y confírmala</small>
          </span>
          <span className="sm-attempt-dots" aria-label={`${used} de 3 intentos usados`}>
            {[0, 1, 2].map((i) => (
              <i key={i} className={i < used ? 'used' : ''} />
            ))}
          </span>
        </div>
        <div className="sm-question-options" role="radiogroup" aria-labelledby="sm-question-text">
          {question.options.map((option, index) => {
            const right = closed && index === correctIndex
            const wrong = rejected.includes(option)
            return (
              <button
                key={`${question.id}-${index}`}
                type="button"
                role="radio"
                aria-checked={answer === option}
                disabled={closed || wrong}
                className={`sm-answer ${answer === option ? 'selected' : ''} ${right ? 'is-correct' : ''} ${wrong ? 'is-wrong' : ''}`}
                onClick={() => onSelect(option)}
              >
                <span className="sm-answer-letter">{String.fromCharCode(65 + index)}</span>
                <span className="sm-answer-text">{option}</span>
                <span className="sm-answer-state" aria-hidden="true">
                  {right ? '✓' : wrong ? '×' : answer === option ? '●' : ''}
                </span>
                {(right || wrong) && (
                  <span className="sm-answer-caption">{right ? 'Correcta' : 'Ya probada'}</span>
                )}
              </button>
            )
          })}
        </div>
        {feedback && (
          <section
            ref={status}
            tabIndex={-1}
            role="status"
            className={`sm-question-feedback ${feedback.correct ? 'is-success' : feedback.exhausted ? 'is-learning' : 'is-hint'}`}
          >
            <b>
              {feedback.correct
                ? feedback.delta === 4
                  ? '¡Lo lograste! +4 MC'
                  : 'Acierto guardado'
                : feedback.exhausted
                  ? 'Veamos la respuesta correcta'
                  : 'Todavía puedes lograrlo'}
            </b>
            {feedback.exhausted && (
              <p className="sm-correct-answer">
                <strong>
                  {String.fromCharCode(65 + correctIndex)}) {feedback.correctAnswer}
                </strong>
              </p>
            )}
            <p>{feedback.text}</p>
            {feedback.exhausted && (
              <p className="sm-heart-cost">♥ −1 corazón · Puerta abierta sin los 4 MC</p>
            )}
            {feedback.restart && (
              <p>
                Agotaste tus tres corazones. Volverás al inicio del nivel con las puertas y los
                diamantes conservados.
                {feedback.delta < 0
                  ? ' Se descontó 1 MC, como en los demás reinicios.'
                  : ' No se descontó MC porque tu saldo disponible es cero.'}
              </p>
            )}
            {!closed && (
              <small>
                Te {remaining === 1 ? 'queda 1 intento' : `quedan ${remaining} intentos`}. La opción
                anterior ya está descartada.
              </small>
            )}
          </section>
        )}
      </div>
      <footer className="sm-question-footer">
        <span className="sm-question-heart" aria-label={`${hearts} corazones`}>
          ♥ <b>{hearts}</b>
          <small>
            {closed && feedback?.exhausted
              ? 'Avance guardado'
              : 'Un corazón solo si fallas los tres'}
          </small>
        </span>
        <button
          type="button"
          className="m3-primary"
          disabled={!closed && (answer == null || rejected.includes(answer) || remaining === 0)}
          onClick={closed ? onContinue : onConfirm}
        >
          {closed
            ? feedback.restart
              ? 'Entendido · reiniciar nivel →'
              : 'Seguir caminando →'
            : 'Confirmar mi respuesta'}
        </button>
        {!closed && (
          <button type="button" className="m3-text-button" onClick={onBack}>
            Volver al camino
          </button>
        )}
      </footer>
    </div>
  )
}
