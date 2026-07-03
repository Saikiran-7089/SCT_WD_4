// Core Tasks Database State (loaded from LocalStorage)
let tasks = JSON.parse(localStorage.getItem("tasks")) || [];
let activeFilter = "All";

// DOM Elements Selection
const todoForm = document.getElementById("todo-form");
const taskInput = document.getElementById("task-input");
const categorySelect = document.getElementById("category-select");
const dueDateInput = document.getElementById("due-date-input");
const taskList = document.getElementById("task-list");
const filterTabs = document.querySelectorAll(".filter-tab");

const completedCountEl = document.getElementById("completed-count");
const totalCountEl = document.getElementById("total-count");
const progressBarFill = document.getElementById("progress-bar-fill");

// SVG Icons Constants
const ICON_EDIT = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4z"></path></svg>`;
const ICON_DELETE = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>`;
const ICON_SAVE = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>`;
const ICON_CALENDAR = `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 4px; vertical-align: middle;"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>`;

// Initialize Application
document.addEventListener("DOMContentLoaded", () => {
    // Set default due date to 24 hours from now
    const tomorrow = new Date();
    tomorrow.setHours(tomorrow.getHours() + 24);
    // Format to YYYY-MM-DDThh:mm
    const year = tomorrow.getFullYear();
    const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const day = String(tomorrow.getDate()).padStart(2, '0');
    const hours = String(tomorrow.getHours()).padStart(2, '0');
    const minutes = String(tomorrow.getMinutes()).padStart(2, '0');
    dueDateInput.value = `${year}-${month}-${day}T${hours}:${minutes}`;

    renderTasks();
    setupFilters();
});

// Update LocalStorage and stats
function saveTasks() {
    localStorage.setItem("tasks", JSON.stringify(tasks));
    updateStats();
}

// Compute statistics counts and progress meter
function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;

    totalCountEl.textContent = total;
    completedCountEl.textContent = completed;

    const percentage = total > 0 ? (completed / total) * 100 : 0;
    progressBarFill.style.width = `${percentage}%`;
}

// Setup top filter tabs event triggers
function setupFilters() {
    filterTabs.forEach(tab => {
        tab.addEventListener("click", () => {
            filterTabs.forEach(t => t.classList.remove("active"));
            tab.classList.add("active");
            activeFilter = tab.getAttribute("data-filter");
            renderTasks();
        });
    });
}

// Add task form submission handler
todoForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const taskText = taskInput.value.trim();
    const category = categorySelect.value;
    const dueDate = dueDateInput.value;

    if (!taskText || !dueDate) return;

    const newTask = {
        id: Date.now().toString(),
        title: taskText,
        category: category,
        dueDate: dueDate,
        completed: false
    };

    tasks.push(newTask);
    saveTasks();
    renderTasks();

    // Reset task text input
    taskInput.value = "";
    taskInput.focus();
});

// Format date-time string to readable representation
function formatDateTime(dateTimeStr) {
    const date = new Date(dateTimeStr);
    if (isNaN(date.getTime())) return dateTimeStr;

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const month = months[date.getMonth()];
    const day = date.getDate();
    const year = date.getFullYear();

    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    hours = hours ? hours : 12; // 0 becomes 12

    return `${month} ${day}, ${year} at ${hours}:${minutes} ${ampm}`;
}

// Check if a task's deadline is in the past
function checkOverdue(task) {
    if (task.completed) return false;
    const deadline = new Date(task.dueDate);
    const now = new Date();
    return deadline < now;
}

// Render task list dynamically
function renderTasks() {
    taskList.innerHTML = "";

    // 1. Filter tasks
    let filteredTasks = tasks;
    if (activeFilter !== "All") {
        filteredTasks = tasks.filter(t => t.category === activeFilter);
    }

    // 2. Sort tasks: uncompleted first, then completed. Both sorted by due date chronologically.
    filteredTasks.sort((a, b) => {
        if (a.completed !== b.completed) {
            return a.completed ? 1 : -1; // uncompleted first
        }
        return new Date(a.dueDate) - new Date(b.dueDate); // chronological
    });

    if (filteredTasks.length === 0) {
        taskList.innerHTML = `<li class="task-empty-message" style="text-align: center; color: var(--text-muted); font-size: 0.9rem; padding: 25px 0;">No tasks found in this list.</li>`;
        updateStats();
        return;
    }

    // 3. Render items
    filteredTasks.forEach(task => {
        const isOverdue = checkOverdue(task);
        const formattedDate = formatDateTime(task.dueDate);

        const li = document.createElement("li");
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        li.id = `task-id-${task.id}`;

        li.innerHTML = `
            <!-- Checkbox Toggle -->
            <div class="checkbox-container" onclick="toggleTaskCompletion('${task.id}')">
                <div class="custom-checkbox"></div>
            </div>

            <!-- Task Details (Title & Badges) -->
            <div class="task-details">
                <div class="task-main-row">
                    <span class="task-text" id="text-node-${task.id}">${escapeHtml(task.title)}</span>
                </div>
                <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 4px;">
                    <span class="category-tag ${task.category.toLowerCase()}">${task.category}</span>
                    <span class="deadline-tag ${isOverdue ? 'overdue' : ''}">
                        ${ICON_CALENDAR}
                        ${formattedDate} ${isOverdue ? '(Overdue)' : ''}
                    </span>
                </div>
            </div>

            <!-- Actions Panel -->
            <div class="task-actions">
                <button class="btn-action edit" id="edit-btn-${task.id}" onclick="toggleEditTask('${task.id}')" aria-label="Edit task">
                    ${ICON_EDIT}
                </button>
                <button class="btn-action delete" onclick="deleteTask('${task.id}')" aria-label="Delete task">
                    ${ICON_DELETE}
                </button>
            </div>
        `;

        taskList.appendChild(li);
    });

    updateStats();
}

// Toggle completion state
window.toggleTaskCompletion = function(id) {
    tasks = tasks.map(t => {
        if (t.id === id) {
            return { ...t, completed: !t.completed };
        }
        return t;
    });
    saveTasks();
    renderTasks();
};

// Toggle edit/save state inline
let activeEditId = null;

window.toggleEditTask = function(id) {
    const textNode = document.getElementById(`text-node-${id}`);
    const editBtn = document.getElementById(`edit-btn-${id}`);
    
    if (activeEditId === id) {
        // --- SAVE MODE ---
        const inputNode = document.getElementById(`edit-input-${id}`);
        const newTitle = inputNode.value.trim();

        if (newTitle.length > 0) {
            tasks = tasks.map(t => {
                if (t.id === id) {
                    return { ...t, title: newTitle };
                }
                return t;
            });
            saveTasks();
        }
        activeEditId = null;
        renderTasks();
    } else {
        // --- EDIT MODE ---
        // If another task is already in edit mode, save/cancel it first
        if (activeEditId !== null) {
            renderTasks();
        }

        activeEditId = id;
        const currentTitle = textNode.textContent;
        
        // Replace text element with input
        textNode.innerHTML = `<input type="text" class="edit-input" id="edit-input-${id}" value="${escapeHtml(currentTitle)}">`;
        
        const inputField = document.getElementById(`edit-input-${id}`);
        inputField.focus();
        // Select all text on focus
        inputField.select();

        // Listen for enter key to save inline
        inputField.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                toggleEditTask(id);
            }
        });

        // Swap edit icon with save icon
        editBtn.innerHTML = ICON_SAVE;
    }
};

// Delete single task
window.deleteTask = function(id) {
    const taskItem = document.getElementById(`task-id-${id}`);
    
    // Apply slide-out fade animation first
    taskItem.style.opacity = "0";
    taskItem.style.transform = "translateX(30px)";

    setTimeout(() => {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        renderTasks();
    }, 300); // sync to CSS smooth transition duration
};

// Escape HTML utility
function escapeHtml(str) {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
