export type WhisperModelId =
  | 'onnx-community/whisper-base_timestamped'
  | 'onnx-community/whisper-small_timestamped'
  | 'onnx-community/whisper-medium_timestamped'
  | 'onnx-community/whisper-large-v3-turbo_timestamped'

export type WhisperModelOption = {
  id: WhisperModelId
  label: string
  shortLabel: string
  tier: string
  note: string
  heavy?: boolean
}

export const WHISPER_MODELS: WhisperModelOption[] = [
  {
    id: 'onnx-community/whisper-base_timestamped',
    label: 'Whisper Base · Fast',
    shortLabel: 'Whisper Base',
    tier: 'Default · Best for most devices',
    note: 'Lightest download and fastest local transcription.',
  },
  {
    id: 'onnx-community/whisper-small_timestamped',
    label: 'Whisper Small · Balanced',
    shortLabel: 'Whisper Small',
    tier: 'Better accuracy · Larger download',
    note: 'Stronger wording and punctuation with moderate memory use.',
  },
  {
    id: 'onnx-community/whisper-medium_timestamped',
    label: 'Whisper Medium · Accurate',
    shortLabel: 'Whisper Medium',
    tier: 'High accuracy · Beefier laptops',
    note: 'Recommended on desktop with 8 GB+ RAM. Slower on CPU.',
    heavy: true,
  },
  {
    id: 'onnx-community/whisper-large-v3-turbo_timestamped',
    label: 'Whisper Large v3 Turbo · Best',
    shortLabel: 'Whisper Large v3 Turbo',
    tier: 'Top accuracy · Desktop recommended',
    note: 'Best recognition across accents and languages. Heavy download and RAM use.',
    heavy: true,
  },
]

export const DEFAULT_WHISPER_MODEL: WhisperModelId = 'onnx-community/whisper-base_timestamped'

export function getWhisperModel(id: string): WhisperModelOption {
  return WHISPER_MODELS.find((model) => model.id === id) ?? WHISPER_MODELS[0]
}
