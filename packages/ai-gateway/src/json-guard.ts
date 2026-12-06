import type { ZodType } from 'zod';

/**
 * Extracts and validates structured JSON output against a Zod schema (ADR-0001 Section 3).
 */
export function parseAndValidateJson<T>(
  rawText: string,
  schema: ZodType<T>,
  rejectRawMarkdownFences: boolean,
): T {
  const trimmed = rawText.trim();

  if (rejectRawMarkdownFences && trimmed.startsWith('```')) {
    throw new Error(
      'Provider returned markdown code fences despite strict JSON output policy.',
    );
  }

  const normalized = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(normalized);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Invalid JSON returned by AI provider: ${message}`);
  }

  const result = schema.safeParse(parsed);
  if (!result.success) {
    throw new Error(
      `Schema validation failed for AI provider output: ${result.error.message}`,
    );
  }

  return result.data;
}
