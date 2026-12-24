// Entrada para o script de validação (scripts/validate-solutions.mjs).
// Reexporta os dados e o gerador de HTML do iframe para que a conferência
// rode EXATAMENTE o mesmo código que vai para o navegador.
import { CHALLENGES } from '../src/data/challenges'
import { buildIframeHtml } from '../src/engine/iframeRuntime'

export { CHALLENGES, buildIframeHtml }
