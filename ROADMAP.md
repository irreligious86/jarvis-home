# Roadmap

Each milestone is small and ends with a check you can run. Don't start the next one
until the current check passes.

## M0 — Voice loop on the PC

Talk to the PC through the headset and get a spoken answer. Text only, no tools.

- [ ] Ollama running with one 7–8B model; `ollama run` answers in the chosen language
- [ ] faster-whisper transcribes a recorded phrase from the headset mic on the GPU
- [ ] Piper speaks a sentence through the headset
- [ ] One script: push-to-talk → STT → LLM (streaming) → TTS
- [ ] Measure and write down: VRAM per model, speech-end → first-audio latency

**Done when:** 5 questions in a row get spoken answers, each starting within ~2 s
(write down the measured numbers in `docs/ARCHITECTURE.md`).

## M1 — Live UI and tools

- [ ] Web page (FastAPI + WebSocket): live transcript, streaming answer, loaded models, VRAM
- [ ] Wake word (or keep push-to-talk, per decision)
- [ ] 3 read-only tools: time/date, timer, PC status (GPU/CPU/disk)
- [ ] Confirmation flow for one tool that changes something (e.g. a note file)

**Done when:** the page shows every step of a request as it happens, and a timer set by
voice rings on time.

## M2 — Camera ("look")

- [ ] Camera frame grab via OpenCV, with an on-screen "camera on" indicator
- [ ] VLM loaded on demand; "what do you see?" answers about the current frame
- [ ] VRAM stays inside 16 GB with STT + LLM + VLM (or the scheduler swaps cleanly)

**Done when:** holding up 3 different objects gets 3 correct descriptions, and the fast
loop still works right after.

## M3 — Glasses and neckband

- [ ] Desk mode: UI full screen on the glasses as a PC monitor
- [ ] Walk-around mode: neckband browser opens the UI over the LAN
- [ ] Audio path decided and working in walk-around mode
- [ ] LAN listener is opt-in and limited to the home network

**Done when:** a full voice question and answer works with the glasses on the neckband,
away from the desk.

## M4 — Own documents (RAG)

- [ ] Index a folder of books/notes (PDF, Markdown) into the vector store
- [ ] Answers cite file and page
- [ ] Indexing runs as a background job with progress in the UI

**Done when:** 10 questions whose answers are in the documents get correct answers with
correct citations, and a question not covered gets "not in your documents".

## M5 — Gallery mode and heavy background jobs

- [ ] GPU scheduler: exclusive heavy jobs, fast profile restored afterwards
- [ ] Background queue: image generation (ComfyUI + FLUX.1-schnell), long summaries
- [ ] Gallery: a 3D space in the glasses showing generated images and notes
  (ideas from the viture-world prototype: three.js, IMU head tracking)

**Done when:** a job queued by voice finishes while you are away, and its result shows up
in the gallery.

## Later (not planned yet)

- Custom "Jarvis" wake word model
- First-person camera
- Local model assisting with Fusion 360 designs
- Claude-as-supervisor control API
