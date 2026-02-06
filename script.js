// =========================
// Seating App — FINAL script.js
// =========================

// ---- Кабинет ----
const DESK_COUNT = 15;

// ---- Элементы ----
const classroomEl = document.getElementById("classroom");
const studentsInput = document.getElementById("studentsInput");
const pickedNameEl = document.getElementById("pickedName");
const groupsArea = document.getElementById("groupsArea");

const btnShuffle = document.getElementById("btn-shuffle");
const btnPick = document.getElementById("btn-pick");
const btnReset = document.getElementById("btn-reset");
const btnSave = document.getElementById("btn-save");
const btnClear = document.getElementById("btn-clear");

const btnPairs = document.getElementById("btn-pairs");
const btnTriples = document.getElementById("btn-triples");

const btnLock = document.getElementById("btn-lock");
const classSelect = document.getElementById("classSelect");
const btnAddClass = document.getElementById("btn-add-class");
const btnExport = document.getElementById("btn-export");
const btnImport = document.getElementById("btn-import");
const importFile = document.getElementById("importFile");

// ---- Хранилище ----
const APP_KEY = "seating_app_v3";

// =========================
// Вспомогательные функции
// =========================
function parseStudents(text) {
  return text.split("\n").map(s => s.trim()).filter(Boolean);
}

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function clearGroups() {
  if (groupsArea) groupsArea.innerHTML = "";
}

// =========================
// Состояние
// =========================
function defaultState() {
  return {
    currentClass: "7A",
    classes: { "7A": [], "7B": [], "7D": [] },
    locked: false,
    pin: null
  };
}

let appState = loadAppState();

function loadAppState() {
  const raw = localStorage.getItem(APP_KEY);
  if (!raw) return defaultState();
  try {
    const s = JSON.parse(raw);
    return {
      ...defaultState(),
      ...s,
      classes: { ...defaultState().classes, ...(s.classes || {}) }
    };
  } catch {
    return defaultState();
  }
}

function saveAppState() {
  localStorage.setItem(APP_KEY, JSON.stringify(appState));
}

function getCurrentList() {
  return appState.classes[appState.currentClass] || [];
}

function setCurrentList(list) {
  appState.classes[appState.currentClass] = list;
  saveAppState();
}

// =========================
// Отрисовка
// =========================
function renderClassroom(list) {
  classroomEl.innerHTML = "";
  for (let i = 0; i < DESK_COUNT; i++) {
    const name = list[i] || "";
    const desk = document.createElement("div");
    desk.className = "desk" + (name ? "" : " empty");
    desk.textContent = name ? name : `Парта ${i + 1}`;
    classroomEl.appendChild(desk);
  }
}

function applyLockUI() {
  document.body.classList.toggle("locked", appState.locked);
  btnLock.textContent = appState.locked ? "🔒 Режим ученика" : "🔓 Режим учителя";
}

function refreshClassSelect() {
  const current = appState.currentClass;
  classSelect.innerHTML = "";
  Object.keys(appState.classes).sort().forEach(cls => {
    const opt = document.createElement("option");
    opt.value = cls;
    opt.textContent = cls;
    classSelect.appendChild(opt);
  });
  classSelect.value = current;
}

// =========================
// Основные действия
// =========================
function saveList() {
  if (appState.locked) return;
  const list = parseStudents(studentsInput.value);
  setCurrentList(list);
  clearGroups();
  pickedNameEl.textContent = "—";
  renderClassroom(list);
}

function clearList() {
  if (appState.locked) return;
  studentsInput.value = "";
  setCurrentList([]);
  clearGroups();
  pickedNameEl.textContent = "—";
  renderClassroom([]);
}

function resetToSaved() {
  const list = getCurrentList();
  studentsInput.value = list.join("\n");
  clearGroups();
  pickedNameEl.textContent = "—";
  renderClassroom(list);
}

function randomizeSeats() {
  const list = parseStudents(studentsInput.value);
  clearGroups();
  pickedNameEl.textContent = "—";
  renderClassroom(shuffleArray(list));
}

function pickRandomStudent() {
  const list = parseStudents(studentsInput.value);
  clearGroups();
  if (!list.length) {
    pickedNameEl.textContent = "Нет списка";
    return;
  }
  pickedNameEl.textContent = list[Math.floor(Math.random() * list.length)];
}

// =========================
// Группы → КРУГИ ПОД ПАРТАМИ
// =========================
function makeTeams(groupSize) {
  if (!groupsArea) return;

  const list = parseStudents(studentsInput.value);
  if (!list.length) {
    clearGroups();
    return;
  }

  clearGroups();
  const shuffled = shuffleArray(list);

  for (let i = 0; i < shuffled.length; i += groupSize) {
    const team = shuffled.slice(i, i + groupSize);
    const circle = document.createElement("div");
    circle.className = `group-circle group-color-${(i / groupSize) % 6}`;
    circle.innerHTML = team.join("<br>");
    groupsArea.appendChild(circle);
  }
}

// =========================
// Классы
// =========================
classSelect.addEventListener("change", () => {
  appState.currentClass = classSelect.value;
  saveAppState();
  resetToSaved();
});

btnAddClass.addEventListener("click", () => {
  if (appState.locked) return;
  const name = prompt("Название класса (например 8B):");
  if (!name) return;
  appState.classes[name.trim()] = [];
  appState.currentClass = name.trim();
  saveAppState();
  refreshClassSelect();
  resetToSaved();
});

// =========================
// Экспорт / Импорт
// =========================
btnExport.addEventListener("click", () => {
  const data = JSON.stringify(appState, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "seating-app-data.json";
  a.click();
});

btnImport.addEventListener("click", () => {
  if (!appState.locked) importFile.click();
});

importFile.addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    appState = JSON.parse(reader.result);
    saveAppState();
    refreshClassSelect();
    applyLockUI();
    resetToSaved();
    alert("Импорт выполнен");
  };
  reader.readAsText(file);
});

// =========================
// Защита
// =========================
btnLock.addEventListener("click", () => {
  if (!appState.pin) {
    const p = prompt("Установи PIN:");
    if (!p) return;
    appState.pin = p;
    saveAppState();
  }

  if (!appState.locked) {
    appState.locked = true;
  } else {
    const p = prompt("Введите PIN:");
    if (p !== appState.pin) return alert("Неверный PIN");
    appState.locked = false;
  }
  saveAppState();
  applyLockUI();
});

// =========================
// Кнопки
// =========================
btnSave.addEventListener("click", saveList);
btnClear.addEventListener("click", clearList);
btnReset.addEventListener("click", resetToSaved);
btnShuffle.addEventListener("click", randomizeSeats);
btnPick.addEventListener("click", pickRandomStudent);
btnPairs.addEventListener("click", () => makeTeams(2));
btnTriples.addEventListener("click", () => makeTeams(3));

// =========================
// Старт
// =========================
refreshClassSelect();
applyLockUI();
const initial = getCurrentList();
studentsInput.value = initial.join("\n");
pickedNameEl.textContent = "—";
renderClassroom(initial);
