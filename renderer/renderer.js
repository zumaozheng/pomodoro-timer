const CIRCUMFERENCE = 2 * Math.PI * 90

const MODES = {
  focus:      { label: '专注',  labelEn: 'Focus complete',  duration: 25 * 60 * 1000, notifyMsg: '休息一下吧！' },
  shortBreak: { label: '休息',  labelEn: 'Break complete',  duration:  5 * 60 * 1000, notifyMsg: '继续专注！' }
}

let currentMode = 'focus'
let pomodoroCount = 1
let running = false
let endTime = null
let remaining = MODES.focus.duration
let intervalId = null
let audioCtx = null

const modeLabel    = document.getElementById('mode-label')
const pomodoroCountEl = document.getElementById('pomodoro-count')
const timerDisplay = document.getElementById('timer-display')
const ringFg       = document.getElementById('ring-fg')
const btnStart     = document.getElementById('btn-start')
const btnReset     = document.getElementById('btn-reset')
const btnFocus     = document.getElementById('btn-focus')
const btnBreak     = document.getElementById('btn-break')

function formatTime(ms) {
  const totalSec = Math.ceil(ms / 1000)
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function updateRing(elapsed, total) {
  const progress = Math.min(elapsed / total, 1)
  ringFg.style.strokeDashoffset = CIRCUMFERENCE * (1 - progress)
}

function render() {
  const total = MODES[currentMode].duration
  const elapsed = total - remaining
  timerDisplay.textContent = formatTime(remaining)
  updateRing(elapsed, total)
}

function applyModeStyle() {
  const isBreak = currentMode === 'shortBreak'
  modeLabel.textContent = MODES[currentMode].label
  modeLabel.classList.toggle('break', isBreak)
  ringFg.classList.toggle('break', isBreak)
  btnStart.classList.toggle('break', isBreak)
  btnFocus.classList.toggle('active', !isBreak)
  btnBreak.classList.toggle('active', isBreak)
  pomodoroCountEl.textContent = `第 ${pomodoroCount} 个番茄`
}

function getAudioCtx() {
  if (!audioCtx) audioCtx = new AudioContext()
  return audioCtx
}

function playBeep(frequency = 880, duration = 0.4) {
  const ctx = getAudioCtx()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.frequency.value = frequency
  osc.type = 'sine'
  gain.gain.setValueAtTime(0.5, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
  osc.start(ctx.currentTime)
  osc.stop(ctx.currentTime + duration)
}

function onTimerEnd() {
  running = false
  btnStart.textContent = '开始'

  const freq = currentMode === 'focus' ? 880 : 440
  playBeep(freq)

  window.electronAPI.sendNotification(
    MODES[currentMode].label + '结束',
    MODES[currentMode].notifyMsg
  )

  if (currentMode === 'focus') {
    pomodoroCount++
    currentMode = 'shortBreak'
  } else {
    currentMode = 'focus'
  }

  remaining = MODES[currentMode].duration
  applyModeStyle()
  render()
}

function tick() {
  remaining = endTime - Date.now()
  if (remaining <= 0) {
    remaining = 0
    clearInterval(intervalId)
    intervalId = null
    render()
    onTimerEnd()
    return
  }
  render()
}

function start() {
  getAudioCtx()
  endTime = Date.now() + remaining
  intervalId = setInterval(tick, 250)
  running = true
  btnStart.textContent = '暂停'
}

function pause() {
  remaining = endTime - Date.now()
  clearInterval(intervalId)
  intervalId = null
  running = false
  btnStart.textContent = '继续'
}

function reset() {
  if (intervalId) {
    clearInterval(intervalId)
    intervalId = null
  }
  running = false
  remaining = MODES[currentMode].duration
  btnStart.textContent = '开始'
  render()
}

function switchMode(mode) {
  if (intervalId) {
    clearInterval(intervalId)
    intervalId = null
  }
  running = false
  currentMode = mode
  remaining = MODES[mode].duration
  btnStart.textContent = '开始'
  applyModeStyle()
  render()
}

btnStart.addEventListener('click', () => {
  if (running) pause()
  else start()
})

btnReset.addEventListener('click', reset)

btnFocus.addEventListener('click', () => switchMode('focus'))
btnBreak.addEventListener('click', () => switchMode('shortBreak'))

applyModeStyle()
render()
