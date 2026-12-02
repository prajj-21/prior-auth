# Prior_Auth

**AI-assisted, human-decided prior authorization review on Databricks.**

Built by **Prajjawal**.

Prior_Auth takes a prior authorization (PA) request (patient, provider NPI, ICD-10 diagnosis codes,
CPT/HCPCS procedure codes, clinical notes and supporting documents) and runs it through four
specialist AI agents. Fixed, auditable decision gates then recommend **APPROVE** or **PEND**.
The system never denies on its own; a human clinical reviewer always makes the final call, and every
step is recorded in an audit trail.

> Decision-support prototype. Use synthetic or de-identified data only, and do not use it to make
> real coverage or clinical decisions without your organization's clinical and compliance sign-off.

---

## What it does

| Step | Agent / component | Output |
|---|---|---|
| 1. Intake | FastAPI + Pydantic validation, CPT/HCPCS pre-flight | Rejects malformed requests before any LLM call |
| 2. Compliance | Compliance agent | Is the paperwork complete? Missing documents and fields |
| 3. Clinical | Clinical agent + ICD-10 / PubMed / Clinical Trials tools | Code validity, extracted clinical evidence |
| 4. Coverage | Coverage agent + NPI Registry / CMS Coverage tools | Provider verification, NCD/LCD criteria met / not met |
| 5. Decision gates | Deterministic Python rules (`pa_core/gates.py`) | APPROVE or PEND, with a confidence score and the gate that decided it |
| 6. Synthesis | Synthesis agent | Narrative rationale, audit justification PDF, notification letter |
| 7. Human review | Reviewer queue in the UI | Accept, override (with rationale) or request more information |

### Design principles

- **Human in the loop.** The AI recommends; a reviewer decides. Overrides need a written rationale.
- **No auto-denial.** Outcomes are only APPROVE or PEND. Anything uncertain ends in PEND.
- **Fail safe.** A tool or agent that fails returns `UNKNOWN`, which routes the case to PEND rather than guessing.
- **Deterministic where it matters.** The approve/pend decision comes from code, not from the LLM, so it is reproducible and testable.
- **Evidence over assertion.** Coverage findings cite the policy (NCD/LCD) and data source they came from.
- **Missing ≠ failed.** Missing documentation is reported separately from unmet medical-necessity criteria.
- **Least privilege.** Each agent may only call the tools on its allow-list (`pa_core/config.py`).
- **Full audit trail.** Agent runs, tool calls, gate results and reviewer actions are logged per request.

---

## Architecture

```mermaid
flowchart LR
    UI[React reviewer UI<br/>Databricks Apps] -->|REST + SSE| API[FastAPI<br/>validation + pre-flight]
    API --> ORCH[LangGraph orchestrator<br/>checkpointed per request]
    ORCH --> C1[Compliance agent]
    ORCH --> C2[Clinical agent]
    C2 --> C3[Coverage agent]
    C1 --> G[Decision gates<br/>Python rules]
    C3 --> G
    G --> S[Synthesis agent]
    S --> HR[Human review<br/>queue + decision]
    C2 & C3 -.->|MCP| EXT[(NPI · ICD-10 · CMS Coverage<br/>Clinical Trials · PubMed)]
    ORCH --> LB[(Lakebase Postgres<br/>live state + audit)]
    ORCH --> DT[(Delta tables<br/>analytical record)]
    API --> VOL[(UC Volumes<br/>documents + reports)]
```

| Layer | Implementation | Code |
|---|---|---|
| Reviewer UI | Next.js static export served by FastAPI, document upload | `frontend/` → built into `src/app/static/` |
| API and pre-flight validation | FastAPI routers, CPT/HCPCS pre-flight | `src/app/app/routers/`, `src/app/app/services/cpt_validation.py` |
| Orchestration | LangGraph graph with per-agent retry, LLM/MCP timeouts and Lakebase checkpoints per `request_id` | `src/app/app/agents/orchestrator.py` |
| Decision gates | Deterministic gates + confidence formula from the synthesis SKILL.md | `src/app/pa_core/gates.py` |
| Review and decisions | SSE progress, audit PDF, approval/pend letters | `routers/review.py`, `routers/decision.py`, `services/audit_pdf.py`, `services/notification.py` |
| Agents | One MLflow ResponsesAgent file, logged four times with different config | `src/agents/agent.py`, `src/app/pa_core/agent_runtime.py` |
| Agent instructions | Versioned SKILL.md files, registered in the MLflow Prompt Registry | `src/app/pa_core/skills/`, `src/notebooks/02_register_prompts.py` |
| LLM access | Unity Gateway model service or Model Serving endpoint, picked from the workspace | `src/app/pa_core/llm.py`, `src/notebooks/00_pick_model.py` |
| External tools | MCP client: Unity Gateway MCP services, public URLs, or Delta reference tables | `src/app/pa_core/mcp_tools.py`, `src/app/pa_core/reference.py` |
| Documents | UC Volumes (`raw_documents/`, `generated_reports/`), `ai_parse_document` | `services/store.py`, `routers/documents.py` |
| Live state | Lakebase Postgres: case status, reviewer queue, decisions, audit log | `services/lakebase.py`, `services/store.py` |
| Analytics | Delta tables: `pa_requests`, `documents`, `agent_runs`, `agent_findings`, `gate_results`, `final_decisions`, `audit_events` | `src/sql/ddl_delta.sql` |
| Reference data | ICD-10-CM, NCD/LCD, HCPCS, curated CPT, NPI cache | `src/notebooks/05_reference_refresh.py` |
| Observability and evaluation | MLflow 3 tracing; nightly batch evaluation against labelled cases | `src/notebooks/06_batch_evaluation.py`, `tests/eval_cases.json` |
| Deployment | Databricks Asset Bundle: app + 4 Lakeflow Jobs | `databricks.yml`, `resources/` |

---

## Quick start (local, no Databricks needed)

```bash
pip install -r src/app/requirements.txt pytest ruff
pytest                                 # 55 tests (+1 needs Postgres: see tests/test_lakebase_store.py)

cd src/app && PA_AGENT_MODE=mock PA_STATE_STORE=memory PA_USE_PROMPT_REGISTRY=false \
  uvicorn app.main:app --port 8000     # open http://localhost:8000 → Start new review → Load Sample Case → Submit
```

Mock mode runs the full pipeline (gates, audit PDF, letters, reviewer queue) with canned agent outputs,
so the demo works offline with no LLM.

Against a real workspace from a laptop, with the agents running inside the app:

```bash
export DATABRICKS_CONFIG_PROFILE=my-ws
cd src/app && PA_AGENT_MODE=inprocess PA_STATE_STORE=memory PA_MCP_MODE=direct \
  PA_LLM_MODEL=system.ai.claude-sonnet-4-5 uvicorn app.main:app --port 8000
```

Rebuild the UI after changing `frontend/`: `bash scripts/build_ui.sh`.

## Deploy to Databricks

See **[docs/RUNBOOK.md](docs/RUNBOOK.md)** for the step-by-step deployment. In short:

```bash
databricks bundle deploy -t dev
databricks bundle run pa_setup -t dev
databricks bundle run pa_agents_deploy -t dev
databricks bundle run pa_review_app -t dev
```

Defaults are catalog `prior_auth`, schema `core`. Override with
`--var catalog=<name> --var schema=<name>` and the matching `PA_CATALOG` / `PA_SCHEMA` in `src/app/app.yaml`.

## Runtime switches

Environment variables, see `src/app/pa_core/config.py`.

| Variable | Values | Meaning |
|---|---|---|
| `PA_AGENT_MODE` | `endpoint` / `inprocess` / `mock` | Call Model Serving agents, run agents inside the app, or canned results |
| `PA_STATE_STORE` | `lakebase` / `memory` | Lakebase Postgres or in-memory |
| `PA_MCP_MODE` | `service` / `direct` / `off` | Unity Gateway MCP services, public MCP URLs, or no tools |
| `PA_LLM_MODEL` | `system.ai.<model>` / `databricks-<model>` | Model for the agents (per agent: `PA_LLM_MODEL_<AGENT>`) |
| `PA_WRITE_DELTA` | `true` / `false` | Write the analytical record to Delta |
| `PA_REVIEWERS` | comma-separated emails | Who sees the full reviewer queue (others see only their own requests) |

## Testing

`pytest` covers:

- **Gates**: the deterministic rubric reproduces every worked example in the synthesis SKILL.md.
- **Validation**: malformed, incomplete and wrong-code requests are rejected with HTTP 422 before any agent runs.
- **Agent runtime**: tool failures become `UNKNOWN`, LLM failures return an error instead of crashing, all SKILL.md prompts load.
- **API pipeline**: end-to-end submit → review → decision → letter in mock mode; unknown NPI pends at gate 1; resubmits are idempotent.
- **Access control**: requesters see only their own cases; reviewers see the queue.
- **Storage**: Lakebase store and auth (Postgres test runs when `PA_TEST_PGHOST` is set).
- **Evaluation set**: `tests/eval_cases.json`, labelled approve/pend cases used by the nightly evaluation job.

CI (`.github/workflows/ci.yml`) runs ruff + pytest for the backend and lint + build for the UI.

## Repository layout

```
databricks.yml               bundle: variables and targets (dev, prod)
resources/                   Databricks App and 4 Lakeflow Jobs
src/app/                     Databricks App source (deployed as-is)
  app/                       FastAPI backend: routers, orchestrator, services, models
  pa_core/                   shared core: config, llm, mcp_tools, agent_runtime, gates, prompts, schemas, skills/
  static/                    built React UI
src/agents/agent.py          MLflow ResponsesAgent (one file for all 4 agents)
src/notebooks/               00 pick model · 01 UC setup · 02 prompts · 03 deploy agent · 04 smoke test
                             05 reference refresh · 06 batch evaluation · 07 try pipeline in a notebook
src/sql/ddl_delta.sql        Delta tables
frontend/                    React (Next.js) source
scripts/                     MCP services, agent identity, UI build, offline bundle schema check
tests/                       pytest suite and evaluation cases
docs/RUNBOOK.md              deployment runbook
```

## Limitations

- Coverage rules come from Medicare NCD/LCD data; commercial payer policies are not included.
- LLM output can be wrong. The gates, schema validation and mandatory human review limit the impact, but do not remove it.
- External MCP lookups need network egress to the tool hosts; with `PA_MCP_MODE=off` those checks return `UNKNOWN` and cases pend.
- The Delta and Lakebase tables can hold PHI once real data is used; apply your organization's access controls first.

## License

MIT © 2026 Prajjawal. See [LICENSE](LICENSE). Third-party notices are in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
