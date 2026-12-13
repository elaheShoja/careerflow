import {
  UserIdSchema,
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
  type UserId,
  type UserRecord,
} from '@careerflow/contracts';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  mapCareerProfileContractToRow,
  mapCareerProfileRowToContract,
  mapChangeLogContractToRow,
  mapChangeLogRowToContract,
  mapClaimContractToRow,
  mapClaimRowToContract,
  mapConflictContractToRow,
  mapConflictRowToContract,
  mapEvidenceContractToRow,
  mapEvidenceRowToContract,
  mapGapContractToRow,
  mapGapRowToContract,
  mapRepresentationContractToRow,
  mapRepresentationRowToContract,
  mapRuntimeStateContractToRow,
  mapRuntimeStateRowToContract,
  mapSkillContractToRow,
  mapSkillRowToContract,
  mapSourceContractToRow,
  mapSourceRowToContract,
  mapUserContractToRow,
  mapUserRowToContract,
  type DbRow,
} from './mappers.js';

function assertNoDbError(
  error: { message: string } | null,
  context: string,
): void {
  if (error) {
    throw new Error(`[Supabase:${context}]${error.message}`);
  }
}

export interface P01RepositoryBundle {
  users: {
    getById(userId: UserId): Promise<UserRecord | null>;
    upsert(record: UserRecord): Promise<UserRecord>;
  };
  sources: {
    listByUser(userId: UserId): Promise<SourceRecord[]>;
    upsert(record: SourceRecord): Promise<SourceRecord>;
  };
  claims: {
    listByUser(userId: UserId): Promise<ClaimRecord[]>;
    upsert(record: ClaimRecord): Promise<ClaimRecord>;
  };
  evidence: {
    listByUser(userId: UserId): Promise<EvidenceRecord[]>;
    upsert(record: EvidenceRecord): Promise<EvidenceRecord>;
  };
  gaps: {
    listOpenByUser(userId: UserId): Promise<GapRecord[]>;
    upsert(record: GapRecord): Promise<GapRecord>;
  };
  conflicts: {
    listOpenByUser(userId: UserId): Promise<ConflictRecord[]>;
    upsert(record: ConflictRecord): Promise<ConflictRecord>;
  };
  careerProfile: {
    listActiveByUser(userId: UserId): Promise<CareerProfileRecord[]>;
    upsert(record: CareerProfileRecord): Promise<CareerProfileRecord>;
  };
  skills: {
    listActiveByUser(userId: UserId): Promise<SkillRecord[]>;
    upsert(record: SkillRecord): Promise<SkillRecord>;
  };
  representations: {
    listByUserAndVersion(
      userId: UserId,
      resumeVersion: string,
    ): Promise<RepresentationRecord[]>;
    upsert(record: RepresentationRecord): Promise<RepresentationRecord>;
  };
  changeLog: {
    append(record: ChangeLogRecord): Promise<ChangeLogRecord>;
    listByRecord(userId: UserId, recordId: string): Promise<ChangeLogRecord[]>;
  };
  runtimeState: {
    getLatestForProcess(
      userId: UserId,
      processId: RuntimeStateRecord['PROCESS_ID'],
    ): Promise<RuntimeStateRecord | null>;
    upsert(record: RuntimeStateRecord): Promise<RuntimeStateRecord>;
  };
}

/**
 * Instantiates user-scoped, contract-validated repositories for all P01 tables.
 */
export function createP01Repositories(
  supabase: SupabaseClient,
): P01RepositoryBundle {
  return {
    users: {
      async getById(userId: UserId): Promise<UserRecord | null> {
        const validUserId = UserIdSchema.parse(userId);
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('user_id', validUserId)
          .maybeSingle();
        assertNoDbError(error, 'users.getById');
        return data ? mapUserRowToContract(data as DbRow) : null;
      },

      async upsert(record: UserRecord): Promise<UserRecord> {
        const row = mapUserContractToRow(record);
        const { data, error } = await supabase
          .from('users')
          .upsert(row, { onConflict: 'user_id' })
          .select('*')
          .single();
        assertNoDbError(error, 'users.upsert');
        return mapUserRowToContract(data as DbRow);
      },
    },

    sources: {
      async listByUser(userId: UserId): Promise<SourceRecord[]> {
        const validUserId = UserIdSchema.parse(userId);
        const { data, error } = await supabase
          .from('sources')
          .select('*')
          .eq('user_id', validUserId)
          .order('source_id', { ascending: true });
        assertNoDbError(error, 'sources.listByUser');
        return ((data as DbRow[] | null) ?? []).map(mapSourceRowToContract);
      },

      async upsert(record: SourceRecord): Promise<SourceRecord> {
        const row = mapSourceContractToRow(record);
        const { data, error } = await supabase
          .from('sources')
          .upsert(row, { onConflict: 'source_id' })
          .select('*')
          .single();
        assertNoDbError(error, 'sources.upsert');
        return mapSourceRowToContract(data as DbRow);
      },
    },

    claims: {
      async listByUser(userId: UserId): Promise<ClaimRecord[]> {
        const validUserId = UserIdSchema.parse(userId);
        const { data, error } = await supabase
          .from('claims')
          .select('*')
          .eq('user_id', validUserId)
          .order('claim_id', { ascending: true });
        assertNoDbError(error, 'claims.listByUser');
        return ((data as DbRow[] | null) ?? []).map(mapClaimRowToContract);
      },

      async upsert(record: ClaimRecord): Promise<ClaimRecord> {
        const row = mapClaimContractToRow(record);
        const { data, error } = await supabase
          .from('claims')
          .upsert(row, { onConflict: 'claim_id' })
          .select('*')
          .single();
        assertNoDbError(error, 'claims.upsert');
        return mapClaimRowToContract(data as DbRow);
      },
    },

    evidence: {
      async listByUser(userId: UserId): Promise<EvidenceRecord[]> {
        const validUserId = UserIdSchema.parse(userId);
        const { data, error } = await supabase
          .from('evidence')
          .select('*')
          .eq('user_id', validUserId)
          .order('evidence_id', { ascending: true });
        assertNoDbError(error, 'evidence.listByUser');
        return ((data as DbRow[] | null) ?? []).map(mapEvidenceRowToContract);
      },

      async upsert(record: EvidenceRecord): Promise<EvidenceRecord> {
        const row = mapEvidenceContractToRow(record);
        const { data, error } = await supabase
          .from('evidence')
          .upsert(row, { onConflict: 'evidence_id' })
          .select('*')
          .single();
        assertNoDbError(error, 'evidence.upsert');
        return mapEvidenceRowToContract(data as DbRow);
      },
    },

    gaps: {
      async listOpenByUser(userId: UserId): Promise<GapRecord[]> {
        const validUserId = UserIdSchema.parse(userId);
        const { data, error } = await supabase
          .from('gaps')
          .select('*')
          .eq('user_id', validUserId)
          .eq('status', 'OPEN')
          .order('gap_id', { ascending: true });
        assertNoDbError(error, 'gaps.listOpenByUser');
        return ((data as DbRow[] | null) ?? []).map(mapGapRowToContract);
      },

      async upsert(record: GapRecord): Promise<GapRecord> {
        const row = mapGapContractToRow(record);
        const { data, error } = await supabase
          .from('gaps')
          .upsert(row, { onConflict: 'gap_id' })
          .select('*')
          .single();
        assertNoDbError(error, 'gaps.upsert');
        return mapGapRowToContract(data as DbRow);
      },
    },

    conflicts: {
      async listOpenByUser(userId: UserId): Promise<ConflictRecord[]> {
        const validUserId = UserIdSchema.parse(userId);
        const { data, error } = await supabase
          .from('conflicts')
          .select('*')
          .eq('user_id', validUserId)
          .in('resolution_status', ['OPEN', 'GATE_B_PENDING'])
          .order('conflict_id', { ascending: true });
        assertNoDbError(error, 'conflicts.listOpenByUser');
        return ((data as DbRow[] | null) ?? []).map(mapConflictRowToContract);
      },

      async upsert(record: ConflictRecord): Promise<ConflictRecord> {
        const row = mapConflictContractToRow(record);
        const { data, error } = await supabase
          .from('conflicts')
          .upsert(row, { onConflict: 'conflict_id' })
          .select('*')
          .single();
        assertNoDbError(error, 'conflicts.upsert');
        return mapConflictRowToContract(data as DbRow);
      },
    },

    careerProfile: {
      async listActiveByUser(userId: UserId): Promise<CareerProfileRecord[]> {
        const validUserId = UserIdSchema.parse(userId);
        const { data, error } = await supabase
          .from('career_profile')
          .select('*')
          .eq('user_id', validUserId)
          .eq('status', 'ACTIVE')
          .order('psot_id', { ascending: true });
        assertNoDbError(error, 'careerProfile.listActiveByUser');
        return ((data as DbRow[] | null) ?? []).map(
          mapCareerProfileRowToContract,
        );
      },

      async upsert(record: CareerProfileRecord): Promise<CareerProfileRecord> {
        const row = mapCareerProfileContractToRow(record);
        const { data, error } = await supabase
          .from('career_profile')
          .upsert(row, { onConflict: 'psot_id' })
          .select('*')
          .single();
        assertNoDbError(error, 'careerProfile.upsert');
        return mapCareerProfileRowToContract(data as DbRow);
      },
    },

    skills: {
      async listActiveByUser(userId: UserId): Promise<SkillRecord[]> {
        const validUserId = UserIdSchema.parse(userId);
        const { data, error } = await supabase
          .from('skills')
          .select('*')
          .eq('user_id', validUserId)
          .eq('status', 'ACTIVE')
          .order('skill_id', { ascending: true });
        assertNoDbError(error, 'skills.listActiveByUser');
        return ((data as DbRow[] | null) ?? []).map(mapSkillRowToContract);
      },

      async upsert(record: SkillRecord): Promise<SkillRecord> {
        const row = mapSkillContractToRow(record);
        const { data, error } = await supabase
          .from('skills')
          .upsert(row, { onConflict: 'skill_id' })
          .select('*')
          .single();
        assertNoDbError(error, 'skills.upsert');
        return mapSkillRowToContract(data as DbRow);
      },
    },

    representations: {
      async listByUserAndVersion(
        userId: UserId,
        resumeVersion: string,
      ): Promise<RepresentationRecord[]> {
        const validUserId = UserIdSchema.parse(userId);
        const { data, error } = await supabase
          .from('representations')
          .select('*')
          .eq('user_id', validUserId)
          .eq('resume_version', resumeVersion)
          .order('representation_id', { ascending: true });
        assertNoDbError(error, 'representations.listByUserAndVersion');
        return ((data as DbRow[] | null) ?? []).map(
          mapRepresentationRowToContract,
        );
      },

      async upsert(
        record: RepresentationRecord,
      ): Promise<RepresentationRecord> {
        const row = mapRepresentationContractToRow(record);
        const { data, error } = await supabase
          .from('representations')
          .upsert(row, { onConflict: 'representation_id' })
          .select('*')
          .single();
        assertNoDbError(error, 'representations.upsert');
        return mapRepresentationRowToContract(data as DbRow);
      },
    },

    changeLog: {
      async append(record: ChangeLogRecord): Promise<ChangeLogRecord> {
        const row = mapChangeLogContractToRow(record);
        const { data, error } = await supabase
          .from('change_log')
          .insert(row)
          .select('*')
          .single();
        assertNoDbError(error, 'changeLog.append');
        return mapChangeLogRowToContract(data as DbRow);
      },

      async listByRecord(
        userId: UserId,
        recordId: string,
      ): Promise<ChangeLogRecord[]> {
        const validUserId = UserIdSchema.parse(userId);
        const { data, error } = await supabase
          .from('change_log')
          .select('*')
          .eq('user_id', validUserId)
          .eq('record_id', recordId)
          .order('timestamp', { ascending: true });
        assertNoDbError(error, 'changeLog.listByRecord');
        return ((data as DbRow[] | null) ?? []).map(mapChangeLogRowToContract);
      },
    },

    runtimeState: {
      async getLatestForProcess(
        userId: UserId,
        processId: RuntimeStateRecord['PROCESS_ID'],
      ): Promise<RuntimeStateRecord | null> {
        const validUserId = UserIdSchema.parse(userId);
        const { data, error } = await supabase
          .from('runtime_state')
          .select('*')
          .eq('user_id', validUserId)
          .eq('process_id', processId)
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        assertNoDbError(error, 'runtimeState.getLatestForProcess');
        return data ? mapRuntimeStateRowToContract(data as DbRow) : null;
      },

      async upsert(record: RuntimeStateRecord): Promise<RuntimeStateRecord> {
        const row = mapRuntimeStateContractToRow(record);
        const { data, error } = await supabase
          .from('runtime_state')
          .upsert(row, { onConflict: 'checkpoint_id' })
          .select('*')
          .single();
        assertNoDbError(error, 'runtimeState.upsert');
        return mapRuntimeStateRowToContract(data as DbRow);
      },
    },
  };
}
