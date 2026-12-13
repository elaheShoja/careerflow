import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createAiGateway } from '../packages/ai-gateway/dist/index.js';
import {
  createInMemoryP01RepositoryBundle,
  runHeadlessP01Pipeline,
} from '../packages/orchestrator/dist/index.js';

const routingPolicy = JSON.parse(
  fs.readFileSync(path.resolve('ai/routing-policy.example.json'), 'utf8'),
);
const systemKernel = fs.readFileSync(path.resolve('ai/kernels/pkmrs-kernel-v1.0.md'), 'utf8');

// Deterministic provider adapters verifying ADR-0001 routing + failover + Zod schema enforcement
let geminiEc02Attempts = 0;

const mockAdapters = {
  gemini: {
    provider: 'gemini',
    async invoke(params) {
      if (params.userPrompt.includes('Extract atomic evidence')) {
        geminiEc02Attempts++;
        throw new Error('Simulated transient 503 from primary Gemini endpoint');
      }
      // EC-03 epistemic-audit response
      return {
        model: params.model,
        rawText: JSON.stringify({
          gaps: [
            {
              claim_index: 0,
              gap_type: 'METRIC',
              priority: 'HIGH',
              subject: 'Enterprise ERP Frontend Architecture',
              scope: 'Teamyar 37-module ERP platform',
              missing_dimension: 'Engineering team scale and module coverage count',
              technical_prompt:
                'Specify the engineering team size and number of ERP modules spanned.',
            },
          ],
        }),
        usage: { inputTokens: 120, outputTokens: 65, totalTokens: 185, latencyMs: 12 },
      };
    },
  },
  openai: {
    provider: 'openai',
    async invoke(params) {
      // Fallback for EC-02 structured-extraction per ai/routing-policy.example.json
      return {
        model: params.model,
        rawText: JSON.stringify({
          evidence: [
            {
              statement:
                'Progressed from Mid-level to Senior Software Developer across a multi-module enterprise ERP platform.',
              attribution_scope: 'INDIVIDUAL_CONTRIBUTION',
              start_date: '2015-01',
              end_date: '2024-12',
              temporal_precision: 'MONTH',
              metric_value: null,
              metric_unit: null,
              metric_qualifier: 'NONE',
            },
          ],
          claims: [
            {
              claim_type: 'ROLE_EXPERIENCE',
              subject: 'Senior Software Developer',
              organization: 'Teamyar',
              proposition:
                'Architected shared frontend infrastructure and reusable UI engines for a multi-module enterprise ERP.',
              attribution_scope: 'INDIVIDUAL_CONTRIBUTION',
              start_date: '2015-01',
              end_date: '2024-12',
              temporal_precision: 'MONTH',
              evidence_indices: [0],
            },
          ],
        }),
        usage: { inputTokens: 210, outputTokens: 140, totalTokens: 350, latencyMs: 18 },
      };
    },
  },
  anthropic: {
    provider: 'anthropic',
    async invoke(params) {
      // Primary for EC-05 synthesis-drafting per ai/routing-policy.example.json
      return {
        model: params.model,
        rawText: JSON.stringify({
          profile_entries: [
            {
              entity_type: 'EXPERIENCE',
              title: 'Senior Software Developer',
              organization: 'Teamyar',
              location: null,
              start_date: '2015-01',
              end_date: '2024-12',
              temporal_precision: 'MONTH',
              canonical_statement:
                'Built shared frontend infrastructure, bitwise permission and print engines, and custom editor plugins across a 37-module enterprise ERP in a 40-person engineering team.',
              attribution_scope: 'INDIVIDUAL_CONTRIBUTION',
              provenance_claim_ids: ['CLAM-0001'],
              provenance_evidence_ids: ['EVDS-0001', 'EVDS-0002'],
            },
          ],
          skills: [
            {
              skill_name: 'TypeScript & Frontend Architecture',
              category: 'ARCHITECTURE_PATTERN',
              evidenced_depth: 'ARCHITECTED',
              provenance_evidence_ids: ['EVDS-0001', 'EVDS-0002'],
            },
          ],
        }),
        usage: { inputTokens: 260, outputTokens: 155, totalTokens: 415, latencyMs: 21 },
      };
    },
  },
};

const gateway = createAiGateway(routingPolicy, {
  env: {
    GEMINI_API_KEY: 'test-gemini-key',
    ANTHROPIC_API_KEY: 'test-anthropic-key',
    OPENAI_API_KEY: 'test-openai-key',
  },
  adapters: mockAdapters,
});

// -----------------------------------------------------------------------------
// Run 1: Verify HITL Gate A Halt When Open Epistemic Gap Exists (Invariant G14)
// -----------------------------------------------------------------------------
const run1 = createInMemoryP01RepositoryBundle();
await run1.repos.users.upsert({
  USER_ID: 'USR-0001',
  FULL_NAME: 'Elahe Shoja',
  PRIMARY_EMAIL: 'elaheshoja.p@gmail.com',
  PRIMARY_MARKET: 'Germany',
  STATUS: 'ACTIVE',
  CREATED_AT: '2026-10-01T00:00:00.000Z',
});

const haltedResult = await runHeadlessP01Pipeline(gateway, run1.repos, {
  userId: 'USR-0001',
  sourceFileName: 'Teamyar_Experience_Summary.txt',
  sourceType: 'CV_DOCUMENT',
  sourceText: 'Senior Software Developer at Teamyar (2015-2024) building enterprise ERP UI.',
  resumeVersion: 'v1.0.0',
  systemKernel,
});

assert.equal(geminiEc02Attempts, 1, 'Primary Gemini provider must be attempted first on EC-02');
assert.equal(haltedResult.finalState.CONTROL_STATE, 'WAITING_FOR_HUMAN');
assert.equal(haltedResult.finalState.ACTIVE_GATE, 'GATE_A_DISCOVERY');
assert.equal(haltedResult.profile.length, 0, 'Store 3 PSOT must stay empty while Gate A is open');
assert.equal(haltedResult.providersUsed[0]?.provider, 'openai', 'EC-02 must fail over to openai');
assert.equal(haltedResult.providersUsed[0]?.usedFallback, true);

// -----------------------------------------------------------------------------
// Run 2: Resolve Gap via M08 Interview Turn & Complete Full P01 Freeze (Gate D)
// -----------------------------------------------------------------------------
const run2 = createInMemoryP01RepositoryBundle();
await run2.repos.users.upsert({
  USER_ID: 'USR-0001',
  FULL_NAME: 'Elahe Shoja',
  PRIMARY_EMAIL: 'elaheshoja.p@gmail.com',
  PRIMARY_MARKET: 'Germany',
  STATUS: 'ACTIVE',
  CREATED_AT: '2026-10-01T00:00:00.000Z',
});

const completedResult = await runHeadlessP01Pipeline(gateway, run2.repos, {
  userId: 'USR-0001',
  sourceFileName: 'Teamyar_Experience_Summary.txt',
  sourceType: 'CV_DOCUMENT',
  sourceText: 'Senior Software Developer at Teamyar (2015-2024) building enterprise ERP UI.',
  resumeVersion: 'v1.0.0',
  systemKernel,
  interviewTurns: {
    'GAP-0001': {
      user_statement:
        'Worked in a 40-person engineering team across a 37-module enterprise ERP platform.',
      attribution_confirmed: 'INDIVIDUAL_CONTRIBUTION',
      temporal_bounds: {
        start_date: '2015-01',
        end_date: '2024-12',
        precision: 'MONTH',
      },
      metric_dimension: {
        value: '37',
        unit: 'ERP modules',
        qualifier: 'EXACT',
      },
      source_mode: 'DIRECT_USER_RESPONSE',
    },
  },
});

assert.equal(completedResult.finalState.CONTROL_STATE, 'COMPLETED');
assert.equal(completedResult.finalState.LIFECYCLE_STATE, 'FROZEN');
assert.equal(completedResult.finalState.OPEN_GAPS_COUNT, 0);
assert.equal(completedResult.evidence.length, 2, 'Must contain 1 documentary + 1 M08 user evidence');
assert.equal(completedResult.profile.length, 1, 'Store 3 PSOT must contain promoted PROF-0001');
assert.equal(completedResult.skills.length, 1, 'Store 3 SKILLS must contain promoted SKIL-0001');
assert.equal(completedResult.representations[0]?.AUDIT_STATUS, 'APPROVED_GATE_D');
assert.ok(run2.store.changeLog.length >= 8, 'Append-only CHANGE_LOG must record every state transition');

console.log(
  JSON.stringify(
    {
      status: 'PASS',
      milestone: '1.7',
      gateAHaltVerified: true,
      providerFailoverVerified: true,
      endToEndFrozenState: completedResult.finalState.WORKFLOW_STATE,
      auditLogEntries: run2.store.changeLog.length,
      providersUsed: completedResult.providersUsed,
    },
    null,
    2,
  ),
);