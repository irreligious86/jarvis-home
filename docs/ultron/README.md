# Ultron: an autonomous layer on top of Jarvis

**Status: research and design.** No code yet.

Jarvis answers commands: you speak, it acts, it stops. Ultron is a second service on the
same Linux PC that **sets its own tasks**: it takes a goal (from you, a schedule or an event),
plans it, runs several agent roles to carry it out, and reports back. It uses Jarvis's
models, tools and memory instead of having its own.

The name is a joke about what can go wrong, so the design starts from the brakes:
everything runs locally, every action that changes something waits for your approval,
and there is a kill switch that works even when the model misbehaves.

## Documents

| File | What it covers |
|------|----------------|
| [ARCHITECTURE.md](ARCHITECTURE.md) | How Ultron sits on Jarvis: goal inbox, planner, agent roles, memory, tools, approval gates, kill switch |
| [FRAMEWORKS.md](FRAMEWORKS.md) | Local agent frameworks compared, and what the 16 GB GPU can realistically run |
| [ROADMAP.md](ROADMAP.md) | Phases U0–U5, each with a check, starting from today's Jarvis |
| [EXISTING-PROJECTS.md](EXISTING-PROJECTS.md) | Existing "Ultron" projects on GitHub (OpenUltron, Ultron-1.0) and how they fit |
| [INSTALL-PLAN.md](INSTALL-PLAN.md) | Step-by-step install day on the Voron PC: checks, storage, Ollama, Jarvis, then Ultron, with rollback |

## The short version

- **One model, several roles.** On 16 GB of VRAM "multi-agent" means one loaded model
  serving 2–4 role prompts (planner, researcher, critic, operator), not several big models.
  Details and numbers: [FRAMEWORKS.md](FRAMEWORKS.md#what-the-16-gb-gpu-can-run).
- **Jarvis has priority.** Ultron only uses the GPU when Jarvis's scheduler lets it, and
  yields when you start talking.
- **Read-only first.** The first phase can read and write reports, nothing else.
- **Proposed core:** LangGraph (state graph, checkpoints, pause for human approval) on top
  of Ollama, with n8n or systemd timers as triggers.

## Open decisions

1. **Default autonomy:** propose only (Ultron writes a plan, you start it) or act with
   approval (it runs and pauses at every action that changes something).
2. **Internet access:** off, or an allowlist of sites for research.
3. **First goals:** what Ultron should do first, for example nightly summaries of new
   documents, or checking a project's open tasks.
4. **Framework to start with:** LangGraph (more code, built-in pauses) or smolagents
   (quicker to try, needs a sandbox for the code it writes).

All numbers in these documents are estimates unless marked as measured.
