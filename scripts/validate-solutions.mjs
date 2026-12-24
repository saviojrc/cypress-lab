/**
 * Conferência das soluções do Cypress Lab.
 *
 * Para cada um dos 10 desafios, verifica:
 *  1. (estático) Todo seletor usado em cy.get()/.find() da `solucao` existe
 *     no HTML inicial do desafio — ou é criado dinamicamente pelo script do
 *     próprio desafio (nesse caso, quem prova é a execução).
 *  2. (estático) Todo texto de cy.contains() existe no HTML inicial, no
 *     script do desafio ou é digitado pela própria solução (.type()).
 *  3. (negativo) O validateDom retorna FALSE no DOM inicial (objetivo não
 *     pode nascer cumprido).
 *  4. (dinâmico) A `solucao` é executada pelo motor `cy` real do projeto
 *     (em jsdom, com o mesmo HTML gerado por buildIframeHtml) nos modos
 *     'foco' e 'todos', e o resultado precisa ser: ok=true,
 *     assertionCount>=1, domValid=true, completed=true.
 *
 * Uso: npm run validate
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { JSDOM } from 'jsdom'

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = mkdtempSync(join(tmpdir(), 'cypress-lab-validate-'))
const bundlePath = join(outDir, 'bundle.mjs')

execFileSync(
  join(projectRoot, 'node_modules', '.bin', 'esbuild'),
  [
    join(projectRoot, 'scripts', 'validate-entry.ts'),
    '--bundle',
    '--format=esm',
    '--platform=node',
    `--outfile=${bundlePath}`,
  ],
  { stdio: 'inherit' },
)

const { CHALLENGES, buildIframeHtml } = await import(pathToFileURL(bundlePath).href)

/* ------------------------- checagens estáticas ------------------------- */

function extractAll(regex, text) {
  const out = []
  let m
  while ((m = regex.exec(text)) !== null) out.push(m[1])
  return out
}

function staticChecks(challenge, docTodos) {
  const problems = []
  const section = docTodos.querySelector(`[data-challenge="${challenge.id}"]`)
  if (!section) {
    return [`section [data-challenge="${challenge.id}"] não encontrada no modo 'todos'`]
  }
  const selectors = [
    ...extractAll(/cy\.get\(\s*'([^']+)'/g, challenge.solution),
    ...extractAll(/cy\.get\(\s*"([^"]+)"/g, challenge.solution),
    ...extractAll(/\.find\(\s*'([^']+)'/g, challenge.solution),
    ...extractAll(/\.find\(\s*"([^"]+)"/g, challenge.solution),
  ]
  for (const sel of selectors) {
    let found = 0
    try {
      found = section.querySelectorAll(sel).length
    } catch {
      problems.push(`seletor inválido na solução: ${sel}`)
      continue
    }
    if (found === 0) {
      // Pode ser elemento criado dinamicamente pelo script do desafio?
      const dataCy = sel.match(/data-cy="([^"]+)"/)
      const lastTagMatch = sel.trim().split(/\s+/).pop().match(/^([a-zA-Z][a-zA-Z0-9-]*)/)
      const lastTag = lastTagMatch ? lastTagMatch[1] : null
      const dynamic =
        (dataCy && challenge.script.includes(dataCy[1])) ||
        challenge.script.includes(sel) ||
        (lastTag !== null &&
          (challenge.script.includes(`createElement('${lastTag}')`) ||
            challenge.script.includes(`createElement("${lastTag}")`)))
      if (!dynamic) {
        problems.push(`seletor não encontrado no HTML inicial nem criado pelo script: ${sel}`)
      }
    }
  }
  const containsTexts = extractAll(/cy\.contains\(\s*'([^']+)'/g, challenge.solution)
  const typedTexts = extractAll(/\.type\(\s*'([^']+)'/g, challenge.solution)
  for (const text of containsTexts) {
    const inDom = (section.textContent || '').includes(text)
    const inScript = challenge.script.includes(text)
    const typed = typedTexts.some((t) => t === text)
    if (!inDom && !inScript && !typed) {
      problems.push(`texto de cy.contains() não localizado (DOM/script/digitação): "${text}"`)
    }
  }
  // Controle negativo: objetivo não pode nascer cumprido.
  let initialValid = null
  try {
    initialValid = challenge.validateDom(docTodos)
  } catch (e) {
    problems.push(`validateDom lançou erro no DOM inicial: ${e.message}`)
  }
  if (initialValid === true) {
    problems.push('validateDom já retorna TRUE no DOM inicial (objetivo pré-cumprido)')
  }
  return problems
}

/* ------------------------- execução dinâmica ------------------------- */

function runSolution(html, challenge, mode) {
  return new Promise((resolve) => {
    const dom = new JSDOM(html, {
      url: 'https://localhost/',
      runScripts: 'dangerously',
      pretendToBeVisual: true,
    })
    const win = dom.window
    const runId = 1
    let settled = false
    const finish = (value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      try {
        win.close()
      } catch {
        /* janela já fechada */
      }
      resolve(value)
    }
    const timer = setTimeout(() => {
      finish({ timeout: true })
    }, 25000)
    win.addEventListener('message', (event) => {
      const data = event.data
      if (!data || data.app !== 'cypress-lab') return
      if (data.type === 'RESULT' && data.payload && data.payload.runId === runId) {
        finish({ result: data.payload.result })
      }
    })
    // Pequena espera para o runtime registrar o listener de mensagens.
    setTimeout(() => {
      win.postMessage(
        {
          app: 'cypress-lab',
          type: 'RUN',
          payload: { runId, code: challenge.solution, challengeId: challenge.id, mode },
        },
        '*',
      )
    }, 250)
  })
}

/* ------------------------- rodada principal ------------------------- */

const htmlTodos = buildIframeHtml(CHALLENGES, 'todos', 1)
const docTodos = new JSDOM(htmlTodos).window.document

let failures = 0
for (const challenge of CHALLENGES) {
  const problems = []

  problems.push(...staticChecks(challenge, docTodos).map((p) => `[estático] ${p}`))

  for (const mode of ['foco', 'todos']) {
    const html =
      mode === 'foco' ? buildIframeHtml(CHALLENGES, 'foco', challenge.id) : htmlTodos
    const outcome = await runSolution(html, challenge, mode)
    if (outcome.timeout) {
      problems.push(`[${mode}] TIMEOUT: a execução não retornou resultado em 25s`)
      continue
    }
    const r = outcome.result
    if (!r.ok) {
      const failEntry = (r.entries || []).find((e) => e.status === 'fail')
      problems.push(
        `[${mode}] execução falhou: ${r.fatalError || (failEntry && failEntry.message) || 'erro sem mensagem'}`,
      )
    }
    if (r.assertionCount < 1) {
      problems.push(`[${mode}] assertionCount=${r.assertionCount} (esperado >= 1)`)
    }
    if (!r.domValid) {
      problems.push(`[${mode}] validateDom=false após executar a solução`)
    }
    if (!r.completed) {
      problems.push(`[${mode}] completed=false`)
    }
  }

  if (problems.length === 0) {
    console.log(`Desafio ${String(challenge.id).padStart(2, '0')} — ${challenge.title}: PASSOU (estático + foco + todos)`)
  } else {
    failures++
    console.log(`Desafio ${String(challenge.id).padStart(2, '0')} — ${challenge.title}: FALHOU`)
    for (const p of problems) console.log(`    - ${p}`)
  }
}

console.log('')
if (failures > 0) {
  console.log(`RESULTADO: ${failures} de ${CHALLENGES.length} desafios com problema.`)
  process.exit(1)
} else {
  console.log(`RESULTADO: os ${CHALLENGES.length} desafios passaram em todas as conferências.`)
}
