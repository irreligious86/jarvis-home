# jarvis-home

A local home AI ecosystem: a Jarvis-style voice assistant that runs on one Linux PC,
talks through a Bluetooth headset, sees through a camera and shows itself on
VITURE Pro XR glasses (directly or through the VITURE Android neckband).

Project page: https://irreligious86.github.io/jarvis-home/

**Status: planning.** The PC, its disks and the local models are ready, and a first draft of the
voice loop (M0) is installed there; its live microphone test is still to come. No code in this
repo yet. It holds the plan; code lands milestone by
milestone (see [ROADMAP.md](ROADMAP.md)).

## Principles

- **Local first.** Speech, language, vision and search over personal documents run on
  the home PC. No cloud API is called unless a feature is explicitly switched on.
- **Visible.** The assistant shows what it is doing on the monitor (and in the glasses):
  live transcript, model output as it streams, which model is loaded, GPU memory.
- **Two speeds.** A fast interactive mode for conversation, and a heavy background mode
  for long jobs (bigger models, image generation, document indexing) while nobody waits.
- **One GPU, one owner at a time.** 16 GB of VRAM is the main budget; a scheduler decides
  which models are resident.
- **Small steps.** Every milestone ends with something you can run and check.

## Documents

| File | What it covers |
|------|----------------|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Components, data flow, model choices, VRAM/latency budget, privacy, open decisions |
| [docs/HARDWARE.md](docs/HARDWARE.md) | The PC, glasses, neckband, headset, camera, and how they connect |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Decisions taken and work finished, by date, with measured numbers |
| [ROADMAP.md](ROADMAP.md) | Milestones M0–M5 with success criteria |
| [docs/ultron/](docs/ultron/README.md) | Ultron: an autonomous multi-agent layer on top of Jarvis (design, frameworks, install plan) |
| [CLAUDE.md](CLAUDE.md) | Rules for AI coding assistants working in this repo |

## Prior work

An earlier prototype, *viture-world* (a three.js world served from the PC to the glasses,
a head-tracking IMU bridge, and a ComfyUI/FLUX asset pipeline), lives outside this repo.
Its ideas feed the gallery mode (M5); its code is not copied here wholesale.

## Public repo note

This repository is public. It contains hardware specs and design notes only. Local
settings (network addresses, device IDs, paths to personal documents) go in a local
config file that is never committed.

## Third-party code

- [three.js](https://threejs.org) r170, MIT License, vendored in `vendor/three/`
  (identical to `build/three.module.min.js` from the npm package `three@0.170.0`).
  Used only by the animated roadmap on the project page.
