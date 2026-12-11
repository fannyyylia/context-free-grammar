/* ==========================================================================
   Context Free Grammar — Educational Website
   Interactions: navigation, scroll effects, derivation stepper,
   stack playground (PUSH/POP) and a^n b^n PDA simulator.
   Vanilla JavaScript, no dependencies.
   ========================================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ------------------------------------------------------------------
     0. Small utilities
     ------------------------------------------------------------------ */
  var yearEl = $('[data-year]');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  function repeat(ch, n) { return new Array(n + 1).join(ch); }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ------------------------------------------------------------------
     1. Header: scrolled state + mobile menu
     ------------------------------------------------------------------ */
  var header = $('.site-header');
  var toggle = $('.nav__toggle');
  var menu = $('#nav-menu');
  var mobileQuery = window.matchMedia('(max-width: 960px)');

  function setMenu(open) {
    if (!header || !toggle) return;
    header.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Tutup menu navigasi' : 'Buka menu navigasi');
  }

  if (toggle) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
  }
  if (menu) {
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && header && header.classList.contains('menu-open')) {
      setMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', function (e) {
    if (header && header.classList.contains('menu-open') && !header.contains(e.target)) setMenu(false);
  });
  var onMQ = function (e) { if (!e.matches) setMenu(false); };
  if (mobileQuery.addEventListener) mobileQuery.addEventListener('change', onMQ);
  else if (mobileQuery.addListener) mobileQuery.addListener(onMQ);

  /* ------------------------------------------------------------------
     2. Scroll-driven UI: header style, active nav link, back-to-top
     ------------------------------------------------------------------ */
  var toTop = $('[data-to-top]');
  var navLinks = $$('.nav__link');
  // which nav item each section belongs to
  var sectionMap = [
    ['introduction', 'introduction'],
    ['concepts', 'concepts'],
    ['production-rules', 'concepts'],
    ['examples', 'examples'],
    ['machine', 'machine'],
    ['relationship', 'machine'],
    ['applications', 'applications'],
    ['closing', 'applications']
  ].map(function (pair) { return { el: document.getElementById(pair[0]), nav: pair[1] }; })
   .filter(function (s) { return s.el; });

  function updateOnScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('is-scrolled', y > 40);
    if (toTop) toTop.classList.toggle('is-visible', y > 700);

    var line = window.innerHeight * 0.35;
    var current = null;
    sectionMap.forEach(function (s) {
      if (s.el.getBoundingClientRect().top <= line) current = s.nav;
    });
    navLinks.forEach(function (a) {
      var active = current && a.getAttribute('href') === '#' + current;
      a.classList.toggle('is-active', !!active);
      if (active) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (!ticking) {
      window.requestAnimationFrame(function () { updateOnScroll(); ticking = false; });
      ticking = true;
    }
  }, { passive: true });
  window.addEventListener('resize', updateOnScroll);
  updateOnScroll();

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      var logo = $('.nav__logo');
      if (logo) logo.focus({ preventScroll: true });
    });
  }

  /* In-page links: move keyboard focus to the target after scrolling,
     so keyboard and screen-reader users continue from the right place. */
  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link) return;
    var id = link.getAttribute('href').slice(1);
    if (!id) return;
    var target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    if (history.replaceState) history.replaceState(null, '', '#' + id);
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });

  /* ------------------------------------------------------------------
     3. Reveal-on-scroll animation
     ------------------------------------------------------------------ */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ------------------------------------------------------------------
     4. Derivation stepper  (S -> aSb, S -> ab)
     ------------------------------------------------------------------ */
  (function initDerivation() {
    var root = $('[data-deriv]');
    if (!root) return;

    var formEl = $('[data-deriv-form]', root);
    var bracketEl = $('[data-deriv-bracket]', root);
    var counterEl = $('[data-deriv-counter]', root);
    var ruleEl = $('[data-deriv-rule]', root);
    var historyEl = $('[data-deriv-history]', root);
    var stepsEl = $('[data-deriv-steps]', root);
    var prevBtn = $('[data-deriv-prev]', root);
    var nextBtn = $('[data-deriv-next]', root);
    var resetBtn = $('[data-deriv-reset]', root);
    var targetBtns = $$('.seg__btn[data-n]', root);

    var MATERIAL_N = 3;                      // the worked example in the course text
    var materialStepsHtml = stepsEl.innerHTML; // keep the original wording for n = 3
    var ordinals = ['pertama', 'kedua', 'ketiga', 'keempat', 'kelima'];
    var n = MATERIAL_N;
    var k = 0;

    // sentential form after k derivation steps for target a^n b^n
    function formAt(step) {
      if (step === 0) return 'S';
      if (step < n) return repeat('a', step) + 'S' + repeat('b', step);
      return repeat('a', n) + repeat('b', n);
    }
    // bracket notation showing which S was replaced in step k
    function bracketParts(step) {
      var inserted = step < n ? 'aSb' : 'ab';
      return { pre: repeat('a', step - 1), ins: inserted, post: repeat('b', step - 1) };
    }
    function code(s) { return '<code class="sym">' + escapeHtml(s) + '</code>'; }

    function buildSteps() {
      if (n === MATERIAL_N) { stepsEl.innerHTML = materialStepsHtml; }
      else {
        var html = '';
        for (var i = 1; i <= n; i++) {
          var b = bracketParts(i);
          var label = 'Tahap ' + (ordinals[i - 1] || i);
          var body;
          if (i === 1 && n === 1) {
            body = '<p>Mulai dari simbol awal: ' + code('S') + '</p>' +
                   '<p>Gunakan aturan ' + code('S → ab') + ', sehingga diperoleh: ' + code('ab') + '</p>';
          } else if (i === 1) {
            body = '<p>Mulai dari simbol awal: ' + code('S') + '</p>' +
                   '<p>Gunakan aturan ' + code('S → aSb') + ', sehingga diperoleh: ' + code('aSb') + '</p>';
          } else if (i < n) {
            body = '<p>Simbol S yang masih berada di tengah dikembangkan kembali menggunakan aturan yang sama: ' +
                   code(b.pre + '(' + b.ins + ')' + b.post) + '</p>' +
                   '<p>Hasilnya dapat ditulis menjadi: ' + code(formAt(i)) + '</p>';
          } else {
            body = '<p>Gunakan aturan ' + code('S → ab') + ' untuk mengganti simbol S yang tersisa: ' +
                   code(b.pre + '(' + b.ins + ')' + b.post) + '</p>' +
                   '<p>Sehingga menghasilkan: ' + code(formAt(i)) + '</p>';
          }
          html += '<li class="deriv-step"><span class="deriv-step__label">' + label + '</span>' + body + '</li>';
        }
        stepsEl.innerHTML = html;
      }
      $$('.deriv-step', stepsEl).forEach(function (li, idx) {
        li.setAttribute('tabindex', '0');
        li.setAttribute('role', 'button');
        li.setAttribute('aria-label', 'Tampilkan ' + li.querySelector('.deriv-step__label').textContent.toLowerCase());
        li.addEventListener('click', function () { go(idx + 1); });
        li.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(idx + 1); }
        });
      });
    }

    function renderForm(animate) {
      var form = formAt(k);
      var newFrom = -1, newLen = 0;
      if (animate && k > 0) { newFrom = k - 1; newLen = k < n ? 3 : 2; }
      formEl.innerHTML = form.split('').map(function (ch, i) {
        var cls = ch === 'S' ? 'chip chip--nt' : 'chip chip--t';
        if (i >= newFrom && i < newFrom + newLen) cls += ' chip--new';
        return '<span class="' + cls + '">' + ch + '</span>';
      }).join('');
      formEl.setAttribute('aria-label', 'Bentuk saat ini: ' + form);
    }

    function render(animate) {
      renderForm(animate);

      if (k === 0) {
        bracketEl.innerHTML = 'Start symbol';
      } else {
        var b = bracketParts(k);
        bracketEl.innerHTML = escapeHtml(b.pre) + '(<span class="hl">' + escapeHtml(b.ins) + '</span>)' + escapeHtml(b.post);
      }

      counterEl.textContent = 'Langkah ' + k + ' dari ' + n;
      if (k === 0) ruleEl.textContent = 'Simbol awal';
      else if (k < n) ruleEl.textContent = 'Aturan (1): S → aSb';
      else ruleEl.textContent = 'Aturan (2): S → ab';

      var hist = [];
      for (var i = 0; i <= k; i++) {
        hist.push('<span class="deriv__hist-item' + (i === k ? ' is-current' : '') + '">' + formAt(i) + '</span>');
      }
      var histHtml = hist.join('<span class="deriv__hist-sep" aria-hidden="true">⇒</span>');
      if (k === n) histHtml += '<span class="deriv__done">✓ semua simbol terminal, ' + formAt(n) + ' ∈ L</span>';
      historyEl.innerHTML = histHtml;

      var active = Math.max(k, 1);
      $$('.deriv-step', stepsEl).forEach(function (li, idx) {
        var i = idx + 1;
        li.classList.toggle('is-done', i < active || (k === n && i === n));
        li.classList.toggle('is-current', i === active);
        li.classList.toggle('is-pending', i > active);
        if (i === active) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });

      prevBtn.disabled = k === 0;
      nextBtn.disabled = k === n;
      nextBtn.firstChild.nodeValue = k === n ? 'Selesai ' : 'Terapkan aturan ';
    }

    function go(step) {
      var forward = step === k + 1;
      k = Math.max(0, Math.min(n, step));
      render(forward);
    }

    prevBtn.addEventListener('click', function () { go(k - 1); });
    nextBtn.addEventListener('click', function () { go(k + 1); });
    resetBtn.addEventListener('click', function () { go(0); });
    targetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        n = parseInt(btn.getAttribute('data-n'), 10);
        targetBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        k = 0;
        buildSteps();
        render(false);
      });
    });

    buildSteps();
    render(false);
  })();

  /* ------------------------------------------------------------------
     5. Stack view helper (shared by playground and simulator)
     ------------------------------------------------------------------ */
  function StackView(well) {
    this.well = well;
  }
  StackView.prototype.live = function () {
    return $$('.stack-item:not(.stack-item--out)', this.well);
  };
  StackView.prototype.updateTop = function () {
    var items = this.live();
    items.forEach(function (el, i) { el.classList.toggle('is-top', i === items.length - 1); });
    var empty = $('.stack-view__empty', this.well);
    if (empty) empty.hidden = items.length > 0;
  };
  StackView.prototype.make = function (sym, isBase) {
    var el = document.createElement('span');
    el.className = 'stack-item' + (isBase ? ' stack-item--base' : '');
    el.textContent = sym;
    return el;
  };
  StackView.prototype.push = function (sym, isBase) {
    var el = this.make(sym, isBase);
    if (!reduceMotion) el.classList.add('stack-item--in');
    this.well.appendChild(el);
    this.updateTop();
  };
  StackView.prototype.pop = function () {
    var items = this.live();
    var top = items[items.length - 1];
    if (!top) return;
    if (reduceMotion) { top.remove(); this.updateTop(); return; }
    top.classList.remove('stack-item--in');
    top.classList.add('stack-item--out');
    this.updateTop();
    var removed = false;
    var done = function () { if (!removed) { removed = true; top.remove(); } };
    top.addEventListener('animationend', done, { once: true });
    setTimeout(done, 450);
  };
  StackView.prototype.set = function (arr, baseCount) {
    var self = this;
    $$('.stack-item', this.well).forEach(function (el) { el.remove(); });
    arr.forEach(function (sym, i) { self.well.appendChild(self.make(sym, i < (baseCount || 0))); });
    this.updateTop();
  };

  /* ------------------------------------------------------------------
     6. Tabs (Stack Lab)
     ------------------------------------------------------------------ */
  var simApi = null;
  (function initTabs() {
    var tabs = $$('.tabs__btn[role="tab"]');
    if (!tabs.length) return;
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
      if (simApi && tab.id !== 'tab-sim') simApi.stop();
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var idx = null;
        if (e.key === 'ArrowRight') idx = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') idx = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') idx = 0;
        else if (e.key === 'End') idx = tabs.length - 1;
        if (idx !== null) { e.preventDefault(); select(tabs[idx], true); }
      });
    });
  })();

  /* ------------------------------------------------------------------
     7. Stack playground: PUSH / POP
     ------------------------------------------------------------------ */
  (function initPlayground() {
    var well = $('[data-play-stack]');
    if (!well) return;
    var CAPACITY = 8;
    var view = new StackView(well);
    var stack = [];
    var symbol = 'X';
    var topEl = $('[data-play-top]');
    var sizeEl = $('[data-play-size]');
    var msgEl = $('[data-play-msg]');
    var symBtns = $$('[data-play-symbols] .seg__btn');

    function status(text, warn) {
      msgEl.textContent = text;
      msgEl.classList.toggle('is-warn', !!warn);
    }
    function stats() {
      topEl.textContent = stack.length ? stack[stack.length - 1] : '—';
      sizeEl.textContent = stack.length + ' / ' + CAPACITY;
    }

    symBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        symbol = btn.getAttribute('data-sym');
        symBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      });
    });

    $('[data-play-push]').addEventListener('click', function () {
      if (stack.length >= CAPACITY) {
        status('Stack penuh (batas demo: ' + CAPACITY + ' simbol). Lakukan POP terlebih dahulu.', true);
        return;
      }
      stack.push(symbol);
      view.push(symbol);
      stats();
      status('PUSH “' + symbol + '”: simbol masuk dan menempati posisi paling atas (top).');
    });

    $('[data-play-pop]').addEventListener('click', function () {
      if (!stack.length) {
        status('Stack kosong, tidak ada simbol yang bisa di-POP.', true);
        return;
      }
      var out = stack.pop();
      view.pop();
      stats();
      status('POP: “' + out + '” dikeluarkan dari posisi paling atas, yaitu simbol yang terakhir dimasukkan.' +
        (stack.length ? ' Top sekarang: “' + stack[stack.length - 1] + '”.' : ' Stack kembali kosong.'));
    });

    $('[data-play-clear]').addEventListener('click', function () {
      stack = [];
      view.set([]);
      stats();
      status('Stack dikosongkan. Tekan PUSH untuk memasukkan simbol.');
    });

    view.updateTop();
    stats();
  })();

  /* ------------------------------------------------------------------
     8. PDA simulator for L = { a^n b^n | n >= 1 }
        q0: read a -> push X | read b with X on top -> pop, go to q1
        q1: read b with X on top -> pop | end of input with Z on top -> accept
        Anything else -> reject.
     ------------------------------------------------------------------ */
  (function initSimulator() {
    var root = $('[data-sim]');
    if (!root) return;

    var view = new StackView($('[data-sim-stack]', root));
    var tapeEl = $('[data-sim-tape]', root);
    var stateEl = $('[data-sim-state]', root);
    var readEl = $('[data-sim-read]', root);
    var actionEl = $('[data-sim-action]', root);
    var msgEl = $('[data-sim-msg]', root);
    var stepBtn = $('[data-sim-step]', root);
    var runBtn = $('[data-sim-run]', root);
    var resetBtn = $('[data-sim-reset]', root);
    var form = $('[data-sim-form]', root);
    var inputEl = $('#sim-input', root);
    var errEl = $('[data-sim-error]', root);
    var presets = $$('[data-preset]', root);
    var ruleRows = $$('.rules-table tr[data-rule]', root);

    var input = 'aabb';
    var pos, state, stack, done, errorAt, timer = null;

    function setMsg(html, kind) {
      msgEl.innerHTML = html;
      msgEl.classList.toggle('is-ok', kind === 'ok');
      msgEl.classList.toggle('is-no', kind === 'no');
    }
    function markRule(id) {
      ruleRows.forEach(function (r) { r.classList.toggle('is-active', r.getAttribute('data-rule') === id); });
    }

    function renderTape() {
      var cells = input.split('').map(function (ch, i) {
        var cls = 'tape__cell';
        if (i < pos) cls += ' is-read';
        if (i === errorAt) cls += ' is-error';
        else if (!done && i === pos) cls += ' is-head';
        return '<span class="' + cls + '">' + ch + '</span>';
      });
      var endCls = 'tape__cell tape__cell--end';
      if (!done && pos >= input.length) endCls += ' is-head';
      if (errorAt === input.length) endCls += ' is-error';
      cells.push('<span class="' + endCls + '" title="akhir input">end</span>');
      tapeEl.innerHTML = cells.join('');
      tapeEl.setAttribute('aria-label', 'Pita input: ' + (input || '(kosong)') + '. Posisi baca: ' + Math.min(pos + 1, input.length + 1));
    }

    function renderState() {
      stateEl.textContent = state === 'acc' ? 'qf (terima)' : state === 'rej' ? 'tolak' : state;
      stepBtn.disabled = done;
    }

    function reset() {
      stop();
      pos = 0; state = 'q0'; stack = ['Z']; done = false; errorAt = -1;
      view.set(stack, 1);
      readEl.textContent = '—';
      actionEl.textContent = '—';
      markRule(null);
      setMsg('Stack berisi penanda dasar <strong>Z</strong>. Tekan “Langkah” untuk membaca simbol pertama dari <code class="sym">' + escapeHtml(input) + '</code>.');
      renderTape();
      renderState();
    }

    function reject(msg, at) {
      state = 'rej'; done = true; errorAt = at;
      setMsg('<strong>DITOLAK.</strong> ' + msg, 'no');
      markRule(null);
      stop();
    }

    function step() {
      if (done) return;
      var top = stack[stack.length - 1];

      if (pos < input.length) {
        var c = input[pos];
        readEl.textContent = c;
        if (state === 'q0' && c === 'a') {
          stack.push('X'); view.push('X');
          actionEl.textContent = 'push X';
          markRule('r1');
          setMsg('Membaca <strong>a</strong> di state q0, maka <strong>push X</strong>. Satu penanda dicatat untuk setiap simbol a.');
          pos++;
        } else if (state === 'q0' && c === 'b') {
          if (top === 'X') {
            stack.pop(); view.pop(); state = 'q1';
            actionEl.textContent = 'pop X';
            markRule('r2');
            setMsg('Membaca <strong>b</strong> dengan top stack X, maka <strong>pop X</strong> dan pindah ke state q1. Mesin mulai mencocokkan b dengan a.');
            pos++;
          } else {
            actionEl.textContent = '—';
            reject('Simbol b muncul sebelum ada a yang dicatat, sehingga tidak ada penanda X yang bisa dikeluarkan.', pos);
          }
        } else if (state === 'q1' && c === 'b') {
          if (top === 'X') {
            stack.pop(); view.pop();
            actionEl.textContent = 'pop X';
            markRule('r3');
            setMsg('Membaca <strong>b</strong> dengan top stack X, maka <strong>pop X</strong>. Satu pasangan a dan b lagi berhasil dicocokkan.');
            pos++;
          } else {
            actionEl.textContent = '—';
            reject('Jumlah b lebih banyak daripada a. Stack hanya menyisakan Z, tidak ada lagi penanda X untuk dikeluarkan.', pos);
          }
        } else {
          // state q1 reading a
          actionEl.textContent = '—';
          reject('Simbol a muncul setelah b. Pada pola aⁿbⁿ, seluruh simbol a harus berada sebelum simbol b.', pos);
        }
      } else {
        readEl.textContent = 'end';
        actionEl.textContent = 'tetap';
        if (state === 'q1' && top === 'Z') {
          state = 'acc'; done = true;
          markRule('r4');
          setMsg('<strong>DITERIMA.</strong> Input habis dan stack kembali ke penanda dasar Z: setiap a sudah berpasangan dengan satu b, sehingga <code class="sym">' + escapeHtml(input) + '</code> termasuk dalam bahasa L.', 'ok');
          stop();
        } else if (state === 'q1') {
          reject('Input sudah habis, tetapi masih ada penanda X di stack. Artinya jumlah a lebih banyak daripada b.', input.length);
        } else if (input.length === 0) {
          reject('Rangkaian kosong. Bahasa ini mensyaratkan n ≥ 1.', input.length);
        } else {
          reject('Input habis tanpa satu pun simbol b, sehingga penanda X tidak pernah dikeluarkan.', input.length);
        }
      }
      renderTape();
      renderState();
    }

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      runBtn.setAttribute('aria-pressed', 'false');
      runBtn.textContent = 'Jalankan otomatis';
    }
    function run() {
      if (done) reset();
      runBtn.setAttribute('aria-pressed', 'true');
      runBtn.textContent = 'Jeda';
      step();
      timer = setInterval(function () { if (done) stop(); else step(); }, 900);
    }

    function load(str) {
      input = str;
      presets.forEach(function (p) {
        var on = p.getAttribute('data-preset') === str;
        p.classList.toggle('is-active', on);
        p.setAttribute('aria-pressed', String(on));
      });
      reset();
    }

    stepBtn.addEventListener('click', function () { stop(); step(); });
    runBtn.addEventListener('click', function () { if (timer) stop(); else run(); });
    resetBtn.addEventListener('click', reset);
    presets.forEach(function (p) {
      p.addEventListener('click', function () { errEl.textContent = ''; load(p.getAttribute('data-preset')); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = inputEl.value.trim().toLowerCase();
      if (!/^[ab]{1,12}$/.test(val)) {
        errEl.textContent = 'Gunakan hanya huruf a dan b, sebanyak 1 sampai 12 simbol.';
        inputEl.focus();
        return;
      }
      errEl.textContent = '';
      load(val);
    });

    simApi = { stop: stop };
    load(input);
  })();
})();
