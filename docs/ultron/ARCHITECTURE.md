# Ultron architecture

Ultron is a separate process (`ultron`) next to Jarvis's orchestrator (`core`, see
[../ARCHITECTURE.md](../ARCHITECTURE.md)). It never talks to models, devices or files
directly: everything goes through Jarvis, so Jarvis's rules apply to it too.

```
 goals ──► [ goal inbox ] ──► [ planner ] ──► plan (steps, budget, risk per step)
 you, timers,                      │
 events                            ▼
                         [ executor loop ]  ◄── checkpoint after every step
                          │    │    │    │
                 researcher  operator  coder  critic        (roles = prompts on one model)
                          │    │    │    │
                          ▼    ▼    ▼    ▼
                  [ policy gate ]  risk level → allow / ask you / refuse
                          │
                          ▼
              Jarvis core: tool registry · GPU scheduler · RAG · UI · devices
                          │
                          ▼
                  report + audit log ──► Jarvis UI, phone, glasses
```

## Parts

### Goal inbox
A queue of goals with who asked and when. Sources:
- **You:** "Ultron, overnight: summarise the new PDFs in my books folder."
- **Timers:** n8n or systemd timers ("every morning, list what changed in my repos").
- **Events:** a new file in a watched folder, the PC going idle.

A goal has a budget: maximum steps, maximum wall time, and the highest risk level it may use.

### Planner
Turns a goal into a numbered plan (Plan-and-Execute): each step names a role, a tool and
its risk level. A plan beyond the goal's budget or risk level is rejected before it runs.
Re-plans after a failed step, at most twice.

Why a planner and not one free-running loop: small local models lose track after 3–4 tool
calls in a plain ReAct loop ([FRAMEWORKS.md](FRAMEWORKS.md#sources), source 1), so short
explicit steps work better on 7–14B models.

### Agent roles
All roles run on the same loaded model with different system prompts and different tool
lists. A role sees only the tools it needs.

| Role | Does | Tools (risk level) |
|------|------|--------------------|
| Planner | Writes and revises the plan | none |
| Researcher | Reads and searches | RAG search, file read, web fetch if allowed (R0) |
| Operator | Acts through Jarvis | notes, timers, notifications (R1); device actions (R2) |
| Coder | Writes scripts in a sandbox | sandbox run (R1), never the host shell |
| Critic | Checks each result against the step's goal | none; can send a step back once |

### Memory
- **Working memory:** the plan and step results, checkpointed after every step so a run
  survives a restart or a kill and can be resumed or discarded.
- **Episodic memory:** an append-only SQLite log of goals, plans, tool calls, results and
  approvals. This is also the audit log.
- **Semantic memory:** Jarvis's RAG store (own books and notes). Ultron reads it; writing
  new notes into it is an R1 action.

### Tool and device access
Ultron calls Jarvis's tool registry (one interface, MCP-style tool descriptions with JSON
schemas). Every tool has a fixed risk level:

| Level | Meaning | Examples | Default |
|-------|---------|----------|---------|
| R0 | Read only | search documents, read a file, check GPU status | allowed |
| R1 | Changes something local and undoable | write a note, set a timer, run code in the sandbox | ask you |
| R2 | Visible outside the PC or hard to undo | send a message, show on the glasses, camera snapshot, delete | ask you every time |
| R3 | Money, accounts, physical hardware, other people's systems | buy, log in, flash firmware, arm anything | refused |

### Approval gates
When a step needs R1 or R2, the run pauses at a checkpoint and Jarvis shows the request:
what, why, the exact tool call. You approve or reject by voice, on the monitor or on the
phone. No answer means the step stays paused; nothing times out into a yes.

### Kill switch
Several independent ways to stop it, from soft to hard:
1. **Voice:** "Ultron, stop" handled by Jarvis's wake word path, not by the model.
2. **UI:** a stop button on every Jarvis screen.
3. **Watchdog:** budgets (steps, time, tokens) enforced outside the model; exceeding one stops the run.
4. **Service:** `systemctl stop ultron`, and a lock file that blocks restart until removed.

Stopping always keeps the checkpoint and the log, so you can see what it was doing.

### GPU sharing
Ultron asks Jarvis's GPU scheduler for a slot. In the fast profile it gets one parallel
slot on the already-loaded model; in the heavy profile (you away) it may load a bigger
planner. When the wake word fires, Ultron's current step finishes or pauses and the GPU
goes back to Jarvis.

### Privacy
Everything stays on the PC. No cloud model is called. Internet access, if you allow it, is
an allowlist of sites for the researcher role only, and every fetch is logged.

## What is not decided here
- The concrete framework (see [FRAMEWORKS.md](FRAMEWORKS.md)).
- Exact tool list: it follows Jarvis's M1 tools.
