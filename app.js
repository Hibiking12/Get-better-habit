const STORAGE_KEY = "life-os-v1";

const defaultState = {
  profile: {
    name: "響",
    quote: "昨日の自分より、1%前へ。"
  },
  habits: [
    { id: crypto.randomUUID(), name: "7:00までに起床", icon: "🌅", xp: 20 },
    { id: crypto.randomUUID(), name: "水を2L飲む", icon: "💧", xp: 10 },
    { id: crypto.randomUUID(), name: "ジム・運動", icon: "🏋️", xp: 40 },
    { id: crypto.randomUUID(), name: "読書30分", icon: "📖", xp: 20 },
    { id: crypto.randomUUID(), name: "ストレッチ", icon: "🧘", xp: 10 }
  ],
  records: {},
  totalXp: 0,
  lastAwarded: {}
};

let state = loadState();

const els = {
  greeting: document.querySelector("#greeting"),
  todayLabel: document.querySelector("#todayLabel"),
  progressValue: document.querySelector("#progressValue"),
  progressRing: document.querySelector("#progressRing"),
  streakValue: document.querySelector("#streakValue"),
  doneValue: document.querySelector("#doneValue"),
  totalValue: document.querySelector("#totalValue"),
  levelValue: document.querySelector("#levelValue"),
  xpValue: document.querySelector("#xpValue"),
  xpGoalValue: document.querySelector("#xpGoalValue"),
  xpFill: document.querySelector("#xpFill"),
  habitList: document.querySelector("#habitList"),
  habitTemplate: document.querySelector("#habitTemplate"),
  quoteText: document.querySelector("#quoteText"),
  habitDialog: document.querySelector("#habitDialog"),
  settingsDialog: document.querySelector("#settingsDialog"),
  habitNameInput: document.querySelector("#habitNameInput"),
  habitIconInput: document.querySelector("#habitIconInput"),
  habitXpInput: document.querySelector("#habitXpInput"),
  displayNameInput: document.querySelector("#displayNameInput"),
  quoteInput: document.querySelector("#quoteInput")
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(defaultState);
    return { ...structuredClone(defaultState), ...JSON.parse(raw) };
  } catch {
    return structuredClone(defaultState);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function todayRecord() {
  const key = localDateKey();
  if (!state.records[key]) state.records[key] = {};
  return state.records[key];
}

function greetingText() {
  const hour = new Date().getHours();
  if (hour < 11) return "おはよう";
  if (hour < 17) return "こんにちは";
  return "こんばんは";
}

function formatToday() {
  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short"
  }).format(new Date());
}

function calculateStreak() {
  let streak = 0;
  const cursor = new Date();

  while (true) {
    const key = localDateKey(cursor);
    const record = state.records[key] || {};
    const allDone = state.habits.length > 0 && state.habits.every(h => record[h.id]);

    if (!allDone) {
      if (streak === 0 && key === localDateKey()) {
        cursor.setDate(cursor.getDate() - 1);
        continue;
      }
      break;
    }

    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function levelInfo() {
  const level = Math.floor(state.totalXp / 100) + 1;
  const current = state.totalXp % 100;
  return { level, current, goal: 100 };
}

function toggleHabit(habitId) {
  const record = todayRecord();
  const next = !record[habitId];
  record[habitId] = next;

  const habit = state.habits.find(h => h.id === habitId);
  const awardKey = `${localDateKey()}:${habitId}`;

  if (next && !state.lastAwarded[awardKey]) {
    state.totalXp += habit.xp;
    state.lastAwarded[awardKey] = true;
  }

  if (!next && state.lastAwarded[awardKey]) {
    state.totalXp = Math.max(0, state.totalXp - habit.xp);
    delete state.lastAwarded[awardKey];
  }

  saveState();
  render();
}

function deleteHabit(habitId) {
  const habit = state.habits.find(h => h.id === habitId);
  if (!habit) return;
  if (!confirm(`「${habit.name}」を削除しますか？`)) return;

  state.habits = state.habits.filter(h => h.id !== habitId);
  Object.values(state.records).forEach(record => delete record[habitId]);
  Object.keys(state.lastAwarded)
    .filter(key => key.endsWith(`:${habitId}`))
    .forEach(key => delete state.lastAwarded[key]);

  saveState();
  render();
}

function renderHabits() {
  els.habitList.innerHTML = "";
  const record = todayRecord();

  if (state.habits.length === 0) {
    els.habitList.innerHTML = `<div class="empty-state">右上の「＋」から、最初の習慣を追加しよう。</div>`;
    return;
  }

  state.habits.forEach(habit => {
    const node = els.habitTemplate.content.cloneNode(true);
    const card = node.querySelector(".habit-card");
    const check = node.querySelector(".habit-check");
    const deleteButton = node.querySelector(".delete-button");

    node.querySelector(".habit-icon").textContent = habit.icon;
    node.querySelector("h3").textContent = habit.name;
    node.querySelector(".xp-label").textContent = `+${habit.xp}`;

    if (record[habit.id]) card.classList.add("completed");

    check.addEventListener("click", () => toggleHabit(habit.id));
    card.addEventListener("click", event => {
      if (event.target.closest(".delete-button") || event.target.closest(".habit-check")) return;
      toggleHabit(habit.id);
    });
    deleteButton.addEventListener("click", () => deleteHabit(habit.id));

    els.habitList.appendChild(node);
  });
}

function render() {
  const record = todayRecord();
  const done = state.habits.filter(h => record[h.id]).length;
  const total = state.habits.length;
  const progress = total ? Math.round((done / total) * 100) : 0;
  const level = levelInfo();

  els.greeting.textContent = `${greetingText()}、${state.profile.name}`;
  els.todayLabel.textContent = formatToday();
  els.progressValue.textContent = `${progress}%`;
  els.progressRing.style.setProperty("--progress", `${progress * 3.6}deg`);
  els.streakValue.textContent = calculateStreak();
  els.doneValue.textContent = done;
  els.totalValue.textContent = total;
  els.levelValue.textContent = level.level;
  els.xpValue.textContent = level.current;
  els.xpGoalValue.textContent = level.goal;
  els.xpFill.style.width = `${level.current}%`;
  els.quoteText.textContent = state.profile.quote;

  renderHabits();
  saveState();
}

document.querySelector("#openAddModal").addEventListener("click", () => {
  els.habitNameInput.value = "";
  els.habitXpInput.value = "10";
  els.habitDialog.showModal();
});

document.querySelector("#addHabitButton").addEventListener("click", () => {
  const name = els.habitNameInput.value.trim();
  const xp = Number(els.habitXpInput.value);

  if (!name) {
    els.habitNameInput.focus();
    return;
  }

  state.habits.push({
    id: crypto.randomUUID(),
    name,
    icon: els.habitIconInput.value,
    xp: Math.min(100, Math.max(1, xp || 10))
  });

  saveState();
  els.habitDialog.close();
  render();
});

function openSettings() {
  els.displayNameInput.value = state.profile.name;
  els.quoteInput.value = state.profile.quote;
  els.settingsDialog.showModal();
}

document.querySelector("#settingsButton").addEventListener("click", openSettings);
document.querySelector("#tabSettings").addEventListener("click", openSettings);

document.querySelector("#saveSettingsButton").addEventListener("click", () => {
  state.profile.name = els.displayNameInput.value.trim() || "響";
  state.profile.quote = els.quoteInput.value.trim() || "昨日の自分より、1%前へ。";
  saveState();
  els.settingsDialog.close();
  render();
});

document.querySelector("#resetButton").addEventListener("click", () => {
  if (!confirm("すべてのデータを初期化しますか？")) return;
  localStorage.removeItem(STORAGE_KEY);
  state = structuredClone(defaultState);
  els.settingsDialog.close();
  render();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js"));
}

render();
