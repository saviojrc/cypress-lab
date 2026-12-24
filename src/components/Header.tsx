import { Github, HelpCircle, SquareTerminal } from 'lucide-react'
import type { Challenge } from '../types/runner'

interface HeaderProps {
  challenges: Challenge[]
  activeId: number
  completed: ReadonlySet<number>
  onSelect: (id: number) => void
  onHelp: () => void
  repoUrl: string
}

export default function Header({
  challenges,
  activeId,
  completed,
  onSelect,
  onHelp,
  repoUrl,
}: HeaderProps) {
  const total = challenges.length
  const done = completed.size
  const pct = total === 0 ? 0 : Math.round((done / total) * 100)

  return (
    <header className="app-header">
      <div className="header-left">
        <span className="logo-icon" aria-hidden="true">
          <SquareTerminal size={26} strokeWidth={2.2} />
        </span>
        <span className="logo-title">Cypress Lab</span>
        <span className="badge-simulador" title="O Cypress real não roda no navegador: isto é um simulador fiel dos comandos.">
          Simulador
        </span>
      </div>

      <div className="header-center">
        <label className="sr-only" htmlFor="seletor-desafio">
          Selecionar desafio
        </label>
        <select
          id="seletor-desafio"
          className="challenge-select"
          value={activeId}
          onChange={(e) => onSelect(Number(e.target.value))}
        >
          {challenges.map((c) => (
            <option key={c.id} value={c.id}>
              {completed.has(c.id) ? '✓ ' : ''}Desafio {c.id}/{total}: {c.title}
            </option>
          ))}
        </select>
        <div
          className="progress-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
          aria-label="Progresso dos desafios"
        >
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
        <span className="progress-count">
          {done}/{total}
        </span>
      </div>

      <div className="header-right">
        <button
          type="button"
          className="icon-btn"
          onClick={onHelp}
          aria-label="Ajuda: comandos suportados e limitações do simulador"
          title="Ajuda"
        >
          <HelpCircle size={20} />
        </button>
        <a
          className="icon-btn"
          href={repoUrl}
          target="_blank"
          rel="noreferrer"
          aria-label="Abrir o repositório do Cypress Lab no GitHub"
          title="GitHub"
        >
          <Github size={20} />
        </a>
      </div>
    </header>
  )
}
