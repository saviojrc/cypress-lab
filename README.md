# Cypress Lab — Treinador Interativo de Cypress

Playground em português (pt-BR) para treinar comandos Cypress sem instalar
nada: o aluno escreve o código à esquerda (editor estilo VS Code) e executa
contra uma página de treino isolada à direita, com 10 desafios progressivos.

> **Transparência:** o Cypress real não roda no navegador. O Cypress Lab é um
> **simulador** fiel: fila de comandos FIFO, retry-ability (80ms até 3000ms),
> eventos reais de teclado/formulário e mensagens de erro didáticas. As
> limitações estão listadas no botão **?** dentro do app.

## Stack

- React + TypeScript (strict) + Vite — **sem** Next.js/React Native/Expo
- Editor: CodeMirror 6 (tema One Dark) com atalho `Ctrl/Cmd+Enter`
- Ícones: lucide-react
- Página de treino: `<iframe srcdoc>` isolado com **Bootstrap 5.3.3 somente
  dentro do iframe** (a página pai não carrega Bootstrap)
- Comunicação pai ↔ iframe: `postMessage` com contrato tipado
  (`src/types/runner.ts`), validação de origem, tipo e formato
- Execução protegida por `try/catch` e timeout global de 10s; nenhum código
  é lido de parâmetros da URL

## Rodar localmente

```bash
npm install
npm run dev
```

## Checagens

```bash
npm run typecheck   # tsc --noEmit
npm run build       # typecheck + build de produção em dist/
npm run validate    # executa as 10 soluções oficiais no motor (jsdom),
                    # nos modos Foco e Todos os 10, e confere validateDom
```

## Publicar no GitHub Pages

1. Envie o projeto para um repositório no GitHub.
2. No repositório: **Settings → Pages → Build and deployment → Source:
   GitHub Actions**.
3. Faça push na branch `main` (ou dispare o workflow manualmente em
   **Actions → Deploy Cypress Lab no GitHub Pages → Run workflow**).
4. O workflow `.github/workflows/deploy.yml` (actions oficiais) instala,
   compila e publica o conteúdo de `dist/`.

O `vite.config.ts` usa `base: './'`, então o app funciona em qualquer
subcaminho do Pages (ex.: `https://usuario.github.io/cypress-lab/`).

## Estrutura

```text
src/
├── types/runner.ts        # Contrato postMessage, LogEntry, Challenge, RunResult
├── data/challenges.ts     # Os 10 desafios (HTML, JS, dica, solução, validateDom)
├── engine/iframeRuntime.ts# HTML do iframe (Bootstrap) + motor simulado `cy`
├── components/            # Header, ChallengeCard, CodeEditor, CommandLog,
│                          # PreviewPane, HtmlInspector, HelpModal
├── App.tsx                # Orquestração, divisores, abas mobile, progresso
└── styles/global.css      # Tema VS Code Dark+ / Bootstrap claro, layout
```
