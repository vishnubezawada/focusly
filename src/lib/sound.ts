/**
 * Chime generated with the Web Audio API (no audio files to ship).
 *
 * The chime for a running session is scheduled on the audio clock in advance,
 * so it plays on time even when the browser slows down timers in background tabs.
 */
type Ctor = typeof AudioContext
let ctx: AudioContext | null = null

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const C: Ctor | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext
  if (!C) return null
  try {
    ctx ??= new C()
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    return ctx
  } catch {
    return null
  }
}

/** Call from a click handler: browsers only allow audio after a user gesture. */
export function unlockAudio(): void {
  getContext()
}

/** Unlocks audio on the first interaction anywhere on the page. */
export function installAudioUnlock(): void {
  if (typeof window === 'undefined') return
  const handler = () => {
    unlockAudio()
    window.removeEventListener('pointerdown', handler)
    window.removeEventListener('keydown', handler)
  }
  window.addEventListener('pointerdown', handler)
  window.addEventListener('keydown', handler)
}

/** Schedules a three-note chime `delayMs` from now. Returns a cancel function. */
export function scheduleChime(delayMs: number, volume: number): (() => void) | null {
  const c = getContext()
  if (!c || volume <= 0 || c.state !== 'running') return null
  const t0 = c.currentTime + Math.max(0, delayMs) / 1000
  const notes = [659.25, 880, 1046.5]
  const nodes: OscillatorNode[] = []
  notes.forEach((freq, i) => {
    const osc = c.createOscillator()
    const gain = c.createGain()
    const t = t0 + i * 0.22
    osc.type = 'sine'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.35 * volume, t + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9)
    osc.connect(gain).connect(c.destination)
    osc.start(t)
    osc.stop(t + 1)
    nodes.push(osc)
  })
  return () => nodes.forEach((n) => {
    try {
      n.stop()
    } catch {
      /* already stopped */
    }
  })
}

export function playChime(volume: number): void {
  scheduleChime(0, volume)
}
