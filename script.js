(function () {
  'use strict';

  // ==========================================================================
  // 1. NATIVE WEB AUDIO SYNTHESIZER CLASS (No Asset Load Necessary)
  // ==========================================================================
  class SynthEngine {
    constructor() {
      this.ctx = null;
      this.enabled = localStorage.getItem('synentflow_sound_enabled') !== 'false'; // Default to enabled
    }

    init() {
      if (this.ctx) return;
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContextClass();
      } catch (e) {
        console.warn("Web Audio API is not supported on this platform.", e);
        this.enabled = false;
      }
    }

    toggle() {
      this.init();
      this.enabled = !this.enabled;
      localStorage.setItem('synentflow_sound_enabled', this.enabled);
      return this.enabled;
    }

    playTap() {
      if (!this.enabled) return;
      this.init();
      const ctx = this.ctx;
      if (ctx.state === 'suspended') ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, ctx.currentTime); // A4 note
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08); // Quick slide up

      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12); // Quick pluck decay

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    }

    playSuccess() {
      if (!this.enabled) return;
      this.init();
      const ctx = this.ctx;
      if (ctx.state === 'suspended') ctx.resume();

      const time = ctx.currentTime;
      
      // Satisfying two-tone chime chord (E5 then B5)
      const playChime = (freq, start, duration, vol) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        
        gain.gain.setValueAtTime(vol, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start(start);
        osc.stop(start + duration);
      };

      playChime(659.25, time, 0.25, 0.05); // E5
      playChime(987.77, time + 0.08, 0.35, 0.04); // B5
    }

    playSwipe() {
      if (!this.enabled) return;
      this.init();
      const ctx = this.ctx;
      if (ctx.state === 'suspended') ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(300, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.25); // Slams down

      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    }
  }

  // Instantiate Synthesizer
  const synth = new SynthEngine();

  // ==========================================================================
  // 2. CENTRALIZED APPLICATION STATE MANAGER
  // ==========================================================================
  const state = {
    tasks: [],
    currentFilter: 'all' // all, pending, completed
  };

  // DOM Cache Placeholder (populated during boot strap to guarantee load safety)
  let DOM = {};

  // ==========================================================================
  // 3. NEON TOAST ENGINE
  // ==========================================================================
  function showToast(message, type = 'add') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconSVG = '';
    if (type === 'add') {
      // Plus Icon
      iconSVG = `<div class="toast-icon"><svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg></div>`;
    } else if (type === 'complete') {
      // Checkmark Icon
      iconSVG = `<div class="toast-icon"><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"></polyline></svg></div>`;
    } else if (type === 'delete') {
      // Cross/Close Icon
      iconSVG = `<div class="toast-icon"><svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></div>`;
    }

    toast.innerHTML = `${iconSVG}<span>${message}</span>`;
    DOM.toastContainer.appendChild(toast);

    // Dynamic Stack Slide Exit
    setTimeout(() => {
      toast.classList.add('toast-exit');
      toast.addEventListener('animationend', () => {
        toast.remove();
      });
    }, 2800);
  }

  // ==========================================================================
  // 4. STORAGE HELPERS & CRASH RESILIENCY
  // ==========================================================================
  function loadTasksFromStorage() {
    try {
      const raw = localStorage.getItem('synentflow_tasks');
      state.tasks = raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error("Local storage namespace read failed. Resetting tasks cache.", e);
      state.tasks = [];
    }
  }

  function saveTasksToStorage() {
    try {
      localStorage.setItem('synentflow_tasks', JSON.stringify(state.tasks));
    } catch (e) {
      console.error("Local storage writing failed.", e);
    }
  }

  // ==========================================================================
  // 5. APPLICATION BUSINESS LOGIC (CRUD)
  // ==========================================================================
  function addTask(textVal) {
    const text = textVal.trim();
    if (!text) return false;

    const newTask = {
      id: 'task_' + Date.now() + Math.random().toString(36).substr(2, 4),
      text: text,
      completed: false,
      createdAt: Date.now()
    };

    state.tasks.unshift(newTask); // Push to top of checklist
    saveTasksToStorage();
    render();
    
    synth.playTap();
    showToast("Goal successfully drafted", 'add');
    return true;
  }

  function toggleTask(id, clickEvent = null) {
    const task = state.tasks.find(t => t.id === id);
    if (!task) return;

    // Trigger visual water ripple wave effect on toggle
    if (clickEvent) {
      const card = clickEvent.currentTarget;
      const ripple = document.createElement('span');
      ripple.className = 'task-ripple';
      
      const rect = card.getBoundingClientRect();
      const x = clickEvent.clientX - rect.left;
      const y = clickEvent.clientY - rect.top;
      
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
      
      card.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    }

    task.completed = !task.completed;
    saveTasksToStorage();
    render();

    if (task.completed) {
      synth.playSuccess();
      showToast("Goal accomplished! 🎉", 'complete');
    } else {
      synth.playTap();
      showToast("Goal reopened", 'add');
    }
  }

  function deleteTask(id) {
    const taskIndex = state.tasks.findIndex(t => t.id === id);
    if (taskIndex === -1) return;

    const taskElement = document.querySelector(`[data-id="${id}"]`);
    if (taskElement) {
      // Play high-end collapse-swipe exit first
      synth.playSwipe();
      taskElement.classList.add('task-exit');
      taskElement.addEventListener('animationend', () => {
        state.tasks.splice(taskIndex, 1);
        saveTasksToStorage();
        render();
        showToast("Goal removed", 'delete');
      });
    } else {
      state.tasks.splice(taskIndex, 1);
      saveTasksToStorage();
      render();
      showToast("Goal removed", 'delete');
    }
  }

  // ==========================================================================
  // 6. STATISTICS CONTROLLER & RENDER PIPELINES
  // ==========================================================================
  function updateStatsWidget() {
    const total = state.tasks.length;
    const completed = state.tasks.filter(t => t.completed).length;
    const pending = total - completed;

    // Numerical state updates
    DOM.statsPending.textContent = pending;
    DOM.statsCompleted.textContent = completed;
    DOM.progressText.textContent = `${completed} of ${total} goal${total !== 1 ? 's' : ''} completed`;

    // Glow progress bar fills
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    DOM.progressBar.style.width = `${percent}%`;
    DOM.progressBar.setAttribute('aria-valuenow', percent);

    // Badging statistics counts
    DOM.countAll.textContent = total;
    DOM.countPending.textContent = pending;
    DOM.countCompleted.textContent = completed;
  }

  function getEmptyStateHTML() {
    return `
      <div class="empty-state">
        <svg class="empty-illustration" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
          <!-- Backdrop Ambient Ring -->
          <circle class="floating-shape" cx="100" cy="100" r="50" stroke="rgba(168, 85, 247, 0.15)" stroke-width="4" stroke-dasharray="10 6" />
          <!-- Clipboard Body -->
          <rect class="floating-shape" x="70" y="60" width="60" height="80" rx="12" fill="rgba(255, 255, 255, 0.03)" stroke="rgba(255, 255, 255, 0.15)" stroke-width="2" />
          <!-- Clipboard Header clip -->
          <rect class="floating-shape" x="88" y="50" width="24" height="12" rx="4" fill="var(--gradient-accent)" stroke="rgba(255, 255, 255, 0.1)" stroke-width="1.5" />
          <!-- Lines on Clipboard -->
          <line class="floating-shape" x1="82" y1="85" x2="118" y2="85" stroke="rgba(255, 255, 255, 0.3)" stroke-width="2" stroke-linecap="round" />
          <line class="floating-shape" x1="82" y1="100" x2="110" y2="100" stroke="rgba(255, 255, 255, 0.3)" stroke-width="2" stroke-linecap="round" />
          <line class="floating-shape" x1="82" y1="115" x2="100" y2="115" stroke="rgba(255, 255, 255, 0.3)" stroke-width="2" stroke-linecap="round" />
          <!-- Floating sparkles / circles -->
          <circle class="sparkle" cx="140" cy="70" r="4" fill="#06b6d4" />
          <polygon class="sparkle" points="50,110 53,115 58,116 53,117 50,122 47,117 42,116 47,115" fill="#c084fc" />
          <circle class="sparkle" cx="135" cy="125" r="3" fill="#a855f7" />
        </svg>
        <h3 class="empty-title">Ready to build momentum?</h3>
        <p class="empty-desc">No tasks match your filter. Type in your priority above to draft a fresh goal!</p>
      </div>
    `;
  }

  function render() {
    let filteredTasks = [...state.tasks];
    if (state.currentFilter === 'pending') {
      filteredTasks = state.tasks.filter(t => !t.completed);
    } else if (state.currentFilter === 'completed') {
      filteredTasks = state.tasks.filter(t => t.completed);
    }

    // Dynamic display triggers
    if (filteredTasks.length === 0) {
      DOM.taskList.innerHTML = getEmptyStateHTML();
      updateStatsWidget();
      return;
    }

    DOM.taskList.innerHTML = filteredTasks.map(task => {
      return `
        <li class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}" role="listitem" tabindex="0">
          <div class="task-item-content">
            <div class="custom-checkbox" aria-hidden="true">
              <svg viewBox="0 0 12 10">
                <polyline points="1.5 5 4.5 8 10.5 2"></polyline>
              </svg>
            </div>
            <span class="task-text">${escapeHTML(task.text)}</span>
          </div>
          <button class="btn-delete" data-action="delete" aria-label="Delete task: ${escapeHTML(task.text)}">
            <svg viewBox="0 0 24 24">
              <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
            </svg>
          </button>
        </li>
      `;
    }).join('');

    updateStatsWidget();
  }

  // Escape helper for scripting safety
  function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
      }[tag] || tag)
    );
  }

  // ==========================================================================
  // 7. INPUT & ACTION HANDLER LOOPS
  // ==========================================================================
  function updateSoundUI() {
    if (synth.enabled) {
      DOM.btnSound.classList.remove('muted');
      DOM.btnSound.setAttribute('aria-label', 'Sound Effects Enabled. Click to mute');
      DOM.soundLines.forEach(line => {
        line.style.animationPlayState = 'running';
        line.style.display = 'inline-block';
      });
    } else {
      DOM.btnSound.classList.add('muted');
      DOM.btnSound.setAttribute('aria-label', 'Sound Effects Muted. Click to enable');
      DOM.soundLines.forEach(line => {
        line.style.animationPlayState = 'paused';
        line.style.display = 'none';
      });
    }
  }

  function initEventBindings() {
    // Sound switch listener
    DOM.btnSound.addEventListener('click', (e) => {
      e.stopPropagation();
      const enabled = synth.toggle();
      updateSoundUI();
      if (enabled) {
        synth.playTap();
      }
    });

    // Main draft add loop
    DOM.taskForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = DOM.taskInput.value;
      if (addTask(val)) {
        DOM.taskInput.value = '';
        DOM.taskInput.focus();
      }
    });

    // Dynamic item selector bindings (card bodies vs button trash)
    DOM.taskList.addEventListener('click', (e) => {
      const taskItem = e.target.closest('.task-item');
      if (!taskItem) return;

      const taskId = taskItem.dataset.id;
      const deleteBtn = e.target.closest('[data-action="delete"]');

      if (deleteBtn) {
        e.stopPropagation();
        deleteTask(taskId);
      } else {
        toggleTask(taskId, e);
      }
    });

    // Keyboard support for accessibility loops
    DOM.taskList.addEventListener('keydown', (e) => {
      const taskItem = e.target.closest('.task-item');
      if (!taskItem) return;

      const taskId = taskItem.dataset.id;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleTask(taskId, e);
      }
    });

    // Switched active state filters
    DOM.filterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        DOM.filterButtons.forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });

        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        state.currentFilter = btn.dataset.filter;

        synth.playTap();
        render();
      });
    });
  }

  // ==========================================================================
  // 8. SYSTEM BOOTSTRAP INITIALIZER
  // ==========================================================================
  function init() {
    // Populate DOM Cache once the document tree is guaranteed ready
    DOM = {
      taskForm: document.getElementById('task-form'),
      taskInput: document.getElementById('task-input'),
      taskList: document.getElementById('task-list'),
      progressText: document.getElementById('progress-text'),
      progressBar: document.getElementById('progress-bar'),
      statsPending: document.getElementById('stats-pending'),
      statsCompleted: document.getElementById('stats-completed'),
      filterAll: document.getElementById('filter-all'),
      filterPending: document.getElementById('filter-pending'),
      filterCompleted: document.getElementById('filter-completed'),
      countAll: document.getElementById('count-all'),
      countPending: document.getElementById('count-pending'),
      countCompleted: document.getElementById('count-completed'),
      toastContainer: document.getElementById('toast-container'),
      filterButtons: document.querySelectorAll('.filter-btn'),
      btnSound: document.getElementById('btn-sound'),
      soundLines: document.querySelectorAll('.sound-wave-line')
    };

    loadTasksFromStorage();
    initEventBindings();
    updateSoundUI();
    render();
    if (DOM.taskInput) DOM.taskInput.focus();
  }

  // Kickstart system on DOM load
  document.addEventListener('DOMContentLoaded', init);

})();
