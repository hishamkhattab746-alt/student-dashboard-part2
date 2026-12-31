// ===== Helpers =====
const THEME_KEY = "student-dashboard:theme";
const NAME_KEY = "student-dashboard:name";
const TASKS_KEY = "student-dashboard:tasks";

function loadText(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function saveText(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    console.warn("Could not save", key);
  }
}

// ===== Branch 1: feature/theme-and-name =====
const themeBtn = document.querySelector("#theme-btn");
const nameForm = document.querySelector("#name-form");
const nameInput = document.querySelector("#name-input");
const forgetBtn = document.querySelector("#forget-btn");
const greeting = document.querySelector("#greeting");

const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
const savedTheme = loadText(THEME_KEY);
let theme = savedTheme === "light" || savedTheme === "dark"
  ? savedTheme
  : prefersDark ? "dark" : "light";

function applyTheme() {
  document.documentElement.dataset.theme = theme;
  themeBtn.textContent = theme === "dark" ? "Switch to light" : "Switch to dark";
}

themeBtn.addEventListener("click", () => {
  theme = theme === "dark" ? "light" : "dark";
  saveText(THEME_KEY, theme);
  applyTheme();
});

function showGreeting() {
  const name = loadText(NAME_KEY);
  greeting.textContent = name ? `Welcome back, ${name}!` : "Welcome, student!";
}

nameForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = nameInput.value.trim();
  if (!name) return;
  saveText(NAME_KEY, name);
  nameInput.value = "";
  showGreeting();
});

forgetBtn.addEventListener("click", () => {
  if (!loadText(NAME_KEY)) return;
  if (!confirm("Forget your saved name?")) return;
  localStorage.removeItem(NAME_KEY);
  showGreeting();
});

applyTheme();
showGreeting();

// ===== Branch 2: feature/tasks =====
const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#task-input");
const taskList = document.querySelector("#task-list");
const emptyMessage = document.querySelector("#empty-message");

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    console.warn("Could not save", key);
  }
}

// Valid JSON can still be the wrong shape, so check it
const stored = loadJSON(TASKS_KEY, []);
let tasks = Array.isArray(stored)
  ? stored.filter((t) => t && typeof t.text === "string")
  : [];
let filter = "all"; // branch 3 reads it from the URL

function updateTasks(nextTasks) {
  tasks = nextTasks;
  saveJSON(TASKS_KEY, tasks);
  renderTasks();
}

function createTaskItem(task) {
  const item = document.createElement("li");
  const label = document.createElement("label");
  const checkbox = document.createElement("input");
  const text = document.createElement("span");
  const deleteBtn = document.createElement("button");

  checkbox.type = "checkbox";
  checkbox.checked = task.done;
  checkbox.addEventListener("change", () => {
    updateTasks(tasks.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)));
  });

  text.textContent = task.text;
  item.classList.toggle("done", task.done);

  deleteBtn.type = "button";
  deleteBtn.textContent = "Delete";
  deleteBtn.addEventListener("click", () => {
    updateTasks(tasks.filter((t) => t.id !== task.id));
  });

  label.append(checkbox, text);
  item.append(label, deleteBtn);
  return item;
}

function renderTasks() {
  const visible = tasks.filter((t) =>
    filter === "all" ? true : filter === "done" ? t.done : !t.done
  );
  taskList.replaceChildren(...visible.map(createTaskItem));

  emptyMessage.hidden = visible.length > 0;
  emptyMessage.textContent =
    tasks.length === 0 ? "No tasks yet." : "No tasks in this view.";
}

// Pressing Enter also submits the form
taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = taskInput.value.trim();
  if (!text) return;
  taskInput.value = "";
  updateTasks([...tasks, { id: Date.now(), text, done: false }]);
});

renderTasks();

// ===== Branch 3: feature/url-filter-and-info =====
const FILTERS = ["all", "pending", "done"];
const filterButtons = document.querySelectorAll("[data-filter]");
const clock = document.querySelector("#clock");
const banner = document.querySelector("#offline-banner");

function showActiveFilter() {
  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === filter;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function setFilter(next) {
  filter = next;
  const params = new URLSearchParams(location.search);
  params.set("filter", next);
  history.replaceState(null, "", `${location.pathname}?${params}${location.hash}`);
  showActiveFilter();
  renderTasks();
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => setFilter(button.dataset.filter));
});

const urlFilter = new URLSearchParams(location.search).get("filter");
filter = FILTERS.includes(urlFilter) ? urlFilter : "all";
showActiveFilter();
renderTasks();

function tick() {
  clock.textContent = new Date().toLocaleTimeString();
}

tick();
const clockId = setInterval(tick, 1000);

function showStatus() {
  banner.hidden = navigator.onLine;
}

window.addEventListener("online", showStatus);
window.addEventListener("offline", showStatus);
showStatus();
