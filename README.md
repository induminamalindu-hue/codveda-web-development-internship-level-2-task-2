# Level 2, Task 2 — Build a To-Do List App with JavaScript

**Program:** Codveda Technologies — Web Development Internship (Level 2: Intermediate)  
**Author:** Kirambage Malindu Vikash Indumina  
**Folder:** `level-2-task-02-todo-app/`

## Overview

**Task Ledger** is a client-side task management application built with semantic HTML5, CSS custom properties, and vanilla JavaScript—persisting state in `localStorage` without backend dependencies.

## Key Features

- **CRUD & Inline Editing:** Add tasks with priority (`High`, `Normal`, `Low`) and optional due dates, toggle completion, delete items, or double-click / click **Edit** to update titles (`Enter` to save, `Escape` to cancel).
- **Filtering & Live Search:** Switch between `All`, `Active`, and `Completed` views and filter in real time by keyword.
- **Reordering & Undo Toast:** Drag task handles to reorder the queue and restore deleted items via the undo toast (dismissed cleanly with `.toast[hidden] { display: none; }`).
- **Persistence & Portability:** Syncs versioned state to `localStorage` (`codveda_task_ledger_v1`) with live summary counters, `Clear Completed`, and JSON export/import.

## Project Structure

```text
level-2-task-02-todo-app/
├── index.html
├── styles.css
├── app.js
└── README.md
