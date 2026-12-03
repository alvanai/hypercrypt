type SoundName = 'click' | 'nav' | 'error' | 'chime' | 'thunder' | 'open'

let context: AudioContext | null = null

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AudioContextCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextCtor) return null
  if (!context) context = new AudioContextCtor()
  if (context.state === 'suspended') void context.resume()
  return context
}

function tone(
  ctx: AudioContext,
  frequency: number,
  endFrequency: number,
  duration: number,
  type: OscillatorType,
  volume: number,
  delay = 0,
): void {
  const start = ctx.currentTime + delay
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, start)
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, endFrequency), start + duration)
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(volume, start + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.02)
}

function noise(ctx: AudioContext, duration: number, volume: number): void {
  const frames = Math.floor(ctx.sampleRate * duration)
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < frames; i++) {
    const falloff = 1 - i / frames
    data[i] = (Math.random() * 2 - 1) * falloff * falloff
  }
  const source = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()
  source.buffer = buffer
  filter.type = 'lowpass'
  filter.frequency.value = 420
  gain.gain.value = volume
  source.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)
  source.start()
}

export function playSound(name: SoundName): void {
  const ctx = getContext()
  if (!ctx) return
  try {
    if (name === 'click') tone(ctx, 520, 260, 0.05, 'square', 0.025)
    if (name === 'nav') {
      tone(ctx, 220, 330, 0.06, 'triangle', 0.03)
      tone(ctx, 330, 440, 0.05, 'triangle', 0.02, 0.05)
    }
    if (name === 'error') tone(ctx, 150, 80, 0.18, 'sawtooth', 0.035)
    if (name === 'chime') {
      tone(ctx, 660, 660, 0.35, 'sine', 0.03)
      tone(ctx, 990, 990, 0.4, 'sine', 0.02, 0.08)
    }
    if (name === 'thunder') noise(ctx, 0.7, 0.05)
    if (name === 'open') tone(ctx, 440, 880, 0.12, 'square', 0.025)
  } catch {
    // Audio is a garnish, never a blocker.
  }
}

export function soundNames(): SoundName[] {
  return ['click', 'nav', 'error', 'chime', 'thunder', 'open']
}
