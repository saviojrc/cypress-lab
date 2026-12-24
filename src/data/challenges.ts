import type { Challenge } from '../types/runner'

/**
 * Os 10 desafios do Cypress Lab.
 *
 * Convenções:
 * - `html` é o conteúdo interno do card; o runtime envolve em
 *   <section data-challenge="N" id="desafio-N">.
 * - `script` roda numa IIFE com `root` = a section do desafio,
 *   então todos os seletores internos usam root.querySelector
 *   (isolamento total no modo "Todos os 10").
 * - `validateDom` é função pura (só usa `doc`): ela é serializada
 *   e executada dentro do iframe.
 * - Todos os ids de elementos são únicos entre os 10 desafios.
 */
export const CHALLENGES: Challenge[] = [
  {
    id: 1,
    title: 'Login simples',
    statement:
      'Digite o e-mail qa@teste.com e a senha 123456, clique em Entrar e valide que a mensagem "Login realizado com sucesso!" ficou visível.',
    hint: 'Use cy.get() com o atributo data-cy: digite nos campos [data-cy="email"] e [data-cy="senha"], clique em [data-cy="btn-entrar"] e valide [data-cy="msg-sucesso"] com .should(\'be.visible\').',
    starterCode: `// Desafio 1 — Login simples
// Objetivo: entrar com qa@teste.com / 123456 e validar a mensagem de sucesso.
//
// Comandos úteis:
//   cy.get('[data-cy="email"]').type('...')
//   cy.get('[data-cy="btn-entrar"]').click()
//   cy.get('[data-cy="msg-sucesso"]').should('be.visible')

// Escreva seu código abaixo:
`,
    solution: `cy.get('[data-cy="email"]').type('qa@teste.com')
cy.get('[data-cy="senha"]').type('123456')
cy.get('[data-cy="btn-entrar"]').click()
cy.get('[data-cy="msg-sucesso"]')
  .should('be.visible')
  .and('contain.text', 'Login realizado com sucesso!')`,
    html: `<form data-form-login novalidate>
  <div class="mb-3">
    <label class="form-label" for="d1-email">E-mail</label>
    <input id="d1-email" data-cy="email" type="email" class="form-control" placeholder="qa@teste.com" autocomplete="off">
  </div>
  <div class="mb-3">
    <label class="form-label" for="d1-senha">Senha</label>
    <input id="d1-senha" data-cy="senha" type="password" class="form-control" placeholder="Sua senha" autocomplete="off">
  </div>
  <button type="submit" class="btn btn-primary" data-cy="btn-entrar">Entrar</button>
</form>
<div class="alert alert-success mt-3" role="alert" data-cy="msg-sucesso" style="display:none">Login realizado com sucesso!</div>
<div class="alert alert-danger mt-3" role="alert" data-cy="msg-erro" style="display:none">Credenciais inválidas. Verifique e-mail e senha.</div>`,
    script: `var form = root.querySelector('[data-form-login]');
var email = root.querySelector('[data-cy="email"]');
var senha = root.querySelector('[data-cy="senha"]');
var ok = root.querySelector('[data-cy="msg-sucesso"]');
var erro = root.querySelector('[data-cy="msg-erro"]');
function tentarLogin(e) {
  if (e) e.preventDefault();
  var valido = email.value === 'qa@teste.com' && senha.value === '123456';
  ok.style.display = valido ? 'block' : 'none';
  erro.style.display = valido ? 'none' : 'block';
}
form.addEventListener('submit', tentarLogin);
root.querySelector('[data-cy="btn-entrar"]').addEventListener('click', tentarLogin);`,
    validateDom: (doc) => {
      const el = doc.querySelector('[data-challenge="1"] [data-cy="msg-sucesso"]')
      if (!el) return false
      const style = (el as HTMLElement).style
      return style.display !== 'none' && (el.textContent || '').indexOf('Login realizado com sucesso') !== -1
    },
  },
  {
    id: 2,
    title: 'Limpar e editar campo',
    statement:
      'O campo Nome do usuário já vem preenchido com "Nome Antigo". Limpe o campo, digite "Maria QA", clique em Salvar e valide o novo valor com .should(\'have.value\', \'Maria QA\').',
    hint: 'Encadeie .clear() e .type() no mesmo cy.get(\'#nome-usuario\'). Depois clique no botão Salvar e repita o cy.get para validar com have.value.',
    starterCode: `// Desafio 2 — Limpar e editar campo
// Objetivo: trocar "Nome Antigo" por "Maria QA" e salvar.
//
// Comandos úteis:
//   cy.get('#nome-usuario').clear().type('Maria QA')
//   .should('have.value', 'Maria QA')

// Escreva seu código abaixo:
`,
    solution: `cy.get('#nome-usuario').clear().type('Maria QA')
cy.get('[data-cy="btn-salvar-nome"]').click()
cy.get('#nome-usuario').should('have.value', 'Maria QA')
cy.get('[data-cy="msg-salvo"]').should('be.visible')`,
    html: `<div class="mb-3">
  <label class="form-label" for="nome-usuario">Nome do usuário</label>
  <input id="nome-usuario" type="text" class="form-control" value="Nome Antigo" autocomplete="off">
</div>
<button type="button" class="btn btn-primary" data-cy="btn-salvar-nome">Salvar</button>
<div class="alert alert-success mt-3" role="alert" data-cy="msg-salvo" style="display:none">Nome salvo com sucesso!</div>`,
    script: `var btn = root.querySelector('[data-cy="btn-salvar-nome"]');
var msg = root.querySelector('[data-cy="msg-salvo"]');
btn.addEventListener('click', function () { msg.style.display = 'block'; });`,
    validateDom: (doc) => {
      const input = doc.querySelector('[data-challenge="2"] #nome-usuario') as HTMLInputElement | null
      const msg = doc.querySelector('[data-challenge="2"] [data-cy="msg-salvo"]') as HTMLElement | null
      if (!input || !msg) return false
      return input.value === 'Maria QA' && msg.style.display !== 'none'
    },
  },
  {
    id: 3,
    title: 'Botão habilitado/desabilitado',
    statement:
      'O botão Continuar começa desabilitado. Valide que ele está disabled, marque o checkbox "Li e aceito os termos de uso", valide que o botão ficou enabled e clique nele.',
    hint: 'Use .should(\'be.disabled\') antes de marcar o checkbox #aceitar-termos com .check(). Depois valide .should(\'be.enabled\') e só então .click().',
    starterCode: `// Desafio 3 — Botão habilitado/desabilitado
// Objetivo: aceitar os termos para habilitar o botão Continuar e clicar.
//
// Comandos úteis:
//   .should('be.disabled') / .should('be.enabled')
//   cy.get('#aceitar-termos').check()

// Escreva seu código abaixo:
`,
    solution: `cy.get('[data-cy="btn-continuar"]').should('be.disabled')
cy.get('#aceitar-termos').check()
cy.get('[data-cy="btn-continuar"]').should('be.enabled').click()
cy.get('[data-cy="msg-continuar"]').should('be.visible')`,
    html: `<div class="form-check mb-3">
  <input class="form-check-input" type="checkbox" id="aceitar-termos">
  <label class="form-check-label" for="aceitar-termos">Li e aceito os termos de uso</label>
</div>
<button type="button" class="btn btn-primary" data-cy="btn-continuar" disabled>Continuar</button>
<div class="alert alert-success mt-3" role="alert" data-cy="msg-continuar" style="display:none">Você continuou para a próxima etapa!</div>`,
    script: `var chk = root.querySelector('#aceitar-termos');
var btn = root.querySelector('[data-cy="btn-continuar"]');
var msg = root.querySelector('[data-cy="msg-continuar"]');
chk.addEventListener('change', function () { btn.disabled = !chk.checked; });
btn.addEventListener('click', function () { msg.style.display = 'block'; });`,
    validateDom: (doc) => {
      const chk = doc.querySelector('[data-challenge="3"] #aceitar-termos') as HTMLInputElement | null
      const btn = doc.querySelector('[data-challenge="3"] [data-cy="btn-continuar"]') as HTMLButtonElement | null
      const msg = doc.querySelector('[data-challenge="3"] [data-cy="msg-continuar"]') as HTMLElement | null
      if (!chk || !btn || !msg) return false
      return chk.checked === true && btn.disabled === false && msg.style.display !== 'none'
    },
  },
  {
    id: 4,
    title: 'Checkbox e Radio',
    statement:
      'Nos interesses, marque "Cypress" e desmarque "API" (que já vem marcado). No nível, escolha o radio "Pleno". Valide tudo com be.checked / not.be.checked.',
    hint: 'Cada input tem um id próprio: #int-cypress, #int-api, #int-mobile e #nivel-junior, #nivel-pleno, #nivel-senior. Use .check() e .uncheck() encadeados com .should().',
    starterCode: `// Desafio 4 — Checkbox e Radio
// Objetivo: Cypress marcado, API desmarcado e nível Pleno selecionado.
//
// Comandos úteis:
//   cy.get('#int-cypress').check().should('be.checked')
//   cy.get('#int-api').uncheck().should('not.be.checked')

// Escreva seu código abaixo:
`,
    solution: `cy.get('#int-cypress').check().should('be.checked')
cy.get('#int-api').uncheck().should('not.be.checked')
cy.get('#nivel-pleno').check().should('be.checked')`,
    html: `<p class="fw-semibold mb-2">Interesses</p>
<div class="form-check">
  <input class="form-check-input" type="checkbox" id="int-cypress" value="Cypress">
  <label class="form-check-label" for="int-cypress">Cypress</label>
</div>
<div class="form-check">
  <input class="form-check-input" type="checkbox" id="int-api" value="API" checked>
  <label class="form-check-label" for="int-api">API</label>
</div>
<div class="form-check mb-3">
  <input class="form-check-input" type="checkbox" id="int-mobile" value="Mobile">
  <label class="form-check-label" for="int-mobile">Mobile</label>
</div>
<p class="fw-semibold mb-2">Nível</p>
<div class="form-check">
  <input class="form-check-input" type="radio" name="nivel-d4" id="nivel-junior" value="Junior">
  <label class="form-check-label" for="nivel-junior">Junior</label>
</div>
<div class="form-check">
  <input class="form-check-input" type="radio" name="nivel-d4" id="nivel-pleno" value="Pleno">
  <label class="form-check-label" for="nivel-pleno">Pleno</label>
</div>
<div class="form-check">
  <input class="form-check-input" type="radio" name="nivel-d4" id="nivel-senior" value="Senior">
  <label class="form-check-label" for="nivel-senior">Senior</label>
</div>`,
    script: `// Este desafio não tem comportamento dinâmico próprio:
// o estado dos checkboxes e radios é o próprio objetivo,
// e o validateDom lê esse estado direto do DOM.`,
    validateDom: (doc) => {
      const cy = doc.querySelector('[data-challenge="4"] #int-cypress') as HTMLInputElement | null
      const api = doc.querySelector('[data-challenge="4"] #int-api') as HTMLInputElement | null
      const pleno = doc.querySelector('[data-challenge="4"] #nivel-pleno') as HTMLInputElement | null
      if (!cy || !api || !pleno) return false
      return cy.checked === true && api.checked === false && pleno.checked === true
    },
  },
  {
    id: 5,
    title: 'Select / Dropdown',
    statement:
      'Selecione o plano "Pro" no dropdown e valide que o select ficou com o valor \'pro\' e que o resumo mostra o preço do plano Pro (R$ 79,90).',
    hint: 'Use .select(\'pro\') no cy.get(\'[data-cy="plano"]\'). O .select() aceita o value da option ou o texto visível dela.',
    starterCode: `// Desafio 5 — Select / Dropdown
// Objetivo: escolher o plano Pro e validar valor e resumo.
//
// Comandos úteis:
//   cy.get('[data-cy="plano"]').select('pro')
//   .should('have.value', 'pro')

// Escreva seu código abaixo:
`,
    solution: `cy.get('[data-cy="plano"]').select('pro')
cy.get('[data-cy="plano"]').should('have.value', 'pro')
cy.get('[data-cy="resumo-plano"]').should('contain.text', 'R$ 79,90')`,
    html: `<div class="mb-3">
  <label class="form-label" for="d5-plano">Escolha o plano</label>
  <select id="d5-plano" class="form-select" data-cy="plano">
    <option value="basico">Básico</option>
    <option value="pro">Pro</option>
    <option value="enterprise">Enterprise</option>
  </select>
</div>
<p class="mb-0">Resumo: <strong data-cy="resumo-plano">Básico — R$ 29,90/mês</strong></p>`,
    script: `var sel = root.querySelector('[data-cy="plano"]');
var resumo = root.querySelector('[data-cy="resumo-plano"]');
var textos = {
  basico: 'Básico — R$ 29,90/mês',
  pro: 'Pro — R$ 79,90/mês',
  enterprise: 'Enterprise — R$ 199,90/mês'
};
sel.addEventListener('change', function () { resumo.textContent = textos[sel.value] || ''; });`,
    validateDom: (doc) => {
      const sel = doc.querySelector('[data-challenge="5"] [data-cy="plano"]') as HTMLSelectElement | null
      const resumo = doc.querySelector('[data-challenge="5"] [data-cy="resumo-plano"]')
      if (!sel || !resumo) return false
      return sel.value === 'pro' && (resumo.textContent || '').indexOf('79,90') !== -1
    },
  },
  {
    id: 6,
    title: 'Carregamento assíncrono (retry-ability)',
    statement:
      'Clique em "Carregar dados" e valide que o resultado "Dados carregados com sucesso!" aparece. Os dados demoram ~1,2s para chegar: NÃO use cy.wait() — confie no retry automático do Cypress.',
    hint: 'O cy.get() e o .should() do Cypress tentam de novo sozinhos até o elemento existir (retry-ability). Escreva a asserção direto, sem cy.wait(): o simulador repete a busca a cada 80ms por até 3000ms.',
    starterCode: `// Desafio 6 — Carregamento assíncrono (retry-ability)
// Objetivo: clicar em Carregar dados e validar o resultado que chega depois.
//
// Regra do desafio: NÃO use cy.wait().
// O .should() repete a verificação sozinho até passar (retry-ability).

// Escreva seu código abaixo:
`,
    solution: `cy.get('[data-cy="btn-carregar"]').click()
cy.get('[data-cy="resultado-async"]')
  .should('be.visible')
  .and('have.text', 'Dados carregados com sucesso!')`,
    html: `<button type="button" class="btn btn-primary" data-cy="btn-carregar">Carregar dados</button>
<div class="mt-3" data-cy="area-resultado">
  <div data-cy="spinner" style="display:none">
    <div class="spinner-border text-primary" role="status"><span class="visually-hidden">Carregando...</span></div>
    <span class="ms-2">Buscando dados...</span>
  </div>
</div>`,
    script: `var btn = root.querySelector('[data-cy="btn-carregar"]');
var area = root.querySelector('[data-cy="area-resultado"]');
var spinner = root.querySelector('[data-cy="spinner"]');
btn.addEventListener('click', function () {
  spinner.style.display = 'block';
  var antigo = root.querySelector('[data-cy="resultado-async"]');
  if (antigo) antigo.remove();
  setTimeout(function () {
    spinner.style.display = 'none';
    var div = document.createElement('div');
    div.className = 'alert alert-success';
    div.setAttribute('data-cy', 'resultado-async');
    div.setAttribute('role', 'alert');
    div.textContent = 'Dados carregados com sucesso!';
    area.appendChild(div);
  }, 1200);
});`,
    validateDom: (doc) => {
      const el = doc.querySelector('[data-challenge="6"] [data-cy="resultado-async"]') as HTMLElement | null
      if (!el) return false
      return el.style.display !== 'none' && (el.textContent || '').trim() === 'Dados carregados com sucesso!'
    },
  },
  {
    id: 7,
    title: 'Lista dinâmica (To-Do)',
    statement:
      'Adicione a tarefa "Testar API", depois remova o primeiro item da lista. No fim, a lista deve ter exatamente 2 itens e conter "Testar API".',
    hint: 'Digite em [data-cy="nova-tarefa"], clique em [data-cy="btn-add"] e use cy.get(\'[data-cy="lista-tarefas"] li\') com .should(\'have.length\', ...). Para remover, use .first().find(\'button\').click().',
    starterCode: `// Desafio 7 — Lista dinâmica (To-Do)
// Objetivo: adicionar "Testar API", remover 1 item e terminar com 2 itens.
//
// Comandos úteis:
//   cy.get('[data-cy="lista-tarefas"] li').should('have.length', 2)
//   .first().find('button').click()

// Escreva seu código abaixo:
`,
    solution: `cy.get('[data-cy="nova-tarefa"]').type('Testar API')
cy.get('[data-cy="btn-add"]').click()
cy.get('[data-cy="lista-tarefas"] li').should('have.length', 3)
cy.get('[data-cy="lista-tarefas"] li').first().find('button').click()
cy.get('[data-cy="lista-tarefas"] li').should('have.length', 2)
cy.contains('Testar API').should('be.visible')`,
    html: `<div class="input-group mb-3">
  <input type="text" class="form-control" placeholder="Nova tarefa" data-cy="nova-tarefa" aria-label="Nova tarefa">
  <button type="button" class="btn btn-primary" data-cy="btn-add">Adicionar</button>
</div>
<ul class="list-group" data-cy="lista-tarefas">
  <li class="list-group-item d-flex justify-content-between align-items-center">
    <span>Estudar Cypress</span>
    <button type="button" class="btn btn-sm btn-outline-danger btn-remover">Remover</button>
  </li>
  <li class="list-group-item d-flex justify-content-between align-items-center">
    <span>Revisar seletores</span>
    <button type="button" class="btn btn-sm btn-outline-danger btn-remover">Remover</button>
  </li>
</ul>`,
    script: `var input = root.querySelector('[data-cy="nova-tarefa"]');
var btnAdd = root.querySelector('[data-cy="btn-add"]');
var lista = root.querySelector('[data-cy="lista-tarefas"]');
function criarItem(texto) {
  var li = document.createElement('li');
  li.className = 'list-group-item d-flex justify-content-between align-items-center';
  var span = document.createElement('span');
  span.textContent = texto;
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn-sm btn-outline-danger btn-remover';
  btn.textContent = 'Remover';
  li.appendChild(span);
  li.appendChild(btn);
  return li;
}
btnAdd.addEventListener('click', function () {
  var texto = input.value.trim();
  if (!texto) return;
  lista.appendChild(criarItem(texto));
  input.value = '';
});
lista.addEventListener('click', function (e) {
  var alvo = e.target;
  if (alvo && alvo.classList && alvo.classList.contains('btn-remover')) {
    var li = alvo.closest('li');
    if (li) li.remove();
  }
});`,
    validateDom: (doc) => {
      const itens = doc.querySelectorAll('[data-challenge="7"] [data-cy="lista-tarefas"] li')
      if (itens.length !== 2) return false
      let achou = false
      itens.forEach((li) => {
        if ((li.textContent || '').indexOf('Testar API') !== -1) achou = true
      })
      return achou
    },
  },
  {
    id: 8,
    title: 'Modal Bootstrap e Alerta',
    statement:
      'Clique em "Abrir confirmação" para abrir o modal, clique em "Confirmar" dentro do modal e valide que o alerta "Ação confirmada!" ficou visível.',
    hint: 'O botão [data-cy="btn-confirmar"] está dentro do modal. Mesmo com o modal fechado no DOM, o cy.get() o encontra; depois de abrir o modal, clique nele e valide [data-cy="alerta-confirmacao"].',
    starterCode: `// Desafio 8 — Modal Bootstrap e Alerta
// Objetivo: abrir o modal, confirmar e validar o alerta "Ação confirmada!".
//
// Comandos úteis:
//   cy.get('[data-cy="btn-abrir-modal"]').click()
//   cy.get('[data-cy="btn-confirmar"]').click()

// Escreva seu código abaixo:
`,
    solution: `cy.get('[data-cy="btn-abrir-modal"]').click()
cy.get('[data-cy="btn-confirmar"]').click()
cy.get('[data-cy="alerta-confirmacao"]')
  .should('be.visible')
  .and('have.text', 'Ação confirmada!')`,
    html: `<button type="button" class="btn btn-primary" data-cy="btn-abrir-modal">Abrir confirmação</button>
<div class="alert alert-success mt-3" role="alert" data-cy="alerta-confirmacao" style="display:none">Ação confirmada!</div>
<div class="modal fade" id="modal-d8" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog">
    <div class="modal-content">
      <div class="modal-header">
        <h5 class="modal-title">Confirmar ação</h5>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Fechar"></button>
      </div>
      <div class="modal-body">Tem certeza de que deseja confirmar esta ação?</div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
        <button type="button" class="btn btn-primary" data-cy="btn-confirmar">Confirmar</button>
      </div>
    </div>
  </div>
</div>`,
    script: `var btnAbrir = root.querySelector('[data-cy="btn-abrir-modal"]');
var btnConfirmar = root.querySelector('[data-cy="btn-confirmar"]');
var modalEl = root.querySelector('#modal-d8');
var alerta = root.querySelector('[data-cy="alerta-confirmacao"]');
function abrirModal() {
  if (window.bootstrap && window.bootstrap.Modal) {
    window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
  } else {
    modalEl.classList.add('show');
    modalEl.style.display = 'block';
    modalEl.removeAttribute('aria-hidden');
  }
}
function fecharModal() {
  if (window.bootstrap && window.bootstrap.Modal) {
    var inst = window.bootstrap.Modal.getInstance(modalEl);
    if (inst) inst.hide();
  }
  modalEl.classList.remove('show');
  modalEl.style.display = 'none';
  modalEl.setAttribute('aria-hidden', 'true');
}
btnAbrir.addEventListener('click', abrirModal);
btnConfirmar.addEventListener('click', function () {
  fecharModal();
  alerta.style.display = 'block';
});`,
    validateDom: (doc) => {
      const el = doc.querySelector('[data-challenge="8"] [data-cy="alerta-confirmacao"]') as HTMLElement | null
      if (!el) return false
      return el.style.display !== 'none' && (el.textContent || '').indexOf('Ação confirmada!') !== -1
    },
  },
  {
    id: 9,
    title: 'Tabela com filtro',
    statement:
      'Digite "Carla" no campo de filtro da tabela e valide que sobrou exatamente 1 linha no corpo da tabela (a da Carla Mendes).',
    hint: 'O filtro reage ao evento input a cada tecla. Digite com .type() em [data-cy="filtro-tabela"] e depois use cy.get(\'tbody tr\').should(\'have.length\', 1).',
    starterCode: `// Desafio 9 — Tabela com filtro
// Objetivo: filtrar por "Carla" e sobrar exatamente 1 linha na tabela.
//
// Comandos úteis:
//   cy.get('[data-cy="filtro-tabela"]').type('Carla')
//   cy.get('tbody tr').should('have.length', 1)

// Escreva seu código abaixo:
`,
    solution: `cy.get('[data-cy="filtro-tabela"]').type('Carla')
cy.get('tbody tr').should('have.length', 1)
cy.contains('Carla Mendes').should('be.visible')`,
    html: `<div class="mb-3">
  <label class="form-label" for="d9-filtro">Filtrar por nome</label>
  <input id="d9-filtro" type="text" class="form-control" placeholder="Digite um nome..." data-cy="filtro-tabela" autocomplete="off">
</div>
<table class="table table-striped table-bordered mb-0">
  <thead>
    <tr><th>Nome</th><th>Cargo</th><th>Cidade</th></tr>
  </thead>
  <tbody data-cy="corpo-tabela"></tbody>
</table>`,
    script: `var dados = [
  ['Ana Souza', 'QA', 'Fortaleza'],
  ['Bruno Lima', 'Desenvolvedor', 'Recife'],
  ['Carla Mendes', 'QA', 'Fortaleza'],
  ['Diego Alves', 'Product Owner', 'Natal'],
  ['Elisa Rocha', 'Desenvolvedora', 'João Pessoa']
];
var input = root.querySelector('[data-cy="filtro-tabela"]');
var tbody = root.querySelector('[data-cy="corpo-tabela"]');
function render(filtro) {
  tbody.innerHTML = '';
  dados.filter(function (linha) {
    return linha[0].toLowerCase().indexOf(filtro.toLowerCase()) !== -1;
  }).forEach(function (linha) {
    var tr = document.createElement('tr');
    linha.forEach(function (cel) {
      var td = document.createElement('td');
      td.textContent = cel;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
}
input.addEventListener('input', function () { render(input.value); });
render('');`,
    validateDom: (doc) => {
      const linhas = doc.querySelectorAll('[data-challenge="9"] tbody tr')
      if (linhas.length !== 1) return false
      return (linhas[0].textContent || '').indexOf('Carla') !== -1
    },
  },
  {
    id: 10,
    title: 'Mini-checkout com cupom',
    statement:
      'Aplique o cupom CYPRESS10 (10% de desconto), valide que o total virou "R$ 180,00", clique em Finalizar compra e valide a mensagem de pedido finalizado.',
    hint: 'Digite o cupom em [data-cy="cupom"], clique em [data-cy="btn-aplicar"] e valide [data-cy="total"] com .should(\'have.text\', \'R$ 180,00\'). Depois finalize com [data-cy="btn-finalizar"].',
    starterCode: `// Desafio 10 — Mini-checkout com cupom
// Objetivo: aplicar CYPRESS10, validar o total R$ 180,00 e finalizar.
//
// Comandos úteis:
//   cy.get('[data-cy="cupom"]').type('CYPRESS10')
//   cy.get('[data-cy="total"]').should('have.text', 'R$ 180,00')

// Escreva seu código abaixo:
`,
    solution: `cy.get('[data-cy="cupom"]').type('CYPRESS10')
cy.get('[data-cy="btn-aplicar"]').click()
cy.get('[data-cy="total"]').should('have.text', 'R$ 180,00')
cy.get('[data-cy="btn-finalizar"]').click()
cy.get('[data-cy="pedido-sucesso"]').should('be.visible')`,
    html: `<ul class="list-group mb-3">
  <li class="list-group-item d-flex justify-content-between">
    <span>Curso de Cypress (produto)</span>
    <span data-cy="preco-produto">R$ 200,00</span>
  </li>
  <li class="list-group-item d-flex justify-content-between">
    <strong>Total</strong>
    <strong data-cy="total">R$ 200,00</strong>
  </li>
</ul>
<div class="input-group mb-3">
  <input type="text" class="form-control" placeholder="Cupom de desconto" data-cy="cupom" aria-label="Cupom de desconto">
  <button type="button" class="btn btn-outline-primary" data-cy="btn-aplicar">Aplicar</button>
</div>
<p class="small" data-cy="cupom-msg" style="display:none"></p>
<button type="button" class="btn btn-success w-100" data-cy="btn-finalizar">Finalizar compra</button>
<div class="alert alert-success mt-3" role="alert" data-cy="pedido-sucesso" style="display:none">Pedido finalizado com sucesso!</div>`,
    script: `var input = root.querySelector('[data-cy="cupom"]');
var btnAplicar = root.querySelector('[data-cy="btn-aplicar"]');
var btnFinalizar = root.querySelector('[data-cy="btn-finalizar"]');
var total = root.querySelector('[data-cy="total"]');
var msg = root.querySelector('[data-cy="cupom-msg"]');
var sucesso = root.querySelector('[data-cy="pedido-sucesso"]');
btnAplicar.addEventListener('click', function () {
  if (input.value.trim().toUpperCase() === 'CYPRESS10') {
    total.textContent = 'R$ 180,00';
    msg.textContent = 'Cupom aplicado: 10% de desconto.';
    msg.className = 'small text-success';
  } else {
    msg.textContent = 'Cupom inválido.';
    msg.className = 'small text-danger';
  }
  msg.style.display = 'block';
});
btnFinalizar.addEventListener('click', function () { sucesso.style.display = 'block'; });`,
    validateDom: (doc) => {
      const total = doc.querySelector('[data-challenge="10"] [data-cy="total"]')
      const sucesso = doc.querySelector('[data-challenge="10"] [data-cy="pedido-sucesso"]') as HTMLElement | null
      if (!total || !sucesso) return false
      return (total.textContent || '').trim() === 'R$ 180,00' && sucesso.style.display !== 'none'
    },
  },
]
