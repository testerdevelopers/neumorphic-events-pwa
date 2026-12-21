/* Expenses + 12h hints addon */
(function () {
  const STORAGE_EXPENSES = 'routine-expenses-v1';
  const STORAGE_LIMIT = 'routine-expense-limit-v1';
  let expenses = [];
  let monthlyLimit = 1000;
  let calcExpr = '0';
  const $ = (id) => document.getElementById(id);

  try {
    expenses = JSON.parse(localStorage.getItem(STORAGE_EXPENSES) || '[]');
    monthlyLimit = parseFloat(localStorage.getItem(STORAGE_LIMIT) || '1000') || 1000;
  } catch (e) {}

  function saveExpenses() { localStorage.setItem(STORAGE_EXPENSES, JSON.stringify(expenses)); }
  function saveLimit() { localStorage.setItem(STORAGE_LIMIT, String(monthlyLimit)); }
  function monthPrefix() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }
  function monthExpenses() {
    const p = monthPrefix();
    return expenses.filter(e => e.date && e.date.startsWith(p));
  }
  function monthTotal() {
    return monthExpenses().reduce((s, e) => s + (parseFloat(e.amount) || 0), 0);
  }
  function escapeHtml(s) {
    if (!s) return '';
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }
  function todayStr() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function formatDate(ds) {
    if (!ds) return '';
    return new Date(ds + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  }
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function fmt12(t) {
    if (!t && t !== 0) return '';
    const parts = String(t).trim().split(':');
    let h = parseInt(parts[0], 10);
    if (isNaN(h)) return String(t);
    let m = (parts[1] || '00').replace(/\D/g, '').slice(0, 2);
    if (m.length === 1) m = '0' + m;
    if (!m) m = '00';
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    if (h === 0) h = 12;
    return h + ':' + m + ' ' + ampm;
  }

  window.renderExpenses = function () {
    const d = new Date();
    if ($('expense-month-label')) $('expense-month-label').textContent = d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    if ($('expense-limit-input')) $('expense-limit-input').value = monthlyLimit;
    const total = monthTotal();
    const left = monthlyLimit - total;
    const pct = monthlyLimit > 0 ? Math.min(100, (total / monthlyLimit) * 100) : 0;
    if ($('expense-spent')) $('expense-spent').textContent = total.toFixed(total % 1 ? 2 : 0);
    const rem = $('expense-remaining');
    if (rem) {
      rem.textContent = left >= 0 ? left.toFixed(left % 1 ? 2 : 0) + ' left' : Math.abs(left).toFixed(left % 1 ? 2 : 0) + ' over limit';
      rem.classList.toggle('over', left < 0);
    }
    const bar = $('budget-bar');
    if (bar) {
      bar.style.width = pct + '%';
      bar.classList.remove('warn', 'over');
      if (pct >= 100) bar.classList.add('over');
      else if (pct >= 80) bar.classList.add('warn');
    }
    const list = monthExpenses().sort((a, b) => b.date.localeCompare(a.date));
    const el = $('expenses-list');
    const empty = $('expenses-empty');
    if (!list.length) {
      if (el) el.innerHTML = '';
      if (empty) empty.classList.remove('hidden');
      return;
    }
    if (empty) empty.classList.add('hidden');
    if (el) {
      el.innerHTML = list.map(function (e) {
        const amt = parseFloat(e.amount) || 0;
        return '<div class="expense-card" data-id="' + e.id + '">' +
          '<div class="expense-amt">' + amt.toFixed(amt % 1 ? 2 : 0) + '</div>' +
          '<div class="expense-info"><div class="expense-cat">' + escapeHtml(e.category || 'other') + '</div>' +
          '<div class="expense-meta">' + formatDate(e.date) + (e.note ? ' · ' + escapeHtml(e.note) : '') + '</div></div>' +
          '<button class="neu-btn delete-btn" data-action="delete-expense">✕</button></div>';
      }).join('');
    }
  };

  function addExpense(data) {
    expenses.unshift({
      id: generateId(),
      amount: parseFloat(data.amount) || 0,
      category: data.category || 'other',
      note: (data.note || '').trim(),
      date: data.date || todayStr(),
      createdAt: new Date().toISOString()
    });
    saveExpenses();
    window.renderExpenses();
  }
  function deleteExpense(id) {
    if (!confirm('Delete this expense?')) return;
    expenses = expenses.filter(function (e) { return e.id !== id; });
    saveExpenses();
    window.renderExpenses();
  }

  function evalCalc(expr) {
    if (!/^[\d.\s+\-*/()]+$/.test(expr)) return null;
    try {
      var v = Function('"use strict"; return (' + expr + ')')();
      return (typeof v === 'number' && isFinite(v)) ? v : null;
    } catch (e) { return null; }
  }
  function updateCalcDisplay() {
    var d = $('calc-display');
    if (d) d.textContent = calcExpr || '0';
  }
  function onCalc(key) {
    if (key === 'C') { calcExpr = '0'; updateCalcDisplay(); return; }
    if (key === '=') {
      var v = evalCalc(calcExpr);
      if (v !== null) calcExpr = String(Math.round(v * 100) / 100);
      updateCalcDisplay();
      return;
    }
    if (key === 'use') {
      var vv = evalCalc(calcExpr);
      var amount = vv !== null ? vv : parseFloat(calcExpr);
      if (!isNaN(amount) && $('expense-amount')) {
        $('expense-amount').value = String(Math.round(amount * 100) / 100);
        if ($('expense-form')) $('expense-form').classList.remove('hidden');
      }
      return;
    }
    if (calcExpr === '0' && /[0-9]/.test(key)) calcExpr = key;
    else calcExpr += key;
    updateCalcDisplay();
  }

  document.querySelectorAll('.nav-item').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (btn.dataset.view === 'expenses') {
        document.querySelectorAll('.view').forEach(function (v) { v.classList.remove('active'); });
        document.querySelectorAll('.nav-item').forEach(function (b) { b.classList.remove('active'); });
        var ve = $('view-expenses');
        if (ve) ve.classList.add('active');
        btn.classList.add('active');
        var pt = $('page-title');
        if (pt) pt.textContent = 'Expenses';
        window.renderExpenses();
        window.scrollTo(0, 0);
      }
    });
  });

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-action="delete-expense"]');
    if (!btn) return;
    var card = btn.closest('[data-id]');
    if (card) deleteExpense(card.dataset.id);
  });

  var tog = $('toggle-expense-form');
  var form = $('expense-form');
  if (tog && form) tog.addEventListener('click', function () { form.classList.toggle('hidden'); });
  if ($('cancel-expense-form') && form) {
    $('cancel-expense-form').addEventListener('click', function () { form.classList.add('hidden'); form.reset(); });
  }
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    addExpense({
      amount: $('expense-amount').value,
      date: $('expense-date').value,
      category: $('expense-category').value,
      note: $('expense-note').value
    });
    form.reset();
    if ($('expense-date')) $('expense-date').value = todayStr();
    form.classList.add('hidden');
  });
  if ($('save-limit-btn')) $('save-limit-btn').addEventListener('click', function () {
    var v = parseFloat($('expense-limit-input').value);
    if (v > 0) { monthlyLimit = v; saveLimit(); window.renderExpenses(); }
  });
  document.querySelectorAll('[data-calc]').forEach(function (btn) {
    btn.addEventListener('click', function () { onCalc(btn.dataset.calc); });
  });
  if ($('expense-date')) $('expense-date').value = todayStr();
  if ($('expense-limit-input')) $('expense-limit-input').value = monthlyLimit;

  ['time', 'edit-time', 'routine-time'].forEach(function (id) {
    var el = $(id);
    if (!el) return;
    var hint = el.parentElement && el.parentElement.querySelector('.time-12h-hint');
    if (!hint) {
      hint = document.createElement('div');
      hint.className = 'time-12h-hint';
      el.insertAdjacentElement('afterend', hint);
    }
    var upd = function () { hint.textContent = el.value ? ('→ ' + fmt12(el.value)) : ''; };
    el.addEventListener('input', upd);
    el.addEventListener('change', upd);
    upd();
  });
})();
