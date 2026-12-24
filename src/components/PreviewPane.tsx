import { Code2, Lock } from 'lucide-react'
import type { PreviewMode } from '../types/runner'

interface PreviewPaneProps {
  mode: PreviewMode
  onModeChange: (mode: PreviewMode) => void
  activeId: number
  srcdoc: string
  iframeKey: string
  onIframeRef: (el: HTMLIFrameElement | null) => void
  onShowHtml: () => void
}

export default function PreviewPane({
  mode,
  onModeChange,
  activeId,
  srcdoc,
  iframeKey,
  onIframeRef,
  onShowHtml,
}: PreviewPaneProps) {
  const fakeUrl =
    mode === 'foco'
      ? `preview/desafio-${String(activeId).padStart(2, '0')}`
      : 'preview/todos'

  return (
    <div className="preview-pane">
      <div className="preview-bar">
        <span className="preview-url" title="Endereço fictício da página de treino">
          <Lock size={13} aria-hidden="true" />
          <span>{fakeUrl}</span>
        </span>
        <button type="button" className="btn btn-outline" onClick={onShowHtml}>
          <Code2 size={16} /> Ver HTML
        </button>
        <div className="segmented" role="group" aria-label="Modo de exibição da página de treino">
          <button
            type="button"
            className={mode === 'foco' ? 'seg-active' : ''}
            aria-pressed={mode === 'foco'}
            onClick={() => onModeChange('foco')}
          >
            Foco
          </button>
          <button
            type="button"
            className={mode === 'todos' ? 'seg-active' : ''}
            aria-pressed={mode === 'todos'}
            onClick={() => onModeChange('todos')}
          >
            Todos os 10
          </button>
        </div>
      </div>
      <div className="preview-frame-wrap">
        <iframe
          key={iframeKey}
          ref={onIframeRef}
          className="preview-frame"
          title="Página de treino do Cypress Lab"
          srcDoc={srcdoc}
          sandbox="allow-scripts"
        />
      </div>
    </div>
  )
}
