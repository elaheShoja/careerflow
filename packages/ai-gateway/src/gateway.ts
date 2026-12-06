import {
  AiExecutionRequestSchema,
  createAiExecutionEnvelopeSchema,
  type AiExecutionEnvelope,
  type AiExecutionRequest,
  type AiProvider,
  type AiRoutingPolicy,
} from '@careerflow/contracts';
import type { ZodType } from 'zod';
import { anthropicAdapter } from './adapters/anthropic.js';
import { geminiAdapter } from './adapters/gemini.js';
import { openaiAdapter } from './adapters/openai.js';
import { parseAndValidateJson } from './json-guard.js';
import {
  getRuntimeEnv,
  parseRoutingPolicy,
  resolveProviderCandidates,
} from './router.js';
import type {
  AiGatewayRuntimeConfig,
  AiProviderAdapter,
  ProviderInvokeParams,
} from './types.js';

export interface AiGateway {
  readonly policy: AiRoutingPolicy;
  execute<TPayload>(
    request: AiExecutionRequest,
    payloadSchema: ZodType<TPayload>,
  ): Promise<AiExecutionEnvelope<TPayload>>;
}

/**
 * Instantiates a provider-agnostic AI Gateway driven by AiRoutingPolicy (ADR-0001).
 */
export function createAiGateway(
  rawPolicy: AiRoutingPolicy | unknown,
  runtimeConfig: AiGatewayRuntimeConfig = {},
): AiGateway {
  const policy = parseRoutingPolicy(rawPolicy);
  const env = runtimeConfig.env ?? getRuntimeEnv();

  const adapters: Record<AiProvider, AiProviderAdapter> = {
    gemini: runtimeConfig.adapters?.gemini ?? geminiAdapter,
    anthropic: runtimeConfig.adapters?.anthropic ?? anthropicAdapter,
    openai: runtimeConfig.adapters?.openai ?? openaiAdapter,
  };

  return {
    policy,

    async execute<TPayload>(
      rawRequest: AiExecutionRequest,
      payloadSchema: ZodType<TPayload>,
    ): Promise<AiExecutionEnvelope<TPayload>> {
      const request = AiExecutionRequestSchema.parse(rawRequest);
      const candidates = resolveProviderCandidates(policy, request, env);

      if (candidates.length === 0) {
        throw new Error(
          `No enabled AI provider with configured credentials found for capability "${request.capability}" (task "${request.taskKey}").`,
        );
      }

      const envelopeSchema = createAiExecutionEnvelopeSchema(payloadSchema);
      const errors: string[] = [];

      for (const candidate of candidates) {
        const adapter = adapters[candidate.provider];
        const invokeParams: ProviderInvokeParams = {
          model: candidate.model,
          apiKey: candidate.apiKey,
          systemInstruction: request.systemInstruction,
          userPrompt: request.userPrompt,
          temperature: candidate.temperature,
        };

        if (request.maxOutputTokens !== undefined) {
          invokeParams.maxOutputTokens = request.maxOutputTokens;
        }
        const customBaseUrl = runtimeConfig.baseUrls?.[candidate.provider];
        if (customBaseUrl !== undefined) {
          invokeParams.baseUrl = customBaseUrl;
        }

        try {
          const rawResult = await adapter.invoke(invokeParams);
          const validatedPayload = parseAndValidateJson(
            rawResult.rawText,
            payloadSchema,
            policy.governance.rejectRawMarkdownFences,
          );

          const envelope: AiExecutionEnvelope<TPayload> = {
            traceId: request.traceId,
            userId: request.userId,
            taskKey: request.taskKey,
            capability: request.capability,
            provider: candidate.provider,
            model: rawResult.model,
            usedFallback: candidate.isFallback,
            payload: validatedPayload,
            usage: rawResult.usage,
            completedAt: new Date().toISOString(),
          };

          envelopeSchema.parse(envelope);
          return envelope;
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          errors.push(`[${candidate.provider}/${candidate.model}] ${message}`);
        }
      }

      throw new Error(
        `All candidate AI providers failed for task "${request.taskKey}" (${request.capability}): ${errors.join(' | ')}`,
      );
    },
  };
}
