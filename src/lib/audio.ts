export const TARGET_SAMPLE_RATE = 16_000
export const MAX_AUDIO_DURATION_SECONDS = 30 * 60
export const WAVEFORM_BAR_COUNT = 66

export function computeWaveformPeaks(samples: Float32Array, barCount = WAVEFORM_BAR_COUNT): number[] {
  if (!samples.length || barCount <= 0) return []
  const blockSize = Math.max(1, Math.floor(samples.length / barCount))
  const peaks: number[] = []
  let maxPeak = 0

  for (let i = 0; i < barCount; i++) {
    const start = i * blockSize
    const end = i === barCount - 1 ? samples.length : Math.min(samples.length, start + blockSize)
    const step = Math.max(1, Math.floor((end - start) / 200))
    let peak = 0
    for (let j = start; j < end; j += step) {
      const abs = Math.abs(samples[j])
      if (abs > peak) peak = abs
    }
    peaks.push(peak)
    if (peak > maxPeak) maxPeak = peak
  }

  const normalizer = maxPeak > 0.001 ? maxPeak : 1
  return peaks.map((peak) => {
    const scaled = Math.pow(peak / normalizer, 1.3)
    return Math.round((12 + scaled * 86) * 10) / 10
  })
}

function resampleLinearFallback(buffer: AudioBuffer, targetRate: number): Float32Array {
  const length = Math.ceil(buffer.duration * targetRate)
  const mono = new Float32Array(length)
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i))
  for (let i = 0; i < length; i++) {
    const sourcePos = (i * buffer.sampleRate) / targetRate
    const left = Math.floor(sourcePos)
    const fraction = sourcePos - left
    let sample = 0
    for (const channel of channels) {
      const a = channel[left] ?? 0
      const b = channel[Math.min(left + 1, channel.length - 1)] ?? a
      sample += a + (b - a) * fraction
    }
    mono[i] = sample / channels.length
  }
  return mono
}

async function resampleWithOfflineContext(buffer: AudioBuffer, targetRate: number): Promise<Float32Array> {
  const OfflineCtx = window.OfflineAudioContext || (window as Window & { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext
  if (!OfflineCtx) return resampleLinearFallback(buffer, targetRate)

  const targetLength = Math.max(1, Math.ceil(buffer.duration * targetRate))
  const offline = new OfflineCtx(1, targetLength, targetRate)
  const source = offline.createBufferSource()
  source.buffer = buffer
  source.connect(offline.destination)
  source.start(0)
  const rendered = await offline.startRendering()
  return new Float32Array(rendered.getChannelData(0))
}

export async function decodeAudioForWhisper(file: File, shouldCancel?: () => boolean): Promise<{
  duration: number
  mono: Float32Array
  peaks: number[]
} | null> {
  const AudioContextConstructor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextConstructor) {
    throw new Error('This browser cannot decode audio locally. Try a current version of Chrome or Edge, or export WAV/MP3 from your editor.')
  }

  let audioContext: AudioContext | null = null
  try {
    audioContext = new AudioContextConstructor()
    const arrayBuffer = await file.arrayBuffer()
    if (shouldCancel?.()) return null
    const buffer = await audioContext.decodeAudioData(arrayBuffer)
    if (shouldCancel?.()) return null
    await audioContext.close()
    audioContext = null

    if (buffer.duration > MAX_AUDIO_DURATION_SECONDS) {
      throw new Error('This audio is longer than the current 30-minute browser limit. Export a shorter audio section and try again.')
    }

    const mono = await resampleWithOfflineContext(buffer, TARGET_SAMPLE_RATE)
    if (shouldCancel?.()) return null
    const peaks = computeWaveformPeaks(mono, WAVEFORM_BAR_COUNT)
    return { duration: buffer.duration, mono, peaks }
  } finally {
    if (audioContext && audioContext.state !== 'closed') {
      await audioContext.close().catch(() => undefined)
    }
  }
}

export async function extractWaveformPeaks(file: File): Promise<{ duration: number; peaks: number[] } | null> {
  const AudioContextConstructor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextConstructor) return null

  let audioContext: AudioContext | null = null
  try {
    audioContext = new AudioContextConstructor()
    const buffer = await audioContext.decodeAudioData(await file.arrayBuffer())
    await audioContext.close()
    audioContext = null
    const firstChannel = buffer.getChannelData(0)
    return { duration: buffer.duration, peaks: computeWaveformPeaks(firstChannel, WAVEFORM_BAR_COUNT) }
  } catch {
    return null
  } finally {
    if (audioContext && audioContext.state !== 'closed') {
      await audioContext.close().catch(() => undefined)
    }
  }
}
