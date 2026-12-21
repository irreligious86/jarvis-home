# Install plan for the Voron PC

The day you sit at the PC, go through these steps in order. Each step has a **pass** check;
don't move on until it passes. Nothing here is personal: paths are examples, adjust them.

Assumptions: Linux (Zorin OS 18, Ubuntu-based) is installed on the 1 TB NVMe; a 2 TB NVMe
for models and data may or may not be installed yet. The plan works both ways.

## 0. Safety net
- [ ] Make a system snapshot with Timeshift (install it from the package manager if missing).
- [ ] Write down the current NVIDIA driver version: `nvidia-smi | head -5`.

**Pass:** a Timeshift snapshot exists with today's date.

## 1. Checks
```bash
lsb_release -a            # Zorin OS 18 / Ubuntu base
nvidia-smi                # RTX 5060 Ti, 16 GB, driver loaded
free -h                   # ~32 GB RAM
lsblk -o NAME,SIZE,MODEL,MOUNTPOINT
df -h /                   # free space on the system disk
python3 --version; git --version
wpctl status              # PipeWire sees the Bluetooth headset (sink and source)
```
- The RTX 50 series needs a recent driver with NVIDIA's open kernel modules **(verify the
  minimum version on nvidia.com)**. If `nvidia-smi` fails, fix the driver first, through
  Zorin's driver manager rather than a manual installer.

**Pass:** `nvidia-smi` shows the card with 16 GB, and the headset's mic appears as a source.

## 2. Storage for models and data

### With the 2 TB SSD
1. Find the new disk by **size and model** in `lsblk`. Formatting the wrong disk erases it,
   so check twice; this step is yours to run.
2. Create one GPT partition and an ext4 file system labelled `ai` (GNOME Disks is fine).
3. Mount it at `/mnt/ai` through `/etc/fstab` by UUID with the `nofail` option, so the PC
   still boots if the disk is missing.
4. `sudo mkdir -p /mnt/ai/{ollama,hf,data,jarvis}` and give your user ownership of `hf`,
   `data` and `jarvis`.

### Without it (for now)
Use `~/ai/{ollama,hf,data,jarvis}` on the 1 TB disk. Keep at least 150 GB free. When the
2 TB disk arrives: stop Ollama, `rsync -a ~/ai/ /mnt/ai/`, switch the paths in steps 3 and
4, start Ollama, delete the old copies only after the pass check of step 3 runs again.

Below, `$AI` means `/mnt/ai` or `~/ai`.

**Pass:** `df -h $AI` shows the expected free space, and the path survives a reboot.

## 3. Ollama and models
1. Install from ollama.com (read the install script before running it).
2. Point the model store at the big disk: `sudo systemctl edit ollama` and add
   `Environment="OLLAMA_MODELS=$AI/ollama"` (the real path, not the variable), then
   give the `ollama` service user ownership of that folder and restart the service.
3. Pull the first models (check the exact tags on ollama.com/library first):
   - a 7–8B instruct model with tool calling, for example the Qwen3 8B tag;
   - `bge-m3` for embeddings.
4. Test:
   ```bash
   ollama run <8b-tag> "Ответь одним предложением: сколько будет 2+2?"
   ollama ps          # PROCESSOR column should say 100% GPU
   nvidia-smi         # VRAM in use while the model is loaded
   ```

**Pass:** an answer in the chosen language within a few seconds, `ollama ps` shows 100 %
GPU, and the model files are on `$AI/ollama`. Write the VRAM number into
[FRAMEWORKS.md](FRAMEWORKS.md).

## 4. Jarvis M0: the voice loop
Following [../../ROADMAP.md](../../ROADMAP.md) M0. In `$AI/jarvis`:
1. `python3 -m venv .venv && . .venv/bin/activate`
2. Install faster-whisper and Piper (CUDA build of faster-whisper for the RTX 50 series
   **(verify which version supports it)**), plus a Russian or Ukrainian Piper voice.
3. Record 5 s from the headset (`arecord -f S16_LE -r 16000 -d 5 test.wav`), transcribe it
   with faster-whisper on the GPU.
4. Speak a sentence through the headset with Piper.
5. Then we write the M0 script together: push-to-talk → STT → LLM (streaming) → TTS.

**Pass:** the transcript matches what you said; Piper is heard in the headset; M0's own
check (5 answers, each starting within ~2 s) passes.

## 5. Ultron U0 on top
Only after Jarvis M1 (tools and live UI) exists, see [ROADMAP.md](ROADMAP.md).
1. A separate venv in `$AI/ultron`, with LangGraph and the Ollama client.
2. The goal inbox as a text file, read-only tools (document search, file read).
3. Run 3 test goals; reports go to `$AI/data/ultron/reports`, the audit log to SQLite.

**Pass:** U0's check: 3 reports with citations, and the log shows no writes.

## 6. Optional: try OpenUltron
To see a ready-made voice front end ([EXISTING-PROJECTS.md](EXISTING-PROJECTS.md)):
- Run only its server/HUD on Linux, in its own folder and venv (or a container).
- Set Ollama as its main model, not the cloud default.
- Don't connect mail, calendar or Telegram for the trial.

**Pass:** it answers a voice question through the local model with the network unplugged.

## Rollback
| What | How to undo |
|------|-------------|
| Anything at all | Restore the Timeshift snapshot from step 0 |
| Ollama | `sudo systemctl disable --now ollama`, remove the binary and the service file installed by the script, delete `$AI/ollama` |
| A Python venv (Jarvis, Ultron, OpenUltron) | Delete its folder; nothing outside it was installed |
| The 2 TB disk mount | Remove its line from `/etc/fstab`; the system disk is untouched |
| NVIDIA driver | Pick the previous driver in Zorin's driver manager; if the screen stays black, boot the previous kernel from the boot menu or restore the snapshot |

## Order of the day
1. Steps 0–3: snapshot, checks, storage, Ollama. This is the base everything needs.
2. Step 4: Jarvis M0. Stop here if the day runs out; it's a working milestone.
3. Steps 5–6 on a later day, after Jarvis M1.
