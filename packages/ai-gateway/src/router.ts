import {
  AiRoutingPolicySchema,
  type AiExecutionRequest,
  type AiProvider,
  type AiRoutingPolicy,
} from '@careerflow/contracts';

export interface ResolvedProviderCandidate {
  provider: AiProvider;
  model: string;
  apiKey: string;
  temperature: number;
  isFallback: boolean;
}

/**
 * Reads runtime environment variables safely without requiring @types/node.
 */
export function getRuntimeEnv(): Record<string, string | undefined> {
  const maybeProcess = (
    globalThis as { process?: { env?: Record<string, string | undefined> } }
  ).process;
  return maybeProcess?.env ?? {};
}

/**
 * Validates and loads an AiRoutingPolicy object (ADR-0001).
 */
export function parseRoutingPolicy(rawPolicy: unknown): AiRoutingPolicy {
  return AiRoutingPolicySchema.parse(rawPolicy);
}

/**
 * Resolves ordered provider execution candidates for a request based on
 * capability rules, optional provider override, and runtime environment keys.
 */
export function resolveProviderCandidates(
  policy: AiRoutingPolicy,
  request: AiExecutionRequest,
  env: Record<string, string | undefined> = getRuntimeEnv(),
): ResolvedProviderCandidate[] {
  const capabilityRule = policy.capabilities[request.capability];
  if (!capabilityRule) {
    throw new Error(
      `No routing rule configured for capability "${request.capability}".`,
    );
  }

  const temperature = request.temperature ?? capabilityRule.temperature;

  const orderedProviders: AiProvider[] = [];
  if (request.preferredProvider !== undefined) {
    orderedProviders.push(request.preferredProvider);
  }
  if (!orderedProviders.includes(capabilityRule.primaryProvider)) {
    orderedProviders.push(capabilityRule.primaryProvider);
  }
  if (
    policy.governance.allowProviderFallback &&
    !orderedProviders.includes(capabilityRule.fallbackProvider)
  ) {
    orderedProviders.push(capabilityRule.fallbackProvider);
  }

  const candidates: ResolvedProviderCandidate[] = [];

  for (const provider of orderedProviders) {
    const providerCfg = policy.providers[provider];
    if (!providerCfg || !providerCfg.enabled) continue;

    const apiKey = env[providerCfg.apiKeyEnv];
    if (!apiKey || apiKey.trim().length === 0) continue;

    const envModel = env[providerCfg.defaultModelEnv];
    const model =
      envModel && envModel.trim().length > 0
        ? envModel.trim()
        : providerCfg.fallbackModel;

    candidates.push({
      provider,
      model,
      apiKey: apiKey.trim(),
      temperature,
      isFallback: candidates.length > 0,
    });
  }

  return candidates;
}
