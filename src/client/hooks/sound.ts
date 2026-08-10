import { mediaApi } from '../api/client'

// ── Sound engine: clicks, ambient drone, TTS ──────────────

let audioCtx: AudioContext | null = null
function ctx() { if (!audioCtx) audioCtx = new AudioContext(); return audioCtx }
const strikeBuffers = new Map<string, AudioBuffer>()

function strikeBuffer(c: AudioContext, key: string, duration: number, decay: number) {
  const cached = strikeBuffers.get(key)
  if (cached) return cached
  const size = Math.floor(c.sampleRate * duration)
  const buffer = c.createBuffer(1, size, c.sampleRate)
  const data = buffer.getChannelData(0)
  for (let index = 0; index < size; index += 1) {
    data[index] = (Math.random() * 2 - 1) * Math.exp(-index / (size * decay))
  }
  strikeBuffers.set(key, buffer)
  return buffer
}

// ── SFX ──────────────────────────────────────────────────

export type KeyStrikeKind = 'key' | 'space' | 'control' | 'enter'

export function playKeyStrike(kind: KeyStrikeKind = 'key') {
  try {
    const c = ctx(); const t = c.currentTime
    const d = kind === 'enter' ? 0.065 : kind === 'space' ? 0.042 : 0.032
    const decay = kind === 'enter' ? 0.24 : 0.14
    const s = c.createBufferSource(); s.buffer = strikeBuffer(c, `key:${kind}`, d, decay)
    const bpf = c.createBiquadFilter(); bpf.type = 'bandpass'
    bpf.frequency.value = kind === 'enter' ? 520 : kind === 'control' ? 1450 : kind === 'space' ? 980 : 2600 + Math.random() * 500
    bpf.Q.value = kind === 'enter' ? 0.65 : 1.1
    const g = c.createGain()
    g.gain.setValueAtTime(kind === 'enter' ? 0.085 : kind === 'control' ? 0.045 : 0.052, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + d)
    s.connect(bpf).connect(g).connect(c.destination); s.start(t); s.stop(t + d)
    if ('vibrate' in navigator) navigator.vibrate(kind === 'enter' ? 8 : 3)
  } catch {}
}

export function playClick() {
  playKeyStrike('key')
}

export function playEnter() {
  try {
    const c = ctx(); const t = c.currentTime; const d = 0.06
    const s = c.createBufferSource(); s.buffer = strikeBuffer(c, 'enter', d, 0.2)
    const bpf = c.createBiquadFilter(); bpf.type = 'lowpass'; bpf.frequency.value = 600
    const g = c.createGain(); g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + d)
    s.connect(bpf).connect(g).connect(c.destination); s.start(t); s.stop(t + d)
  } catch {}
}

// ── Ambient drone ────────────────────────────────────────

let drone: { oscs: OscillatorNode[]; gain: GainNode } | null = null

export function startAmbient() {
  try {
    if (drone) return
    const c = ctx()
    const master = c.createGain()
    master.gain.setValueAtTime(0, c.currentTime)
    master.gain.linearRampToValueAtTime(0.04, c.currentTime + 2)
    master.connect(c.destination)

    const oscs: OscillatorNode[] = []
    const addOsc = (freq: number, vol: number) => {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = freq
      const g = c.createGain(); g.gain.value = vol
      o.connect(g).connect(master); o.start(); oscs.push(o); return o
    }
    addOsc(55, 0.3)
    addOsc(82.4, 0.15)
    const o3 = addOsc(110, 0.08)
    o3.detune.setValueAtTime(0, c.currentTime)
    o3.detune.linearRampToValueAtTime(5, c.currentTime + 4)
    o3.detune.linearRampToValueAtTime(-3, c.currentTime + 8)
    const o4 = addOsc(220, 0.04)
    o4.detune.setValueAtTime(0, c.currentTime)
    o4.detune.linearRampToValueAtTime(10, c.currentTime + 6)
    o4.detune.linearRampToValueAtTime(-5, c.currentTime + 12)

    // Noise texture
    const noiseLen = Math.floor(c.sampleRate * 3)
    const noiseBuf = c.createBuffer(1, noiseLen, c.sampleRate)
    const nd = noiseBuf.getChannelData(0)
    for (let i = 0; i < noiseLen; i++) nd[i] = Math.random() * 2 - 1
    const ns = c.createBufferSource(); ns.buffer = noiseBuf; ns.loop = true
    const nf = c.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 200
    const ng = c.createGain(); ng.gain.value = 0.02
    ns.connect(nf).connect(ng).connect(master); ns.start()

    drone = { oscs, gain: master }
  } catch {}
}

export function stopAmbient() {
  try {
    if (!drone) return
    const c = ctx()
    drone.gain.gain.linearRampToValueAtTime(0, c.currentTime + 2)
    setTimeout(() => {
      drone?.oscs.forEach(o => { try { o.stop() } catch {} })
      drone = null
    }, 2500)
  } catch {}
}

// ── TTS ──────────────────────────────────────────────────

export async function speak(text: string, voice?: string, onState?: (speaking: boolean) => void) {
  try {
    const data = await mediaApi.generateSpeech(text.slice(0, 500), voice)
    if (data.audio_url) {
      const audio = new Audio(data.audio_url); audio.volume = 0.7
      onState?.(true)
      audio.onended = () => onState?.(false)
      audio.onerror = () => onState?.(false)
      await audio.play()
    }
  } catch { onState?.(false) }
}

let requiemAudio: HTMLAudioElement | null = null

export function startRequiem(url: string) {
  try {
    stopRequiem()
    requiemAudio = new Audio(url); requiemAudio.loop = true; requiemAudio.volume = 0.3
    requiemAudio.play()
  } catch {}
}

export function stopRequiem() {
  try {
    if (requiemAudio) { requiemAudio.pause(); requiemAudio.src = ''; requiemAudio = null }
  } catch {}
}
