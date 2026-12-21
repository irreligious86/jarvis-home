# Ultron roadmap

Ultron starts after Jarvis has its tool registry and live UI (Jarvis **M1**, see
[../../ROADMAP.md](../../ROADMAP.md)), because it uses both. Each phase ends with a check.

## U0 — Night shift, read only
- [ ] `ultron` service with a goal inbox (a text file or a UI field is enough)
- [ ] Planner + researcher on the model Jarvis already has loaded
- [ ] R0 tools only: document search, file read
- [ ] Writes a report (Markdown) and an audit log (SQLite)
- [ ] Measure VRAM and time per step

**Done when:** 3 goals ("summarise these 5 notes", "list open TODOs in this folder", "what do
my books say about X") produce reports with citations, and the log shows no writes.

## U1 — Brakes
- [ ] Risk levels R0–R3 on every tool; R3 refused
- [ ] Approval gate: R1/R2 steps pause at a checkpoint until you answer in the UI or by voice
- [ ] Kill switch: voice stop word, UI button, watchdog budgets, service lock file
- [ ] Resume or discard a stopped run from its checkpoint

**Done when:** a goal that needs a note written stops and asks; "Ultron, stop" halts a run
within 2 s; budgets stop a run that loops.

## U2 — Several roles
- [ ] Critic role checks every step; operator role uses R1 tools
- [ ] Two parallel slots on one model
- [ ] GPU scheduler: Ultron yields when the wake word fires

**Done when:** one goal runs planner → researcher → critic → operator with one approval,
and Jarvis answers a voice question in the middle without a noticeable delay.

## U3 — Proactive
- [ ] Triggers: timers (n8n or systemd) and a watched folder
- [ ] Morning report in the Jarvis UI and on the phone

**Done when:** a new document in the watched folder gets summarised by itself, and the
summary waits for you in the morning.

## U4 — Heavy mode
- [ ] When you are away: 14B planner/critic, optional 4B researcher
- [ ] Hand back the GPU and restore Jarvis's fast profile on return

**Done when:** an overnight goal with ~10 steps finishes inside its budget and the fast
profile is back before the first morning question.

## U5 — Devices, carefully
- [ ] R2 actions through Jarvis: notification on the glasses, camera snapshot, message to you
- [ ] Every R2 action asks every time; R3 stays refused

**Done when:** Ultron can show its report on the glasses and take a snapshot only after
you approve each one.
