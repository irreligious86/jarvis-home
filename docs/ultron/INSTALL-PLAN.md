# Install plan for the Voron PC

The day you sit at the PC, go through these steps in order. Each step has a **pass** check;
don't move on until it passes. Nothing here is personal: paths are examples, adjust them.

Assumptions: Linux (Zorin OS 18, Ubuntu-based) is installed on the 1 TB NVMe; a 2 TB NVMe
for models and data may or may not be installed yet. The plan works both ways.

Status, 26 December 2026: storage (step 2, with the 2 TB SSD) and Ollama with its models (step 3)
are in place, with other models than the examples below; see [DECISIONS.md](../DECISIONS.md).

Steps: [0 Safety net](#0-safety-net) · [1 Checks](#1-checks) · [2 Storage](#2-storage-for-models-and-data) ·
[3 Ollama](#3-ollama-and-models) · [4 Jarvis M0](#4-jarvis-m0-the-voice-loop) · [5 Ultron U0](#5-ultron-u0-on-top) ·
[6 OpenUltron](#6-optional-try-openultron) · [7 Claude Code skills and local tools](#7-claude-code-skills-and-local-tools) ·
[Rollback](#rollback)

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

## 7. Claude Code skills and local tools

The same day, Claude Code goes on the PC with a set of skills. Sources were checked in
December 2026; install only from the repos listed here.

> **Security.** A skill is instructions plus scripts that Claude Code runs on your machine.
> Install only from the verified source below (copies and forks with the same name exist),
> and read each skill's `SKILL.md` (and any `setup` script) before enabling it. If a skill
> adds hooks to `~/.claude/settings.json`, read those too.

### 7.1 Base tools (system packages)
| Tool | For | Install | Check |
|------|-----|---------|-------|
| Python 3 + venv + pipx | scripts, skills that use Python | `sudo apt install python3 python3-venv python3-pip pipx && pipx ensurepath` | `python3 --version; pipx --version` |
| Node.js 22+ | `npx` skills, HyperFrames needs 22.19+ | install nvm from https://github.com/nvm-sh/nvm (read its install script), then `nvm install 22` | `node --version` prints v22.19 or later |
| ffmpeg | audio and video for Whisper, Remotion, HyperFrames | `sudo apt install ffmpeg` | `ffmpeg -version` |
| Playwright + Chromium | browser checks for design skills | `npx playwright install --with-deps chromium` | `npx playwright --version` |
| Bun | needed by gstack's setup | `curl -fsSL https://bun.sh/install \| bash` (read the script first) | `bun --version` prints 1.3.3 or later |
| Ollama | local models | already covered in [step 3](#3-ollama-and-models) | `ollama ps` |

### 7.2 Claude Code
- **Source:** https://code.claude.com/docs/en/setup (Anthropic).
- **Install:** `curl -fsSL https://claude.ai/install.sh | bash` (native installer, lands in
  `~/.local/bin/claude`, auto-updates). Alternative: Anthropic's signed apt repository, described on
  the same page.
- **Check:** `claude --version` prints a version; `claude doctor` reports no errors; run `claude`
  once to log in with your Claude account.
- **Undo:** `rm -f ~/.local/bin/claude && rm -rf ~/.local/share/claude` (settings in `~/.claude` stay).

### 7.3 Skills and plugins
Commands starting with `/plugin` run inside Claude Code. `npx skills add …` is the open
`skills` CLI; with `-g` it installs for your user (into `~/.claude/skills`) instead of one project.

| Item | Source repo | For | Install | Lands in | Check |
|------|-------------|-----|---------|----------|-------|
| Superpowers | https://github.com/obra/superpowers | plan first, then code: brainstorm, plans, TDD, debugging, review | `/plugin marketplace add obra/superpowers-marketplace` then `/plugin install superpowers@superpowers-marketplace` | plugin (Claude Code marketplace) | `/plugin list` shows it; ask "do you have superpowers?" |
| gstack | https://github.com/garrytan/gstack | review, QA, a guard against destructive commands, PR creation | `git clone --single-branch --depth 1 https://github.com/garrytan/gstack.git ~/.claude/skills/gstack && cd ~/.claude/skills/gstack && ./setup` | `~/.claude/skills/gstack`, plus 3 hooks in `~/.claude/settings.json` | `~/.claude/skills/gstack/bin/gstack-doctor` |
| graphify | https://github.com/Graphify-Labs/graphify (PyPI `graphifyy`, double y) | turns a codebase and its docs into a queryable knowledge graph | `pipx install graphifyy && graphify install` | user skill (add `--project` for one repo) | `/graphify .` creates `graphify-out/graph.html` |
| caveman | https://github.com/JuliusBrussee/caveman | shorter answers and tool output, fewer tokens | `claude plugin marketplace add JuliusBrussee/caveman && claude plugin install caveman@caveman` | plugin | `/plugin list` shows it; answers get terse |
| humanizer | https://github.com/blader/humanizer | rewrites AI-sounding English text so it reads naturally | `/plugin marketplace add blader/humanizer` then `/plugin install humanizer@humanizer` (needs Claude Code 2.1.142+) | plugin | `/humanizer` on a sample paragraph returns a rewrite |
| ui-ux-pro-max | https://github.com/nextlevelbuilder/ui-ux-pro-max-skill | UI/UX knowledge: styles, palettes, typography per stack | `/plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill` then `/plugin install ui-ux-pro-max@ui-ux-pro-max-skill` | plugin (CLI route: `uipro init --ai claude --global` → `~/.claude/skills`) | with the CLI route: `python3 ~/.claude/skills/ui-ux-pro-max/scripts/search.py "glassmorphism" --domain style` returns results |
| impeccable | https://github.com/pbakaus/impeccable | frontend design rules, `/impeccable` commands, anti-pattern checks | `/plugin marketplace add pbakaus/impeccable` (or `npx impeccable skills install` in a project) | plugin, or `.claude/skills` of the project | `/impeccable` lists its commands; `npx impeccable detect src/` runs a check |
| taste-skill | https://github.com/Leonxlnx/taste-skill **(see note)** | design and build pages, then check them in a browser | `/plugin marketplace add Leonxlnx/taste-skill` then `/plugin install taste-skill@taste-skill` | plugin, skills under `taste-skill:` | skills with the `taste-skill:` prefix appear |
| emil-design-eng | https://github.com/emilkowalski/skills | design engineering, mostly animation; part of a set of 19 skills | `npx skills@latest add emilkowalski/skills -g` | `~/.claude/skills` | `/emil-design-eng` loads |
| Remotion skills | https://github.com/remotion-dev/skills | write videos in React with Remotion | in a Remotion project: `npx remotion skills add`; otherwise `npx skills add remotion-dev/skills` | project `.claude/skills` (or user with `-g`) | `/remotion-best-practices` loads |
| HyperFrames | https://github.com/heygen-com/hyperframes | turn HTML/CSS/JS animations into MP4 | `npx skills add heygen-com/hyperframes` (pick "Core Skills") | `~/.claude/skills` with `-g` | `npx hyperframes init my-video && cd my-video && npx hyperframes render` writes an MP4 |

**Superpowers on claude.ai and on the PC.** The plugin added to your claude.ai account and
Claude Code on the PC are installed separately **(verify)**: if `/plugin list` on the PC
already shows Superpowers, skip its install.

**taste-skill note.** Two repos use this name: `Leonxlnx/taste-skill` (MIT, ships a Claude
Code plugin) and `senlindesign/taste-skill`. The plan uses the first one; tell me if you
meant the other.

**Remotion license.** Remotion has its own license, not plain open source: personal use is
free, some companies need a paid license **(not verified here; read remotion.dev/license
before using it for paid work)**.

### 7.4 Whisper (local speech to text)
- Jarvis already gets faster-whisper on the GPU in [step 4](#4-jarvis-m0-the-voice-loop);
  that is the one to use.
- Optional command-line tool, for transcribing files: whisper.cpp,
  https://github.com/ggml-org/whisper.cpp, built with CUDA:
  `git clone https://github.com/ggml-org/whisper.cpp && cd whisper.cpp && cmake -B build -DGGML_CUDA=1 && cmake --build build -j`
  **(verify the build flags in its README)**.
- **Check:** download a model with its `models/download-ggml-model.sh base`, then
  `./build/bin/whisper-cli -m models/ggml-base.bin -f samples/jfk.wav` prints the transcript.

### 7.5 Pass for the whole step
`claude doctor` is clean, `/plugin list` shows the plugins above, `ls ~/.claude/skills`
shows the user skills, and every row's check above passes. Undo a plugin with
`/plugin uninstall <name>`, a user skill by deleting its folder in `~/.claude/skills`
(for gstack also remove its hooks from `~/.claude/settings.json`).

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
