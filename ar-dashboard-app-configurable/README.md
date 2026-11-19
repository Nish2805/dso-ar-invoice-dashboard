# ar-dashboard-app-configurable

Generates a Fabric App dashboard — DAX queries, column metadata, and React visuals — from any
Fabric semantic model. GPT does the planning and code generation; everything else here is fixed
scaffolding that stays the same across different semantic models.

## What's here (hand-written, not LLM-generated)

- `extract/` — four DAX queries (`INFO.VIEW.TABLES/COLUMNS/MEASURES/RELATIONSHIPS`) plus a script
  that runs them through a target Fabric App's connector and writes `output/schema.json`. No LLM
  involved — this is a read of the real model, nothing guessed.
- `prompts/01-plan.md` — the instruction sheet GPT follows to decide *what* visuals to build.
- `prompts/02-codegen.md` — the instruction sheet GPT follows to turn one planned visual into
  real code, following the same 3-file pattern (`*.dax` / `*.ts` / `*.tsx`) every visual in
  `ar-dashboard-app-semantic` already uses.
- `llm/` — a small provider-agnostic wrapper around the OpenAI API. Swapping models/providers
  later is a one-file change (`llm/providers/`), not a rewrite of `generate.ts`.
- `generate.ts` — the orchestrator: schema → plan (GPT) → per-visual codegen (GPT) → validation
  against the real schema → writes files into the target project.
- `config.json` — the only two things a new user needs to change: which project to generate
  into, and what dashboard they want.
- `corrections.json` — a running log of past mistakes and their fixes, fed back into future runs
  so the same wrong-column mistake doesn't repeat. Format per entry:
  ```json
  { "visualId": "top-customers", "wasWrong": "used Column X", "shouldBe": "use Column Y", "note": "why" }
  ```

## What's NOT here yet (generated per run, lives in the target project instead)

Every visual's `.dax` / `.ts` / `.tsx` files — those get written into the target Fabric App's
`src/queries/<visual-id>/` and `src/components/` by `generate.ts`, not stored in this repo.

## Setup

```bash
npm install
cp .env.example .env   # fill in AZURE_OPENAI_API_KEY yourself — never commit this file
```

This project calls **Azure AI Foundry / Azure OpenAI** (confirmed against the real `oai-diez-dev`
resource), using the Responses API — not plain OpenAI and not the classic Chat Completions API.
`.env` needs: `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_DEPLOYMENT` (the
Azure deployment name, e.g. `gpt-6.1-sol` — not the model's generic name), and
`AZURE_OPENAI_API_VERSION`.

Edit `config.json`:
- `targetProjectPath` — relative path to the Fabric App project to generate into.
- `connectorAlias` — the semantic-model connector name already configured in that project's
  `rayfin/rayfin.yml` (e.g. `diezfinance`).
- `dashboardDescription` — one or two sentences describing the dashboard you want.

## Running it

```bash
npm run extract    # reads the real semantic model, writes output/schema.json
npm run generate    # plans + generates + validates visuals into the target project
```

Then, in the target project: `npx tsc -b` to confirm it compiles, wire the generated components
into `App.tsx`, and `npx rayfin up` to deploy — same manual steps as always for that last mile.

## Status

This is the initial scaffold — structure and prompts are in place, but:
- The exact `rayfin connector invoke` CLI flags in `extract/extract-schema.ts` are **not yet
  verified** against a live run (marked with a `TODO` in that file).
- `INFO.VIEW.MEASURES()`'s exact column names are **not yet verified** (marked in
  `extract/queries/measures.dax`).
- The prompt templates are a first draft — expect to iterate on them once tested against real
  GPT output.
- No end-to-end run has happened yet.
