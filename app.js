/**
 * ROUTINE — habits, calendar, events
 * Dark default · bottom nav · localStorage
 */
const STORAGE_EVENTS = 'routine-events-v1';
const STORAGE_ROUTINES = 'routine-habits-v1';
const STORAGE_DONE = 'routine-done-v1';
const STORAGE_STREAK = 'routine-streak-v1';
const STORAGE_THEME = 'routine-theme-v1';

let events = [];
let routines = [];
let doneMap = {};
let streakData = { current: 0, lastDate: null };
let currentFilter = 'all';
let searchQuery = '';
let currentView = 'today';
let calYear, calMonth, selectedDate;

const TITLE = { today: 'Today', calendar: 'Calendar', routines: 'Routines', events: 'Events' };
const RING = 2 * Math.PI * 30; // r=30

const $ = (id) => document.getElementById(id);
const views = {
  today: $('view-today'), calendar: $('view-calendar'),
  routines: $('view-routines'), events: $('view-events')
};
const navItems = document.querySelectorAll('.nav-item');

function todayStr() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
function escapeHtml(s) {
  if (!s) return '';
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}
function formatDate(ds) {
  if (!ds) return '';
  return new Date(ds + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}
function formatDateShort(ds) {
  return new Date(ds + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}
function isUpcoming(e) {
  const t = new Date(); t.setHours(0,0,0,0);
  return new Date(e.date + 'T00:00:00') >= t && !e.done;
}

function loadAll() {
  try {
    events = JSON.parse(localStorage.getItem(STORAGE_EVENTS) || '[]');
    routines = JSON.parse(localStorage.getItem(STORAGE_ROUTINES) || '[]');
    doneMap = JSON.parse(localStorage.getItem(STORAGE_DONE) || '{}');
    streakData = JSON.parse(localStorage.getItem(STORAGE_STREAK) || '{"current":0,"lastDate":null}');
  } catch (e) {
    events = []; routines = []; doneMap = {}; streakData = { current: 0, lastDate: null };
  }
}
function saveEvents() { localStorage.setItem(STORAGE_EVENTS, JSON.stringify(events)); }
function saveRoutines() { localStorage.setItem(STORAGE_ROUTINES, JSON.stringify(routines)); }
function saveDone() { localStorage.setItem(STORAGE_DONE, JSON.stringify(doneMap)); }
function saveStreak() { localStorage.setItem(STORAGE_STREAK, JSON.stringify(streakData)); }

function loadTheme() {
  const theme = localStorage.getItem(STORAGE_THEME) || 'dark';
  document.documentElement.setAttribute('data-theme', theme);
  updateThemeIcons(theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = theme === 'dark' ? '#1a1d23' : '#e0e5ec';
}
function updateThemeIcons(theme) {
  const sun = $('theme-icon-sun');
  const moon = $('theme-icon-moon');
  if (theme === 'dark') {
    sun.classList.remove('hidden');
    moon.classList.add('hidden');
  } else {
    sun.classList.add('hidden');
    moon.classList.remove('hidden');
  }
}
function toggleTheme() {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem(STORAGE_THEME, next);
  updateThemeIcons(next);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = next === 'dark' ? '#1a1d23' : '#e0e5ec';
}

function isDoneToday(id) {
  return !!(doneMap[todayStr()] || {})[id];
}
function setDone(id, done) {
  const t = todayStr();
  if (!doneMap[t]) doneMap[t] = {};
  if (done) doneMap[t][id] = true;
  else delete doneMap[t][id];
  // cleanup old
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 60);
  Object.keys(doneMap).forEach(k => {
    if (new Date(k + 'T00:00:00') < cutoff) delete doneMap[k];
  });
  saveDone();
  updateStreak();
}

function routinesForToday() {
  const dow = new Date().getDay(); // 0=Sun
  return routines.filter(r => {
    if (!r.days || r.days.length === 0) return true;
    return r.days.includes(dow);
  });
}

function updateStreak() {
  const t = todayStr();
  const todayR = routinesForToday();
  if (todayR.length === 0) return;
  const allDone = todayR.every(r => isDoneToday(r.id));
  if (allDone) {
    if (streakData.lastDate === t) {
      // already counted
    } else {
      // check yesterday
      const y = new Date(); y.setDate(y.getDate() - 1);
      const ys = y.getFullYear() + '-' + String(y.getMonth()+1).padStart(2,'0') + '-' + String(y.getDate()).padStart(2,'0');
      if (streakData.lastDate === ys) streakData.current = (streakData.current || 0) + 1;
      else streakData.current = 1;
      streakData.lastDate = t;
      saveStreak();
    }
  }
}

function computeRoutineStreak(id) {
  let streak = 0;
  const d = new Date();
  for (let i = 0; i < 60; i++) {
    const key = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
    if ((doneMap[key] || {})[id]) streak++;
    else if (i > 0) break; // allow today incomplete
    else break;
    d.setDate(d.getDate() - 1);
  }
  // if today not done, count from yesterday
  if (!isDoneToday(id)) {
    streak = 0;
    const d2 = new Date(); d2.setDate(d2.getDate() - 1);
    for (let i = 0; i < 60; i++) {
      const key = d2.getFullYear() + '-' + String(d2.getMonth()+1).padStart(2,'0') + '-' + String(d2.getDate()).padStart(2,'0');
      if ((doneMap[key] || {})[id]) streak++;
      else break;
      d2.setDate(d2.getDate() - 1);
    }
  }
  return streak;
}

function switchView(name) {
  currentView = name;
  Object.keys(views).forEach(k => views[k].classList.toggle('active', k === name));
  navItems.forEach(b => b.classList.toggle('active', b.dataset.view === name));
  $('page-title').textContent = TITLE[name] || name;
  document.title = 'ROUTINE — ' + (TITLE[name] || name);
  if (name === 'calendar') renderCalendar();
  if (name === 'routines') renderRoutines();
  if (name === 'today') renderToday();
  if (name === 'events') renderEvents();
  window.scrollTo(0, 0);
}

function renderEventCard(e) {
  const time = e.time ? ' · ' + e.time : '';
  const pri = e.priority === 'high' ? ' priority-high' : (e.priority === 'low' ? ' priority-low' : '');
  return '<article class="event-card' + (e.done ? ' done' : '') + pri + '" data-id="' + e.id + '">' +
    '<h3 class="event-title">' + escapeHtml(e.title) + '</h3>' +
    '<span class="category-badge">' + escapeHtml(e.category || 'other') + '</span>' +
    '<div class="event-meta"><span>' + formatDate(e.date) + time + '</span>' +
    (e.location ? '<span>📍 ' + escapeHtml(e.location) + '</span>' : '') + '</div>' +
    (e.notes ? '<p class="event-notes">' + escapeHtml(e.notes) + '</p>' : '') +
    '<div class="event-actions">' +
    '<button class="neu-btn fav-btn' + (e.favorite ? ' active' : '') + '" data-action="favorite">' + (e.favorite ? '★' : '☆') + '</button>' +
    '<button class="neu-btn done-btn' + (e.done ? ' active' : '') + '" data-action="done">' + (e.done ? '✓' : '○') + '</button>' +
    '<button class="neu-btn" data-action="edit">Edit</button>' +
    '<button class="neu-btn delete-btn" data-action="delete">✕</button>' +
    '</div></article>';
}

function getFilteredEvents() {
  let list = [...events];
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    list = list.filter(e =>
      e.title.toLowerCase().includes(q) ||
      (e.location||'').toLowerCase().includes(q) ||
      (e.notes||'').toLowerCase().includes(q) ||
      (e.category||'').toLowerCase().includes(q)
    );
  }
  if (currentFilter === 'upcoming') list = list.filter(isUpcoming);
  else if (currentFilter === 'favorites') list = list.filter(e => e.favorite);
  else if (currentFilter === 'done') list = list.filter(e => e.done);
  list.sort((a,b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if ((a.priority==='high') !== (b.priority==='high')) return a.priority==='high' ? -1 : 1;
    return a.date.localeCompare(b.date) || (a.time||'').localeCompare(b.time||'');
  });
  return list;
}

function renderEvents() {
  const list = getFilteredEvents();
  $('events-list').innerHTML = '';
  if (!list.length) { $('empty-state').classList.remove('hidden'); return; }
  $('empty-state').classList.add('hidden');
  list.forEach(e => $('events-list').insertAdjacentHTML('beforeend', renderEventCard(e)));
}

function renderCalendar() {
  const first = new Date(calYear, calMonth, 1);
  const last = new Date(calYear, calMonth + 1, 0);
  const startDay = first.getDay();
  const daysInMonth = last.getDate();
  $('cal-month-label').textContent = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const prefix = calYear + '-' + String(calMonth+1).padStart(2,'0');
  const countMap = {};
  events.forEach(e => { if (e.date.startsWith(prefix)) countMap[e.date] = (countMap[e.date]||0)+1; });
  const today = todayStr();
  let html = '';
  const prevLast = new Date(calYear, calMonth, 0).getDate();
  for (let i = startDay - 1; i >= 0; i--) html += '<div class="cal-day other-month">' + (prevLast - i) + '</div>';
  for (let d = 1; d <= daysInMonth; d++) {
    const ds = prefix + '-' + String(d).padStart(2,'0');
    const cls = ['cal-day'];
    if (ds === today) cls.push('today');
    if (selectedDate === ds) cls.push('selected');
    if (countMap[ds]) cls.push('has-events');
    html += '<div class="' + cls.join(' ') + '" data-date="' + ds + '">' + d + '</div>';
  }
  const total = startDay + daysInMonth;
  const rem = total % 7 === 0 ? 0 : 7 - (total % 7);
  for (let i = 1; i <= rem; i++) html += '<div class="cal-day other-month">' + i + '</div>';
  $('cal-grid').innerHTML = html;
  $('cal-grid').querySelectorAll('.cal-day[data-date]').forEach(el => {
    el.addEventListener('click', () => {
      selectedDate = el.dataset.date;
      renderCalendar();
      renderDayEvents(selectedDate);
    });
  });
  if (selectedDate) renderDayEvents(selectedDate);
  else {
    $('selected-day-label').textContent = 'Select a day';
    $('day-events-list').innerHTML = '';
  }
}

function renderDayEvents(ds) {
  $('selected-day-label').textContent = formatDateShort(ds);
  const list = events.filter(e => e.date === ds).sort((a,b) => (a.time||'').localeCompare(b.time||''));
  if (!list.length) {
    $('day-events-list').innerHTML = '<p class="empty-hint">No events on this day</p>';
    return;
  }
  $('day-events-list').innerHTML = list.map(renderEventCard).join('');
}

function renderRoutineCard(r, showDelete) {
  const done = isDoneToday(r.id);
  const streak = computeRoutineStreak(r.id);
  return '<div class="routine-card" data-id="' + r.id + '">' +
    '<button class="routine-check' + (done ? ' done' : '') + '" data-action="toggle-routine">' + (done ? '✓' : '') + '</button>' +
    '<span class="routine-emoji">' + escapeHtml(r.emoji || '🔁') + '</span>' +
    '<div class="routine-info">' +
    '<div class="routine-title">' + escapeHtml(r.title) + '</div>' +
    '<div class="routine-meta">' +
    (r.time ? '<span>⏰ ' + r.time + '</span>' : '') +
    (streak > 0 ? '<span class="routine-streak">🔥 ' + streak + 'd</span>' : '') +
    '</div></div>' +
    (showDelete ? '<div class="routine-actions"><button class="neu-btn delete-btn" data-action="delete-routine">✕</button></div>' : '') +
    '</div>';
}

function renderRoutines() {
  if (!routines.length) {
    $('routines-list').innerHTML = '';
    $('routines-empty').classList.remove('hidden');
    return;
  }
  $('routines-empty').classList.add('hidden');
  const sorted = [...routines].sort((a,b) => (a.time||'99:99').localeCompare(b.time||'99:99'));
  $('routines-list').innerHTML = sorted.map(r => renderRoutineCard(r, true)).join('');
}

function updateProgressUI() {
  const list = routinesForToday();
  const done = list.filter(r => isDoneToday(r.id)).length;
  const total = list.length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const offset = RING - (RING * pct) / 100;
  const ring = $('progress-ring');
  if (ring) ring.style.strokeDashoffset = offset;
  const pctEl = $('progress-pct');
  if (pctEl) pctEl.textContent = pct + '%';
  const detail = $('progress-detail');
  if (detail) detail.textContent = done + ' of ' + total + ' routines done';
  const badge = $('streak-badge');
  const sc = $('streak-count');
  if (badge && sc) {
    if (streakData.current > 0) {
      badge.classList.remove('hidden');
      sc.textContent = streakData.current + ' day streak';
    } else badge.classList.add('hidden');
  }
  const cab = $('complete-all-btn');
  if (cab) {
    if (total > 0 && done < total) cab.classList.remove('hidden');
    else cab.classList.add('hidden');
  }
}

function renderToday() {
  const t = todayStr();
  $('today-date-label').textContent = formatDateShort(t);
  updateProgressUI();

  const todayEv = events.filter(e => e.date === t).sort((a,b) => (a.time||'').localeCompare(b.time||''));
  if (!todayEv.length) {
    $('today-events').innerHTML = '';
    $('today-events-empty').classList.remove('hidden');
  } else {
    $('today-events-empty').classList.add('hidden');
    $('today-events').innerHTML = todayEv.map(renderEventCard).join('');
  }

  const list = routinesForToday().sort((a,b) => (a.time||'99:99').localeCompare(b.time||'99:99'));
  if (!list.length) {
    $('today-routines').innerHTML = '';
    $('today-routines-empty').classList.remove('hidden');
  } else {
    $('today-routines-empty').classList.add('hidden');
    $('today-routines').innerHTML = list.map(r => renderRoutineCard(r, false)).join('');
  }
}

function refreshCurrent() {
  if (currentView === 'events') renderEvents();
  else if (currentView === 'calendar') { renderCalendar(); if (selectedDate) renderDayEvents(selectedDate); }
  else if (currentView === 'today') renderToday();
  else if (currentView === 'routines') renderRoutines();
}

function addEvent(data) {
  events.unshift({
    id: generateId(), title: data.title.trim(), date: data.date, time: data.time || '',
    location: (data.location||'').trim(), category: data.category, priority: data.priority || 'normal',
    notes: (data.notes||'').trim(), favorite: false, done: false, createdAt: new Date().toISOString()
  });
  saveEvents(); refreshCurrent();
}
function updateEvent(id, data) {
  const i = events.findIndex(e => e.id === id);
  if (i < 0) return;
  events[i] = Object.assign({}, events[i], data, {
    title: data.title.trim(), location: (data.location||'').trim(), notes: (data.notes||'').trim()
  });
  saveEvents(); refreshCurrent();
}
function toggleFavorite(id) {
  const e = events.find(x => x.id === id);
  if (e) { e.favorite = !e.favorite; saveEvents(); refreshCurrent(); }
}
function toggleDone(id) {
  const e = events.find(x => x.id === id);
  if (e) { e.done = !e.done; saveEvents(); refreshCurrent(); }
}
function deleteEvent(id) {
  if (!confirm('Delete this event?')) return;
  events = events.filter(e => e.id !== id);
  saveEvents(); refreshCurrent();
}
function openEditModal(id) {
  const e = events.find(x => x.id === id);
  if (!e) return;
  $('edit-id').value = e.id;
  $('edit-title').value = e.title;
  $('edit-date').value = e.date;
  $('edit-time').value = e.time || '';
  $('edit-location').value = e.location || '';
  $('edit-category').value = e.category || 'other';
  $('edit-priority').value = e.priority || 'normal';
  $('edit-notes').value = e.notes || '';
  $('edit-modal').classList.remove('hidden');
}

function getSelectedDays() {
  return [...document.querySelectorAll('#routine-days .day-chip.active')].map(b => +b.dataset.day);
}
function addRoutine(data) {
  routines.push({
    id: generateId(), title: data.title.trim(), time: data.time || '',
    emoji: data.emoji || '🔁', days: data.days || [0,1,2,3,4,5,6],
    createdAt: new Date().toISOString()
  });
  saveRoutines(); refreshCurrent();
}
function deleteRoutine(id) {
  if (!confirm('Delete this routine?')) return;
  routines = routines.filter(r => r.id !== id);
  saveRoutines(); refreshCurrent();
}
function toggleRoutine(id) {
  setDone(id, !isDoneToday(id));
  refreshCurrent();
}
function completeAllRoutines() {
  routinesForToday().forEach(r => setDone(r.id, true));
  refreshCurrent();
}

// Listeners
navItems.forEach(b => b.addEventListener('click', () => switchView(b.dataset.view)));
$('theme-toggle').addEventListener('click', toggleTheme);

$('toggle-form').addEventListener('click', () => {
  const h = $('event-form').classList.contains('hidden');
  $('event-form').classList.toggle('hidden');
  $('form-toggle-text').textContent = h ? 'Close' : 'Add Event';
});
$('cancel-form').addEventListener('click', () => {
  $('event-form').classList.add('hidden');
  $('form-toggle-text').textContent = 'Add Event';
  $('event-form').reset();
});
$('event-form').addEventListener('submit', e => {
  e.preventDefault();
  addEvent({
    title: $('title').value, date: $('date').value, time: $('time').value,
    location: $('location').value, category: $('category').value,
    priority: $('priority').value, notes: $('notes').value
  });
  $('event-form').reset();
  $('date').value = todayStr();
  $('event-form').classList.add('hidden');
  $('form-toggle-text').textContent = 'Add Event';
});

$('search-input').addEventListener('input', e => { searchQuery = e.target.value; renderEvents(); });
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderEvents();
  });
});

document.addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const card = btn.closest('[data-id]');
  if (!card) return;
  const id = card.dataset.id;
  const a = btn.dataset.action;
  if (a === 'favorite') toggleFavorite(id);
  else if (a === 'done') toggleDone(id);
  else if (a === 'edit') openEditModal(id);
  else if (a === 'delete') deleteEvent(id);
  else if (a === 'toggle-routine') toggleRoutine(id);
  else if (a === 'delete-routine') deleteRoutine(id);
});

$('edit-form').addEventListener('submit', e => {
  e.preventDefault();
  updateEvent($('edit-id').value, {
    title: $('edit-title').value, date: $('edit-date').value, time: $('edit-time').value,
    location: $('edit-location').value, category: $('edit-category').value,
    priority: $('edit-priority').value, notes: $('edit-notes').value
  });
  $('edit-modal').classList.add('hidden');
});
$('close-modal').addEventListener('click', () => $('edit-modal').classList.add('hidden'));
$('edit-modal').addEventListener('click', e => { if (e.target === $('edit-modal')) $('edit-modal').classList.add('hidden'); });

$('prev-month').addEventListener('click', () => {
  calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; }
  renderCalendar();
});
$('next-month').addEventListener('click', () => {
  calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; }
  renderCalendar();
});

$('toggle-routine-form').addEventListener('click', () => $('routine-form').classList.toggle('hidden'));
$('cancel-routine-form').addEventListener('click', () => { $('routine-form').classList.add('hidden'); $('routine-form').reset(); });
document.querySelectorAll('#routine-days .day-chip').forEach(chip => {
  chip.addEventListener('click', () => chip.classList.toggle('active'));
});
$('routine-form').addEventListener('submit', e => {
  e.preventDefault();
  addRoutine({
    title: $('routine-title').value,
    time: $('routine-time').value,
    emoji: $('routine-emoji').value || '🔁',
    days: getSelectedDays()
  });
  $('routine-form').reset();
  document.querySelectorAll('#routine-days .day-chip').forEach(c => c.classList.add('active'));
  $('routine-form').classList.add('hidden');
});

const cab = $('complete-all-btn');
if (cab) cab.addEventListener('click', completeAllRoutines);

function init() {
  loadTheme();
  loadAll();
  const now = new Date();
  calYear = now.getFullYear();
  calMonth = now.getMonth();
  selectedDate = todayStr();
  if ($('date')) $('date').value = todayStr();
  // migrate old storage keys once
  try {
    if (!localStorage.getItem(STORAGE_EVENTS) && localStorage.getItem('neu-planner-events')) {
      events = JSON.parse(localStorage.getItem('neu-planner-events') || '[]');
      routines = JSON.parse(localStorage.getItem('neu-planner-routines') || '[]');
      doneMap = JSON.parse(localStorage.getItem('neu-planner-routine-done') || '{}');
      saveEvents(); saveRoutines(); saveDone();
    }
  } catch (e) {}
  switchView('today');
}
init();
