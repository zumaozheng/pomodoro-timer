# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

Serene Focus — a Pomodoro timer desktop app built with Electron. Small single window (360×500, non-resizable), dark theme, Chinese-language UI. Two timer modes: Focus (25 min) and Short Break (5 min).

## Commands

```bash
npm start          # Launch the Electron app
```

No lint, test, or build scripts are configured yet. `playwright-core` is listed as a devDependency but no test files exist.

## Architecture

```
main.js              # Electron main process — window creation, IPC, desktop notifications
preload.js           # contextBridge: exposes electronAPI.sendNotification() to renderer
renderer/
  index.html         # Static HTML with CSP (default-src 'self')
  renderer.js        # All timer logic and DOM manipulation
  style.css          # Design system (CSS custom properties, dark theme)
design-mockup.html   # Standalone HTML mockup of the design (reference artifact)
```

### Process model

- **Main process** (`main.js`): Creates a `BrowserWindow` with `contextIsolation: true` and `nodeIntegration: false`. Listens for `'notify'` IPC messages from the renderer and fires native OS notifications.
- **Preload** (`preload.js`): Exposes a single `window.electronAPI.sendNotification(title, body)` bridge to the renderer via `contextBridge`.
- **Renderer** (`renderer/`): Plain HTML/CSS/JS — no framework. Timer state is managed imperatively in `renderer.js`.

### Timer logic (`renderer.js`)

Two modes defined in `MODES` constant, each with a duration in ms and a label:
- `focus`: 25 minutes
- `shortBreak`: 5 minutes

Key state variables: `running`, `endTime`, `remaining`, `intervalId`, `currentMode`, `pomodoroCount`.

The timer uses `setInterval(tick, 250)` driven by `Date.now()` comparisons against `endTime` — works correctly even if the tab/CPU throttles. When a session ends, it plays a beep (Web Audio API oscillator), sends a native notification via IPC, and auto-switches modes (focus → break, break → focus).

The SVG ring progress indicator uses `stroke-dashoffset` on a circle with circumference `2π × 90`.

### State display (`index.html` + `style.css`)

CSS-driven state via classes on `#app`:
- `#app.running` — shows pause icon, spinning ring on play button, blinking colon, breathing halo animation
- `#app.paused` — shows play icon, static colon at reduced opacity
- `#app` with neither class — initial/idle state

Mode colors switch via `data-mode` attribute: `data-mode="focus"` (warm terracotta) vs `data-mode="break"` (calming sage), which remap CSS custom properties (`--accent`, `--accent-glow`, etc.).

### Known discrepancy

`renderer.js` uses DOM IDs like `btn-start`, `btn-focus`, `btn-break`, `pomodoro-count`, `timer-display` that don't exist in `index.html`. The HTML uses `btnPlay`, `btnFocusMode`, `btnBreakMode`, `modeSubtitle`, `timerMin`/`timerSec` (split display), and other different IDs. The renderer logic and HTML need to be reconciled.
