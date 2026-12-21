/**
 * Neumorphic Planner PWA
 * Events + Calendar + Daily Routines
 * Inspired by: Structured, TickTick, Tiimo, Google Calendar
 * All data persists in localStorage
 */

const STORAGE_EVENTS = 'neu-planner-events';
const STORAGE_ROUTINES = 'neu-planner-routines';
const STORAGE_ROUTINE_DONE = 'neu-planner-routine-done'; // { date: { id: true } }
const STORAGE_THEME = 'neu-planner-theme';

let events = [];
let routines = [];
let routineDoneMap = {}; // dateStr -> { routineId: true }
let currentFilter = 'all';
let searchQuery = '';
let currentView = 'events';
let calYear, calMonth; // 0-indexed month
let selectedDate = null;

// ---------- DOM ----------
const views = {
  events: document.getElementById('view-events'),
  calendar: document.getElementById('view-calendar'),
  routines: document.getElementById('view-routines'),
  today: document.getElementById('view-today')
};
const tabBtns = document.querySelectorAll('.tab');
const eventsList = document.getElementById('events-list');
const emptyState = document.getElementById('empty-state');
const eventForm = document.getElementById('event-form');
const toggleFormBtn = document.getElementById('toggle-form');
const formToggleText = document.getElementById('form-toggle-text');
const cancelFormBtn = document.getElementById('cancel-form');
const searchInput = document.getElementById('search-input');
const filterBtns = document.querySelectorAll('.filter-btn');
const themeToggle = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const editModal = document.getElementById('edit-modal');
const editForm = document.getElementById('edit-form');
const closeModalBtn = document.getElementById('close-modal');

const calGrid = document.getElementById('cal-grid');
const calMonthLabel = document.getElementById('cal-month-label');
const selectedDayLabel = document.getElementById('selected-day-label');
const dayEventsList = document.getElementById('day-events-list');

const routinesList = document.getElementById('routines-list');
const routinesEmpty = document.getElementById('routines-empty');
const routineForm = document.getElementById('routine-form');
const toggleRoutineFormBtn = document.getElementById('toggle-routine-form');
const cancelRoutineFormBtn = document.getElementById('cancel-routine-form');

const todayDateLabel = document.getElementById('today-date-label');
const todayEventsEl = document.getElementById('today-events');
const todayEventsEmpty = document.getElementById('today-events-empty');
const todayRoutinesEl = document.getElementById('today-routines');
const todayRoutinesEmpty = document.getElementById('today-routines-empty');

// ---------- Persistence ----------
function loadAll() {
  try {
    events = JSON.parse(localStorage.getItem(STORAGE_EVENTS) || '[]');
    routines = JSON.parse(localStorage.getItem(STORAGE_ROUTINES) || '[]');
    routineDoneMap = JSON.parse(localStorage.getItem(STORAGE_ROUTINE_DONE) || '{}');
  } catch (e) {
    events = []; routines = []; routineDoneMap = {};
  }
}
function saveEvents() { localStorage.setItem(STORAGE_EVENTS, JSON.stringify(events)); }
function saveRoutines() { localStorage.setItem(STORAGE_ROUTINES, JSON.stringify(routines)); }
function saveRoutineDone() { localStorage.setItem(STORAGE_ROUTINE_DONE, JSON.stringify(routineDoneMap)); }

function loadTheme() {
  const saved = localStorage.getItem(STORAGE_THEME) || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  themeIcon.textContent = saved === 'dark' ? '☀' : '☾';
}
function toggleTheme() {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem(STORAGE_THEME, next);
  themeIcon.textContent = next === 'dark' ? '☀' : '☾';
}

// ---------- Helpers ----------
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
function todayStr() {
  return new Date().toISOString().split('T')[0];
}
function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}
function formatDateShort(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}
function isUpcoming(e) {
  const today = new Date(); today.setHours(0,0,0,0);
  return new Date(e.date + 'T00:00:00') >= today && !e.done;
}
function escapeHtml(str) {
  if (!str) return '';
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}
function isRoutineDoneToday(id) {
  const map = routineDoneMap[todayStr()] || {};
  return !!map[id];
}
function setRoutineDone(id, done) {
  const t = todayStr();
  if (!routineDoneMap[t]) routineDoneMap[t] = {};
  if (done) routineDoneMap[t][id] = true;
  else delete routineDoneMap[t][id];
  // cleanup old dates (keep last 14 days)
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 14);
  Object.keys(routineDoneMap).forEach(k => {
    if (new Date(k) < cutoff) delete routineDoneMap[k];
  });
  saveRoutineDone();
}

// ---------- Views / Tabs ----------
function switchView(name) {
  currentView = name;
  Object.keys(views).forEach(k => views[k].classList.toggle('active', k === name));
  tabBtns.forEach(b => b.classList.toggle('active', b.dataset.view === name));
  if (name === 'calendar') renderCalendar();
  if (name === 'routines') renderRoutines();
  if (name === 'today') renderToday();
  if (name === 'events') renderEvents();
}

// ---------- Events rendering ----------
function getFilteredEvents() {
  let list = [...events];
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    list = list.filter(e =>
      e.title.toLowerCase().includes(q) ||
      (e.location || '').toLowerCase().includes(q) ||
      (e.notes || '').toLowerCase().includes(q) ||
      (e.category || '').toLowerCase().includes(q)
    );
  }
  if (currentFilter === 'upcoming') list = list.filter(isUpcoming);
  else if (currentFilter === 'favorites') list = list.filter(e => e.favorite);
  else if (currentFilter === 'done') list = list.filter(e => e.done);

  list.sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || '');
  });
  return list;
}

function renderEventCard(event) {
  const timeDisplay = event.time ? ` · ${event.time}` : '';
  return `
    <article class="event-card ${event.done ? 'done' : ''}" data-id="${event.id}">
      <div class="event-header">
        <h3 class="event-title">${escapeHtml(event.title)}</h3>
      </div>
      <span class="category-badge">${escapeHtml(event.category || 'other')}</span>
      <div class="event-meta">
        <span>📅 ${formatDate(event.date)}${timeDisplay}</span>
        ${event.location ? `<span>📍 ${escapeHtml(event.location)}</span>` : ''}
      </div>
      ${event.notes ? `<p class="event-notes">${escapeHtml(event.notes)}</p>` : ''}
      <div class="event-actions">
        <button class="neu-btn fav-btn ${event.favorite ? 'active' : ''}" data-action="favorite">${event.favorite ? '★' : '☆'} Fav</button>
        <button class="neu-btn done-btn ${event.done ? 'active' : ''}" data-action="done">${event.done ? '✓ Done' : '○ Done'}</button>
        <button class="neu-btn" data-action="edit">✎ Edit</button>
        <button class="neu-btn delete-btn" data-action="delete">✕</button>
      </div>
    </article>`;
}

function renderEvents() {
  const list = getFilteredEvents();
  eventsList.innerHTML = '';
  if (list.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');
  list.forEach(e => {
    eventsList.insertAdjacentHTML('beforeend', renderEventCard(e));
  });
}

// ---------- Calendar ----------
function renderCalendar() {
  const first = new Date(calYear, calMonth, 1);
  const last = new Date(calYear, calMonth + 1, 0);
  const startDay = first.getDay();
  const daysInMonth = last.getDate();

  calMonthLabel.textContent = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  // events count per day
  const countMap = {};
  events.forEach(e => {
    if (e.date.startsWith(`${calYear}-${String(calMonth + 1).padStart(2, '0')}`)) {
      countMap[e.date] = (countMap[e.date] || 0) + 1;
    }
  });

  const today = todayStr();
  let html = '';

  // previous month fillers
  const prevLast = new Date(calYear, calMonth, 0).getDate();
  for (let i = startDay - 1; i >= 0; i--) {
    html += `<div class="cal-day other-month">${prevLast - i}</div>`;
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const classes = ['cal-day'];
    if (dateStr === today) classes.push('today');
    if (selectedDate === dateStr) classes.push('selected');
    if (countMap[dateStr]) classes.push('has-events');
    html += `<div class="${classes.join(' ')}" data-date="${dateStr}">${d}</div>`;
  }

  // next month fillers
  const totalCells = startDay + daysInMonth;
  const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
  for (let i = 1; i <= remaining; i++) {
    html += `<div class="cal-day other-month">${i}</div>`;
  }

  calGrid.innerHTML = html;

  // day click
  calGrid.querySelectorAll('.cal-day[data-date]').forEach(el => {
    el.addEventListener('click', () => {
      selectedDate = el.dataset.date;
      renderCalendar();
      renderDayEvents(selectedDate);
    });
  });

  if (selectedDate) renderDayEvents(selectedDate);
  else {
    selectedDayLabel.textContent = 'Select a day';
    dayEventsList.innerHTML = '';
  }
}

function renderDayEvents(dateStr) {
  selectedDayLabel.textContent = formatDateShort(dateStr);
  const dayEvents = events
    .filter(e => e.date === dateStr)
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''));

  if (dayEvents.length === 0) {
    dayEventsList.innerHTML = '<p class="empty-hint">No events on this day</p>';
    return;
  }
  dayEventsList.innerHTML = dayEvents.map(renderEventCard).join('');
}

// ---------- Routines ----------
function renderRoutines() {
  if (routines.length === 0) {
    routinesList.innerHTML = '';
    routinesEmpty.classList.remove('hidden');
    return;
  }
  routinesEmpty.classList.add('hidden');

  const sorted = [...routines].sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
  routinesList.innerHTML = sorted.map(r => {
    const done = isRoutineDoneToday(r.id);
    return `
      <div class="routine-card" data-id="${r.id}">
        <button class="routine-check ${done ? 'done' : ''}" data-action="toggle-routine">${done ? '✓' : ''}</button>
        <span class="routine-emoji">${escapeHtml(r.emoji || '🔁')}</span>
        <div class="routine-info">
          <div class="routine-title">${escapeHtml(r.title)}</div>
          ${r.time ? `<div class="routine-time">⏰ ${r.time}</div>` : ''}
        </div>
        <div class="routine-actions">
          <button class="neu-btn delete-btn" data-action="delete-routine">✕</button>
        </div>
      </div>`;
  }).join('');
}

// ---------- Today ----------
function renderToday() {
  const t = todayStr();
  todayDateLabel.textContent = formatDateShort(t);

  const todayEv = events
    .filter(e => e.date === t)
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''));

  if (todayEv.length === 0) {
    todayEventsEl.innerHTML = '';
    todayEventsEmpty.classList.remove('hidden');
  } else {
    todayEventsEmpty.classList.add('hidden');
    todayEventsEl.innerHTML = todayEv.map(renderEventCard).join('');
  }

  if (routines.length === 0) {
    todayRoutinesEl.innerHTML = '';
    todayRoutinesEmpty.classList.remove('hidden');
  } else {
    todayRoutinesEmpty.classList.add('hidden');
    const sorted = [...routines].sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
    todayRoutinesEl.innerHTML = sorted.map(r => {
      const done = isRoutineDoneToday(r.id);
      return `
        <div class="routine-card" data-id="${r.id}">
          <button class="routine-check ${done ? 'done' : ''}" data-action="toggle-routine">${done ? '✓' : ''}</button>
          <span class="routine-emoji">${escapeHtml(r.emoji || '🔁')}</span>
          <div class="routine-info">
            <div class="routine-title">${escapeHtml(r.title)}</div>
            ${r.time ? `<div class="routine-time">⏰ ${r.time}</div>` : ''}
          </div>
        </div>`;
    }).join('');
  }
}

// ---------- Event actions ----------
function addEvent(data) {
  events.unshift({
    id: generateId(),
    title: data.title.trim(),
    date: data.date,
    time: data.time || '',
    location: (data.location || '').trim(),
    category: data.category,
    notes: (data.notes || '').trim(),
    favorite: false,
    done: false,
    createdAt: new Date().toISOString()
  });
  saveEvents();
  renderEvents();
  if (currentView === 'calendar') renderCalendar();
  if (currentView === 'today') renderToday();
}

function updateEvent(id, data) {
  const idx = events.findIndex(e => e.id === id);
  if (idx === -1) return;
  events[idx] = { ...events[idx], ...data, title: data.title.trim(), location: (data.location || '').trim(), notes: (data.notes || '').trim() };
  saveEvents();
  renderEvents();
  if (currentView === 'calendar') renderCalendar();
  if (currentView === 'today') renderToday();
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
  saveEvents();
  refreshCurrent();
}
function openEditModal(id) {
  const e = events.find(x => x.id === id);
  if (!e) return;
  document.getElementById('edit-id').value = e.id;
  document.getElementById('edit-title').value = e.title;
  document.getElementById('edit-date').value = e.date;
  document.getElementById('edit-time').value = e.time || '';
  document.getElementById('edit-location').value = e.location || '';
  document.getElementById('edit-category').value = e.category || 'other';
  document.getElementById('edit-notes').value = e.notes || '';
  editModal.classList.remove('hidden');
}
function closeEditModal() { editModal.classList.add('hidden'); }

function refreshCurrent() {
  if (currentView === 'events') renderEvents();
  else if (currentView === 'calendar') { renderCalendar(); if (selectedDate) renderDayEvents(selectedDate); }
  else if (currentView === 'today') renderToday();
  else if (currentView === 'routines') renderRoutines();
}

// ---------- Routine actions ----------
function addRoutine(data) {
  routines.push({
    id: generateId(),
    title: data.title.trim(),
    time: data.time || '',
    emoji: data.emoji || '🔁',
    createdAt: new Date().toISOString()
  });
  saveRoutines();
  renderRoutines();
  if (currentView === 'today') renderToday();
}
function deleteRoutine(id) {
  if (!confirm('Delete this routine?')) return;
  routines = routines.filter(r => r.id !== id);
  saveRoutines();
  renderRoutines();
  if (currentView === 'today') renderToday();
}
function toggleRoutine(id) {
  setRoutineDone(id, !isRoutineDoneToday(id));
  if (currentView === 'routines') renderRoutines();
  if (currentView === 'today') renderToday();
}

// ---------- Event listeners ----------
tabBtns.forEach(btn => {
  btn.addEventListener('click', () => switchView(btn.dataset.view));
});

toggleFormBtn.addEventListener('click', () => {
  const isHidden = eventForm.classList.contains('hidden');
  eventForm.classList.toggle('hidden');
  formToggleText.textContent = isHidden ? '− Close Form' : '+ Add New Event';
});
cancelFormBtn.addEventListener('click', () => {
  eventForm.classList.add('hidden');
  formToggleText.textContent = '+ Add New Event';
  eventForm.reset();
});
eventForm.addEventListener('submit', e => {
  e.preventDefault();
  addEvent({
    title: document.getElementById('title').value,
    date: document.getElementById('date').value,
    time: document.getElementById('time').value,
    location: document.getElementById('location').value,
    category: document.getElementById('category').value,
    notes: document.getElementById('notes').value
  });
  eventForm.reset();
  document.getElementById('date').value = todayStr();
  eventForm.classList.add('hidden');
  formToggleText.textContent = '+ Add New Event';
});

searchInput.addEventListener('input', e => {
  searchQuery = e.target.value;
  renderEvents();
});
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderEvents();
  });
});

themeToggle.addEventListener('click', toggleTheme);

// Event card actions (delegation)
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const card = btn.closest('[data-id]');
  if (!card) return;
  const id = card.dataset.id;
  const action = btn.dataset.action;

  if (action === 'favorite') toggleFavorite(id);
  else if (action === 'done') toggleDone(id);
  else if (action === 'edit') openEditModal(id);
  else if (action === 'delete') deleteEvent(id);
  else if (action === 'toggle-routine') toggleRoutine(id);
  else if (action === 'delete-routine') deleteRoutine(id);
});

editForm.addEventListener('submit', e => {
  e.preventDefault();
  updateEvent(document.getElementById('edit-id').value, {
    title: document.getElementById('edit-title').value,
    date: document.getElementById('edit-date').value,
    time: document.getElementById('edit-time').value,
    location: document.getElementById('edit-location').value,
    category: document.getElementById('edit-category').value,
    notes: document.getElementById('edit-notes').value
  });
  closeEditModal();
});
closeModalBtn.addEventListener('click', closeEditModal);
editModal.addEventListener('click', e => { if (e.target === editModal) closeEditModal(); });

// Calendar nav
document.getElementById('prev-month').addEventListener('click', () => {
  calMonth--;
  if (calMonth < 0) { calMonth = 11; calYear--; }
  renderCalendar();
});
document.getElementById('next-month').addEventListener('click', () => {
  calMonth++;
  if (calMonth > 11) { calMonth = 0; calYear++; }
  renderCalendar();
});

// Routine form
toggleRoutineFormBtn.addEventListener('click', () => {
  routineForm.classList.toggle('hidden');
});
cancelRoutineFormBtn.addEventListener('click', () => {
  routineForm.classList.add('hidden');
  routineForm.reset();
});
routineForm.addEventListener('submit', e => {
  e.preventDefault();
  addRoutine({
    title: document.getElementById('routine-title').value,
    time: document.getElementById('routine-time').value,
    emoji: document.getElementById('routine-emoji').value || '🔁'
  });
  routineForm.reset();
  routineForm.classList.add('hidden');
});

// ---------- Init ----------
function init() {
  loadTheme();
  loadAll();
  const now = new Date();
  calYear = now.getFullYear();
  calMonth = now.getMonth();
  selectedDate = todayStr();
  document.getElementById('date').value = todayStr();
  renderEvents();
}

init();