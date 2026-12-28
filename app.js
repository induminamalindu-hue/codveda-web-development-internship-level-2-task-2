const STORAGE_KEY = "codveda_task_ledger_v1";

const state = {
  tasks: [],
  filter: "all",
  query: "",
  lastDeleted: null,
  draggedId: null,
};

const els = {
  form: document.getElementById("task-form"),
  input: document.getElementById("task-input"),
  priority: document.getElementById("task-priority"),
  due: document.getElementById("task-due"),
  list: document.getElementById("task-list"),
  empty: document.getElementById("empty-state"),
  search: document.getElementById("task-search"),
  filterBtns: [...document.querySelectorAll(".seg-btn")],
  clearCompleted: document.getElementById("clear-completed"),
  exportJson: document.getElementById("export-json"),
  importJson: document.getElementById("import-json"),
  syncNote: document.getElementById("sync-note"),
  total: document.getElementById("stat-total"),
  active: document.getElementById("stat-active"),
  done: document.getElementById("stat-done"),
  toast: document.getElementById("toast"),
  toastText: document.getElementById("toast-text"),
  toastUndo: document.getElementById("toast-undo"),
};

let toastTimer = null;

const loadTasks = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.tasks)) {
      state.tasks = parsed.tasks;
    }
  } catch {
    state.tasks = [];
  }
};

const persistTasks = (label = "Saved to localStorage") => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, tasks: state.tasks }));
    els.syncNote.textContent = `${label} • ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  } catch {
    els.syncNote.textContent = "Storage quota reached";
  }
};

const showToast = (message, deletedItem = null) => {
  state.lastDeleted = deletedItem;
  els.toastText.textContent = message;
  els.toastUndo.hidden = !deletedItem;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
    state.lastDeleted = null;
  }, 5000);
};

const updateMetrics = () => {
  const total = state.tasks.length;
  const done = state.tasks.filter((t) => t.completed).length;
  els.total.textContent = String(total);
  els.done.textContent = String(done);
  els.active.textContent = String(total - done);
};

const getVisibleTasks = () => {
  const q = state.query.trim().toLowerCase();
  return state.tasks.filter((task) => {
    if (state.filter === "active" && task.completed) return false;
    if (state.filter === "completed" && !task.completed) return false;
    if (q && !task.title.toLowerCase().includes(q)) return false;
    return true;
  });
};

const render = () => {
  updateMetrics();
  const visible = getVisibleTasks();
  els.list.innerHTML = "";
  els.empty.hidden = visible.length > 0;

  for (const task of visible) {
    const li = document.createElement("li");
    li.className = `task-item${task.completed ? " is-completed" : ""}`;
    li.dataset.id = task.id;
    li.draggable = true;

    const handle = document.createElement("button");
    handle.type = "button";
    handle.className = "drag-handle";
    handle.title = "Drag to reorder";
    handle.setAttribute("aria-label", `Reorder ${task.title}`);
    handle.textContent = "⋮⋮";

    const check = document.createElement("input");
    check.type = "checkbox";
    check.className = "task-check";
    check.checked = task.completed;
    check.setAttribute("aria-label", `Mark ${task.title} as completed`);

    const body = document.createElement("div");
    body.className = "task-body";

    const title = document.createElement("div");
    title.className = "task-title";
    title.textContent = task.title;

    const meta = document.createElement("div");
    meta.className = "task-meta";

    const badge = document.createElement("span");
    badge.className = `badge ${task.priority}`;
    badge.textContent = task.priority;
    meta.appendChild(badge);

    if (task.dueDate) {
      const due = document.createElement("span");
      due.textContent = `Due ${task.dueDate}`;
      meta.appendChild(due);
    }

    body.append(title, meta);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "icon-action";
    editBtn.dataset.action = "edit";
    editBtn.textContent = "Edit";

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "icon-action danger";
    delBtn.dataset.action = "delete";
    delBtn.textContent = "Delete";

    actions.append(editBtn, delBtn);
    li.append(handle, check, body, actions);
    els.list.appendChild(li);
  }
};

const startInlineEdit = (taskId) => {
  const task = state.tasks.find((t) => t.id === taskId);
  const li = els.list.querySelector(`[data-id="${taskId}"]`);
  if (!task || !li) return;

  const body = li.querySelector(".task-body");
  const titleEl = body.querySelector(".task-title");
  if (!titleEl) return;

  const input = document.createElement("input");
  input.type = "text";
  input.className = "task-edit-input";
  input.value = task.title;
  input.maxLength = 160;
  titleEl.replaceWith(input);
  input.focus();
  input.select();

  let finished = false;
  const commit = (save) => {
    if (finished) return;
    finished = true;
    const nextTitle = input.value.trim();
    if (save && nextTitle) {
      task.title = nextTitle;
      persistTasks("Updated");
    }
    render();
  };

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") commit(true);
    if (e.key === "Escape") commit(false);
  });
  input.addEventListener("blur", () => commit(true));
};

els.form.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = els.input.value.trim();
  if (!title) return;

  state.tasks.unshift({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
    title,
    priority: els.priority.value,
    dueDate: els.due.value || "",
    completed: false,
    createdAt: Date.now(),
  });

  els.input.value = "";
  els.due.value = "";
  persistTasks("Added");
  render();
  els.input.focus();
});

els.list.addEventListener("change", (e) => {
  const check = e.target.closest(".task-check");
  if (!check) return;
  const id = check.closest(".task-item")?.dataset.id;
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return;
  task.completed = check.checked;
  persistTasks(task.completed ? "Completed" : "Reopened");
  render();
});

els.list.addEventListener("dblclick", (e) => {
  const titleEl = e.target.closest(".task-title");
  if (!titleEl) return;
  const id = titleEl.closest(".task-item")?.dataset.id;
  if (id) startInlineEdit(id);
});

els.list.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const li = btn.closest(".task-item");
  const id = li?.dataset.id;
  if (!id) return;

  if (btn.dataset.action === "edit") {
    startInlineEdit(id);
    return;
  }

  if (btn.dataset.action === "delete") {
    const idx = state.tasks.findIndex((t) => t.id === id);
    if (idx === -1) return;
    const [removed] = state.tasks.splice(idx, 1);
    persistTasks("Deleted");
    render();
    showToast(`Removed "${removed.title}".`, { item: removed, index: idx });
  }
});

// Drag-and-drop reordering
els.list.addEventListener("dragstart", (e) => {
  const li = e.target.closest(".task-item");
  if (!li) return;
  state.draggedId = li.dataset.id;
  li.classList.add("is-dragging");
});

els.list.addEventListener("dragover", (e) => {
  e.preventDefault();
  const target = e.target.closest(".task-item");
  els.list.querySelectorAll(".is-over").forEach((el) => el.classList.remove("is-over"));
  if (target && target.dataset.id !== state.draggedId) {
    target.classList.add("is-over");
  }
});

els.list.addEventListener("drop", (e) => {
  e.preventDefault();
  const target = e.target.closest(".task-item");
  els.list.querySelectorAll(".is-over, .is-dragging").forEach((el) => {
    el.classList.remove("is-over", "is-dragging");
  });
  if (!target || !state.draggedId || target.dataset.id === state.draggedId) return;

  const fromIdx = state.tasks.findIndex((t) => t.id === state.draggedId);
  const toIdx = state.tasks.findIndex((t) => t.id === target.dataset.id);
  if (fromIdx === -1 || toIdx === -1) return;

  const [moved] = state.tasks.splice(fromIdx, 1);
  state.tasks.splice(toIdx, 0, moved);
  state.draggedId = null;
  persistTasks("Reordered");
  render();
});

els.list.addEventListener("dragend", () => {
  state.draggedId = null;
  els.list.querySelectorAll(".is-over, .is-dragging").forEach((el) => {
    el.classList.remove("is-over", "is-dragging");
  });
});

els.filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    state.filter = btn.dataset.filter;
    els.filterBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
    render();
  });
});

els.search.addEventListener("input", () => {
  state.query = els.search.value;
  render();
});

els.clearCompleted.addEventListener("click", () => {
  const before = state.tasks.length;
  state.tasks = state.tasks.filter((t) => !t.completed);
  if (state.tasks.length === before) return;
  persistTasks("Cleared completed");
  render();
  showToast(`Cleared ${before - state.tasks.length} completed task(s).`);
});

els.toastUndo.addEventListener("click", () => {
  if (!state.lastDeleted) return;
  const { item, index } = state.lastDeleted;
  state.tasks.splice(Math.min(index, state.tasks.length), 0, item);
  state.lastDeleted = null;
  els.toast.hidden = true;
  persistTasks("Restored");
  render();
});

els.exportJson.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state.tasks, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "task-ledger-backup.json";
  a.click();
  URL.revokeObjectURL(url);
});

els.importJson.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const imported = JSON.parse(text);
    if (!Array.isArray(imported)) throw new Error("Invalid format");
    const sanitized = imported
      .filter((t) => t && typeof t.title === "string" && t.title.trim())
      .map((t) => ({
        id: String(t.id || Date.now() + Math.random()),
        title: t.title.trim().slice(0, 160),
        priority: ["high", "normal", "low"].includes(t.priority) ? t.priority : "normal",
        dueDate: typeof t.dueDate === "string" ? t.dueDate : "",
        completed: Boolean(t.completed),
        createdAt: Number(t.createdAt) || Date.now(),
      }));
    state.tasks = sanitized;
    persistTasks("Imported JSON");
    render();
    showToast(`Imported ${sanitized.length} task(s).`);
  } catch {
    showToast("Could not import JSON file.");
  } finally {
    e.target.value = "";
  }
});

loadTasks();
render();