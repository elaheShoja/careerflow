# ADR-0002: Four-Pillar System Architecture & FlowForge Web UI Integration

- **Status:** Accepted
- **Date:** 2026-12-06
- **Owner:** Elahe Shoja
- **Architecture Reference:** CF-ARCH-FREEZE-V1.0; ADR-0001 (Multi-Provider AI Abstraction)

## Context

CareerFlow's long-term technical vision requires a clear separation between foundational backend/orchestration infrastructure and the user-facing presentation layer. Additionally, rather than building bespoke frontend UI primitives, ad-hoc form engines, or standalone browser-extension scaffolding prematurely, CareerFlow will leverage **FlowForge** (`flowforge-engine`)—a modular, configuration-driven React and TypeScript Application UI Infrastructure—for its Web UI.

Implementing frontend features or browser-extension bridges before stabilizing the backend persistence layer, deterministic workflow orchestration, and provider-agnostic AI gateway creates premature UI coupling and rework.

## Decision

CareerFlow adopts a **Four-Pillar Foundational Architecture** and defers all Web UI feature implementation until the core backend foundations are complete:

1. **Four-Pillar Technology Architecture:**
   - **Backend & Database:** **Supabase** (PostgreSQL with Row-Level Security, typed contracts, and storage).
   - **Workflow Orchestration:** **n8n** (deterministic execution contracts `EC-01`–`EC-08`, HITL gate enforcement, and webhook endpoints).
   - **AI Layer:** **Multi-Provider AI Gateway** (`ADR-0001`) supporting independent AI providers and tools (Gemini, Anthropic Claude, OpenAI, and future providers) via capability-based routing and strict schema validation.
   - **Web UI:** **React + TypeScript powered by FlowForge** (`flowforge-engine`), utilizing FlowForge's composable UI infrastructure and schema-driven engines.

2. **Phased Foundation-First Execution Order:**
   - **Phase 1 (Foundations — Current):** Establish shared runtime contracts (`@careerflow/contracts`), PostgreSQL schema and persistence adapters (`supabase/`), sanitized n8n orchestration workflows (`workflows/`), and the provider-agnostic AI gateway (`@careerflow/ai-gateway`).
   - **Phase 2 (Web UI Integration — Deferred):** Integrate FlowForge UI infrastructure into `apps/web` to implement operator views and HITL approval gates (`Gates A–D`) on top of the validated backend.

3. **Explicit Scope Exclusions During Phase 1:**
   - `apps/web` remains strictly a minimal, compiling React + TypeScript + Vite placeholder shell during Phase 1.
   - Standalone browser-extension bridges and custom frontend UI components/tooling are excluded from Phase 1 scope.

## Consequences

- **Positive:**
  - Keeps Phase 1 focused cleanly on backend reliability, data integrity (`G01–G32`), workflow determinism, and AI vendor independence (`ADR-0001`).
  - Eliminates throwaway UI code by aligning `apps/web` directly with FlowForge's schema-driven UI architecture once backend contracts stabilize.
- **Trade-offs:**
  - Human-in-the-loop (HITL) verification during Phase 1 runs headlessly via n8n webhooks, Supabase Studio, and structured API payloads until the FlowForge Web UI is integrated in Phase 2.
