# Frameworks and GPU budget

## Local agent frameworks

All of these can drive local models through Ollama. "Fit" is for Ultron's needs:
checkpoints, a pause for human approval, small models, Python.

| Framework | Model of work | Strong for Ultron | Weak for Ultron | Fit |
|-----------|---------------|-------------------|-----------------|-----|
| **LangGraph** | Explicit state graph, nodes and edges | Checkpoints and resumable runs, audit trail, a step can pause for approval; good for production [1] | More code: a simple agent is ~3× longer than in smolagents [1] | **Core** |
| **smolagents** (Hugging Face) | Agents write Python code instead of JSON tool calls | Very little code, local models supported directly [1] | Generated code must run in a sandbox; fewer built-in controls | Experiments, coder role |
| **CrewAI** | Role-based "crews" | Fast multi-agent prototypes [1] | Coordination is inferred, harder to debug in multi-agent pipelines [1] | Prototyping only |
| **Microsoft Agent Framework 1.0** | Successor to AutoGen and Semantic Kernel; graph workflows, sequential / concurrent / handoff / group chat patterns | Stable 1.0 API (April 2026), Python, first-party Ollama connector [3] | Newer, heavier stack; human-in-the-loop for 1.0 not confirmed in the source [3] | Alternative core |
| **Letta** (ex MemGPT) | Agent server built around long-term memory | Memory model is a good reference for episodic/semantic memory; Ollama provider for fully local agents [4] | Its own docs warn that weaker models can make agents behave unexpectedly [4] | Ideas for memory |
| **n8n** (already in use) | Visual workflows, schedules, webhooks | Triggers and timers for the goal inbox | Not meant for long agent reasoning | Triggers |

**Recommendation:** LangGraph for the planner/executor loop (checkpoints map directly to
approval gates and to resuming after the kill switch), smolagents in a sandbox for quick
experiments, n8n or systemd timers to feed the goal inbox. Plain Ollama tool calling [2]
stays the lowest layer, so switching frameworks later does not touch Jarvis.

## What small models can do

From a 2026 benchmark of local agents [1]:
- Simple single-tool calls: about 78 % success at 7B.
- Multi-step ReAct: above 65 % at 14B+, 79 % at 32B.
- Below 7B, tool-calling accuracy drops sharply.
- Multi-agent coordinators need 32B+; a big supervisor with small workers beat several
  equal mid-size agents.
- Plan-and-Execute is worth it once a task needs more than 3–4 tool calls.

What that means here: a 32B coordinator does not fit in 16 GB, so Ultron compensates with
short explicit plans, few tools per role, a critic that checks each step, and approval
gates. Expect a 14B planner to need a re-plan more often than the benchmark's 32B one.

## What the 16 GB GPU can run

Weights are Q4_K_M; KV cache is per parallel slot at ~8k context. All numbers are
estimates **(measure in U0)**.

| Item | VRAM (est.) |
|------|-------------|
| 4B model weights | ~2.5–3 GB |
| 7–8B model weights | ~4.5–5.5 GB |
| 14B model weights | ~8.5–9.5 GB |
| 32B model weights | ~18–20 GB (does not fit; CPU offload, very slow) |
| KV cache, 7–8B, 8k context, per slot | ~0.5–1 GB |
| KV cache, 14B, 8k context, per slot | ~1–1.5 GB |
| Jarvis fast profile (STT + 8B LLM + embeddings + desktop) | ~9–11.5 GB |

Ollama serves several requests on one loaded model in parallel slots
(`OLLAMA_NUM_PARALLEL`) and can keep more than one model loaded
(`OLLAMA_MAX_LOADED_MODELS`); each slot adds its own KV cache **(verify on the installed
version)**.

### Realistic setups

| When | Setup | Agents at once | VRAM (est.) |
|------|-------|----------------|-------------|
| You are at the PC (Jarvis fast profile loaded) | Ultron shares Jarvis's 8B model, 1–2 extra slots | 1–2 roles active, others queued | +1–2 GB on top of Jarvis, ~11–13.5 GB total |
| You are away (heavy profile) | 14B planner + same model for all roles, 2–3 slots | 2–3 | ~11–13 GB |
| Overnight, quality first | 14B planner/critic + 4B researcher (two models loaded) | 3 | ~13–15 GB, tight |
| Never | Several 14B models, or 32B fully on the GPU | – | does not fit |

So "how many agents": **2–3 active roles at once on one model**, more roles in the
plan but taking turns. The 32 GB of system RAM limits CPU offload; 64 GB would make
overnight 24–32B runs possible but slow.

## Sources

1. Pooya Golchian, "AI Agents in 2026: LangGraph vs CrewAI vs Smolagents with real benchmarks on local LLMs", DEV Community — https://dev.to/pooyagolchian/ai-agents-in-2026-langgraph-vs-crewai-vs-smolagents-with-real-benchmarks-on-local-llms-4ma1
2. Ollama documentation, "Tool calling" — https://docs.ollama.com/capabilities/tool-calling
3. Visual Studio Magazine, "Microsoft Ships Production-Ready Agent Framework 1.0 for .NET and Python" (April 2026) — https://visualstudiomagazine.com/articles/2026/04/06/microsoft-ships-production-ready-agent-framework-1-0-for-net-and-python.aspx
4. Letta documentation, "Ollama" provider — https://docs.letta.com/guides/server/providers/ollama

Project pages: [LangGraph](https://github.com/langchain-ai/langgraph) ·
[smolagents](https://github.com/huggingface/smolagents) ·
[CrewAI](https://github.com/crewAIInc/crewAI) ·
[Microsoft Agent Framework](https://github.com/microsoft/agent-framework) ·
[Letta](https://github.com/letta-ai/letta)
