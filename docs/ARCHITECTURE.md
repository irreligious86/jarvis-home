# Architecture

This is a proposal, not a decision record. Numbers marked **(est.)** are estimates from
typical published figures, not measured on this PC; M0 measures the real ones.
Open decisions are collected at the end.

## 1. The loop

```
 mic ─► wake word ─► VAD ─► STT ─► LLM + tools ─► TTS ─► speaker
 (headset) (CPU)     (CPU)  (GPU)   (GPU)          (CPU)  (headset / glasses)
                                     │
                     ┌───────────────┼────────────────┐
                     ▼               ▼                ▼
                 camera/vision   RAG search      actions (timers, notes,
                 (GPU, on demand) (own docs)      PC commands, n8n hooks)
                                     │
                         live UI (monitor + glasses): transcript,
                         streaming tokens, loaded models, VRAM
```

Everything is one Python service (**core**) plus model servers it calls on localhost.
The UI is a web page served by core, so the same page works on the PC monitor, the
glasses (as a PC monitor) and the neckband browser.

## 2. Components and proposed choices

| Stage | Proposed | Runs on | Alternatives | Notes |
|-------|----------|---------|--------------|-------|
| Wake word | openWakeWord | CPU | Porcupine (needs a key, not fully local-licensed), push-to-talk | A custom "Jarvis" model can be trained later; start with a stock wake word or a hotkey |
| VAD | Silero VAD | CPU | WebRTC VAD | Decides when you stopped talking |
| STT | faster-whisper, `large-v3-turbo` (int8_float16) | GPU | `small`/`medium` for speed, whisper.cpp | Handles Russian, Ukrainian, English. Needs a CUDA build that supports RTX 50xx **(verify)** |
| LLM (fast) | Ollama, 7–8B instruct, Q4_K_M (e.g. Qwen2.5/Qwen3 7–8B, Llama 3.1 8B) | GPU | llama.cpp server directly | Must support tool calling; Russian/Ukrainian quality differs per model, test 2–3 |
| LLM (heavy) | Ollama, 14B Q4_K_M (fits fully) or 24–32B Q4 with CPU offload (slow) | GPU (+CPU) | — | Background jobs only; unloads the fast stack while running |
| TTS | Piper | CPU | Coqui XTTS-v2 (GPU, voice cloning, heavier), Kokoro | Piper has Russian and Ukrainian voices **(verify current list)**; real-time on CPU |
| Vision | Ollama VLM: Qwen2.5-VL 7B or Gemma 3 (4B/12B) | GPU, on demand | Moondream 2 (tiny, English-only answers) | "What do you see?" = one frame → VLM → answer. Not continuous video |
| Embeddings | bge-m3 (multilingual) via Ollama | GPU or CPU | nomic-embed-text (English-leaning) | For RAG over own books and notes |
| Vector store | LanceDB or sqlite-vec (one file, no server) | disk | Qdrant (server) | Start with the simplest; swap behind one interface if needed |
| Images | ComfyUI + FLUX.1-schnell fp8 | GPU, heavy mode | — | ~12 GB alone (from viture-world notes) — never resident together with the fast stack |
| Orchestrator | Python 3.11+, asyncio, FastAPI + WebSocket | CPU | n8n for scheduled/background flows | Owns the GPU scheduler and the tool registry |

## 3. GPU budget (16 GB)

The desktop itself takes ~0.5–1 GB of VRAM **(est.)**. Two resident profiles:

### Fast profile (conversation)

| Model | VRAM (est.) |
|-------|-------------|
| faster-whisper large-v3-turbo int8 | ~1.5–2.5 GB |
| LLM 8B Q4_K_M + 8k context | ~5.5–6.5 GB |
| Embeddings bge-m3 | ~1–1.5 GB |
| Desktop / display | ~0.5–1 GB |
| **Total** | **~9–11.5 GB**, leaves room to load a 4–7B VLM on demand |

### Heavy profile (background, user away)

| Job | VRAM (est.) | Rule |
|-----|-------------|------|
| LLM 14B Q4_K_M + 8k ctx | ~10–11 GB | fast stack unloaded, STT stays if it fits |
| LLM 24–32B Q4 | > 16 GB | partial CPU offload, a few tokens/s **(est.)**; overnight jobs only |
| FLUX.1-schnell fp8 | ~12 GB | exclusive; everything else unloaded |
| Document indexing (embeddings) | ~1–2 GB | can share with the fast profile |

Scheduler rule: one exclusive job at a time; the fast profile comes back when you speak
(wake word still works on CPU) or when the job finishes. The UI always shows what is
loaded and why.

## 4. Latency budget (target, fast profile)

| Step | Target (est.) |
|------|---------------|
| End of speech detected (VAD) | 300–500 ms |
| STT of a 5 s phrase | 200–500 ms |
| LLM time to first token (8B, warm) | 150–400 ms |
| First sentence to TTS → first audio | 100–300 ms |
| Bluetooth output latency | 100–200 ms |
| **Speech end → first audio** | **~1–2 s** |

Tricks that matter more than model choice: keep models warm (no reload per request),
stream LLM tokens and speak sentence by sentence, keep answers short by default.

## 5. Devices

- **Glasses on the PC (desk mode):** a second monitor. A full-screen browser window with
  the assistant UI or the gallery. Lowest latency, nothing to install on the glasses.
- **Glasses on the neckband (walk-around mode):** the neckband opens
  `http://<pc>:<port>` on the LAN. Audio stays on the Bluetooth headset paired to the PC
  if in range; otherwise the neckband captures mic audio and streams it to core over
  WebSocket/WebRTC (needs a mic on the neckband side **(verify)**).
- **Head tracking:** the glasses' IMU over USB (bridge from viture-world) for gallery
  mode; not needed for the voice loop.
- **Camera:** read with OpenCV/V4L2 on the PC. A phone or neckband camera can join later
  as an RTSP/WebRTC source behind the same "get frame" interface.

## 6. Modes

| Mode | What it does |
|------|--------------|
| Chat | Voice conversation, answers short, tools allowed |
| Look | Grab a camera frame, describe it / answer a question about it |
| Docs | Answer from own books and notes with citations (file + page) |
| Gallery | A 3D space in the glasses showing generated images/notes (viture-world ideas) |
| Background | Queue of heavy jobs: index documents, generate images, long summaries; progress on the monitor |

## 7. Privacy and safety

- All services listen on `127.0.0.1` by default. The LAN listener (for the neckband) is
  opt-in and restricted to the home network.
- No cloud APIs by default. Any future cloud fallback is a separate, visible switch.
- Microphone: wake word or push-to-talk only; no audio is stored unless a debug flag is on.
- Camera: captures only on an explicit request ("look"), shows an on-screen indicator,
  frames are not stored by default.
- Tools that change things (run a command, delete, send) require a spoken or clicked
  confirmation. Read-only tools do not.
- Personal settings (IPs, device IDs, document paths) live in an untracked local config
  file. Nothing personal is committed to this public repo.

## 8. Open decisions

1. **Language.** Which language the assistant listens and answers in by default
   (Russian, Ukrainian, English, or auto-detect). Drives the LLM and TTS voice choice.
2. **Wake word or push-to-talk for M0.** Push-to-talk is simpler and has no false wakes;
   a wake word feels like Jarvis.
3. **Audio input.** Headset mic over Bluetooth HFP (worse audio while talking) or a cheap
   USB mic / webcam mic (headset stays in good-quality mode).
4. **Camera.** USB webcam on the PC first (recommended) or first-person camera.
5. **Neckband role.** Thin browser client only, or a native Android app (needed if the
   browser can't use the mic or run full screen on the glasses).
6. **How Claude fits in.** Purely local, or Claude (remote) supervises/plans while local
   models do the work. Affects whether core exposes a small control API.
7. **RAM upgrade.** 32 → 64 GB makes heavy-mode CPU offload of 24–32B models usable.

## 9. Not verified yet

- RTX 5060 Ti support in the current faster-whisper/CTranslate2 and Ollama builds.
- VITURE Pro behaviour on this Linux PC (DP Alt Mode resolution, 3D SBS mode, speakers).
- Neckband: Android version, mic, camera, browser full-screen on the glasses.
- Piper voice list and quality for Russian/Ukrainian.
- Every VRAM and latency number above (M0 measures them).
