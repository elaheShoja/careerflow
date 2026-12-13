# CareerFlow

**Distributed AI Workflow Engine & Career Intelligence System**

CareerFlow is a structured, AI-powered career intelligence platform designed to manage the complete professional journey — from professional knowledge management to targeted job applications and relationship orchestration.

## Architecture Baseline

The system architecture and specifications are formally frozen and structured around four core pillars:

- **Backend & Database:** Supabase (PostgreSQL with Row-Level Security, relational audit ledgers, and typed persistence adapters).
- **Workflow Orchestration:** n8n (deterministic execution contracts `EC-01`–`EC-08` and HITL checkpoints).
- **AI Layer (`ADR-0001`):** Provider-agnostic gateway and capability-based routing across independent AI providers (Gemini, Anthropic Claude, OpenAI) with strict schema validation.
- **Web UI (`ADR-0002`):** React and TypeScript powered by **FlowForge** (`flowforge-engine`), integrated in Phase 2 on top of the validated backend foundations.

## Implementation Status

**Phase 1 (Core Foundations — Milestones 1.1 through 1.7) is complete and verified.** The repository is now ready for **Phase 2 (Web UI Integration via FlowForge in `apps/web`)**.

| Component                                                                                  | Status                |
| ------------------------------------------------------------------------------------------ | --------------------- |
| Monorepo & Workspace Setup (Milestone 1.1)                                                 | Completed             |
| Baseline Specs, AI Kernel & Routing Policy (Milestone 1.2A)                                | Completed             |
| Contracts Package (`@careerflow/contracts`, Milestone 1.2B)                                | Completed             |
| Supabase Schema & Seed (`supabase/`, Milestone 1.3)                                        | Completed             |
| Workflow Orchestration (`workflows/`, Milestone 1.4)                                       | Completed             |
| Architecture Alignment (`ADR-0002`) & AI Gateway (`@careerflow/ai-gateway`, Milestone 1.5) | Completed             |
| Supabase Persistence & RLS Hardening (`@careerflow/db`, Milestone 1.6)                     | Completed             |
| Headless E2E Orchestration Validation (`@careerflow/orchestrator`, Milestone 1.7)          | Completed             |
| Web UI via FlowForge (`apps/web`, Phase 2)                                                 | Next Up (Shell Ready) |

## Verification Suite

Run the full Phase 1 verification suite (workflow sanitization check, Prettier formatting, strict TypeScript typecheck, workspace build, and headless end-to-end P01 pipeline verification):

```bash
pnpm verify:phase1
```

## Technology Stack

- **Backend & Database:** Supabase (PostgreSQL)
- **Workflow Orchestration:** n8n
- **AI Execution:** Provider-Agnostic Gateway (Gemini, Anthropic Claude, OpenAI)
- **Web UI (Phase 2):** React, TypeScript, Vite, FlowForge UI Infrastructure
- **Monorepo Management:** pnpm Workspaces

## Repository Structure

```text
careerflow/
├── apps/
│   └── web/                # Minimal React + TS shell (FlowForge UI integration in Phase 2)
├── packages/
│   ├── contracts/          # Authoritative Zod schemas, entities & AI gateway contracts
│   ├── ai-gateway/         # Provider-agnostic AI router & adapters (Gemini, Claude, OpenAI)
│   ├── db/                 # Contract-validated Supabase client, mappers & repositories
│   └── orchestrator/       # Headless P01 lifecycle runner & in-memory verification store
├── docs/
│   ├── 00-architecture/    # Frozen V1 baseline specs
│   ├── 01-processes/       # State transition & HITL matrices
│   ├── 02-contracts/       # Contract specifications
│   └── 03-adrs/            # Architecture Decision Records (ADR-0001, ADR-0002)
├── workflows/
│   ├── master/             # Sanitized n8n master orchestrators
│   └── sub-workflows/      # Sanitized n8n execution contracts & webhook endpoints
├── ai/
│   ├── kernels/            # Provider-neutral instruction kernels
│   └── prompts/            # Stage prompt templates
├── scripts/                # Workflow sanitizer & Phase 1 E2E verification scripts
└── supabase/               # PostgreSQL migrations, RLS policies & seed data
```

## Development Principles

- Strict separation of client-side and server-side secrets.
- AI provider independence via capability-based routing (`ADR-0001`).
- Foundation-first delivery: stabilize backend, orchestration, and AI contracts before FlowForge Web UI integration (`ADR-0002`).
- Contract-driven architecture (`@careerflow/contracts`).
- Human-in-the-loop (HITL) governance and unbroken provenance (`G01–G32`).
