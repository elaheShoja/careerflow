import type { AiProvider, AiUsageMetrics } from '@careerflow/contracts';

export interface ProviderInvokeParams {
  model: string;
  apiKey: string;
  systemInstruction: string;
  userPrompt: string;
  temperature: number;
  maxOutputTokens?: number;
  baseUrl?: string;
}

export interface ProviderRawResult {
  rawText: string;
  model: string;
  usage: AiUsageMetrics;
}

export interface AiProviderAdapter {
  readonly provider: AiProvider;
  invoke(params: ProviderInvokeParams): Promise<ProviderRawResult>;
}

export interface AiGatewayRuntimeConfig {
  env?: Record<string, string | undefined>;
  adapters?: Partial<Record<AiProvider, AiProviderAdapter>>;
  baseUrls?: Partial<Record<AiProvider, string>>;
}
