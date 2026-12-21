# Existing "Ultron" projects on GitHub

Several open-source projects use the name. Checked in December 2026; star counts and
activity change, so treat them as a snapshot. Summaries are in our own words.

## 1. OpenUltron — the closest match (picked)

- **Repo:** https://github.com/codeWithNitish01/OpenUltron
- **What it is:** a voice assistant for the PC, built on Stanford's OpenJarvis (below).
- **Main capabilities:**
  - offline "Ultron" wake word and local speech-to-text;
  - voice ID, so it answers only the enrolled voice;
  - a floating desktop orb and a browser HUD;
  - tools for weather, web search, reminders, calendar, email drafts, files and app control;
  - a "Pilot" mode that clicks through apps and websites by voice;
  - approval prompts before side-effect actions (deletes, purchases) and secret redaction;
  - an optional Telegram bot.
- **Models:** free cloud models by default (NVIDIA Nemotron / OpenRouter via a router);
  falls back to a local Ollama model (default `qwen3.5:2b`) and can run fully offline.
- **Platforms:** the desktop orb and PC control need Windows 10/11; the server, CLI and HUD
  also run on Linux and macOS.
- **License:** Apache-2.0.
- **Activity:** 46 commits on `main`, a few hundred stars on GitHub (a third-party listing
  shows a higher number; the counts disagree). Last commit date not visible from here.

**Why it was picked:** it is the most Jarvis-like (voice, wake word, HUD, tools, approval
prompts), it is the most active of the candidates, it has a permissive license, and it is
built on a local-first base. **What doesn't fit:** it is Windows-first for PC control and
cloud-first for models; on the Linux PC we would run its server with Ollama as the main
model, not as a fallback. It is a voice assistant, not an autonomous multi-agent layer,
so it maps to Jarvis more than to our Ultron design.

## 2. Ultron-1.0 (`ultron-vrce` on PyPI) — closest to the autonomous layer

- **Repo:** https://github.com/aliaidel018-oss/Ultron-1.0 · package: https://pypi.org/project/ultron-vrce/
- **What it is:** a local command-line "operator runtime" for technical work and
  authorised defensive security.
- **Main capabilities:** persistent SQLite memory; a planner-executor loop for repository
  tasks; a safety-gated tool system with a deny-by-default policy; evidence-first logging;
  benchmarking and dataset tools; offline packet-capture analysis through `tshark`.
- **Models:** Ollama (`qwen2.5-coder:3b` for reasoning, `nomic-embed-text` for embeddings).
- **License:** MIT. **Activity:** version 4.0.1, released August 2026. Python 3.12+.
- **Fit:** no voice and no devices, but its planner-executor loop, SQLite memory and
  deny-by-default tools are the same ideas as our [ARCHITECTURE.md](ARCHITECTURE.md);
  worth reading as a reference. The repo page could not be opened from here, so details
  come from its PyPI page.

## Upstream worth knowing: OpenJarvis

Stanford's Hazy Research and Scaling Intelligence labs released OpenJarvis (May 2026), a
local-first framework for personal agents on your own hardware: preset agents for a
morning briefing, research over web and local documents with citations, and a local coding
agent; built-in Ollama support; it reports energy, cost and latency next to accuracy.
Source: https://registry.ollama.ai/blog/openjarvis (installer hosted at
open-jarvis.github.io/OpenJarvis; the exact GitHub repo was not confirmed here).

## Not a match

- **Akarshit-Bansal/ultron-voice-assistant** (https://github.com/Akarshit-Bansal/ultron-voice-assistant):
  one commit, no stars, Windows, answers through cloud APIs only. Skipped.
- **prp-e/ultron** (https://github.com/prp-e/ultron): rule-based chatbot mixed with LLMs,
  one star, no visible documentation. Skipped.

## How we use them

Our Ultron stays our own design on top of Jarvis. OpenUltron can be tried on the PC as a
ready-made voice front end (see [INSTALL-PLAN.md](INSTALL-PLAN.md), step 6, optional), and
Ultron-1.0 is a reference for the planner, memory and tool policy.
