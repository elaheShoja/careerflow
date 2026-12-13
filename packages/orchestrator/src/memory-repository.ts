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
  type UserId,
  type UserRecord,
} from '@careerflow/contracts';
import type { P01RepositoryBundle } from '@careerflow/db';

export interface InMemoryP01Store {
  users: Map<string, UserRecord>;
  sources: Map<string, SourceRecord>;
  claims: Map<string, ClaimRecord>;
  evidence: Map<string, EvidenceRecord>;
  gaps: Map<string, GapRecord>;
  conflicts: Map<string, ConflictRecord>;
  careerProfile: Map<string, CareerProfileRecord>;
  skills: Map<string, SkillRecord>;
  representations: Map<string, RepresentationRecord>;
  changeLog: ChangeLogRecord[];
  runtimeState: Map<string, RuntimeStateRecord>;
}

export function createInMemoryP01RepositoryBundle(): {
  store: InMemoryP01Store;
  repos: P01RepositoryBundle;
} {
  const store: InMemoryP01Store = {
    users: new Map(),
    sources: new Map(),
    claims: new Map(),
    evidence: new Map(),
    gaps: new Map(),
    conflicts: new Map(),
    careerProfile: new Map(),
    skills: new Map(),
    representations: new Map(),
    changeLog: [],
    runtimeState: new Map(),
  };

  const repos: P01RepositoryBundle = {
    users: {
      async getById(userId: UserId): Promise<UserRecord | null> {
        return store.users.get(userId) ?? null;
      },
      async upsert(record: UserRecord): Promise<UserRecord> {
        const valid = UserRecordSchema.parse(record);
        store.users.set(valid.USER_ID, valid);
        return valid;
      },
    },

    sources: {
      async listByUser(userId: UserId): Promise<SourceRecord[]> {
        return [...store.sources.values()].filter((r) => r.USER_ID === userId);
      },
      async upsert(record: SourceRecord): Promise<SourceRecord> {
        const valid = SourceRecordSchema.parse(record);
        store.sources.set(valid.SOURCE_ID, valid);
        return valid;
      },
    },

    claims: {
      async listByUser(userId: UserId): Promise<ClaimRecord[]> {
        return [...store.claims.values()].filter((r) => r.USER_ID === userId);
      },
      async upsert(record: ClaimRecord): Promise<ClaimRecord> {
        const valid = ClaimRecordSchema.parse(record);
        store.claims.set(valid.CLAIM_ID, valid);
        return valid;
      },
    },

    evidence: {
      async listByUser(userId: UserId): Promise<EvidenceRecord[]> {
        return [...store.evidence.values()].filter((r) => r.USER_ID === userId);
      },
      async upsert(record: EvidenceRecord): Promise<EvidenceRecord> {
        const valid = EvidenceRecordSchema.parse(record);
        store.evidence.set(valid.EVIDENCE_ID, valid);
        return valid;
      },
    },

    gaps: {
      async listOpenByUser(userId: UserId): Promise<GapRecord[]> {
        return [...store.gaps.values()].filter(
          (r) => r.USER_ID === userId && r.STATUS === 'OPEN',
        );
      },
      async upsert(record: GapRecord): Promise<GapRecord> {
        const valid = GapRecordSchema.parse(record);
        store.gaps.set(valid.GAP_ID, valid);
        return valid;
      },
    },

    conflicts: {
      async listOpenByUser(userId: UserId): Promise<ConflictRecord[]> {
        return [...store.conflicts.values()].filter(
          (r) =>
            r.USER_ID === userId &&
            (r.RESOLUTION_STATUS === 'OPEN' ||
              r.RESOLUTION_STATUS === 'GATE_B_PENDING'),
        );
      },
      async upsert(record: ConflictRecord): Promise<ConflictRecord> {
        const valid = ConflictRecordSchema.parse(record);
        store.conflicts.set(valid.CONFLICT_ID, valid);
        return valid;
      },
    },

    careerProfile: {
      async listActiveByUser(userId: UserId): Promise<CareerProfileRecord[]> {
        return [...store.careerProfile.values()].filter(
          (r) => r.USER_ID === userId && r.STATUS === 'ACTIVE',
        );
      },
      async upsert(record: CareerProfileRecord): Promise<CareerProfileRecord> {
        const valid = CareerProfileRecordSchema.parse(record);
        store.careerProfile.set(valid.PSOT_ID, valid);
        return valid;
      },
    },

    skills: {
      async listActiveByUser(userId: UserId): Promise<SkillRecord[]> {
        return [...store.skills.values()].filter(
          (r) => r.USER_ID === userId && r.STATUS === 'ACTIVE',
        );
      },
      async upsert(record: SkillRecord): Promise<SkillRecord> {
        const valid = SkillRecordSchema.parse(record);
        store.skills.set(valid.SKILL_ID, valid);
        return valid;
      },
    },

    representations: {
      async listByUserAndVersion(
        userId: UserId,
        resumeVersion: string,
      ): Promise<RepresentationRecord[]> {
        return [...store.representations.values()].filter(
          (r) => r.USER_ID === userId && r.RESUME_VERSION === resumeVersion,
        );
      },
      async upsert(
        record: RepresentationRecord,
      ): Promise<RepresentationRecord> {
        const valid = RepresentationRecordSchema.parse(record);
        store.representations.set(valid.REPRESENTATION_ID, valid);
        return valid;
      },
    },

    changeLog: {
      async append(record: ChangeLogRecord): Promise<ChangeLogRecord> {
        const valid = ChangeLogRecordSchema.parse(record);
        if (
          store.changeLog.some(
            (existing) => existing.CHANGE_ID === valid.CHANGE_ID,
          )
        ) {
          throw new Error(
            `Duplicate CHANGE_ID "${valid.CHANGE_ID}" violates append-only ledger.`,
          );
        }
        store.changeLog.push(valid);
        return valid;
      },
      async listByRecord(
        userId: UserId,
        recordId: string,
      ): Promise<ChangeLogRecord[]> {
        return store.changeLog.filter(
          (r) => r.USER_ID === userId && r.RECORD_ID === recordId,
        );
      },
    },

    runtimeState: {
      async getLatestForProcess(
        userId: UserId,
        processId: RuntimeStateRecord['PROCESS_ID'],
      ): Promise<RuntimeStateRecord | null> {
        const matching = [...store.runtimeState.values()].filter(
          (r) => r.USER_ID === userId && r.PROCESS_ID === processId,
        );
        return matching.at(-1) ?? null;
      },
      async upsert(record: RuntimeStateRecord): Promise<RuntimeStateRecord> {
        const valid = RuntimeStateRecordSchema.parse(record);
        store.runtimeState.set(valid.CHECKPOINT_ID, valid);
        return valid;
      },
    },
  };

  return { store, repos };
}
