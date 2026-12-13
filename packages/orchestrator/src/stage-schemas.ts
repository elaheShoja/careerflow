import {
  AttributionScopeSchema,
  CareerProfileRecordSchema,
  ClaimRecordSchema,
  EvidenceRecordSchema,
  GapPrioritySchema,
  GapTypeSchema,
  MetricQualifierSchema,
  SkillRecordSchema,
  TemporalPrecisionSchema,
} from '@careerflow/contracts';
import { z } from 'zod';

/**
 * EC-02 / M05 Structured Extraction Payload (Source -> Evidence + Claims)
 */
export const Ec02ExtractionPayloadSchema = z.object({
  evidence: z
    .array(
      z.object({
        statement: z.string().min(1),
        attribution_scope: AttributionScopeSchema,
        start_date: z.string().nullable(),
        end_date: z.string().nullable(),
        temporal_precision: TemporalPrecisionSchema,
        metric_value: z.string().nullable(),
        metric_unit: z.string().nullable(),
        metric_qualifier: MetricQualifierSchema,
      }),
    )
    .min(1),
  claims: z
    .array(
      z.object({
        claim_type: ClaimRecordSchema.shape.CLAIM_TYPE,
        subject: z.string().min(1),
        organization: z.string().nullable(),
        proposition: z.string().min(1),
        attribution_scope: AttributionScopeSchema,
        start_date: z.string().nullable(),
        end_date: z.string().nullable(),
        temporal_precision: TemporalPrecisionSchema,
        evidence_indices: z.array(z.number().int().nonnegative()).min(1),
      }),
    )
    .min(1),
});
export type Ec02ExtractionPayload = z.infer<typeof Ec02ExtractionPayloadSchema>;

/**
 * EC-03 / M07 Epistemic Gap Detection Payload
 */
export const Ec03GapDetectionPayloadSchema = z.object({
  gaps: z.array(
    z.object({
      claim_index: z.number().int().nonnegative(),
      gap_type: GapTypeSchema,
      priority: GapPrioritySchema,
      subject: z.string().min(1),
      scope: z.string().nullable(),
      missing_dimension: z.string().min(1),
      technical_prompt: z.string().min(1),
    }),
  ),
});
export type Ec03GapDetectionPayload = z.infer<
  typeof Ec03GapDetectionPayloadSchema
>;

/**
 * EC-05 / M09-M11 Canonical PSOT & Skills Synthesis Payload
 */
export const Ec05PsotSynthesisPayloadSchema = z.object({
  profile_entries: z
    .array(
      z.object({
        entity_type: CareerProfileRecordSchema.shape.ENTITY_TYPE,
        title: z.string().min(1),
        organization: z.string().nullable(),
        location: z.string().nullable(),
        start_date: z.string().nullable(),
        end_date: z.string().nullable(),
        temporal_precision: TemporalPrecisionSchema,
        canonical_statement: z.string().min(1),
        attribution_scope: AttributionScopeSchema,
        provenance_claim_ids: z.array(ClaimRecordSchema.shape.CLAIM_ID).min(1),
        provenance_evidence_ids: z
          .array(EvidenceRecordSchema.shape.EVIDENCE_ID)
          .min(1),
      }),
    )
    .min(1),
  skills: z.array(
    z.object({
      skill_name: z.string().min(1),
      category: SkillRecordSchema.shape.CATEGORY,
      evidenced_depth: SkillRecordSchema.shape.EVIDENCED_DEPTH,
      provenance_evidence_ids: z
        .array(EvidenceRecordSchema.shape.EVIDENCE_ID)
        .min(1),
    }),
  ),
});
export type Ec05PsotSynthesisPayload = z.infer<
  typeof Ec05PsotSynthesisPayloadSchema
>;
