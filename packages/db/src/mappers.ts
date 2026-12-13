import {
  CareerProfileRecordSchema,
  ChangeLogRecordSchema,
  ClaimRecordSchema,
  ConflictRecordSchema,
  EvidenceRecordSchema,
  GapRecordSchema,
  RepresentationRecordSchema,
  RuntimeStateRecordSchema,
  SkillRecordSchema,
  SourceRecordSchema,
  UserRecordSchema,
  type CareerProfileRecord,
  type ChangeLogRecord,
  type ClaimRecord,
  type ConflictRecord,
  type EvidenceRecord,
  type GapRecord,
  type RepresentationRecord,
  type RuntimeStateRecord,
  type SkillRecord,
  type SourceRecord,
  type UserRecord,
} from '@careerflow/contracts';

export type DbRow = Record<string, unknown>;

/**
 * Normalizes PostgreSQL TIMESTAMPTZ strings (e.g. "2026-10-01 00:00:00+00")
 * into strict ISO-8601 offset strings expected by IsoTimestampSchema.
 */
export function normalizePgTimestamp(value: unknown): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value !== 'string') {
    throw new Error(
      `Expected timestamp string or Date, received ${typeof value}.`,
    );
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid PostgreSQL timestamp value: "${value}".`);
  }
  return parsed.toISOString();
}

function normalizeNullablePgTimestamp(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return normalizePgTimestamp(value);
}

// -----------------------------------------------------------------------------
// 1. USERS
// -----------------------------------------------------------------------------

export function mapUserRowToContract(row: DbRow): UserRecord {
  return UserRecordSchema.parse({
    USER_ID: row['user_id'],
    FULL_NAME: row['full_name'],
    PRIMARY_EMAIL: row['primary_email'],
    PRIMARY_MARKET: row['primary_market'],
    STATUS: row['status'],
    CREATED_AT: normalizePgTimestamp(row['created_at']),
  });
}

export function mapUserContractToRow(record: UserRecord): DbRow {
  const valid = UserRecordSchema.parse(record);
  return {
    user_id: valid.USER_ID,
    full_name: valid.FULL_NAME,
    primary_email: valid.PRIMARY_EMAIL,
    primary_market: valid.PRIMARY_MARKET,
    status: valid.STATUS,
    created_at: valid.CREATED_AT,
  };
}

// -----------------------------------------------------------------------------
// 2. SOURCES
// -----------------------------------------------------------------------------

export function mapSourceRowToContract(row: DbRow): SourceRecord {
  return SourceRecordSchema.parse({
    SOURCE_ID: row['source_id'],
    USER_ID: row['user_id'],
    SOURCE_TYPE: row['source_type'],
    FILE_NAME: row['file_name'],
    DRIVE_FILE_ID: row['drive_file_id'] ?? null,
    STORAGE_PATH: row['storage_path'],
    EXTRACTION_STATUS: row['extraction_status'],
    INGESTED_AT: normalizePgTimestamp(row['ingested_at']),
  });
}

export function mapSourceContractToRow(record: SourceRecord): DbRow {
  const valid = SourceRecordSchema.parse(record);
  return {
    source_id: valid.SOURCE_ID,
    user_id: valid.USER_ID,
    source_type: valid.SOURCE_TYPE,
    file_name: valid.FILE_NAME,
    drive_file_id: valid.DRIVE_FILE_ID,
    storage_path: valid.STORAGE_PATH,
    extraction_status: valid.EXTRACTION_STATUS,
    ingested_at: valid.INGESTED_AT,
  };
}

// -----------------------------------------------------------------------------
// 3. EVIDENCE
// -----------------------------------------------------------------------------

export function mapEvidenceRowToContract(row: DbRow): EvidenceRecord {
  return EvidenceRecordSchema.parse({
    EVIDENCE_ID: row['evidence_id'],
    USER_ID: row['user_id'],
    SOURCE_ID: row['source_id'] ?? null,
    RELATED_CLAIM_ID: row['related_claim_id'] ?? null,
    ORIGIN: row['origin'],
    STATEMENT: row['statement'],
    ATTRIBUTION_SCOPE: row['attribution_scope'],
    START_DATE: row['start_date'] ?? null,
    END_DATE: row['end_date'] ?? null,
    TEMPORAL_PRECISION: row['temporal_precision'],
    METRIC_VALUE: row['metric_value'] ?? null,
    METRIC_UNIT: row['metric_unit'] ?? null,
    METRIC_QUALIFIER: row['metric_qualifier'],
    VERIFICATION_STATUS: row['verification_status'],
    CREATED_AT: normalizePgTimestamp(row['created_at']),
  });
}

export function mapEvidenceContractToRow(record: EvidenceRecord): DbRow {
  const valid = EvidenceRecordSchema.parse(record);
  return {
    evidence_id: valid.EVIDENCE_ID,
    user_id: valid.USER_ID,
    source_id: valid.SOURCE_ID,
    related_claim_id: valid.RELATED_CLAIM_ID,
    origin: valid.ORIGIN,
    statement: valid.STATEMENT,
    attribution_scope: valid.ATTRIBUTION_SCOPE,
    start_date: valid.START_DATE,
    end_date: valid.END_DATE,
    temporal_precision: valid.TEMPORAL_PRECISION,
    metric_value: valid.METRIC_VALUE,
    metric_unit: valid.METRIC_UNIT,
    metric_qualifier: valid.METRIC_QUALIFIER,
    verification_status: valid.VERIFICATION_STATUS,
    created_at: valid.CREATED_AT,
  };
}

// -----------------------------------------------------------------------------
// 4. CLAIMS
// -----------------------------------------------------------------------------

export function mapClaimRowToContract(row: DbRow): ClaimRecord {
  return ClaimRecordSchema.parse({
    CLAIM_ID: row['claim_id'],
    USER_ID: row['user_id'],
    CLAIM_TYPE: row['claim_type'],
    SUBJECT: row['subject'],
    ORGANIZATION: row['organization'] ?? null,
    PROPOSITION: row['proposition'],
    ATTRIBUTION_SCOPE: row['attribution_scope'],
    START_DATE: row['start_date'] ?? null,
    END_DATE: row['end_date'] ?? null,
    TEMPORAL_PRECISION: row['temporal_precision'],
    SUPPORTING_EVIDENCE_IDS: row['supporting_evidence_ids'] ?? [],
    VERIFICATION_STATE: row['verification_state'],
    CREATED_AT: normalizePgTimestamp(row['created_at']),
  });
}

export function mapClaimContractToRow(record: ClaimRecord): DbRow {
  const valid = ClaimRecordSchema.parse(record);
  return {
    claim_id: valid.CLAIM_ID,
    user_id: valid.USER_ID,
    claim_type: valid.CLAIM_TYPE,
    subject: valid.SUBJECT,
    organization: valid.ORGANIZATION,
    proposition: valid.PROPOSITION,
    attribution_scope: valid.ATTRIBUTION_SCOPE,
    start_date: valid.START_DATE,
    end_date: valid.END_DATE,
    temporal_precision: valid.TEMPORAL_PRECISION,
    supporting_evidence_ids: valid.SUPPORTING_EVIDENCE_IDS,
    verification_state: valid.VERIFICATION_STATE,
    created_at: valid.CREATED_AT,
  };
}

// -----------------------------------------------------------------------------
// 5. GAPS
// -----------------------------------------------------------------------------

export function mapGapRowToContract(row: DbRow): GapRecord {
  return GapRecordSchema.parse({
    GAP_ID: row['gap_id'],
    USER_ID: row['user_id'],
    RELATED_CLAIM_ID: row['related_claim_id'],
    GAP_TYPE: row['gap_type'],
    PRIORITY: row['priority'],
    SUBJECT: row['subject'],
    SCOPE: row['scope'] ?? null,
    MISSING_DIMENSION: row['missing_dimension'],
    TECHNICAL_PROMPT: row['technical_prompt'],
    STATUS: row['status'],
    RESOLVED_BY_EVIDENCE_ID: row['resolved_by_evidence_id'] ?? null,
    CREATED_AT: normalizePgTimestamp(row['created_at']),
    RESOLVED_AT: normalizeNullablePgTimestamp(row['resolved_at']),
  });
}

export function mapGapContractToRow(record: GapRecord): DbRow {
  const valid = GapRecordSchema.parse(record);
  return {
    gap_id: valid.GAP_ID,
    user_id: valid.USER_ID,
    related_claim_id: valid.RELATED_CLAIM_ID,
    gap_type: valid.GAP_TYPE,
    priority: valid.PRIORITY,
    subject: valid.SUBJECT,
    scope: valid.SCOPE,
    missing_dimension: valid.MISSING_DIMENSION,
    technical_prompt: valid.TECHNICAL_PROMPT,
    status: valid.STATUS,
    resolved_by_evidence_id: valid.RESOLVED_BY_EVIDENCE_ID,
    created_at: valid.CREATED_AT,
    resolved_at: valid.RESOLVED_AT,
  };
}

// -----------------------------------------------------------------------------
// 6. CONFLICTS
// -----------------------------------------------------------------------------

export function mapConflictRowToContract(row: DbRow): ConflictRecord {
  return ConflictRecordSchema.parse({
    CONFLICT_ID: row['conflict_id'],
    USER_ID: row['user_id'],
    CONFLICT_TYPE: row['conflict_type'],
    CLAIM_A_ID: row['claim_a_id'],
    CLAIM_B_ID: row['claim_b_id'] ?? null,
    EVIDENCE_A_ID: row['evidence_a_id'] ?? null,
    EVIDENCE_B_ID: row['evidence_b_id'] ?? null,
    DESCRIPTION: row['description'],
    RESOLUTION_STATUS: row['resolution_status'],
    RESOLUTION_NOTES: row['resolution_notes'] ?? null,
    CREATED_AT: normalizePgTimestamp(row['created_at']),
    RESOLVED_AT: normalizeNullablePgTimestamp(row['resolved_at']),
  });
}

export function mapConflictContractToRow(record: ConflictRecord): DbRow {
  const valid = ConflictRecordSchema.parse(record);
  return {
    conflict_id: valid.CONFLICT_ID,
    user_id: valid.USER_ID,
    conflict_type: valid.CONFLICT_TYPE,
    claim_a_id: valid.CLAIM_A_ID,
    claim_b_id: valid.CLAIM_B_ID,
    evidence_a_id: valid.EVIDENCE_A_ID,
    evidence_b_id: valid.EVIDENCE_B_ID,
    description: valid.DESCRIPTION,
    resolution_status: valid.RESOLUTION_STATUS,
    resolution_notes: valid.RESOLUTION_NOTES,
    created_at: valid.CREATED_AT,
    resolved_at: valid.RESOLVED_AT,
  };
}

// -----------------------------------------------------------------------------
// 7. CAREER_PROFILE (PSOT)
// -----------------------------------------------------------------------------

export function mapCareerProfileRowToContract(row: DbRow): CareerProfileRecord {
  return CareerProfileRecordSchema.parse({
    PSOT_ID: row['psot_id'],
    USER_ID: row['user_id'],
    ENTITY_TYPE: row['entity_type'],
    TITLE: row['title'],
    ORGANIZATION: row['organization'] ?? null,
    LOCATION: row['location'] ?? null,
    START_DATE: row['start_date'] ?? null,
    END_DATE: row['end_date'] ?? null,
    TEMPORAL_PRECISION: row['temporal_precision'],
    CANONICAL_STATEMENT: row['canonical_statement'],
    ATTRIBUTION_SCOPE: row['attribution_scope'],
    PROVENANCE_CLAIM_IDS: row['provenance_claim_ids'],
    PROVENANCE_EVIDENCE_IDS: row['provenance_evidence_ids'],
    STATUS: row['status'],
    PROMOTED_AT: normalizePgTimestamp(row['promoted_at']),
  });
}

export function mapCareerProfileContractToRow(
  record: CareerProfileRecord,
): DbRow {
  const valid = CareerProfileRecordSchema.parse(record);
  return {
    psot_id: valid.PSOT_ID,
    user_id: valid.USER_ID,
    entity_type: valid.ENTITY_TYPE,
    title: valid.TITLE,
    organization: valid.ORGANIZATION,
    location: valid.LOCATION,
    start_date: valid.START_DATE,
    end_date: valid.END_DATE,
    temporal_precision: valid.TEMPORAL_PRECISION,
    canonical_statement: valid.CANONICAL_STATEMENT,
    attribution_scope: valid.ATTRIBUTION_SCOPE,
    provenance_claim_ids: valid.PROVENANCE_CLAIM_IDS,
    provenance_evidence_ids: valid.PROVENANCE_EVIDENCE_IDS,
    status: valid.STATUS,
    promoted_at: valid.PROMOTED_AT,
  };
}

// -----------------------------------------------------------------------------
// 8. SKILLS
// -----------------------------------------------------------------------------

export function mapSkillRowToContract(row: DbRow): SkillRecord {
  return SkillRecordSchema.parse({
    SKILL_ID: row['skill_id'],
    USER_ID: row['user_id'],
    SKILL_NAME: row['skill_name'],
    CATEGORY: row['category'],
    EVIDENCED_DEPTH: row['evidenced_depth'],
    PROVENANCE_EVIDENCE_IDS: row['provenance_evidence_ids'],
    STATUS: row['status'],
    UPDATED_AT: normalizePgTimestamp(row['updated_at']),
  });
}

export function mapSkillContractToRow(record: SkillRecord): DbRow {
  const valid = SkillRecordSchema.parse(record);
  return {
    skill_id: valid.SKILL_ID,
    user_id: valid.USER_ID,
    skill_name: valid.SKILL_NAME,
    category: valid.CATEGORY,
    evidenced_depth: valid.EVIDENCED_DEPTH,
    provenance_evidence_ids: valid.PROVENANCE_EVIDENCE_IDS,
    status: valid.STATUS,
    updated_at: valid.UPDATED_AT,
  };
}

// -----------------------------------------------------------------------------
// 9. REPRESENTATIONS
// -----------------------------------------------------------------------------

export function mapRepresentationRowToContract(
  row: DbRow,
): RepresentationRecord {
  return RepresentationRecordSchema.parse({
    REPRESENTATION_ID: row['representation_id'],
    USER_ID: row['user_id'],
    RESUME_VERSION: row['resume_version'],
    SECTION: row['section'],
    CONTENT_MARKDOWN: row['content_markdown'],
    SOURCE_PSOT_IDS: row['source_psot_ids'] ?? [],
    SOURCE_SKILL_IDS: row['source_skill_ids'] ?? [],
    AUDIT_STATUS: row['audit_status'],
    ARTIFACT_DRIVE_PATH: row['artifact_drive_path'] ?? null,
    CREATED_AT: normalizePgTimestamp(row['created_at']),
  });
}

export function mapRepresentationContractToRow(
  record: RepresentationRecord,
): DbRow {
  const valid = RepresentationRecordSchema.parse(record);
  return {
    representation_id: valid.REPRESENTATION_ID,
    user_id: valid.USER_ID,
    resume_version: valid.RESUME_VERSION,
    section: valid.SECTION,
    content_markdown: valid.CONTENT_MARKDOWN,
    source_psot_ids: valid.SOURCE_PSOT_IDS,
    source_skill_ids: valid.SOURCE_SKILL_IDS,
    audit_status: valid.AUDIT_STATUS,
    artifact_drive_path: valid.ARTIFACT_DRIVE_PATH,
    created_at: valid.CREATED_AT,
  };
}

// -----------------------------------------------------------------------------
// 10. CHANGE_LOG (Append-Only Audit Ledger)
// -----------------------------------------------------------------------------

export function mapChangeLogRowToContract(row: DbRow): ChangeLogRecord {
  return ChangeLogRecordSchema.parse({
    CHANGE_ID: row['change_id'],
    USER_ID: row['user_id'],
    RECORD_ID: row['record_id'],
    TABLE_NAME: row['table_name'],
    CHANGE_TYPE: row['change_type'],
    ACTOR: row['actor'],
    REASON: row['reason'],
    PREVIOUS_STATE_HASH: row['previous_state_hash'] ?? null,
    TIMESTAMP: normalizePgTimestamp(row['timestamp']),
  });
}

export function mapChangeLogContractToRow(record: ChangeLogRecord): DbRow {
  const valid = ChangeLogRecordSchema.parse(record);
  return {
    change_id: valid.CHANGE_ID,
    user_id: valid.USER_ID,
    record_id: valid.RECORD_ID,
    table_name: valid.TABLE_NAME,
    change_type: valid.CHANGE_TYPE,
    actor: valid.ACTOR,
    reason: valid.REASON,
    previous_state_hash: valid.PREVIOUS_STATE_HASH,
    timestamp: valid.TIMESTAMP,
  };
}

// -----------------------------------------------------------------------------
// 11. RUNTIME_STATE
// -----------------------------------------------------------------------------

export function mapRuntimeStateRowToContract(row: DbRow): RuntimeStateRecord {
  return RuntimeStateRecordSchema.parse({
    CHECKPOINT_ID: row['checkpoint_id'],
    USER_ID: row['user_id'],
    PROCESS_ID: row['process_id'],
    LIFECYCLE_STATE: row['lifecycle_state'],
    WORKFLOW_STATE: row['workflow_state'],
    CONTROL_STATE: row['control_state'],
    ACTIVE_GATE: row['active_gate'] ?? null,
    SOURCES_COUNT: row['sources_count'],
    CLAIMS_COUNT: row['claims_count'],
    EVIDENCE_COUNT: row['evidence_count'],
    OPEN_GAPS_COUNT: row['open_gaps_count'],
    OPEN_CONFLICTS_COUNT: row['open_conflicts_count'],
    LAST_ERROR: row['last_error'] ?? null,
    UPDATED_AT: normalizePgTimestamp(row['updated_at']),
  });
}

export function mapRuntimeStateContractToRow(
  record: RuntimeStateRecord,
): DbRow {
  const valid = RuntimeStateRecordSchema.parse(record);
  return {
    checkpoint_id: valid.CHECKPOINT_ID,
    user_id: valid.USER_ID,
    process_id: valid.PROCESS_ID,
    lifecycle_state: valid.LIFECYCLE_STATE,
    workflow_state: valid.WORKFLOW_STATE,
    control_state: valid.CONTROL_STATE,
    active_gate: valid.ACTIVE_GATE,
    sources_count: valid.SOURCES_COUNT,
    claims_count: valid.CLAIMS_COUNT,
    evidence_count: valid.EVIDENCE_COUNT,
    open_gaps_count: valid.OPEN_GAPS_COUNT,
    open_conflicts_count: valid.OPEN_CONFLICTS_COUNT,
    last_error: valid.LAST_ERROR,
    updated_at: valid.UPDATED_AT,
  };
}
