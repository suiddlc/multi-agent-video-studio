# multi-agent-video-studio

A multi-agent production studio that turns a topic into a finished vertical video (1080x1920, 30 fps): research, script, narration, 2.5D animation in Remotion, audio mixing, and an automated quality gate. It is built on **Claude Code** sub-agents and a set of small, single-purpose Python workers, with a TypeScript/React renderer.

Created and maintained by [suiddlc](https://github.com/suiddlc).

> Status: working personal pipeline, shared as a reference architecture. It is not a packaged product; expect to adapt paths, voices and API keys to your machine.

---

## Table of contents

- [Architecture overview](#architecture-overview)
- [The five sub-agents](#the-five-sub-agents)
- [Pipeline](#pipeline)
- [Rendering: Remotion 2.5D](#rendering-remotion-25d)
- [Narration: TTS, word timestamps and disk cache](#narration-tts-word-timestamps-and-disk-cache)
- [Audio mixing with FFmpeg](#audio-mixing-with-ffmpeg)
- [Resource limits (16 GB RAM)](#resource-limits-16-gb-ram)
- [Quality gate](#quality-gate)
- [Repository layout](#repository-layout)
- [Setup](#setup)
- [Security and secrets](#security-and-secrets)

---

## Architecture overview

The studio is split into two layers:

1. **Orchestration layer (Claude Code):** sub-agents defined in `.claude/agents/`. Each agent has a narrow role, its own tools and a model chosen for the task. The main session coordinates the loop and counts revision rounds.
2. **Production layer (local tooling):** numbered Python workers (`02_arte.py` … `05_auditoria.py`) that move a project through explicit states, plus a Remotion project (`remotion_studio/`) that renders the final composition.

Each episode lives in its own folder under `proyectos/{id}/` with `assets/`, `audio/` and `render/` subfolders. Projects advance through the states:

```
pendiente -> guionado -> ilustrado -> locutado -> renderizado -> auditado
                                                        (any step may set: error)
```

---

## The five sub-agents

| Agent | Model | Responsibility |
|---|---|---|
| `radar_virales` | Haiku | On-demand competitive intelligence. Finds recent outlier channels with `yt-dlp` in metadata-only mode (no video downloads), extracts their format formula and updates the dynamic benchmark in `proyectos/benchmark_competencia.md`. Not part of the mandatory pipeline. |
| `cazador_tendencias` | Haiku | Before each new episode: studies viral videos in the niche, extracts hook formulas, verifies three real facts and delivers a brief ("ficha") to the scriptwriter. |
| `guionista` | Haiku | Writes an original 55–60 s script and generates the narration with the ElevenLabs API, caching every take on disk so it is never re-generated unnecessarily. |
| `animador` | Sonnet | Builds an original Remotion composition from scratch (SVG art, character, parallax, light, SFX and music), mixes the audio and renders a candidate MP4. Its output is never considered final on its own. |
| `auditor_calidad` | Sonnet | The judge. Scores every rendered MP4 from 1 to 10 against the benchmark and issues `APROBADO` or `RECHAZADO`. Corrections loop back to `animador`. |

Mandatory order for every new video: `cazador_tendencias` → `guionista` → `animador` → `auditor_calidad`, repeated until approval.

---

## Pipeline

```
 ┌────────────────────┐   ┌──────────────────┐   ┌────────────────────┐
 │ cazador_tendencias │──▶│    guionista     │──▶│      animador      │
 │  trends, hooks,    │   │  script + TTS    │   │ Remotion 2.5D +    │
 │  3 verified facts  │   │  (ElevenLabs,    │   │ SFX/music + FFmpeg │
 └────────────────────┘   │   disk cache)    │   │  render candidate  │
                          └──────────────────┘   └─────────┬──────────┘
                                                           │
                                                           ▼
                                                 ┌────────────────────┐
                              RECHAZADO ◀────────│  auditor_calidad   │
                        (corrections → animador)  │  judge, scores 1-10│
                                                  └─────────┬──────────┘
                                                            │ APROBADO
                                                            ▼
                                                    deliverable MP4
```

Worker-level flow (state machine driven by the Python scripts):

```
guionado ──02_arte.py──▶ ilustrado ──03_audio.py──▶ locutado
         ──04_montaje.py──▶ renderizado ──05_auditoria.py──▶ auditado
```

`orquestador.py` runs `02 → 03 → 04 → 05` in sequence.

---

## Rendering: Remotion 2.5D

The visual layer is a [Remotion](https://www.remotion.dev/) project in TypeScript/React (`remotion_studio/`).

- **Format:** 1080x1920 vertical, 30 fps, H.264 video with AAC audio.
- **2.5D look:** layered SVG artwork with parallax depth, so flat illustrations get camera movement.
- **Camera direction:** the camera moves smoothly toward the object or action the narration mentions in each sentence, alternating wide shots and close-ups and slowly pushing in during dramatic pauses. Fully static shots are not allowed.
- **Sync:** scene timing is driven by the word-level timestamps produced by the narration step, so visuals land on the spoken words.
- **Subtitles:** burned in as ASS subtitles by the montage step.
- **Compositions:** each episode can supply its own `props_*.json` and composition; episodes do not share visual assets.
- **Creative isolation:** every new episode creates its own sets, characters, color palette and music from scratch.

Before a full render, the animator exports three key frames (start, climax, end) with `npx remotion still` and inspects them for clipped text and overlapping layers. The full MP4 is rendered only after that check passes.

---

## Narration: TTS, word timestamps and disk cache

Two voice paths exist, depending on the episode:

- **ElevenLabs (scripted episodes):** the `guionista` agent generates the narration through the ElevenLabs API. Each take is cached on disk under `proyectos/{id}/audio/tomas/`, keyed by a hash of the text, model, voice and voice settings. The API is only called when a take is missing, which keeps repeated revisions free of extra API spend.
- **Local TTS (`03_audio.py`):** Kokoro TTS produces `escena_{NN}.mp3`, and [faster-whisper](https://github.com/SYSTRAN/faster-whisper) (`small`, CPU) produces per-word timestamps in `escena_{NN}_words.json`. A `manifiesto_audio.json` indexes the scenes. Word timestamps are what drive the caption timing and the animation sync.

Numbers in the script are written out in words so the TTS reads them correctly.

---

## Audio mixing with FFmpeg

- **Ducking (animator spec):** the animator is instructed to mix background music under the narration with FFmpeg's `sidechaincompress`, so the music drops when the narrator speaks and rises during dramatic pauses.
- **Mix chain in `04_montaje.py`:** the narration is resampled to 48 kHz stereo, the optional music bed is set to a fixed low level (`volume=0.10`) and combined with `amix`, then passed through a limiter (`alimiter`) to prevent clipping. Full sidechain ducking is applied in the episode-level mix, not by this script.
- **Loudness target:** the quality judge checks for an integrated loudness of **-16 LUFS** (±1) and a true peak at or below -1 dBTP, plus no abrupt start or ending.

---

## Resource limits (16 GB RAM)

The studio is designed to run on a 16 GB RAM machine:

- Remotion is always run with `--concurrency=2 --gl=angle` to cap memory and GPU pressure.
- Heavy local models (PyTorch, Whisper large variants) are not loaded. Speech timing uses the `small` faster-whisper model on CPU.
- Stages that use the GPU for voice cloning release VRAM before the next stage starts.
- Models are kept in `modelos_tts/` and in the Hugging Face cache, not in the repository.

---

## Quality gate

No MP4 is delivered without a `APROBADO` verdict from `auditor_calidad`, issued on that exact file:

- Every axis must score **8/10 or higher**.
- At most **two correction rounds** per video. Corrections go back to the animator; narration is not regenerated.
- If the verdict is still `RECHAZADO` after two rounds, the video is not delivered as finished and the decision goes to the human.
- If the judge cannot run, the video is marked undelivered. Nothing is self-approved.

`05_auditoria.py` (ffprobe checks and an optional Gemini review) is a technical check only; it does not replace the judge.

---

## Repository layout

```
.claude/agents/          sub-agent definitions (role, model, tools, rules)
proyectos/               per-episode folders (assets/, audio/, render/ are local)
proyectos/banco_voces.json   voice profiles
remotion_studio/         Remotion project (TypeScript/React)
02_arte.py               artwork stage (ComfyUI -> Hugging Face -> Pollinations fallback)
03_audio.py              TTS + word timestamps
04_montaje.py            montage: 1080x1920, 30 fps, H.264/AAC, ASS subtitles
05_auditoria.py          technical audit (ffprobe, optional Gemini review)
orquestador.py           runs 02 -> 03 -> 04 -> 05
comun.py                 shared helpers: .env loading, ffmpeg/ffprobe, common stage loop
cliente_debian.py        HTTP client for the optional project-state backend
preparar_props.py        copies a project into remotion_studio/public and writes props
```

Excluded from version control: secrets, `node_modules/`, Obsidian settings, rendered video, audio takes and model weights (see `.gitignore`).

---

## Setup

### Requirements

- Python 3.13 with `httpx`, `kokoro-onnx`, `faster-whisper` and `soundfile`
- Node.js (for `remotion_studio/`)
- `ffmpeg` and `ffprobe` built with libass, available on `PATH`
- Optional: ComfyUI on `127.0.0.1:8188`, a Hugging Face token, and an ElevenLabs API key

### Configuration

```bash
cp .env.example .env          # then add your own key; never commit .env
```

### Run one stage or a whole episode

```bash
python orquestador.py         # 02 -> 03 -> 04 -> 05 for pending projects
python 03_audio.py --id 3     # process a single project (does not change its state)
```

### Render with Remotion

```bash
cd remotion_studio
npm install
npx remotion render VideoExplainer ../proyectos/3/render/video_remotion.mp4 --props=props_proyecto_3.json --concurrency=2 --gl=angle
```

---

## Security and secrets

- `.env`, `*.key`, `client_secrets.json`, `token.json` and any local configuration are git-ignored. Only `.env.example` (placeholder values) is tracked.
- Audio, video and model weights are not committed; only text, code and configuration are.
- API keys are read from environment variables at runtime and are never printed by the scripts.

---

## License

No license has been chosen yet. All rights reserved by the author until one is added.
