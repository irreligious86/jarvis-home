# Hardware

Items marked **(verify)** come from memory or general knowledge and were not checked on
the device. Fill in the real values as each milestone touches the device.

## Home PC ("Voron PC") — the brain

| Part | Value | Why it matters |
|------|-------|----------------|
| GPU | NVIDIA GeForce RTX 5060 Ti, 16 GB GDDR7 | All neural models. 16 GB is the main constraint. Blackwell (sm_120): needs a recent driver and CUDA 12.8+ builds of PyTorch / CTranslate2 / llama.cpp **(verify)** |
| CPU | AMD Ryzen 9 9900X (12 cores / 24 threads) | Wake word, VAD, TTS (Piper) and the orchestrator run here, keeping the GPU free |
| RAM | 32 GB DDR5-6000 | Enough for partial CPU offload of a bigger LLM, but slow. 64 GB would help heavy mode |
| Storage | Samsung 990 PRO 1 TB (operating systems) and Samsung 990 PRO 2 TB (models and data), see [below](#storage-layout) | Models take about 200 GB so far (Ollama 99 GB, ComfyUI 98 GB) |
| OS | Dual boot: Windows 11 and Zorin OS 18 (Ubuntu-based); a second Linux is planned | Jarvis targets the Linux side |
| Mic | none built in | Audio input comes from the headset (or a USB mic, see below) |
| Network | onboard Wi-Fi + Ethernet | Neckband talks to the PC over the home LAN |
| Power | mains, with a home battery system as backup | Long background jobs; PC must not sleep while it serves |

### Storage layout

As of 26 December 2026, sizes in GiB.

| Disk | Part | Size | For |
|------|------|------|-----|
| 1 TB | Windows | 580 | Windows and programs |
| 1 TB | free | 251 | kept for the second Linux, distribution not chosen |
| 1 TB | Zorin OS | 91 | Linux system, without the home folder |
| 2 TB | Windows data (NTFS) | 621 | games and files |
| 2 TB | models (ext4), `/mnt/ai` | 621 | Ollama, ComfyUI, speech models, Jarvis |
| 2 TB | Linux home (ext4) | 200 | `/home` |
| 2 TB | shared (NTFS) | 300 | files that both systems read and write |
| 2 TB | free | 121 | reserve |

The small boot and swap partitions are left out.

## VITURE Pro XR glasses — the display

- No compute of their own: a display (plus speakers) on a USB-C cable.
- Plug into: the PC, the neckband, or a phone.
- Seen by the PC as a USB-C DisplayPort Alt Mode monitor, 1920×1080 per eye; a 3D
  side-by-side mode (3840×1080) exists **(verify on this PC)**.
- Built-in IMU (head tracking) readable over USB; the viture-world prototype has a
  bridge for it.
- Built-in speakers; microphone presence and quality **(verify)**.

## VITURE Android neckband — the mobile client

- Android device worn around the neck; the glasses plug into it.
- Role in this project: a thin client. It shows the assistant UI (browser or app) and
  can carry audio, while all models run on the PC over Wi-Fi.
- Has a camera, but per VITURE support pages it only detects hand gestures and cannot
  be switched on manually, so Jarvis needs its own camera.
- Android version, mic, and whether a browser runs full screen on the glasses **(verify)**. adb access steps exist in the viture-world prototype notes.

## Bluetooth headset with mic — ears and mouth

- Known Linux limitation: when the headset mic is active, Bluetooth classic switches
  from A2DP (good stereo) to HFP (mono, 8 or 16 kHz). Speech recognition works on
  16 kHz, but music/TTS sounds worse during calls. Options:
  1. accept HFP with mSBC (16 kHz wideband) — fine for speech; check PipeWire shows
     the mSBC codec **(verify)**;
  2. a USB mic or USB webcam mic for input, headset stays in A2DP for output;
  3. an LE Audio headset (if both ends support it).
- Model, codecs and battery life **(fill in)**.

## Camera — the eyes (to choose)

Not bought yet. Candidates, simplest first:

| Option | Pros | Cons |
|--------|------|------|
| USB UVC webcam on the PC (1080p) | Works with V4L2/OpenCV out of the box, often has a mic | Fixed place: sees the room, not what you see |
| Phone as IP camera (RTSP/WebRTC app) | Already owned, mobile | Extra app, Wi-Fi latency, battery |
| Neckband camera | — | Not usable: per VITURE support pages it only detects hand gestures and cannot be switched on manually |
| Head-mounted USB camera | First-person view | Cabling, mounting |

Recommendation for M2: a USB webcam on the PC. It is the shortest path to "the assistant
can see"; a first-person camera can come later through the same interface.

## How things connect

```
                 Home LAN (Wi-Fi / Ethernet)
   ┌─────────────────────────────┐            ┌───────────────────────┐
   │ Voron PC (Linux, RTX 5060 Ti)│◄──────────►│ VITURE neckband       │
   │  models, orchestrator, UI    │  HTTP/WS   │  browser / thin app   │
   │                              │            │   └─USB-C─ glasses    │
   │  USB-C (DP Alt) ── glasses   │            └───────────────────────┘
   │  Bluetooth ─────── headset   │
   │  USB ───────────── camera    │
   └─────────────────────────────┘
```

Two display modes, same UI:
- **Desk mode:** glasses on the PC as an extra monitor. Lowest latency.
- **Walk-around mode:** glasses on the neckband; the neckband opens the PC's UI over the LAN.
