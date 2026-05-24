# SynentFlow - Premium Task Management Dashboard

**SynentFlow** is a stunning, dark-themed glassmorphic productivity dashboard designed to manage your daily tasks. Built using native, clean HTML5, CSS3, and modern Vanilla JavaScript, it offers fluid micro-interactions, reactive stats calculation, and local storage caching without relying on any external frameworks or libraries.

---

## ✨ Features & Visual Highlights

- **Dark Cosmic Glassmorphic UI**: High-fidelity translucent styling (`backdrop-filter`) with custom glowing drop-shadows and rotating ambient gradient background circles.
- **Micro-Animations & Physics Transitions**:
  - **Dynamic Slide-In**: Tasks bounce gently into view when created, using custom physics-based timing (`cubic-bezier(0.34, 1.56, 0.64, 1)`).
  - **Strike-Draw Complete Animation**: Completing a task triggers a custom checkbox fill and draws a sleek diagonal strikethrough line over the text.
  - **Swipe-Collapse Deletion**: Items slide right and fade out while collapse animations dynamically shrink margins and heights, avoiding rigid layout snapping.
- **Stats Dashboard & Glowing Progress Bar**: Displays weekly stats ("Active Tasks" vs. "Completed") paired with a glowing linear progress bar that automatically calculates progress.
- **Active Task Sorting**: Categorized filter tabs ("All", "Pending", "Completed") with reactive count bubbles.
- **Glassmorphic Toast Engine**: Floating toast notifications slide into view from the bottom, offering clean feedback for adding, completing, or removing items.
- **Persistent Storage**: Auto-syncs to `localStorage` under the secure namespace `synentflow_tasks` so tasks persist when refreshing.
- **A++ Mobile Responsiveness & Touch Support**: Adaptive layouts scale down to `320px` width. On mobile viewports, task action items (like the delete trash icon) lock into a visible state rather than being hover-only.
- **Accessibility & Security Built-In**: Keyboard compatibility (pressing `Enter` or `Space` toggles items) and script security escapes to prevent XSS script injection.

---

## 📂 File Architecture

The repository is modularized into three core, independent files:

```text
synent task 05/
├── index.html     # Semantic structure & DOM container references
├── style.css      # Design system variables, animations, and typography layout
├── app.js         # State engine, CRUD, event loops, and localStorage integration
└── README.md      # Setup, guides, and feature breakdown
```

### 1. `index.html`
Defines semantic headers, dashboards, statistics wrappers, input forms, and dynamic checklists. Connects to `style.css` and loads `app.js` with the `defer` performance attribute.

### 2. `style.css`
Maintains custom property tokens (`--bg-dark`, `--border-glass`, HSL-based gradients) and hosts CSS `@keyframes` animations (e.g., `rotateBlob`, `taskEnter`, `taskExit`, `toastEnter`).

### 3. `app.js`
Maintains the centralized task state, handles input submissions, hooks click and keydown accessibility events, generates inline SVGs, and binds CRUD callbacks to `localStorage`.

---

## 🚀 How to Run the App

Since this application is built on top of native, modern web technologies, it requires **zero installations, zero server setup, and zero compilation packages**.

### Quick Start:
1. Double-click the `index.html` file in your system directory.
2. The dashboard will instantly open in your default browser.
3. Start typing in `"What's your next priority..."` and press the **Add Task** button or hit `Enter` to create your first goal!
