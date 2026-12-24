import { useEffect } from 'react'
import { X } from 'lucide-react'

interface HelpModalProps {
  open: boolean
  onClose: () => void
}

const COMMANDS: Array<[string, string]> = [
  ['cy.get(seletor)', 'Busca elementos por seletor CSS (com retry).'],
  ['cy.contains(texto)', 'Busca o elemento que contém o texto (com retry).'],
  ['cy.contains(seletor, texto)', 'Idem, restrito ao seletor.'],
  ['cy.visit(url)', 'Apenas registrado no log (simulado, sem navegar).'],
  ['cy.wait(ms)', 'Espera ms (limitado a 5000ms). Prefira o retry do .should().'],
  ['.find(seletor)', 'Busca descendentes do elemento atual.'],
  ['.first() / .last() / .eq(i)', 'Reduz a lista ao primeiro/último/índice.'],
  ['.click()', 'Clica (falha se o elemento estiver disabled).'],
  ['.type(texto)', 'Digita disparando input/change; suporta {enter} e {backspace}.'],
  ['.clear()', 'Limpa o campo disparando input/change.'],
  ['.check() / .uncheck()', 'Marca/desmarca checkbox ou radio.'],
  ['.select(valor)', 'Seleciona a option pelo value ou pelo texto.'],
  ['.should(...) / .and(...)', 'Asserções com retry-ability.'],
]

const ASSERTIONS = [
  'be.visible',
  'not.be.visible',
  'exist',
  'not.exist',
  'have.value',
  'have.text',
  'contain',
  'contain.text',
  'be.disabled',
  'be.enabled',
  'be.checked',
  'not.be.checked',
  'have.length',
]

export default function HelpModal({ open, onClose }: HelpModalProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h2 id="help-title">Ajuda — Cypress Lab (Simulador)</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar ajuda">
            <X size={19} />
          </button>
        </div>
        <div className="modal-body">
          <p>
            O <strong>Cypress Lab</strong> é um <strong>simulador</strong>: o Cypress de verdade
            não roda dentro do navegador nem no GitHub Pages. Aqui, um motor próprio interpreta
            seus comandos contra uma página de treino isolada, com a mesma fila de comandos e a
            mesma <em>retry-ability</em> (novas tentativas por até 3000ms) do Cypress real.
          </p>

          <h3>Comandos suportados</h3>
          <ul className="help-list">
            {COMMANDS.map(([cmd, desc]) => (
              <li key={cmd}>
                <code>{cmd}</code> — {desc}
              </li>
            ))}
          </ul>

          <h3>Asserções suportadas (.should / .and)</h3>
          <p className="help-chainers">
            {ASSERTIONS.map((a) => (
              <code key={a}>{a}</code>
            ))}
          </p>

          <h3>Limitações do simulador</h3>
          <ul className="help-list">
            <li>
              Sem <code>cy.task()</code>, <code>cy.exec()</code>, <code>cy.origin()</code>,{' '}
              <code>cy.session()</code> e sem leitura real de <code>cy.fixture()</code>.
            </li>
            <li>
              Sem proxy HTTP nem rede real: <code>cy.intercept()</code> e requisições de verdade
              não existem aqui — a página de treino é 100% local.
            </li>
            <li>
              <code>cy.visit()</code> é apenas registrado no log; a navegação nunca sai da página
              de treino.
            </li>
            <li>
              Cada execução tem timeout global de 10 segundos. Comandos fora da lista acima
              falham com uma mensagem explicando o motivo.
            </li>
            <li>
              Você também pode colar um teste completo com <code>describe(...)</code> e{' '}
              <code>it(...)</code>: os blocos são executados normalmente.
            </li>
          </ul>

          <h3>Atalhos e regras</h3>
          <ul className="help-list">
            <li>
              <strong>Ctrl+Enter</strong> (ou <strong>Cmd+Enter</strong>) executa o código do
              editor.
            </li>
            <li>
              <strong>Refazer</strong> recria a página de treino do zero (DOM, eventos e timers
              limpos) e apaga o Command Log.
            </li>
            <li>
              Um desafio só é marcado como concluído com <strong>pelo menos 1 asserção</strong>{' '}
              (.should/.and) <strong>e</strong> o objetivo atingido no DOM. O progresso fica
              salvo no navegador (localStorage).
            </li>
            <li>
              No painel da página, o botão <strong>Ver HTML</strong> mostra o HTML do desafio —
              ótimo para descobrir seletores (<code>data-cy</code>, <code>id</code>, classes).
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
