![SRT Sidecar — word-timed subtitles for your edit](docs/assets/readme-header.png)

# SRT Sidecar

**Turn audio into editable, word-timed subtitles. Keep the workflow local.**

SRT Sidecar is a browser-based subtitle editor for creators who want an SRT they can actually refine before it reaches the timeline. Pick an audio file, generate a transcript on your device, fix the words and timing, then export.

No account. No audio upload to an SRT Sidecar server.

## What it does

- Lets you choose between four local Whisper models (`Base`, `Small`, `Medium`, and `Large v3 Turbo`) depending on your device.
- Transcribes audio in a reusable Web Worker using native `OfflineAudioContext` 16 kHz resampling.
- Shows a real, responsive audio waveform with 60fps playback sync and keyboard shortcuts (`Space` to play/pause, `Ctrl/Cmd+Z` to undo).
- Lets you edit words inline, merge/delete/add tokens, adjust exact cue timings across the full scrollable cue list, and validate SRT timing before export.
- Saves recent project text and settings in IndexedDB (audio files are never saved) and supports reconnecting audio to resume playback.
- Defaults to your device's light/dark theme, respects reduced-motion preferences, and can be installed as a PWA.
- Includes a sample project to explore the editor without downloading a model.

## How transcription works
<p align="center">
  <img src="docs/assets/transcription-workflow.png" alt="SRT Sidecar workflow: choose audio, transcribe locally, edit words and timing, then export an SRT" width="100%" />
</p>

The diagram shows the workflow. Its WebGPU and WASM labels illustrate runtime options; the current app uses quantized WASM directly. It runs timestamped Whisper ONNX models from [`onnx-community`](https://huggingface.co/onnx-community) (`whisper-base_timestamped`, `whisper-small_timestamped`, `whisper-medium_timestamped`, and `whisper-large-v3-turbo_timestamped`) through Transformers.js in a reusable browser worker, keeping the loaded model in memory across runs. Model assets download on first use, show aggregate download progress, and are cached by the browser when available. Audio stays on your device.

A local browser check transcribed a 16.7-second MP3 into 68 timed words and exported 68 valid SRT cues. This checks the workflow, not recognition quality. Accuracy across real recordings, speakers, languages, browsers, and devices still needs broader evaluation. [See validation notes](docs/VALIDATION.md).

## Stack

<p>
  <img src="docs/assets/stack-icons/react.svg" width="20" height="20" alt="" /> React&nbsp;&nbsp;
  <img src="docs/assets/stack-icons/typescript.svg" width="20" height="20" alt="" /> TypeScript&nbsp;&nbsp;
  <img src="docs/assets/stack-icons/vite.svg" width="20" height="20" alt="" /> Vite&nbsp;&nbsp;
  <img src="docs/assets/stack-icons/transformers.svg" width="20" height="20" alt="" /> Transformers.js&nbsp;&nbsp;
  <img src="docs/assets/stack-icons/onnx.svg" width="20" height="20" alt="" /> ONNX Runtime Web&nbsp;&nbsp;
  <img src="docs/assets/stack-icons/indexeddb.svg" width="20" height="20" alt="" /> IndexedDB
</p>

## Credits and licensing

See [third-party notices](THIRD_PARTY_NOTICES.md) for component, icon, model, and dependency credits. The project uses React Bits Dither, ReactDrops Liquid Glass Logo, and Pikaicons. Review the included ReactDrops component license and the model repository license before redistributing the source or choosing a project-wide license.

<p align="center">
  <a href="https://github.com/aryanjohnsharma/srt-sidecar/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/aryanjohnsharma/srt-sidecar?style=flat&label=Stars&logo=github&logoColor=24292f&labelColor=f2f2f7&color=343a40" /></a>
</p>
