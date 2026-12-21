/**
 * Neumorphic Events PWA
 * Data persists in localStorage so it survives refresh & offline use.
 */

const STORAGE_KEY = 'neumorphic-events-data';
const THEME_KEY = 'neumorphic-events-theme';

// ---------- State ----------
let events = [];
let currentFilter = 'all';
let searchQuery = '';
let editingId = null;

// ---------- DOM ----------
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

// ---------- Persistence ----------
function loadEvents() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    events = raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Failed to load events', e);
    events = [];
  }
}

function saveEvents() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  } catch (e) {
    console.error('Failed to save events', e);
  }
}

function loadTheme() {
  const saved = localStorage.getItem(THEME_KEY) || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  themeIcon.textContent = saved === 'dark' ? '☀' : '☾';
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem(THEME_KEY, next);
  themeIcon.textContent = next === 'dark' ? '☀' : '☾';
}

// ---------- Helpers ----------
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function isUpcoming(event) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const eventDate = new Date(event.date + 'T00:00:00');
  return eventDate >= today && !event.done;
}

function getFilteredEvents() {
  let list = [...events];

  // Search
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    list = list.filter(e =>
      e.title.toLowerCase().includes(q) ||
      (e.location && e.location.toLowerCase().includes(q)) ||
      (e.notes && e.notes.toLowerCase().includes(q)) ||
      (e.category && e.category.toLowerCase().includes(q))
    );
  }

  // Filter
  switch (currentFilter) {
    case 'upcoming':
      list = list.filter(isUpcoming);
      break;
    case 'favorites':
      list = list.filter(e => e.favorite);
      break;
    case 'done':
      list = list.filter(e => e.done);
      break;
  }

  // Sort: upcoming first by date, then past
  list.sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || '');
  });

  return list;
}

// ---------- Render ----------
function renderEvents() {
  const list = getFilteredEvents();
  eventsList.innerHTML = '';

  if (list.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');

  list.forEach(event => {
    const card = document.createElement('article');
    card.className = `event-card ${event.done ? 'done' : ''}`;
    card.dataset.id = event.id;

    const timeDisplay = event.time ? ` · ${event.time}` : '';

    card.innerHTML = `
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
        <button class="neu-btn fav-btn ${event.favorite ? 'active' : ''}" data-action="favorite" title="Favorite">
          ${event.favorite ? '★' : '☆'} Fav
        </button>
        <button class="neu-btn done-btn ${event.done ? 'active' : ''}" data-action="done" title="Mark done">
          ${event.done ? '✓ Done' : '○ Done'}
        </button>
        <button class="neu-btn" data-action="edit" title="Edit">✎ Edit</button>
        <button class="neu-btn delete-btn" data-action="delete" title="Delete">✕</button>
      </div>
    `;

    eventsList.appendChild(card);
  });
}

function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---------- Actions ----------
function addEvent(data) {
  const event = {
    id: generateId(),
    title: data.title.trim(),
    date: data.date,
    time: data.time || '',
    location: data.location.trim(),
    category: data.category,
    notes: data.notes.trim(),
    favorite: false,
    done: false,
    createdAt: new Date().toISOString()
  };
  events.unshift(event);
  saveEvents();
  renderEvents();
}

function updateEvent(id, data) {
  const idx = events.findIndex(e => e.id === id);
  if (idx === -1) return;
  events[idx] = {
    ...events[idx],
    title: data.title.trim(),
    date: data.date,
    time: data.time || '',
    location: data.location.trim(),
    category: data.category,
    notes: data.notes.trim()
  };
  saveEvents();
  renderEvents();
}

function toggleFavorite(id) {
  const event = events.find(e => e.id === id);
  if (event) {
    event.favorite = !event.favorite;
    saveEvents();
    renderEvents();
  }
}

function toggleDone(id) {
  const event = events.find(e => e.id === id);
  if (event) {
    event.done = !event.done;
    saveEvents();
    renderEvents();
  }
}

function deleteEvent(id) {
  if (!confirm('Delete this event?')) return;
  events = events.filter(e => e.id !== id);
  saveEvents();
  renderEvents();
}

function openEditModal(id) {
  const event = events.find(e => e.id === id);
  if (!event) return;
  document.getElementById('edit-id').value = event.id;
  document.getElementById('edit-title').value = event.title;
  document.getElementById('edit-date').value = event.date;
  document.getElementById('edit-time').value = event.time || '';
  document.getElementById('edit-location').value = event.location || '';
  document.getElementById('edit-category').value = event.category || 'other';
  document.getElementById('edit-notes').value = event.notes || '';
  editModal.classList.remove('hidden');
}

function closeEditModal() {
  editModal.classList.add('hidden');
}

// ---------- Event Listeners ----------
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

eventForm.addEventListener('submit', (e) => {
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
  eventForm.classList.add('hidden');
  formToggleText.textContent = '+ Add New Event';
});

searchInput.addEventListener('input', (e) => {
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

eventsList.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const card = btn.closest('.event-card');
  const id = card.dataset.id;
  const action = btn.dataset.action;

  if (action === 'favorite') toggleFavorite(id);
  else if (action === 'done') toggleDone(id);
  else if (action === 'edit') openEditModal(id);
  else if (action === 'delete') deleteEvent(id);
});

editForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const id = document.getElementById('edit-id').value;
  updateEvent(id, {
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

editModal.addEventListener('click', (e) => {
  if (e.target === editModal) closeEditModal();
});

// ---------- Init ----------
function init() {
  loadTheme();
  loadEvents();
  // Set default date to today
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('date').value = today;
  renderEvents();
}

init();