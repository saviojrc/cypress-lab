import type { Challenge, PreviewMode } from '../types/runner'

/**
 * Gera o HTML completo que roda dentro do <iframe srcdoc>:
 * - Bootstrap 5.3.3 (CSS + bundle JS) carregado SOMENTE aqui dentro;
 * - os cards dos desafios (1 no modo Foco, os 10 no modo Todos);
 * - o motor simulado `cy` (fila FIFO + retry-ability);
 * - a ponte postMessage tipada com o app pai.
 *
 * O Bootstrap nunca é carregado na página pai: um cy.get('button')
 * aqui dentro jamais enxerga os botões do editor.
 */

const BOOTSTRAP_CSS =
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css'
const BOOTSTRAP_JS =
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js'

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function sectionHtml(challenge: Challenge): string {
  return [
    `<section class="cl-section" data-challenge="${challenge.id}" id="desafio-${challenge.id}">`,
    '  <div class="card shadow-sm">',
    '    <div class="card-header d-flex align-items-center gap-2">',
    `      <span class="badge bg-primary">Desafio ${challenge.id}</span>`,
    `      <strong>${escapeHtml(challenge.title)}</strong>`,
    '    </div>',
    '    <div class="card-body">',
    challenge.html,
    '    </div>',
    '  </div>',
    '</section>',
  ].join('\n')
}

function challengeScript(challenge: Challenge): string {
  return [
    '<script>',
    `(function (root) {`,
    '  if (!root) return;',
    challenge.script,
    `})(document.querySelector('[data-challenge="${challenge.id}"]'));`,
    '</' + 'script>',
  ].join('\n')
}

function validateRegistry(challenges: Challenge[]): string {
  const lines = challenges.map(
    (c) => `  window.__validateDom[${c.id}] = ${c.validateDom.toString()};`,
  )
  return [
    '<script>',
    'window.__validateDom = {};',
    ...lines,
    '</' + 'script>',
  ].join('\n')
}

/**
 * Monta o documento completo do iframe para o modo e desafio pedidos.
 * No modo 'foco', só o desafio ativo é renderizado; em 'todos', os 10
 * cards em sequência (cada script isolado na sua própria section).
 */
export function buildIframeHtml(
  challenges: Challenge[],
  mode: PreviewMode,
  activeId: number,
): string {
  const visible =
    mode === 'foco' ? challenges.filter((c) => c.id === activeId) : challenges

  return [
    '<!doctype html>',
    '<html lang="pt-BR">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<link href="${BOOTSTRAP_CSS}" rel="stylesheet">`,
    '<style>',
    '  body { background: #F1F3F5; padding: 16px; }',
    '  .cl-section { scroll-margin-top: 12px; margin-bottom: 20px; }',
    '  .cl-section:last-child { margin-bottom: 0; }',
    '</style>',
    '</head>',
    '<body>',
    ...visible.map(sectionHtml),
    `<script src="${BOOTSTRAP_JS}"></` + 'script>',
    ...visible.map(challengeScript),
    validateRegistry(visible),
    '<script>',
    ENGINE_SCRIPT,
    '</' + 'script>',
    '</body>',
    '</html>',
  ].join('\n')
}

/* ------------------------------------------------------------------ */
/* Motor simulado do Cypress (executado dentro do iframe)              */
/* ------------------------------------------------------------------ */

const ENGINE_SCRIPT = `
(function () {
  'use strict';
  var TAG = 'cypress-lab';
  var DEFAULT_TIMEOUT = 3000;
  var RETRY_INTERVAL = 80;
  var GLOBAL_TIMEOUT = 10000;
  var MAX_WAIT = 5000;

  function now() { return Date.now(); }
  function sleep(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }
  function post(msg) { window.parent.postMessage(msg, '*'); }
  function textOf(el) { return (el.textContent || '').replace(/\\s+/g, ' ').trim(); }

  function getScopeRoot(challengeId) {
    var sec = document.querySelector('[data-challenge="' + challengeId + '"]');
    return sec || document;
  }

  function isVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    if (!document.documentElement.contains(el)) return false;
    var node = el;
    while (node && node.nodeType === 1) {
      var cs = window.getComputedStyle(node);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      node = node.parentElement;
    }
    return true;
  }

  function highlight(el) {
    if (!el || el.nodeType !== 1) return;
    try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    catch (e) { try { el.scrollIntoView(); } catch (e2) { /* sem scroll */ } }
    var prev = el.style.outline;
    el.style.outline = '2px solid #00BF88';
    setTimeout(function () { el.style.outline = prev; }, 450);
  }

  function describeEl(el) {
    if (!el || el.nodeType !== 1) return '';
    var tag = el.tagName.toLowerCase();
    var dt = el.getAttribute && el.getAttribute('data-cy');
    if (dt) return tag + '[data-cy="' + dt + '"]';
    if (el.id) return tag + '#' + el.id;
    return tag;
  }

  function fireInput(el) {
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function fireChange(el) {
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /* ------------------------- consultas ------------------------- */

  function queryGet(ctx, selector) {
    var root = getScopeRoot(ctx.challengeId);
    try {
      return Array.prototype.slice.call(root.querySelectorAll(selector));
    } catch (e) {
      throw new Error('Seletor inválido: "' + selector + '". Verifique a sintaxe do seletor CSS.');
    }
  }

  function queryContains(ctx, selector, text) {
    var root = getScopeRoot(ctx.challengeId);
    var candidates;
    try {
      candidates = selector
        ? Array.prototype.slice.call(root.querySelectorAll(selector))
        : Array.prototype.slice.call(root.querySelectorAll('*'));
    } catch (e) {
      throw new Error('Seletor inválido: "' + selector + '". Verifique a sintaxe do seletor CSS.');
    }
    var matches = candidates.filter(function (el) {
      return (el.textContent || '').indexOf(text) !== -1;
    });
    // Cypress entrega o elemento mais "profundo" que contém o texto.
    var deepest = matches.filter(function (el) {
      return !matches.some(function (other) { return other !== el && el.contains(other); });
    });
    return deepest.slice(0, 1);
  }

  function retryQuery(ctx, queryFn, timeout, desc) {
    var start = now();
    function attempt() {
      if (ctx.cancelled) return Promise.reject(new Error('Execução interrompida.'));
      var res = queryFn();
      if (res && res.length) return Promise.resolve(res);
      if (now() - start >= timeout) {
        return Promise.reject(new Error(
          'Timed out retrying after ' + timeout + 'ms: Expected to find ' + desc + ', but never found it.'
        ));
      }
      return sleep(RETRY_INTERVAL).then(attempt);
    }
    return attempt();
  }

  /* ------------------------- asserções ------------------------- */

  function checkAssertion(chainer, expected, subject) {
    var el = subject && subject.length ? subject[0] : null;
    switch (chainer) {
      case 'be.visible': return !!el && isVisible(el);
      case 'not.be.visible': return !el || !isVisible(el);
      case 'exist': return !!subject && subject.length > 0;
      case 'not.exist': return !subject || subject.length === 0;
      case 'have.value':
        return !!el && 'value' in el && el.value === expected;
      case 'have.text':
        return !!el && textOf(el) === String(expected).replace(/\\s+/g, ' ').trim();
      case 'contain':
      case 'contain.text':
        return !!el && textOf(el).indexOf(String(expected)) !== -1;
      case 'be.disabled': return !!el && el.disabled === true;
      case 'be.enabled': return !!el && !el.disabled;
      case 'be.checked': return !!el && el.checked === true;
      case 'not.be.checked': return !!el && el.checked !== true;
      case 'have.length': return !!subject && subject.length === Number(expected);
      default:
        throw new Error('Asserção não suportada pelo simulador: "' + chainer + '". Toque no botão ? do Cypress Lab para ver a lista de asserções suportadas.');
    }
  }

  var ASSERT_HINTS = {
    'be.visible': 'o elemento existe, mas está oculto (display:none ou visibility:hidden).',
    'not.be.visible': 'o elemento continua visível na página.',
    'exist': 'o elemento não existe no DOM.',
    'not.exist': 'o elemento ainda existe no DOM.',
    'have.value': 'o valor atual do campo é diferente do esperado.',
    'have.text': 'o texto atual do elemento é diferente do esperado.',
    'contain': 'o texto do elemento não contém o trecho esperado.',
    'contain.text': 'o texto do elemento não contém o trecho esperado.',
    'be.disabled': 'o elemento não está desabilitado.',
    'be.enabled': 'o elemento continua desabilitado.',
    'be.checked': 'o elemento não está marcado.',
    'not.be.checked': 'o elemento continua marcado.',
    'have.length': 'a quantidade de elementos encontrados é diferente da esperada.'
  };

  function assertionFailureText(ctx, chainer, expected) {
    var hint = ASSERT_HINTS[chainer] || 'a condição não foi satisfeita.';
    var alvo = ctx.subjectDesc || 'elemento';
    var exp = expected !== undefined ? ' com ' + JSON.stringify(expected) : '';
    return 'Timed out retrying after ' + DEFAULT_TIMEOUT + 'ms: expected ' + alvo +
      ' to satisfy "' + chainer + '"' + exp + ' — ' + hint;
  }

  /* ------------------------- contexto da execução ------------------------- */

  function createRun(runId, challengeId, mode) {
    var ctx = {
      runId: runId,
      challengeId: challengeId,
      mode: mode,
      queue: [],
      entries: [],
      subject: [],
      subjectDesc: '',
      lastQuery: null,
      assertions: 0,
      logId: 0,
      cancelled: false
    };
    ctx.log = function (command, args, status, durationMs, message) {
      var entry = { id: ++ctx.logId, command: command, status: status };
      if (args !== undefined) entry.args = args;
      if (durationMs !== undefined) entry.durationMs = durationMs;
      if (message !== undefined) entry.message = message;
      ctx.entries.push(entry);
      post({ app: TAG, type: 'LOG', payload: { runId: runId, entry: entry } });
    };
    return ctx;
  }

  /* ------------------------- cadeia de comandos ------------------------- */

  function makeChain(ctx) {
    var chain = {};

    function push(name, args, fn) {
      ctx.queue.push({ name: name, args: args, fn: fn });
      return chain;
    }
    chain._push = push;

    chain.find = function (selector, options) {
      var timeout = options && options.timeout ? options.timeout : DEFAULT_TIMEOUT;
      return push('find', selector, function () {
        var t0 = now();
        var parentEls = ctx.subject.slice();
        var parentQuery = ctx.lastQuery;
        var query = function () {
          var base = parentQuery ? parentQuery() : parentEls;
          var out = [];
          base.forEach(function (el) {
            try {
              out = out.concat(Array.prototype.slice.call(el.querySelectorAll(selector)));
            } catch (e) {
              throw new Error('Seletor inválido: "' + selector + '". Verifique a sintaxe do seletor CSS.');
            }
          });
          return out;
        };
        return retryQuery(ctx, query, timeout, "element: '" + selector + "'").then(function (found) {
          ctx.subject = found;
          ctx.lastQuery = query;
          ctx.subjectDesc = "'" + selector + "'";
          if (found.length) highlight(found[0]);
          ctx.log('find', selector, 'pass', now() - t0);
        });
      });
    };

    function sliceChain(name, sliceFn, desc) {
      return push(name, undefined, function () {
        var t0 = now();
        var prevQuery = ctx.lastQuery;
        var prevSubject = ctx.subject.slice();
        ctx.subject = sliceFn(ctx.subject);
        ctx.lastQuery = function () {
          var base = prevQuery ? prevQuery() : prevSubject;
          return sliceFn(base);
        };
        ctx.log(name, desc, 'pass', now() - t0);
        return Promise.resolve();
      });
    }

    chain.first = function () {
      return sliceChain('first', function (arr) { return arr.slice(0, 1); }, undefined);
    };
    chain.last = function () {
      return sliceChain('last', function (arr) { return arr.slice(-1); }, undefined);
    };
    chain.eq = function (index) {
      return sliceChain('eq', function (arr) {
        var i = index < 0 ? arr.length + index : index;
        return i >= 0 && i < arr.length ? [arr[i]] : [];
      }, String(index));
    };

    chain.click = function () {
      return push('click', undefined, function () {
        var t0 = now();
        var el = ctx.subject && ctx.subject.length ? ctx.subject[0] : null;
        if (!el) throw new Error('cy.click() falhou: nenhum elemento no subject. Use cy.get() ou cy.contains() antes do .click().');
        if (el.disabled === true) {
          throw new Error('cy.click() não pôde clicar em ' + describeEl(el) + ': o elemento está desabilitado (disabled). Habilite o elemento antes de clicar.');
        }
        highlight(el);
        el.click();
        ctx.log('click', describeEl(el), 'pass', now() - t0);
        return sleep(30);
      });
    };

    chain.type = function (text) {
      var str = String(text);
      return push('type', JSON.stringify(str), function () {
        var t0 = now();
        var el = ctx.subject && ctx.subject.length ? ctx.subject[0] : null;
        if (!el || !('value' in el)) {
          throw new Error('cy.type() falhou: o subject não é um campo de texto. Use cy.get() em um <input> ou <textarea> antes do .type().');
        }
        if (el.disabled) throw new Error('cy.type() falhou: o campo ' + describeEl(el) + ' está desabilitado (disabled).');
        highlight(el);
        if (typeof el.focus === 'function') el.focus();
        var parts = str.split(/(\\{enter\\}|\\{backspace\\})/g);
        parts.forEach(function (p) {
          if (p === '{enter}') {
            el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
            el.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
            var form = el.closest ? el.closest('form') : null;
            if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
          } else if (p === '{backspace}') {
            el.value = el.value.slice(0, -1);
            fireInput(el);
          } else if (p) {
            el.value += p;
            fireInput(el);
          }
        });
        fireChange(el);
        ctx.log('type', JSON.stringify(str), 'pass', now() - t0);
        return Promise.resolve();
      });
    };

    chain.clear = function () {
      return push('clear', undefined, function () {
        var t0 = now();
        var el = ctx.subject && ctx.subject.length ? ctx.subject[0] : null;
        if (!el || !('value' in el)) {
          throw new Error('cy.clear() falhou: o subject não é um campo de texto. Use cy.get() em um <input> ou <textarea> antes do .clear().');
        }
        if (el.disabled) throw new Error('cy.clear() falhou: o campo ' + describeEl(el) + ' está desabilitado (disabled).');
        highlight(el);
        el.value = '';
        fireInput(el);
        fireChange(el);
        ctx.log('clear', describeEl(el), 'pass', now() - t0);
        return Promise.resolve();
      });
    };

    function setChecked(want, name) {
      return push(name, undefined, function () {
        var t0 = now();
        var el = ctx.subject && ctx.subject.length ? ctx.subject[0] : null;
        if (!el || (el.type !== 'checkbox' && el.type !== 'radio')) {
          throw new Error('cy.' + name + '() falhou: o subject não é um checkbox nem um radio button.');
        }
        if (!want && el.type === 'radio') {
          throw new Error('cy.uncheck() não funciona em radio buttons: para trocar a seleção, marque outro radio do mesmo grupo.');
        }
        if (el.disabled) throw new Error('cy.' + name + '() falhou: o elemento ' + describeEl(el) + ' está desabilitado (disabled).');
        if (el.checked !== want) {
          el.checked = want;
          fireInput(el);
          fireChange(el);
        }
        highlight(el);
        ctx.log(name, describeEl(el), 'pass', now() - t0);
        return Promise.resolve();
      });
    }
    chain.check = function () { return setChecked(true, 'check'); };
    chain.uncheck = function () { return setChecked(false, 'uncheck'); };

    chain.select = function (valueOrText) {
      var wanted = String(valueOrText);
      return push('select', JSON.stringify(wanted), function () {
        var t0 = now();
        var el = ctx.subject && ctx.subject.length ? ctx.subject[0] : null;
        if (!el || el.tagName !== 'SELECT') {
          throw new Error('cy.select() falhou: o subject não é um <select>.');
        }
        var opts = Array.prototype.slice.call(el.options || []);
        var found = null;
        opts.forEach(function (o) { if (!found && (o.value === wanted || textOf(o) === wanted)) found = o; });
        if (!found) {
          throw new Error('cy.select() falhou: nenhuma <option> com valor ou texto "' + wanted + '". Opções disponíveis: ' +
            opts.map(function (o) { return '"' + o.value + '"'; }).join(', ') + '.');
        }
        el.value = found.value;
        fireInput(el);
        fireChange(el);
        highlight(el);
        ctx.log('select', JSON.stringify(wanted), 'pass', now() - t0);
        return Promise.resolve();
      });
    };

    function doShould(chainer, expected, cmdName) {
      var args = "'" + chainer + "'" + (expected !== undefined ? ', ' + JSON.stringify(expected) : '');
      return push(cmdName, args, function () {
        var t0 = now();
        function attempt() {
          if (ctx.cancelled) return Promise.reject(new Error('Execução interrompida.'));
          var ok = checkAssertion(chainer, expected, ctx.subject);
          if (ok) {
            ctx.assertions++;
            ctx.log(cmdName, args, 'pass', now() - t0);
            return Promise.resolve();
          }
          if (ctx.lastQuery) {
            try { ctx.subject = ctx.lastQuery(); } catch (e) { /* mantém o subject atual */ }
          }
          if (now() - t0 >= DEFAULT_TIMEOUT) {
            return Promise.reject(new Error(assertionFailureText(ctx, chainer, expected)));
          }
          return sleep(RETRY_INTERVAL).then(attempt);
        }
        return attempt();
      });
    }
    chain.should = function (chainer, expected) { return doShould(chainer, expected, 'should'); };
    chain.and = function (chainer, expected) { return doShould(chainer, expected, 'and'); };

    return chain;
  }

  /* ------------------------- objeto cy ------------------------- */

  function createCy(ctx) {
    var cy = {};

    cy.get = function (selector, options) {
      var chain = makeChain(ctx);
      var timeout = options && options.timeout ? options.timeout : DEFAULT_TIMEOUT;
      chain._push('get', selector, function () {
        var t0 = now();
        var query = function () { return queryGet(ctx, selector); };
        return retryQuery(ctx, query, timeout, "element: '" + selector + "'").then(function (found) {
          ctx.subject = found;
          ctx.lastQuery = query;
          ctx.subjectDesc = "'" + selector + "'";
          if (found.length) highlight(found[0]);
          ctx.log('get', selector, 'pass', now() - t0);
        });
      });
      return chain;
    };

    cy.contains = function (a, b, options) {
      var chain = makeChain(ctx);
      var selector = typeof b === 'string' ? a : null;
      var text = typeof b === 'string' ? b : a;
      var opts = (typeof b === 'object' && b !== null) ? b : options;
      var timeout = opts && opts.timeout ? opts.timeout : DEFAULT_TIMEOUT;
      var desc = selector ? "element: '" + selector + "' containing '" + text + "'" : "content: '" + text + "'";
      var argsLog = selector ? "'" + selector + "', '" + text + "'" : "'" + text + "'";
      chain._push('contains', argsLog, function () {
        var t0 = now();
        var query = function () { return queryContains(ctx, selector, String(text)); };
        return retryQuery(ctx, query, timeout, desc).then(function (found) {
          ctx.subject = found;
          ctx.lastQuery = query;
          ctx.subjectDesc = "'" + text + "'";
          if (found.length) highlight(found[0]);
          ctx.log('contains', argsLog, 'pass', now() - t0);
        });
      });
      return chain;
    };

    cy.visit = function (url) {
      var chain = makeChain(ctx);
      chain._push('visit', String(url), function () {
        ctx.log('visit', String(url), 'info', 0, 'cy.visit() é simulado: nenhuma navegação real acontece fora da página de treino.');
        return Promise.resolve();
      });
      return chain;
    };

    cy.wait = function (ms) {
      var chain = makeChain(ctx);
      var tempo = Math.min(Math.max(Number(ms) || 0, 0), MAX_WAIT);
      chain._push('wait', tempo + 'ms', function () {
        var t0 = now();
        return sleep(tempo).then(function () {
          ctx.log('wait', tempo + 'ms', 'pass', now() - t0);
        });
      });
      return chain;
    };

    return cy;
  }

  /* ------------------------- execução ------------------------- */

  function executeRun(msg) {
    var runId = msg.payload.runId;
    var ctx = createRun(runId, msg.payload.challengeId, msg.payload.mode);
    var cy = createCy(ctx);
    var startAll = now();
    var fatal = null;
    var stepError = null;

    function describe(name, fn) {
      ctx.log('describe', String(name), 'info', 0);
      if (typeof fn === 'function') fn();
    }
    function it(name, fn) {
      ctx.log('it', String(name), 'info', 0);
      if (typeof fn === 'function') fn();
    }

    try {
      var fn = new Function('cy', 'describe', 'it', '"use strict";\\n' + msg.payload.code);
      fn(cy, describe, it);
    } catch (e) {
      fatal = 'Erro ao interpretar o código: ' + (e && e.message ? e.message : String(e));
      ctx.log('erro', undefined, 'fail', 0, fatal);
    }

    function drain() {
      var item = ctx.queue.shift();
      if (!item) return Promise.resolve();
      if (ctx.cancelled) return Promise.reject(new Error('__cancelled__'));
      return Promise.resolve()
        .then(item.fn)
        .then(drain)
        .catch(function (e) {
          ctx.log(item.name, item.args, 'fail', undefined, e && e.message ? e.message : String(e));
          throw e;
        });
    }

    var finished = false;
    var finish = function () {
      if (finished) return;
      finished = true;
      var durationMs = now() - startAll;
      var domValid = false;
      try {
        var validateFn = window.__validateDom && window.__validateDom[ctx.challengeId];
        if (typeof validateFn === 'function') domValid = !!validateFn(document);
      } catch (e) { domValid = false; }
      var ok = !fatal && !stepError;
      var completed = ok && ctx.assertions >= 1 && domValid;
      var pendingReason;
      if (ok && !completed) {
        if (ctx.assertions < 1) {
          pendingReason = 'Os comandos rodaram, mas faltou uma asserção .should() para concluir o desafio.';
        } else {
          pendingReason = 'Os comandos rodaram e as asserções passaram, mas o objetivo do desafio ainda não foi atingido no DOM. Releia o enunciado e tente de novo.';
        }
        ctx.log('aviso', undefined, 'info', undefined, pendingReason);
      }
      if (completed) {
        ctx.log('desafio', undefined, 'info', undefined, 'Desafio ' + ctx.challengeId + ' concluído! ✔');
      }
      var result = {
        ok: ok,
        durationMs: durationMs,
        entries: ctx.entries,
        assertionCount: ctx.assertions,
        domValid: domValid,
        completed: completed
      };
      if (pendingReason) result.pendingReason = pendingReason;
      if (fatal) result.fatalError = fatal;
      else if (stepError) result.fatalError = stepError.message || String(stepError);
      post({ app: TAG, type: 'RESULT', payload: { runId: runId, challengeId: ctx.challengeId, result: result } });
    };

    if (fatal) { finish(); return; }

    var timeoutPromise = sleep(GLOBAL_TIMEOUT).then(function () {
      ctx.cancelled = true;
      throw new Error('__global_timeout__');
    });

    Promise.race([drain(), timeoutPromise]).then(finish).catch(function (e) {
      if (e && e.message === '__global_timeout__') {
        fatal = 'Tempo global de 10s excedido: a execução foi interrompida para não travar a página.';
        ctx.log('erro', undefined, 'fail', undefined, fatal);
      } else if (e && e.message === '__cancelled__') {
        fatal = 'Execução interrompida.';
      } else {
        stepError = e;
      }
      finish();
    });
  }

  window.addEventListener('message', function (event) {
    var data = event.data;
    if (!data || data.app !== TAG || data.type !== 'RUN' || !data.payload) return;
    if (event.origin && event.origin !== 'null' && window.location.origin !== 'null' && event.origin !== window.location.origin) return;
    if (typeof data.payload.code !== 'string' || typeof data.payload.challengeId !== 'number') return;
    executeRun(data);
  });

  post({ app: TAG, type: 'READY' });
})();
`
