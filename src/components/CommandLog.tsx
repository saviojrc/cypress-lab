import { CheckCircle2, Info, Loader2, XCircle } from 'lucide-react'
import type { LogEntry } from '../types/runner'

export interface LogSummary {
  ok: boolean
  durationMs: number
}

interface CommandLogProps {
  entries: LogEntry[]
  running: boolean
  summary: LogSummary | null
}

export default function CommandLog({ entries, running, summary }: CommandLogProps) {
  const passed = entries.filter((e) => e.status === 'pass').length

  return (
    <div className="command-log">
      <div className="command-log-head">
        <span className="command-log-title">COMMAND LOG</span>
        {running && (
          <span className="badge badge-running">
            <Loader2 size={13} className="spin" /> Executando...
          </span>
        )}
        {!running && summary && (
          <span className={`badge ${summary.ok ? 'badge-pass' : 'badge-fail'}`}>
            {summary.ok
              ? `Passou: ${passed} | ${summary.durationMs}ms`
              : `Falhou | ${summary.durationMs}ms`}
          </span>
        )}
      </div>
      <div className="command-log-body" role="log" aria-live="polite" aria-label="Resultado dos comandos">
        {entries.length === 0 && (
          <p className="log-empty">
            Nenhum comando executado ainda. Escreva seu código e clique em{' '}
            <strong>Executar</strong> (ou Ctrl+Enter).
          </p>
        )}
        {entries.map((entry) => (
          <div key={entry.id} className={`log-row log-${entry.status}`}>
            <span className="log-icon" aria-hidden="true">
              {entry.status === 'pass' ? (
                <CheckCircle2 size={16} />
              ) : entry.status === 'fail' ? (
                <XCircle size={16} />
              ) : (
                <Info size={16} />
              )}
            </span>
            <span className="log-main">
              <span className="log-command">{entry.command}</span>
              {entry.args && <span className="log-args">{entry.args}</span>}
              {entry.message && <span className="log-message">{entry.message}</span>}
            </span>
            {typeof entry.durationMs === 'number' && (
              <span className="log-duration">{entry.durationMs}ms</span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
