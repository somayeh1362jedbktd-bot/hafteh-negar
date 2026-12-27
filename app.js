const STORAGE_KEY = "hafteh-negar:v1";
const DAY_LABELS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

let habits = [];

function todayIndex() {
  return (new Date().getDay() + 1) % 7;
}

function fa(n) {
  return String(n).replace(/\d/g, d => FA_DIGITS[Number(d)]);
}

function completion(checks) {
  const done = checks.filter(Boolean).length;
  return Math.round((done / 7) * 100);
}

function doneCount(checks) {
  return checks.filter(Boolean).length;
}

function bestStreak(checks) {
  let best = 0;
  let cur = 0;
  for (let i = 0; i < checks.length; i++) {
    if (checks[i]) {
      cur++;
      if (cur > best) best = cur;
    } else {
      cur = 0;
    }
  }
  return best;
}

function weekStats(list) {
  const totalPossible = list.length * 7;
  const totalDone = list.reduce((s, h) => s + doneCount(h.checks), 0);
  const percent = totalPossible === 0 ? 0 : Math.round((totalDone / totalPossible) * 100);
  const streak = list.reduce((m, h) => Math.max(m, bestStreak(h.checks)), 0);
  const tIdx = todayIndex();
  const todayDone = list.filter(h => h.checks[tIdx]).length;
  return { totalPossible, totalDone, percent, streak, todayDone, todayTotal: list.length };
}

function normalizeChecks(arr) {
  const out = new Array(7).fill(false);
  for (let i = 0; i < 7; i++) {
    out[i] = Boolean(arr[i]);
  }
  return out;
}

function loadHabits() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(h => h && typeof h.title === "string" && Array.isArray(h.checks))
      .map(h => ({
        id: String(h.id || (Date.now() + Math.random())),
        title: h.title,
        checks: normalizeChecks(h.checks)
      }));
  } catch (e) {
    return [];
  }
}

function saveHabits() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
  } catch (e) {}
}

const boardEl = document.getElementById("board");
const emptyEl = document.getElementById("emptyState");
const formEl = document.getElementById("addForm");
const inputEl = document.getElementById("habitInput");
const errorEl = document.getElementById("formError");
const resetBtn = document.getElementById("resetBtn");
const weekChip = document.getElementById("weekChip");
const weekPercent = document.getElementById("weekPercent");
const weekBreakdown = document.getElementById("weekBreakdown");
const weekProgressFill = document.getElementById("weekProgressFill");
const bestStreakEl = document.getElementById("bestStreak");
const todayTicksEl = document.getElementById("todayTicks");
const todayLabelEl = document.getElementById("todayLabel");

function dayNameFull(i) {
  return ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"][i];
}

function renderWeekChip() {
  const now = new Date();
  const jsDay = now.getDay();
  const offsetToSat = (jsDay + 1) % 7;
  const start = new Date(now);
  start.setDate(now.getDate() - offsetToSat);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  try {
    const fmt = new Intl.DateTimeFormat("fa-IR", { day: "numeric", month: "long" });
    weekChip.textContent = fmt.format(start) + " – " + fmt.format(end);
  } catch (e) {
    weekChip.textContent = start.toLocaleDateString() + " – " + end.toLocaleDateString();
  }
}

function renderStats() {
  const s = weekStats(habits);
  weekPercent.textContent = fa(s.percent) + "٪";
  weekBreakdown.textContent = fa(s.totalDone) + " از " + fa(s.totalPossible) + " تیک";
  weekProgressFill.style.width = s.percent + "%";
  bestStreakEl.textContent = fa(s.streak);
  todayTicksEl.textContent = fa(s.todayDone) + " / " + fa(s.todayTotal);
  todayLabelEl.textContent = "امروز · " + dayNameFull(todayIndex());
}

function renderList() {
  boardEl.innerHTML = "";
  if (habits.length === 0) {
    emptyEl.hidden = false;
    return;
  }
  emptyEl.hidden = true;

  const tIdx = todayIndex();

  habits.forEach(habit => {
    const row = document.createElement("article");
    row.className = "habit-row";


    const top = document.createElement("div");
    top.className = "habit-top";

    const info = document.createElement("div");
    info.className = "habit-info";

    const title = document.createElement("h2");
    title.className = "habit-title";
    title.textContent = habit.title;

    const meta = document.createElement("p");
    meta.className = "habit-meta";
    meta.textContent = fa(doneCount(habit.checks)) + " از ۷ روز این هفته";

    info.appendChild(title);
    info.appendChild(meta);

    const right = document.createElement("div");
    right.className = "habit-right";

    const pct = document.createElement("span");
    pct.className = "habit-percent";
    pct.textContent = fa(completion(habit.checks)) + "٪";

    const del = document.createElement("button");
    del.type = "button";
    del.className = "btn-delete";
    del.textContent = "🗑";
    del.setAttribute("aria-label", "حذف عادت " + habit.title);
    del.addEventListener("click", () => {
      habits = habits.filter(h => h.id !== habit.id);
      render();
    });

    right.appendChild(pct);
    right.appendChild(del);

    top.appendChild(info);
    top.appendChild(right);

    const days = document.createElement("div");
    days.className = "days";

    habit.checks.forEach((isDone, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "day";
      if (isDone) btn.classList.add("is-done");
      if (i === tIdx) btn.classList.add("is-today");
      btn.setAttribute("aria-pressed", String(isDone));
      btn.setAttribute("aria-label", dayNameFull(i) + " — " + (isDone ? "انجام شد" : "انجام نشده"));

      btn.addEventListener("click", () => {
        habit.checks[i] = !habit.checks[i];
        render();
      });

      const label = document.createElement("span");
      label.className = "day-label";
      label.textContent = DAY_LABELS[i];

      const stamp = document.createElement("span");
      stamp.className = "stamp";

      btn.appendChild(label);
      btn.appendChild(stamp);
      days.appendChild(btn);
    });

    row.appendChild(top);
    row.appendChild(days);
    boardEl.appendChild(row);
  });
}

function render() {
  renderStats();
  renderList();
  saveHabits();
}

function addHabit(raw) {
  const title = raw.trim();
  if (!title) {
    errorEl.textContent = "نام عادت نمی‌تواند خالی باشد.";
    errorEl.hidden = false;
    return false;
  }
  errorEl.hidden = true;
  errorEl.textContent = "";
  habits.push({
    id: String(Date.now() + Math.random()),
    title: title,
    checks: new Array(7).fill(false)
  });
  render();
  return true;
}

formEl.addEventListener("submit", function(e) {
  e.preventDefault();
  if (addHabit(inputEl.value)) {
    inputEl.value = "";
    inputEl.focus();
  }
});

inputEl.addEventListener("input", function() {
  if (inputEl.value.trim()) {
    errorEl.hidden = true;
  }
});

resetBtn.addEventListener("click", function() {
  if (habits.length === 0) return;
  const ok = window.confirm("همهٔ تیک‌های این هفته پاک شوند؟");
  if (!ok) return;
  habits.forEach(h => {
    h.checks = new Array(7).fill(false);
  });
  render();
});

habits = loadHabits();
renderWeekChip();
render();