/**
 * CHECK — daily planner · Nepali (BS) dates · Off days
 */
const STORAGE_EVENTS = 'routine-events-v1';
const STORAGE_ROUTINES = 'routine-habits-v1';
const STORAGE_DONE = 'routine-done-v1';
const STORAGE_STREAK = 'routine-streak-v1';
const STORAGE_THEME = 'routine-theme-v1';
const STORAGE_OFF = 'routine-off-days-v1';

let events = [];
let routines = [];
let doneMap = {};
let offDays = {}; // { 'YYYY-MM-DD': true }
let streakData = { current: 0, lastDate: null };
let currentFilter = 'all';
let searchQuery = '';
let currentView = 'today';
let calYear, calMonth, selectedDate;

const TITLE = { today: 'Today', calendar: 'Calendar', expenses: 'Expenses', routines: 'Routines', events: 'Events' };
const RING = 2 * Math.PI * 30;
const BS_MONTHS_NP = ['बैशाख','जेठ','असार','साउन','भदौ','असोज','कार्तिक','मंसिर','पुस','माघ','फागुन','चैत'];
const BS_MONTHS_EN = ['Baisakh','Jestha','Ashadh','Shrawan','Bhadra','Ashwin','Kartik','Mangsir','Poush','Magh','Falgun','Chaitra'];

/* Nepali BS calendar data: days in each month for BS years 1970–2090
   Index 0 = Baisakh ... 11 = Chaitra. Source: standard Nepali calendar tables. */
const BS_MONTH_DAYS = {
1970:[31,31,32,31,31,31,30,29,30,29,30,30],1971:[31,31,32,31,32,30,30,29,30,29,30,30],
1972:[31,32,31,32,31,30,30,30,29,29,30,31],1973:[30,32,31,32,31,30,30,30,29,30,29,31],
1974:[31,31,32,31,31,31,30,29,30,29,30,30],1975:[31,31,32,32,31,30,30,29,30,29,30,30],
1976:[31,32,31,32,31,30,30,30,29,29,30,31],1977:[30,32,31,32,31,30,30,30,29,30,29,31],
1978:[31,31,32,31,31,31,30,29,30,29,30,30],1979:[31,31,32,32,31,30,30,29,30,29,30,30],
1980:[31,32,31,32,31,30,30,30,29,29,30,31],1981:[31,31,32,31,31,31,30,29,30,29,30,30],
1982:[31,31,32,32,31,30,30,29,30,29,30,30],1983:[31,32,31,32,31,30,30,30,29,29,30,31],
1984:[31,31,32,31,31,31,30,29,30,29,30,30],1985:[31,31,32,32,31,30,30,29,30,29,30,30],
1986:[31,32,31,32,31,30,30,30,29,29,30,31],1987:[31,31,32,31,31,31,30,29,30,29,30,30],
1988:[31,31,32,32,31,30,30,29,30,29,30,30],1989:[31,32,31,32,31,30,30,30,29,29,30,31],
1990:[31,31,32,31,31,31,30,29,30,29,30,30],1991:[31,31,32,32,31,30,30,29,30,29,30,30],
1992:[31,32,31,32,31,30,30,30,29,29,30,31],1993:[31,31,32,31,31,31,30,29,30,29,30,30],
1994:[31,31,32,32,31,30,30,29,30,29,30,30],1995:[31,32,31,32,31,30,30,29,30,29,30,30],
1996:[31,32,31,32,31,30,30,30,29,29,30,31],1997:[31,31,32,31,31,31,30,29,30,29,30,30],
1998:[31,31,32,31,31,31,30,29,30,29,30,30],1999:[31,32,31,32,31,30,30,30,29,29,30,31],
2000:[30,32,31,32,31,30,30,30,29,30,29,31],2001:[31,31,32,31,31,31,30,29,30,29,30,30],
2002:[31,31,32,32,31,30,30,29,30,29,30,30],2003:[31,32,31,32,31,30,30,30,29,29,30,31],
2004:[30,32,31,32,31,30,30,30,29,30,29,31],2005:[31,31,32,31,31,31,30,29,30,29,30,30],
2006:[31,31,32,32,31,30,30,29,30,29,30,30],2007:[31,32,31,32,31,30,30,30,29,29,30,31],
2008:[31,31,32,31,31,31,30,29,30,29,30,30],2009:[31,31,32,32,31,30,30,29,30,29,30,30],
2010:[31,32,31,32,31,30,30,30,29,29,30,31],2011:[31,31,32,31,31,31,30,29,30,29,30,30],
2012:[31,31,32,32,31,30,30,29,30,29,30,30],2013:[31,32,31,32,31,30,30,30,29,29,30,31],
2014:[31,31,32,31,31,31,30,29,30,29,30,30],2015:[31,31,32,32,31,30,30,29,30,29,30,30],
2016:[31,32,31,32,31,30,30,30,29,29,30,31],2017:[31,31,32,31,31,31,30,29,30,29,30,30],
2018:[31,31,32,32,31,30,30,29,30,29,30,30],2019:[31,32,31,32,31,30,30,30,29,30,29,31],
2020:[31,31,32,31,31,31,30,29,30,29,30,30],2021:[31,31,32,32,31,30,30,29,30,29,30,30],
2022:[31,32,31,32,31,30,30,30,29,29,30,30],2023:[31,32,31,32,31,30,30,30,29,30,29,31],
2024:[31,31,32,31,31,31,30,29,30,29,30,30],2025:[31,31,32,32,31,30,30,29,30,29,30,30],
2026:[31,32,31,32,31,30,30,30,29,29,30,31],2027:[30,32,31,32,31,30,30,30,29,30,29,31],
2028:[31,31,32,31,31,31,30,29,30,29,30,30],2029:[31,31,32,32,31,30,30,29,30,29,30,30],
2030:[31,32,31,32,31,30,30,30,29,29,30,31],2031:[30,32,31,32,31,30,30,30,29,30,29,31],
2032:[31,31,32,31,31,31,30,29,30,29,30,30],2033:[31,31,32,32,31,30,30,29,30,29,30,30],
2034:[31,32,31,32,31,30,30,30,29,29,30,31],2035:[30,32,31,32,31,31,29,30,29,30,29,31],
2036:[31,31,32,31,31,31,30,29,30,29,30,30],2037:[31,31,32,32,31,30,30,29,30,29,30,30],
2038:[31,32,31,32,31,30,30,30,29,29,30,31],2039:[31,31,32,31,31,31,30,29,30,29,30,30],
2040:[31,31,32,32,31,30,30,29,30,29,30,30],2041:[31,32,31,32,31,30,30,30,29,29,30,31],
2042:[31,31,32,31,31,31,30,29,30,29,30,30],2043:[31,31,32,32,31,30,30,29,30,29,30,30],
2044:[31,32,31,32,31,30,30,30,29,29,30,31],2045:[31,31,32,31,31,31,30,29,30,29,30,30],
2046:[31,31,32,32,31,30,30,29,30,29,30,30],2047:[31,32,31,32,31,30,30,30,29,29,30,31],
2048:[31,31,32,31,31,31,30,29,30,29,30,30],2049:[31,31,32,32,31,30,30,29,30,29,30,30],
2050:[31,32,31,32,31,30,30,30,29,29,30,31],2051:[31,31,32,31,31,31,30,29,30,29,30,30],
2052:[31,31,32,32,31,30,30,29,30,29,30,30],2053:[31,32,31,32,31,30,30,30,29,29,30,31],
2054:[31,31,32,31,31,31,30,29,30,29,30,30],2055:[31,31,32,32,31,30,30,29,30,29,30,30],
2056:[31,32,31,32,31,30,30,30,29,29,30,31],2057:[31,31,32,31,31,31,30,29,30,29,30,30],
2058:[31,31,32,32,31,30,30,29,30,29,30,30],2059:[31,32,31,32,31,30,30,30,29,29,30,31],
2060:[31,31,32,31,31,31,30,29,30,29,30,30],2061:[31,31,32,32,31,30,30,29,30,29,30,30],
2062:[31,32,31,32,31,30,30,30,29,29,30,31],2063:[31,31,32,31,31,31,30,29,30,29,30,30],
2064:[31,31,32,32,31,30,30,29,30,29,30,30],2065:[31,32,31,32,31,30,30,30,29,29,30,31],
2066:[31,31,32,31,31,31,30,29,30,29,30,30],2067:[31,31,32,32,31,30,30,29,30,29,30,30],
2068:[31,32,31,32,31,30,30,30,29,29,30,31],2069:[31,31,32,31,31,31,30,29,30,29,30,30],
2070:[31,31,32,32,31,30,30,29,30,29,30,30],2071:[31,32,31,32,31,30,30,30,29,29,30,31],
2072:[31,31,32,31,31,31,30,29,30,29,30,30],2073:[31,31,32,32,31,30,30,29,30,29,30,30],
2074:[31,32,31,32,31,30,30,30,29,30,29,31],2075:[31,31,32,31,31,31,30,29,30,29,30,30],
2076:[31,31,32,32,31,30,30,29,30,29,30,30],2077:[31,32,31,32,31,30,30,30,29,29,30,30],
2078:[31,32,31,32,31,30,30,30,29,30,29,31],2079:[31,31,32,31,31,31,30,29,30,29,30,30],
2080:[31,31,32,32,31,30,30,29,30,29,30,30],2081:[31,32,31,32,31,30,30,30,29,29,30,30],
2082:[31,32,31,32,31,30,30,30,29,30,29,31],2083:[31,31,32,31,31,31,30,29,30,29,30,30],
2084:[31,31,32,32,31,30,30,29,30,29,30,30],2085:[31,32,31,32,31,30,30,30,29,29,30,31],
2086:[30,32,31,32,31,30,30,30,29,30,29,31],2087:[31,31,32,31,31,31,30,29,30,29,30,30],
2088:[31,31,32,32,31,30,30,29,30,29,30,30],2089:[31,32,31,32,31,30,30,30,29,29,30,31],
2090:[30,32,31,32,31,30,30,30,29,30,29,31]
};

/** AD (Date or YYYY-MM-DD) → { y, m, d } BS. Reference: 2023-04-14 AD = 2080-01-01 BS. */
function adToBs(adInput) {
  // Use UTC day numbers so local timezone/DST cannot shift a date by one day.
  let year, month, day;
  if (typeof adInput === 'string') {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(adInput);
    if (!match) return null;
    year = Number(match[1]); month = Number(match[2]); day = Number(match[3]);
  } else if (adInput instanceof Date && !Number.isNaN(adInput.getTime())) {
    year = adInput.getFullYear(); month = adInput.getMonth() + 1; day = adInput.getDate();
  } else return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;

  // Verified calendar anchor: 2080-01-01 BS = 2023-04-14 AD.
  let diff = Math.round((Date.UTC(year, month - 1, day) - Date.UTC(2023, 3, 14)) / 86400000);
  let y = 2080, m = 0;
  if (diff >= 0) {
    while (y <= 2090) {
      const days = BS_MONTH_DAYS[y] && BS_MONTH_DAYS[y][m];
      if (!days) return null;
      if (diff < days) return { y, m, d: diff + 1 };
      diff -= days;
      if (++m === 12) { m = 0; y++; }
    }
    return null;
  }
  while (diff < 0) {
    if (--m < 0) { m = 11; y--; }
    const days = BS_MONTH_DAYS[y] && BS_MONTH_DAYS[y][m];
    if (!days) return null;
    diff += days;
  }
  return { y, m, d: diff + 1 };
}

function formatNepali(adStr) {
  const bs = adToBs(adStr);
  if (!bs) return '';
  return BS_MONTHS_EN[bs.m] + ' ' + bs.d + ', ' + bs.y + ' BS · ' + BS_MONTHS_NP[bs.m] + ' ' + bs.d;
}

function formatNepaliShort(adStr) {
  const bs = adToBs(adStr);
  if (!bs) return '';
  return BS_MONTHS_EN[bs.m] + ' ' + bs.d + ', ' + bs.y;
}

/** "14:30" or "14:30:00" → "2:30 PM" */
function formatTime12(t) {
  if (!t) return '';
  const parts = t.split(':');
  let h = parseInt(parts[0], 10);
  const m = parts[1] || '00';
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return h + ':' + m + ' ' + ampm;
}

const $ = (id) => document.getElementById(id);
const views = {
  today: $('view-today'), calendar: $('view-calendar'), expenses: $('view-expenses'),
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
    offDays = JSON.parse(localStorage.getItem(STORAGE_OFF) || '{}');
  } catch (e) {
    events = []; routines = []; doneMap = {}; offDays = {}; streakData = { current: 0, lastDate: null };
  }
}
function saveEvents() { localStorage.setItem(STORAGE_EVENTS, JSON.stringify(events)); }
function saveRoutines() { localStorage.setItem(STORAGE_ROUTINES, JSON.stringify(routines)); }
function saveDone() { localStorage.setItem(STORAGE_DONE, JSON.stringify(doneMap)); }
function saveStreak() { localStorage.setItem(STORAGE_STREAK, JSON.stringify(streakData)); }
function saveOffDays() { localStorage.setItem(STORAGE_OFF, JSON.stringify(offDays)); }

function isOffDay(ds) { return !!offDays[ds]; }
function toggleOffDay(ds) {
  if (offDays[ds]) delete offDays[ds];
  else offDays[ds] = true;
  saveOffDays();
}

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
  if (!sun || !moon) return;
  if (theme === 'dark') { sun.classList.remove('hidden'); moon.classList.add('hidden'); }
  else { sun.classList.add('hidden'); moon.classList.remove('hidden'); }
}
function toggleTheme() {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem(STORAGE_THEME, next);
  updateThemeIcons(next);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = next === 'dark' ? '#1a1d23' : '#e0e5ec';
}

function isDoneToday(id) { return !!(doneMap[todayStr()] || {})[id]; }
function setDone(id, done) {
  const t = todayStr();
  if (!doneMap[t]) doneMap[t] = {};
  if (done) doneMap[t][id] = true; else delete doneMap[t][id];
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 60);
  Object.keys(doneMap).forEach(k => { if (new Date(k + 'T00:00:00') < cutoff) delete doneMap[k]; });
  saveDone(); updateStreak();
}
function routinesForToday() {
  const dow = new Date().getDay();
  return routines.filter(r => !r.days || !r.days.length || r.days.includes(dow));
}
function updateStreak() {
  const t = todayStr();
  const todayR = routinesForToday();
  if (!todayR.length) return;
  if (!todayR.every(r => isDoneToday(r.id))) return;
  if (streakData.lastDate === t) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const ys = y.getFullYear() + '-' + String(y.getMonth()+1).padStart(2,'0') + '-' + String(y.getDate()).padStart(2,'0');
  streakData.current = streakData.lastDate === ys ? (streakData.current || 0) + 1 : 1;
  streakData.lastDate = t;
  saveStreak();
}
function computeRoutineStreak(id) {
  let streak = 0;
  if (isDoneToday(id)) {
    const d = new Date();
    for (let i = 0; i < 60; i++) {
      const key = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
      if ((doneMap[key] || {})[id]) streak++; else break;
      d.setDate(d.getDate() - 1);
    }
  } else {
    const d2 = new Date(); d2.setDate(d2.getDate() - 1);
    for (let i = 0; i < 60; i++) {
      const key = d2.getFullYear() + '-' + String(d2.getMonth()+1).padStart(2,'0') + '-' + String(d2.getDate()).padStart(2,'0');
      if ((doneMap[key] || {})[id]) streak++; else break;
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
  document.title = 'CHECK — ' + (TITLE[name] || name);
  if (name === 'calendar') renderCalendar();
  if (name === 'routines') renderRoutines();
  if (name === 'today') renderToday();
  if (name === 'expenses' && typeof window.renderExpenses === 'function') window.renderExpenses();
  if (name === 'events') renderEvents();
  window.scrollTo(0, 0);
}

function renderEventCard(e) {
  const time = e.time ? ' · ' + formatTime12(e.time) : '';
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
  let list = [...events].filter(e => e && typeof e === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(String(e.date || '')));
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    list = list.filter(e =>
      String(e.title || '').toLowerCase().includes(q) || String(e.location || '').toLowerCase().includes(q) ||
      String(e.notes || '').toLowerCase().includes(q) || String(e.category || '').toLowerCase().includes(q)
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

  // Nepali range for this month
  const firstStr = calYear + '-' + String(calMonth+1).padStart(2,'0') + '-01';
  const lastStr = calYear + '-' + String(calMonth+1).padStart(2,'0') + '-' + String(daysInMonth).padStart(2,'0');
  const bs1 = adToBs(firstStr);
  const bs2 = adToBs(lastStr);
  if (bs1 && bs2) {
    $('cal-nepali-range').textContent =
      BS_MONTHS_EN[bs1.m] + ' ' + bs1.d + (bs1.y !== bs2.y || bs1.m !== bs2.m ? ' – ' + BS_MONTHS_EN[bs2.m] + ' ' + bs2.d : '') +
      ', ' + bs2.y + ' BS';
  }

  const prefix = calYear + '-' + String(calMonth+1).padStart(2,'0');
  const countMap = {};
  events.forEach(e => { if (e.date.startsWith(prefix)) countMap[e.date] = (countMap[e.date]||0)+1; });
  const today = todayStr();
  let html = '';
  const prevLast = new Date(calYear, calMonth, 0).getDate();
  for (let i = startDay - 1; i >= 0; i--) html += '<span class="cal-day other-month" aria-hidden="true">' + (prevLast - i) + '</span>';
  for (let d = 1; d <= daysInMonth; d++) {
    const ds = prefix + '-' + String(d).padStart(2,'0');
    const cls = ['cal-day'];
    if (ds === today) cls.push('today');
    if (selectedDate === ds) cls.push('selected');
    if (countMap[ds]) cls.push('has-events');
    if (isOffDay(ds)) cls.push('off-day');
    html += '<button type="button" class="' + cls.join(' ') + '" data-date="' + ds + '" aria-label="' + formatDateShort(ds) + '" aria-pressed="' + (selectedDate === ds) + '">' + d + '</button>';
  }
  const total = startDay + daysInMonth;
  const rem = total % 7 === 0 ? 0 : 7 - (total % 7);
  for (let i = 1; i <= rem; i++) html += '<span class="cal-day other-month" aria-hidden="true">' + i + '</span>';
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
    $('selected-day-nepali').textContent = '';
    $('day-events-list').innerHTML = '';
    $('toggle-off-day').classList.add('hidden');
  }
}

function renderDayEvents(ds) {
  $('selected-day-label').textContent = formatDateShort(ds);
  $('selected-day-nepali').textContent = formatNepali(ds);
  const btn = $('toggle-off-day');
  btn.classList.remove('hidden');
  if (isOffDay(ds)) {
    btn.textContent = 'Remove off day';
    btn.classList.add('is-off');
  } else {
    btn.textContent = 'Mark off day';
    btn.classList.remove('is-off');
  }
  const list = events.filter(e => e.date === ds).sort((a,b) => (a.time||'').localeCompare(b.time||''));
  if (!list.length) {
    $('day-events-list').innerHTML = isOffDay(ds)
      ? '<p class="empty-hint">Off day — no events</p>'
      : '<p class="empty-hint">No events on this day</p>';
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
    (r.time ? '<span>⏰ ' + formatTime12(r.time) + '</span>' : '') +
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
  const ring = $('progress-ring');
  if (ring) ring.style.strokeDashoffset = RING - (RING * pct) / 100;
  if ($('progress-pct')) $('progress-pct').textContent = pct + '%';
  if ($('progress-detail')) $('progress-detail').textContent = done + ' of ' + total + ' routines done';
  const badge = $('streak-badge');
  if (badge) {
    if (streakData.current > 0) {
      badge.classList.remove('hidden');
      $('streak-count').textContent = streakData.current + ' day streak';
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
  $('today-nepali-label').textContent = formatNepali(t);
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
  if (currentView === 'expenses' && typeof window.renderExpenses === 'function') window.renderExpenses();
  else if (currentView === 'events') renderEvents();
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
  selectedDate = calYear + '-' + String(calMonth + 1).padStart(2, '0') + '-01';
  renderCalendar();
});
$('next-month').addEventListener('click', () => {
  calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; }
  selectedDate = calYear + '-' + String(calMonth + 1).padStart(2, '0') + '-01';
  renderCalendar();
});

$('toggle-off-day').addEventListener('click', () => {
  if (!selectedDate) return;
  toggleOffDay(selectedDate);
  renderCalendar();
  renderDayEvents(selectedDate);
});

$('toggle-routine-form').addEventListener('click', () => $('routine-form').classList.toggle('hidden'));
$('cancel-routine-form').addEventListener('click', () => { $('routine-form').classList.add('hidden'); $('routine-form').reset(); });
document.querySelectorAll('#routine-days .day-chip').forEach(chip => {
  chip.addEventListener('click', () => chip.classList.toggle('active'));
});
$('routine-form').addEventListener('submit', e => {
  e.preventDefault();
  const selectedDays = getSelectedDays();
  if (!selectedDays.length) {
    $('routine-days').setAttribute('aria-label', 'Choose at least one day');
    $('routine-days').classList.add('needs-days');
    return;
  }
  $('routine-days').classList.remove('needs-days');
  addRoutine({
    title: $('routine-title').value,
    time: $('routine-time').value,
    emoji: $('routine-emoji').value || '🔁',
    days: selectedDays
  });
  $('routine-form').reset();
  document.querySelectorAll('#routine-days .day-chip').forEach(c => c.classList.add('active'));
  $('routine-form').classList.add('hidden');
});

if ($('complete-all-btn')) $('complete-all-btn').addEventListener('click', completeAllRoutines);

function init() {
  loadTheme();
  loadAll();
  const now = new Date();
  calYear = now.getFullYear();
  calMonth = now.getMonth();
  selectedDate = todayStr();
  if ($('date')) $('date').value = todayStr();
  try {
    if (!localStorage.getItem(STORAGE_EVENTS) && localStorage.getItem('neu-planner-events')) {
      events = JSON.parse(localStorage.getItem('neu-planner-events') || '[]');
      routines = JSON.parse(localStorage.getItem('neu-planner-routines') || '[]');
      doneMap = JSON.parse(localStorage.getItem('neu-planner-routine-done') || '{}');
      saveEvents(); saveRoutines(); saveDone();
    }
  } catch (e) {}
  switchView('today');
  requestAnimationFrame(() => document.body.classList.add('app-ready'));
  const splash = $('startup-screen');
  if (splash) splash.addEventListener('animationend', () => splash.remove(), { once: true });
  window.setTimeout(() => { if (splash && splash.isConnected) splash.remove(); }, 1400);
}
init();
