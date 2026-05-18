const STORAGE_KEY = 'habits';
const HISTORY_KEY = 'habits_history';

function getToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/* ---------- persistence ---------- */

function saveHabits() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
  updateHistory();
}

function loadHabits() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function loadHistory() {
  try {
    const stored = localStorage.getItem(HISTORY_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

function updateHistory() {
  const today = getToday();
  history[today] = {
    total: habits.length,
    completed: habits.filter(h => h.done).length,
  };
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

/* ---------- state ---------- */

const habits = loadHabits();
const history = loadHistory();

/* ---------- stats ---------- */

function calcStreak() {
  const now = new Date();
  const todayComplete = habits.length > 0 && habits.every(h => h.done);
  let streak = 0;

  for (let i = todayComplete ? 0 : 1; i <= 365; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const entry = i === 0 ? { total: habits.length, completed: habits.filter(h => h.done).length } : history[key];

    if (entry && entry.total > 0 && entry.completed === entry.total) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}

function calcTodayPercent() {
  if (habits.length === 0) return 0;
  return Math.round((habits.filter(h => h.done).length / habits.length) * 100);
}

function renderStats() {
  const streak = calcStreak();
  const percent = calcTodayPercent();

  document.getElementById('streak-count').textContent = streak;
  document.getElementById('today-percent').textContent = percent + '%';
  document.getElementById('today-progress').style.width = percent + '%';

  renderHeatmap();
}

function renderHeatmap() {
  const grid = document.getElementById('heatmap-grid');
  grid.innerHTML = '';

  const now = new Date();

  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const entry = i === 0
      ? { total: habits.length, completed: habits.filter(h => h.done).length }
      : history[key];

    const ratio = entry && entry.total > 0 ? entry.completed / entry.total : -1;
    const level = ratio < 0 ? 0 : ratio === 0 ? 0 : ratio < 0.5 ? 1 : ratio < 1 ? 2 : 3;

    const label = entry && entry.total > 0
      ? `${key}: ${entry.completed}/${entry.total}`
      : `${key}: нет данных`;

    const cell = document.createElement('div');
    cell.className = 'heatmap-cell';
    cell.dataset.level = level;
    cell.title = label;
    grid.appendChild(cell);
  }
}

/* ---------- mutations ---------- */

function addHabit(name) {
  habits.push({ name, done: false });
  saveHabits();
  renderHabits();
}

function toggleHabit(index) {
  habits[index].done = !habits[index].done;
  saveHabits();
  renderHabits();
}

function deleteHabit(index) {
  habits.splice(index, 1);
  saveHabits();
  renderHabits();
}

/* ---------- render ---------- */

const labelColors = ['green', 'blue', 'yellow', 'red', 'purple'];

function getLabelColor(index) {
  return labelColors[index % labelColors.length];
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderHabits() {
  const list = document.getElementById('habits-list');
  list.innerHTML = '';

  habits.forEach((habit, index) => {
    const li = document.createElement('li');
    if (habit.done) li.classList.add('habit--done');

    li.innerHTML = `
      <span class="habit-name">${escapeHtml(habit.name)}</span>
      <span class="label label--${getLabelColor(index)}">${habit.done ? 'Выполнено' : 'В процессе'}</span>
      <div class="habit-actions">
        <button class="btn-toggle" data-index="${index}" title="Отметить выполнение">
          ${habit.done ? '↩ Снять отметку' : '✓ Выполнено'}
        </button>
        <button class="btn-delete" data-index="${index}" title="Удалить">✕</button>
      </div>
    `;

    list.appendChild(li);
  });

  renderStats();
}

/* ---------- events ---------- */

document.getElementById('habit-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = document.getElementById('habit-input');
  const name = input.value.trim();
  if (!name) return;
  addHabit(name);
  input.value = '';
  input.focus();
});

document.getElementById('habits-list').addEventListener('click', (e) => {
  const toggle = e.target.closest('.btn-toggle');
  const remove = e.target.closest('.btn-delete');

  if (toggle) toggleHabit(Number(toggle.dataset.index));
  if (remove) deleteHabit(Number(remove.dataset.index));
});

renderHabits();
