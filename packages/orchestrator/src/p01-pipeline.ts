import type { AiGateway } from '@careerflow/ai-gateway';
import type {
  CareerProfileRecord,
  ChangeId,
  CheckpointId,
  ClaimId,
  ClaimRecord,
  EvidenceId,
  EvidenceRecord,
  GapId,
  GapRecord,
  M08InterviewTurnRequest,
  ProfileId,
  RepresentationId,
  RepresentationRecord,
  RuntimeStateRecord,
  SkillId,
  SkillRecord,
  SourceId,
  SourceRecord,
  UserId,
} from '@careerflow/contracts';
import type { P01RepositoryBundle } from '@careerflow/db';
import {
  Ec02ExtractionPayloadSchema,
  Ec03GapDetectionPayloadSchema,
  Ec05PsotSynthesisPayloadSchema,
} from './stage-schemas.js';

export interface HeadlessP01Input {
  userId: UserId;
  sourceFileName: string;
  sourceType: SourceRecord['SOURCE_TYPE'];
  sourceText: string;
  resumeVersion: string;
  systemKernel: string;
  /**
   * Optional simulated M08 interview responses keyed by GAP-XXXX.
   */
  interviewTurns?: Record<
    string,
    Omit<M08InterviewTurnRequest, 'user_id' | 'gap_id'>
  >;
  /**
   * When true, automatically advances past HITL Gates A-D after verification.
   */
  autoApproveGates?: boolean;
}

export interface HeadlessP01Result {
  finalState: RuntimeStateRecord;
  sources: SourceRecord[];
  evidence: EvidenceRecord[];
  claims: ClaimRecord[];
  gaps: GapRecord[];
  profile: CareerProfileRecord[];
  skills: SkillRecord[];
  representations: RepresentationRecord[];
  providersUsed: Array<{
    stage: string;
    provider: string;
    model: string;
    usedFallback: boolean;
  }>;
}

function formatId<T extends string>(prefix: string, index: number): T {
  return `${prefix}-${String(index).padStart(4, '0')}` as T;
}

/**
 * Executes a deterministic, contract-validated headless P01 lifecycle run
 * across @careerflow/ai-gateway and @careerflow/db.
 */
export async function runHeadlessP01Pipeline(
  gateway: AiGateway,
  repos: P01RepositoryBundle,
  input: HeadlessP01Input,
): Promise<HeadlessP01Result> {
  const user = await repos.users.getById(input.userId);
  if (!user) {
    throw new Error(
      `Cannot execute P01: User "${input.userId}" does not exist in registry.`,
    );
  }

  let changeSeq = 1;
  let checkpointSeq = 1;
  const providersUsed: HeadlessP01Result['providersUsed'] = [];

  const appendAudit = async (
    recordId: string,
    tableName: string,
    changeType: 'CREATE' | 'UPDATE' | 'PROMOTE' | 'SUPERSEDE' | 'GATE_APPROVAL',
    actor: 'SYSTEM_N8N' | 'AI_EXECUTION' | 'HUMAN_USER',
    reason: string,
  ): Promise<void> => {
    const changeId = formatId<ChangeId>('CHG', changeSeq++);
    await repos.changeLog.append({
      CHANGE_ID: changeId,
      USER_ID: input.userId,
      RECORD_ID: recordId,
      TABLE_NAME: tableName,
      CHANGE_TYPE: changeType,
      ACTOR: actor,
      REASON: reason,
      PREVIOUS_STATE_HASH: null,
      TIMESTAMP: new Date().toISOString(),
    });
  };

  const saveCheckpoint = async (
    workflowState: string,
    controlState: RuntimeStateRecord['CONTROL_STATE'],
    activeGate: RuntimeStateRecord['ACTIVE_GATE'],
    lifecycleState: RuntimeStateRecord['LIFECYCLE_STATE'] = 'VALIDATED',
  ): Promise<RuntimeStateRecord> => {
    const checkpointId = formatId<CheckpointId>('CKPT', checkpointSeq++);
    const [sources, claims, evidence, openGaps, openConflicts] =
      await Promise.all([
        repos.sources.listByUser(input.userId),
        repos.claims.listByUser(input.userId),
        repos.evidence.listByUser(input.userId),
        repos.gaps.listOpenByUser(input.userId),
        repos.conflicts.listOpenByUser(input.userId),
      ]);

    return repos.runtimeState.upsert({
      CHECKPOINT_ID: checkpointId,
      USER_ID: input.userId,
      PROCESS_ID: 'P01',
      LIFECYCLE_STATE: lifecycleState,
      WORKFLOW_STATE: workflowState,
      CONTROL_STATE: controlState,
      ACTIVE_GATE: activeGate,
      SOURCES_COUNT: sources.length,
      CLAIMS_COUNT: claims.length,
      EVIDENCE_COUNT: evidence.length,
      OPEN_GAPS_COUNT: openGaps.length,
      OPEN_CONFLICTS_COUNT: openConflicts.length,
      LAST_ERROR: null,
      UPDATED_AT: new Date().toISOString(),
    });
  };

  // ---------------------------------------------------------------------------
  // Stage 1: EC-01 Source Intake & Staging (Store 1)
  // ---------------------------------------------------------------------------
  const sourceId = formatId<SourceId>('SRCE', 1);
  const source = await repos.sources.upsert({
    SOURCE_ID: sourceId,
    USER_ID: input.userId,
    SOURCE_TYPE: input.sourceType,
    FILE_NAME: input.sourceFileName,
    DRIVE_FILE_ID: null,
    STORAGE_PATH: `CareerFlow/Users/${input.userId}/Store_1_Intake/${input.sourceFileName}`,
    EXTRACTION_STATUS: 'EXTRACTED',
    INGESTED_AT: new Date().toISOString(),
  });
  await appendAudit(
    source.SOURCE_ID,
    'SOURCES',
    'CREATE',
    'SYSTEM_N8N',
    'EC-01 source ingested',
  );
  await saveCheckpoint('EC01_SOURCE_STAGED', 'RUNNING', null);

  // ---------------------------------------------------------------------------
  // Stage 2: EC-02 Normalization, Evidence & Claim Extraction (AI Gateway)
  // ---------------------------------------------------------------------------
  const ec02Envelope = await gateway.execute(
    {
      traceId: `trace-${input.userId}-ec02`,
      userId: input.userId,
      taskKey: 'P01_EC02_EXTRACT',
      capability: 'structured-extraction',
      systemInstruction: input.systemKernel,
      userPrompt: `Extract atomic evidence and decomposed claims from source ${source.SOURCE_ID}:\n\n${input.sourceText}`,
    },
    Ec02ExtractionPayloadSchema,
  );
  providersUsed.push({
    stage: 'EC-02',
    provider: ec02Envelope.provider,
    model: ec02Envelope.model,
    usedFallback: ec02Envelope.usedFallback,
  });

  let evidenceSeq = 1;
  const createdEvidence: EvidenceRecord[] = [];
  for (const item of ec02Envelope.payload.evidence) {
    const evidenceId = formatId<EvidenceId>('EVDS', evidenceSeq++);
    const record = await repos.evidence.upsert({
      EVIDENCE_ID: evidenceId,
      USER_ID: input.userId,
      SOURCE_ID: source.SOURCE_ID,
      RELATED_CLAIM_ID: null,
      ORIGIN: 'DOCUMENTARY_SOURCE',
      STATEMENT: item.statement,
      ATTRIBUTION_SCOPE: item.attribution_scope,
      START_DATE: item.start_date,
      END_DATE: item.end_date,
      TEMPORAL_PRECISION: item.temporal_precision,
      METRIC_VALUE: item.metric_value,
      METRIC_UNIT: item.metric_unit,
      METRIC_QUALIFIER: item.metric_qualifier,
      VERIFICATION_STATUS: 'VERIFIED',
      CREATED_AT: new Date().toISOString(),
    });
    createdEvidence.push(record);
    await appendAudit(
      record.EVIDENCE_ID,
      'EVIDENCE',
      'CREATE',
      'AI_EXECUTION',
      'EC-02 extraction',
    );
  }

  let claimSeq = 1;
  const createdClaims: ClaimRecord[] = [];
  for (const item of ec02Envelope.payload.claims) {
    const claimId = formatId<ClaimId>('CLAM', claimSeq++);
    const mappedEvidenceIds = item.evidence_indices.map((idx) => {
      const ev = createdEvidence[idx];
      if (!ev) {
        throw new Error(
          `EC-02 claim referenced out-of-bounds evidence index ${idx}.`,
        );
      }
      return ev.EVIDENCE_ID;
    });

    const record = await repos.claims.upsert({
      CLAIM_ID: claimId,
      USER_ID: input.userId,
      CLAIM_TYPE: item.claim_type,
      SUBJECT: item.subject,
      ORGANIZATION: item.organization,
      PROPOSITION: item.proposition,
      ATTRIBUTION_SCOPE: item.attribution_scope,
      START_DATE: item.start_date,
      END_DATE: item.end_date,
      TEMPORAL_PRECISION: item.temporal_precision,
      SUPPORTING_EVIDENCE_IDS: mappedEvidenceIds,
      VERIFICATION_STATE: 'VERIFIED',
      CREATED_AT: new Date().toISOString(),
    });
    createdClaims.push(record);
    await appendAudit(
      record.CLAIM_ID,
      'CLAIMS',
      'CREATE',
      'AI_EXECUTION',
      'EC-02 decomposition',
    );
  }
  await saveCheckpoint('EC02_CLAIMS_EXTRACTED', 'RUNNING', null);

  // ---------------------------------------------------------------------------
  // Stage 3: EC-03 Epistemic Gap Detection & M08 Interview Turn Resolution
  // ---------------------------------------------------------------------------
  const ec03Envelope = await gateway.execute(
    {
      traceId: `trace-${input.userId}-ec03`,
      userId: input.userId,
      taskKey: 'P01_EC03_GAP_AUDIT',
      capability: 'epistemic-audit',
      systemInstruction: input.systemKernel,
      userPrompt: `Audit claims for missing temporal, metric, or attribution dimensions:\n${JSON.stringify(createdClaims)}`,
    },
    Ec03GapDetectionPayloadSchema,
  );
  providersUsed.push({
    stage: 'EC-03',
    provider: ec03Envelope.provider,
    model: ec03Envelope.model,
    usedFallback: ec03Envelope.usedFallback,
  });

  let gapSeq = 1;
  const allGaps: GapRecord[] = [];
  for (const item of ec03Envelope.payload.gaps) {
    const targetClaim = createdClaims[item.claim_index];
    if (!targetClaim) {
      throw new Error(
        `EC-03 gap referenced out-of-bounds claim index ${item.claim_index}.`,
      );
    }
    const gapId = formatId<GapId>('GAP', gapSeq++);
    const turn = input.interviewTurns?.[gapId];

    if (turn) {
      const userEvidenceId = formatId<EvidenceId>('EVDS', evidenceSeq++);
      const userEvidence = await repos.evidence.upsert({
        EVIDENCE_ID: userEvidenceId,
        USER_ID: input.userId,
        SOURCE_ID: null,
        RELATED_CLAIM_ID: targetClaim.CLAIM_ID,
        ORIGIN: 'USER_STATEMENT',
        STATEMENT: turn.user_statement,
        ATTRIBUTION_SCOPE: turn.attribution_confirmed,
        START_DATE: turn.temporal_bounds.start_date,
        END_DATE: turn.temporal_bounds.end_date,
        TEMPORAL_PRECISION: turn.temporal_bounds.precision,
        METRIC_VALUE: turn.metric_dimension.value,
        METRIC_UNIT: turn.metric_dimension.unit,
        METRIC_QUALIFIER: turn.metric_dimension.qualifier,
        VERIFICATION_STATUS: 'VERIFIED',
        CREATED_AT: new Date().toISOString(),
      });
      createdEvidence.push(userEvidence);
      await appendAudit(
        userEvidence.EVIDENCE_ID,
        'EVIDENCE',
        'CREATE',
        'HUMAN_USER',
        `M08 interview turn resolved ${gapId}`,
      );

      const resolvedGap = await repos.gaps.upsert({
        GAP_ID: gapId,
        USER_ID: input.userId,
        RELATED_CLAIM_ID: targetClaim.CLAIM_ID,
        GAP_TYPE: item.gap_type,
        PRIORITY: item.priority,
        SUBJECT: item.subject,
        SCOPE: item.scope,
        MISSING_DIMENSION: item.missing_dimension,
        TECHNICAL_PROMPT: item.technical_prompt,
        STATUS: 'RESOLVED',
        RESOLVED_BY_EVIDENCE_ID: userEvidence.EVIDENCE_ID,
        CREATED_AT: new Date().toISOString(),
        RESOLVED_AT: new Date().toISOString(),
      });
      allGaps.push(resolvedGap);
      await appendAudit(
        gapId,
        'GAPS',
        'UPDATE',
        'HUMAN_USER',
        'Gap closed via M08 turn',
      );
    } else {
      const openGap = await repos.gaps.upsert({
        GAP_ID: gapId,
        USER_ID: input.userId,
        RELATED_CLAIM_ID: targetClaim.CLAIM_ID,
        GAP_TYPE: item.gap_type,
        PRIORITY: item.priority,
        SUBJECT: item.subject,
        SCOPE: item.scope,
        MISSING_DIMENSION: item.missing_dimension,
        TECHNICAL_PROMPT: item.technical_prompt,
        STATUS: 'OPEN',
        RESOLVED_BY_EVIDENCE_ID: null,
        CREATED_AT: new Date().toISOString(),
        RESOLVED_AT: null,
      });
      allGaps.push(openGap);
      await appendAudit(
        gapId,
        'GAPS',
        'CREATE',
        'AI_EXECUTION',
        'EC-03 epistemic gap opened',
      );
    }
  }

  const remainingOpenGaps = await repos.gaps.listOpenByUser(input.userId);
  if (remainingOpenGaps.length > 0 && !input.autoApproveGates) {
    const haltedState = await saveCheckpoint(
      'EC03_AWAITING_M08_INTERVIEW',
      'WAITING_FOR_HUMAN',
      'GATE_A_DISCOVERY',
    );
    return {
      finalState: haltedState,
      sources: [source],
      evidence: createdEvidence,
      claims: createdClaims,
      gaps: allGaps,
      profile: [],
      skills: [],
      representations: [],
      providersUsed,
    };
  }

  // ---------------------------------------------------------------------------
  // Stage 4: EC-04 Consistency & Conflict Gate Check (Invariant G16)
  // ---------------------------------------------------------------------------
  const openConflicts = await repos.conflicts.listOpenByUser(input.userId);
  if (openConflicts.length > 0 && !input.autoApproveGates) {
    const haltedState = await saveCheckpoint(
      'EC04_CONFLICTS_PENDING_GATE_B',
      'WAITING_FOR_HUMAN',
      'GATE_B_CONFLICTS',
    );
    return {
      finalState: haltedState,
      sources: [source],
      evidence: createdEvidence,
      claims: createdClaims,
      gaps: allGaps,
      profile: [],
      skills: [],
      representations: [],
      providersUsed,
    };
  }

  // ---------------------------------------------------------------------------
  // Stage 5: EC-05 Canonical PSOT & Skills Synthesis (Store 3 / Gate C)
  // ---------------------------------------------------------------------------
  const ec05Envelope = await gateway.execute(
    {
      traceId: `trace-${input.userId}-ec05`,
      userId: input.userId,
      taskKey: 'P01_EC05_PSOT_SYNTHESIS',
      capability: 'synthesis-drafting',
      systemInstruction: input.systemKernel,
      userPrompt: `Synthesize canonical PSOT career_profile and skills strictly from verified claims and evidence:\nClaims: ${JSON.stringify(createdClaims)}\nEvidence: ${JSON.stringify(createdEvidence)}`,
    },
    Ec05PsotSynthesisPayloadSchema,
  );
  providersUsed.push({
    stage: 'EC-05',
    provider: ec05Envelope.provider,
    model: ec05Envelope.model,
    usedFallback: ec05Envelope.usedFallback,
  });

  let profileSeq = 1;
  const createdProfile: CareerProfileRecord[] = [];
  for (const entry of ec05Envelope.payload.profile_entries) {
    const psotId = formatId<ProfileId>('PROF', profileSeq++);
    const record = await repos.careerProfile.upsert({
      PSOT_ID: psotId,
      USER_ID: input.userId,
      ENTITY_TYPE: entry.entity_type,
      TITLE: entry.title,
      ORGANIZATION: entry.organization,
      LOCATION: entry.location,
      START_DATE: entry.start_date,
      END_DATE: entry.end_date,
      TEMPORAL_PRECISION: entry.temporal_precision,
      CANONICAL_STATEMENT: entry.canonical_statement,
      ATTRIBUTION_SCOPE: entry.attribution_scope,
      PROVENANCE_CLAIM_IDS: entry.provenance_claim_ids,
      PROVENANCE_EVIDENCE_IDS: entry.provenance_evidence_ids,
      STATUS: 'ACTIVE',
      PROMOTED_AT: new Date().toISOString(),
    });
    createdProfile.push(record);
    await appendAudit(
      record.PSOT_ID,
      'CAREER_PROFILE',
      'PROMOTE',
      'HUMAN_USER',
      'Gate C PSOT promotion approved',
    );
  }

  let skillSeq = 1;
  const createdSkills: SkillRecord[] = [];
  for (const skill of ec05Envelope.payload.skills) {
    const skillId = formatId<SkillId>('SKIL', skillSeq++);
    const record = await repos.skills.upsert({
      SKILL_ID: skillId,
      USER_ID: input.userId,
      SKILL_NAME: skill.skill_name,
      CATEGORY: skill.category,
      EVIDENCED_DEPTH: skill.evidenced_depth,
      PROVENANCE_EVIDENCE_IDS: skill.provenance_evidence_ids,
      STATUS: 'ACTIVE',
      UPDATED_AT: new Date().toISOString(),
    });
    createdSkills.push(record);
    await appendAudit(
      record.SKILL_ID,
      'SKILLS',
      'PROMOTE',
      'HUMAN_USER',
      'Skill promoted to PSOT',
    );
  }

  // ---------------------------------------------------------------------------
  // Stage 6: EC-06 Master Resume Representation Derivation & Gate D Freeze
  // ---------------------------------------------------------------------------
  const representationId = formatId<RepresentationId>('REPR', 1);
  const experienceMarkdown = createdProfile
    .map(
      (p) =>
        `### ${p.TITLE}${p.ORGANIZATION ? ` — ${p.ORGANIZATION}` : ''}\n- ${p.CANONICAL_STATEMENT}`,
    )
    .join('\n\n');

  const representation = await repos.representations.upsert({
    REPRESENTATION_ID: representationId,
    USER_ID: input.userId,
    RESUME_VERSION: input.resumeVersion,
    SECTION: 'EXPERIENCE',
    CONTENT_MARKDOWN: experienceMarkdown,
    SOURCE_PSOT_IDS: createdProfile.map((p) => p.PSOT_ID),
    SOURCE_SKILL_IDS: createdSkills.map((s) => s.SKILL_ID),
    AUDIT_STATUS: 'APPROVED_GATE_D',
    ARTIFACT_DRIVE_PATH: `CareerFlow/Users/${input.userId}/Store_4_Master_Resumes/Master_Resume_${input.resumeVersion}.md`,
    CREATED_AT: new Date().toISOString(),
  });
  await appendAudit(
    representation.REPRESENTATION_ID,
    'REPRESENTATIONS',
    'GATE_APPROVAL',
    'HUMAN_USER',
    `Gate D approved & frozen (${input.resumeVersion})`,
  );

  const finalState = await saveCheckpoint(
    'EC08_COMPLETED_AND_FROZEN',
    'COMPLETED',
    null,
    'FROZEN',
  );

  return {
    finalState,
    sources: [source],
    evidence: createdEvidence,
    claims: createdClaims,
    gaps: allGaps,
    profile: createdProfile,
    skills: createdSkills,
    representations: [representation],
    providersUsed,
  };
}
