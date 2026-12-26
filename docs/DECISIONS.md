# Decisions and results

What was decided and what is done, newest first. Numbers here are measured on the Voron PC,
with one short question or phrase each; quality was not benchmarked.

## 26 December 2026

**Decided**
- The 1 TB disk holds operating systems only. Models and data live on the 2 TB disk.
- About 250 GiB of the 1 TB disk stays empty for a second Linux **(planned, distribution not chosen)**.
- Jarvis listens and answers in Russian and Ukrainian.
- First jobs for Jarvis: tell the state of the PC, and save voice notes.

**Done**
- Second SSD installed and partitioned; the models and the Linux home folder moved to it.
  Layout: [HARDWARE.md](HARDWARE.md#storage-layout).
- A 300 GiB partition shared by Windows and Zorin OS. Writing from Zorin OS is checked;
  a check from Windows is still to come.
- Zorin OS updated; the NVIDIA driver, Ollama and ComfyUI work after a restart.
- A draft of the M0 voice loop installed on the PC. The whole chain ran on phrases spoken by Piper:
  first sound after 0.8–1.0 s. **Not tested yet:** live microphone, headset, audible sound.

- The local chat for the models was rebuilt and replaces the old one, see below.

**Local chat**

A separate web app on the PC, open to this PC only. It is not part of Jarvis, but uses the same models.

- Models: Qwen3.8 27B by default, then qwen3.5:9b and a faster variant of qwen4:35b-a3b.
- Chats are kept on disk, with search, pins, undo, several versions of an answer and roles.
- Text files and pictures as attachments, dictation, answers read aloud.
- Pictures, picture edits, video with sound, voice and lip sync, most of it straight from the chat.
- Arena: a blind comparison of two models with an own rating. Nest: levels, badges and a task of
  the day; it can be switched off.
- One GPU, one queue: heavy jobs wait for each other. Meanwhile qwen3.5:9b answers on the CPU.

| Job | Measured |
|-----|----------|
| Picture, Z-Image Turbo | 21 s |
| Picture edit, FLUX.2 klein | 14 s |
| 3 s video from a picture, LTX-2.5 | 108 s |
| 3 s video, Wan 2.2 | 319 s, hardly any motion |
| Lip sync, LatentSync | 209 s |
| Dictation, Whisper on the CPU | 4–5 s per phrase |
| qwen3.5:9b on the CPU | about 12 tokens/s |

**Not tested yet:** a live microphone, moving the old chats over from the browser, LTX-2.5 clips longer
than 3 s in this app.

**Local models**

| Model | For | Measured |
|-------|-----|----------|
| faster-whisper large-v3-turbo | speech to text | about 0.3 s per phrase, warm |
| qwen3.5:9b | conversation, can see pictures | 72 tokens/s, all on the GPU |
| Piper, Russian and Ukrainian voices | text to speech | about 0.4 s per phrase |
| Qwen3.8 27B (Q3) | harder questions | 30 tokens/s, all on the GPU |
| qwen4:35b-a3b | large model | 25.5 tokens/s, half on the GPU, half in RAM |
| FLUX.1 schnell | images | 13 s for 1024×1024 |
| FLUX.2 klein 4B | editing images by text | 14 s for 1024×1024 |
| LTX-2.5 | video with sound | 106 s for a 5 s clip, 1280×704; 15.8 of 16.3 GB VRAM |

faster-whisper and qwen3.5:9b together take 9.0 of 16.3 GB of VRAM.

Known limits: the Ukrainian Piper voice skips Latin letters, and the name "Jarvis" was misheard
in Ukrainian.
