/**
 * Tipos centrais do Cypress Lab.
 *
 * Inclui o contrato de comunicação (postMessage) entre o app React (pai)
 * e a página de treino que roda isolada dentro do <iframe srcdoc>.
 * Toda mensagem carrega a marca `app: 'cypress-lab'` e um `type`
 * discriminado; os dois lados validam formato e origem antes de agir.
 */

/** Modos de exibição da página de treino. */
export type PreviewMode = 'foco' | 'todos'

/** Status de uma linha do Command Log. */
export type LogStatus = 'pass' | 'fail' | 'info'

/** Uma linha do Command Log (estilo Cypress Test Runner). */
export interface LogEntry {
  /** Identificador único da entrada dentro da execução. */
  id: number
  /** Nome do comando (ex.: "get", "type", "should", "visit"). */
  command: string
  /** Argumento principal exibido ao lado do comando (ex.: o seletor). */
  args?: string
  /** Resultado do passo. */
  status: LogStatus
  /** Duração do passo em milissegundos. */
  durationMs?: number
  /** Mensagem de erro didática (quando status === 'fail') ou aviso. */
  message?: string
}

/** Definição completa de um desafio. */
export interface Challenge {
  /** Número do desafio (1 a 10). */
  id: number
  /** Título curto exibido no seletor e no card. */
  title: string
  /** Enunciado exibido ao aluno. */
  statement: string
  /** Dica exibida sob demanda. */
  hint: string
  /** Código inicial (template comentado) que abre no editor. */
  starterCode: string
  /** Solução completa e testável do desafio. */
  solution: string
  /**
   * HTML interno do card do desafio (Bootstrap 5).
   * O runtime envolve este HTML em uma <section data-challenge="N">.
   */
  html: string
  /**
   * JavaScript do comportamento do desafio.
   * Executado dentro de uma IIFE que recebe `root` (a <section> do desafio),
   * para não colidir com os demais desafios no modo "Todos os 10".
   */
  script: string
  /**
   * Valida se o objetivo do desafio foi atingido no DOM.
   * Função pura: só pode usar o `doc` recebido (sem closures externas),
   * porque ela é serializada e executada dentro do iframe.
   */
  validateDom: (doc: Document) => boolean
}

/** Resultado final de uma execução, calculado dentro do iframe. */
export interface RunResult {
  /** true quando nenhum comando falhou. */
  ok: boolean
  /** Duração total da execução em ms. */
  durationMs: number
  /** Todas as entradas do Command Log produzidas na execução. */
  entries: LogEntry[]
  /** Quantidade de asserções .should()/.and() executadas com sucesso. */
  assertionCount: number
  /** Resultado do validateDom do desafio ativo. */
  domValid: boolean
  /** Desafio concluído = sem erros + >= 1 asserção + validateDom true. */
  completed: boolean
  /** Mensagem amigável quando rodou sem concluir (faltou asserção/objetivo). */
  pendingReason?: string
  /** Erro global (ex.: timeout de 10s, erro de sintaxe do código do aluno). */
  fatalError?: string
}

/* ------------------------------------------------------------------ */
/* Contrato postMessage (pai <-> iframe)                               */
/* ------------------------------------------------------------------ */

export const MESSAGE_APP_TAG = 'cypress-lab' as const

/** Pai -> iframe: executar o código do aluno. */
export interface RunMessage {
  app: typeof MESSAGE_APP_TAG
  type: 'RUN'
  payload: {
    runId: number
    code: string
    challengeId: number
    mode: PreviewMode
  }
}

/** Iframe -> pai: o runtime carregou e está pronto para receber RUN. */
export interface ReadyMessage {
  app: typeof MESSAGE_APP_TAG
  type: 'READY'
}

/** Iframe -> pai: uma entrada nova do Command Log (streaming). */
export interface LogMessage {
  app: typeof MESSAGE_APP_TAG
  type: 'LOG'
  payload: {
    runId: number
    entry: LogEntry
  }
}

/** Iframe -> pai: resultado final da execução. */
export interface ResultMessage {
  app: typeof MESSAGE_APP_TAG
  type: 'RESULT'
  payload: {
    runId: number
    challengeId: number
    result: RunResult
  }
}

export type ParentToIframeMessage = RunMessage
export type IframeToParentMessage = ReadyMessage | LogMessage | ResultMessage

/** Valida o formato básico de uma mensagem vinda do iframe. */
export function isIframeMessage(data: unknown): data is IframeToParentMessage {
  if (typeof data !== 'object' || data === null) return false
  const d = data as Record<string, unknown>
  if (d.app !== MESSAGE_APP_TAG) return false
  return d.type === 'READY' || d.type === 'LOG' || d.type === 'RESULT'
}
