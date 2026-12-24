import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Play, RotateCcw } from 'lucide-react'
import Header from './components/Header'
import ChallengeCard from './components/ChallengeCard'
import CodeEditor from './components/CodeEditor'
import CommandLog, { type LogSummary } from './components/CommandLog'
import PreviewPane from './components/PreviewPane'
import HtmlInspector from './components/HtmlInspector'
import HelpModal from './components/HelpModal'
import { CHALLENGES } from './data/challenges'
import { buildIframeHtml } from './engine/iframeRuntime'
import {
  isIframeMessage,
  type LogEntry,
  type ParentToIframeMessage,
  type PreviewMode,
  type RunResult,
} from './types/runner'

const REPO_URL = 'https://github.com/saviojrc/cypress-lab'
const STORAGE_KEY = 'cypress-lab:completed:v1'

type MobileTab = 'desafio' | 'codigo' | 'pagina' | 'log'

function loadCompleted(): Set<number> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return new Set()
    const arr = JSON.parse(raw) as unknown
    if (!Array.isArray(arr)) return new Set()
    return new Set(arr.filter((n): n is number => typeof n === 'number'))
  } catch {
    return new Set()
  }
}

function initialCodes(): Record<number, string> {
  const map: Record<number, string> = {}
  for (const c of CHALLENGES) map[c.id] = c.starterCode
  return map
}

export default function App() {
  const [activeId, setActiveId] = useState(1)
  const [codes, setCodes] = useState<Record<number, string>>(initialCodes)
  const [solutionBackup, setSolutionBackup] = useState<Record<number, string | null>>({})
  const [entries, setEntries] = useState<LogEntry[]>([])
  const [running, setRunning] = useState(false)
  const [summary, setSummary] = useState<LogSummary | null>(null)
  const [completed, setCompleted] = useState<ReadonlySet<number>>(loadCompleted)
  const [mode, setMode] = useState<PreviewMode>('foco')
  const [resetCounter, setResetCounter] = useState(0)
  const [helpOpen, setHelpOpen] = useState(false)
  const [inspectorOpen, setInspectorOpen] = useState(false)
  const [mobileTab, setMobileTab] = useState<MobileTab>('desafio')
  const [splitV, setSplitV] = useState(50)
  const [splitH, setSplitH] = useState(62)

  const iframeRef = useRef<HTMLIFrameElement | null>(null)
  const readyRef = useRef(false)
  const pendingRunRef = useRef<ParentToIframeMessage | null>(null)
  const runIdRef = useRef(0)
  const currentRunRef = useRef(0)
  const mainRef = useRef<HTMLElement | null>(null)
  const editorLogRef = useRef<HTMLDivElement | null>(null)

  const activeChallenge = useMemo(
    () => CHALLENGES.find((c) => c.id === activeId) ?? CHALLENGES[0],
    [activeId],
  )

  const srcdoc = useMemo(
    () => buildIframeHtml(CHALLENGES, mode, activeId),
    [mode, activeId, resetCounter],
  )
  const iframeKey = `${mode}-${activeId}-${resetCounter}`

  /* ------------------------- ponte postMessage ------------------------- */

  const sendRun = useCallback((msg: ParentToIframeMessage) => {
    const win = iframeRef.current?.contentWindow
    if (readyRef.current && win) {
      win.postMessage(msg, '*')
    } else {
      pendingRunRef.current = msg
    }
  }, [])

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      const iframeWin = iframeRef.current?.contentWindow
      if (!iframeWin || event.source !== iframeWin) return
      if (!isIframeMessage(event.data)) return
      const data = event.data

      if (data.type === 'READY') {
        readyRef.current = true
        if (pendingRunRef.current) {
          const msg = pendingRunRef.current
          pendingRunRef.current = null
          iframeWin.postMessage(msg, '*')
        }
        return
      }
      if (data.type === 'LOG') {
        if (data.payload.runId !== currentRunRef.current) return
        const entry = data.payload.entry
        setEntries((prev) => [...prev, entry])
        return
      }
      if (data.type === 'RESULT') {
        if (data.payload.runId !== currentRunRef.current) return
        const result: RunResult = data.payload.result
        setRunning(false)
        setSummary({ ok: result.ok, durationMs: result.durationMs })
        if (result.completed) {
          setCompleted((prev) => {
            if (prev.has(data.payload.challengeId)) return prev
            const next = new Set(prev)
            next.add(data.payload.challengeId)
            try {
              window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]))
            } catch {
              /* localStorage indisponível: progresso só em memória */
            }
            return next
          })
        }
      }
    }
    window.addEventListener('message', handler)
    return () => window.removeEventListener('message', handler)
  }, [])

  /* ------------------------- ações ------------------------- */

  const handleRun = useCallback(() => {
    if (running) return
    const runId = ++runIdRef.current
    currentRunRef.current = runId
    setEntries([])
    setSummary(null)
    setRunning(true)
    sendRun({
      app: 'cypress-lab',
      type: 'RUN',
      payload: { runId, code: codes[activeId] ?? '', challengeId: activeId, mode },
    })
    setMobileTab('log')
  }, [running, codes, activeId, mode, sendRun])

  const handleReset = useCallback(() => {
    readyRef.current = false
    pendingRunRef.current = null
    currentRunRef.current = 0
    setRunning(false)
    setEntries([])
    setSummary(null)
    setResetCounter((c) => c + 1)
  }, [])

  const handleSelectChallenge = useCallback((id: number) => {
    readyRef.current = false
    pendingRunRef.current = null
    currentRunRef.current = 0
    setActiveId(id)
    setRunning(false)
    setEntries([])
    setSummary(null)
  }, [])

  const handleModeChange = useCallback((next: PreviewMode) => {
    readyRef.current = false
    pendingRunRef.current = null
    setMode(next)
  }, [])

  const handleCodeChange = useCallback(
    (value: string) => {
      setCodes((prev) => (prev[activeId] === value ? prev : { ...prev, [activeId]: value }))
    },
    [activeId],
  )

  const handleSolution = useCallback(() => {
    setSolutionBackup((prev) => ({ ...prev, [activeId]: codes[activeId] ?? '' }))
    setCodes((prev) => ({ ...prev, [activeId]: activeChallenge.solution }))
  }, [activeId, codes, activeChallenge])

  const handleUndoSolution = useCallback(() => {
    const backup = solutionBackup[activeId]
    if (backup === null || backup === undefined) return
    setCodes((prev) => ({ ...prev, [activeId]: backup }))
    setSolutionBackup((prev) => ({ ...prev, [activeId]: null }))
  }, [activeId, solutionBackup])

  /* ------------------------- divisores arrastáveis ------------------------- */

  const startDragV = (e: React.PointerEvent) => {
    e.preventDefault()
    const move = (ev: PointerEvent) => {
      const rect = mainRef.current?.getBoundingClientRect()
      if (!rect || rect.width === 0) return
      const pct = ((ev.clientX - rect.left) / rect.width) * 100
      setSplitV(Math.min(72, Math.max(28, pct)))
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  const startDragH = (e: React.PointerEvent) => {
    e.preventDefault()
    const move = (ev: PointerEvent) => {
      const rect = editorLogRef.current?.getBoundingClientRect()
      if (!rect || rect.height === 0) return
      const pct = ((ev.clientY - rect.top) / rect.height) * 100
      setSplitH(Math.min(82, Math.max(30, pct)))
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  /* ------------------------- render ------------------------- */

  const mobileTabs: Array<{ key: MobileTab; label: string }> = [
    { key: 'desafio', label: 'Desafio' },
    { key: 'codigo', label: 'Código' },
    { key: 'pagina', label: 'Página' },
    { key: 'log', label: 'Log' },
  ]

  return (
    <div className="app">
      <Header
        challenges={CHALLENGES}
        activeId={activeId}
        completed={completed}
        onSelect={handleSelectChallenge}
        onHelp={() => setHelpOpen(true)}
        repoUrl={REPO_URL}
      />

      <nav className="mobile-tabs" aria-label="Seções do treinador">
        {mobileTabs.map((t) => (
          <button
            key={t.key}
            type="button"
            className={mobileTab === t.key ? 'mtab-active' : ''}
            aria-pressed={mobileTab === t.key}
            onClick={() => setMobileTab(t.key)}
          >
            {t.label}
          </button>
        ))}
        <span className="mobile-hint">Dica: no computador a experiência é completa (tela dividida).</span>
      </nav>

      <main className="main" ref={mainRef} data-mobile-tab={mobileTab}>
        <section className="col-left" style={{ width: `${splitV}%` }}>
          <div className="panel-desafio">
            <ChallengeCard
              challenge={activeChallenge}
              completed={completed.has(activeId)}
              onSolution={handleSolution}
              canUndo={solutionBackup[activeId] != null}
              onUndo={handleUndoSolution}
            />
          </div>

          <div className="editor-log" ref={editorLogRef}>
            <div className="editor-block" style={{ flexGrow: splitH }}>
              <div className="editor-toolbar">
                <span className="editor-tab">spec.cy.js</span>
                <span className="editor-toolbar-actions">
                  <button
                    type="button"
                    className="btn btn-run"
                    onClick={handleRun}
                    disabled={running}
                    title="Executar (Ctrl+Enter)"
                  >
                    <Play size={16} /> Executar
                  </button>
                  <button
                    type="button"
                    className="btn btn-reset"
                    onClick={handleReset}
                    title="Recriar a página de treino e limpar o log"
                  >
                    <RotateCcw size={16} /> Refazer
                  </button>
                </span>
              </div>
              <CodeEditor
                value={codes[activeId] ?? ''}
                onChange={handleCodeChange}
                onRun={handleRun}
              />
            </div>

            <div
              className="splitter-h"
              role="separator"
              aria-orientation="horizontal"
              aria-label="Ajustar altura do editor e do log"
              onPointerDown={startDragH}
            />

            <div className="log-block" style={{ flexGrow: 100 - splitH }}>
              <CommandLog entries={entries} running={running} summary={summary} />
            </div>
          </div>
        </section>

        <div
          className="splitter-v"
          role="separator"
          aria-orientation="vertical"
          aria-label="Ajustar largura das colunas"
          onPointerDown={startDragV}
        />

        <section className="col-right" style={{ width: `${100 - splitV}%` }}>
          <PreviewPane
            mode={mode}
            onModeChange={handleModeChange}
            activeId={activeId}
            srcdoc={srcdoc}
            iframeKey={iframeKey}
            onIframeRef={(el) => {
              iframeRef.current = el
            }}
            onShowHtml={() => setInspectorOpen(true)}
          />
        </section>
      </main>

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <HtmlInspector
        open={inspectorOpen}
        title={`Desafio ${activeChallenge.id} — ${activeChallenge.title}`}
        html={activeChallenge.html}
        onClose={() => setInspectorOpen(false)}
      />
    </div>
  )
}
