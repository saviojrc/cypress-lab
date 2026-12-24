import { useState } from 'react'
import { ChevronDown, ChevronUp, Lightbulb, Undo2, Wand2 } from 'lucide-react'
import type { Challenge } from '../types/runner'

interface ChallengeCardProps {
  challenge: Challenge
  completed: boolean
  /** Preenche o editor com a solução (guarda o código atual para desfazer). */
  onSolution: () => void
  /** true quando há um código guardado para restaurar. */
  canUndo: boolean
  onUndo: () => void
}

export default function ChallengeCard({
  challenge,
  completed,
  onSolution,
  canUndo,
  onUndo,
}: ChallengeCardProps) {
  const [hintOpen, setHintOpen] = useState(false)

  return (
    <div className="challenge-card">
      <div className="challenge-card-head">
        <h2>
          Desafio {challenge.id} — {challenge.title}
        </h2>
        {completed && <span className="badge-done">Concluído ✓</span>}
      </div>
      <p className="challenge-statement">{challenge.statement}</p>
      <div className="challenge-actions">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setHintOpen((v) => !v)}
          aria-expanded={hintOpen}
        >
          <Lightbulb size={16} /> Dica{' '}
          {hintOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onSolution}>
          <Wand2 size={16} /> Solução
        </button>
        {canUndo && (
          <button type="button" className="btn btn-ghost" onClick={onUndo}>
            <Undo2 size={16} /> Desfazer solução
          </button>
        )}
      </div>
      {hintOpen && <p className="challenge-hint">{challenge.hint}</p>}
    </div>
  )
}
