import type {
  AiProviderAdapter,
  ProviderInvokeParams,
  ProviderRawResult,
} from '../types.js';

interface AnthropicApiResponse {
  model?: string;
  content?: Array<{ type?: string; text?: string }>;
  usage?: {
    input_tokens?: number;
    output_tokens?: number;
  };
}

export const anthropicAdapter: AiProviderAdapter = {
  provider: 'anthropic',

  async invoke(params: ProviderInvokeParams): Promise<ProviderRawResult> {
    const baseUrl =
      params.baseUrl ??
      '[https://api.anthropic.com/v1](https://api.anthropic.com/v1)';
    const url = `${baseUrl}/messages`;

    const startedAt = Date.now();
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': params.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: params.model,
        system: `${params.systemInstruction}\n\nRespond ONLY with a valid JSON object matching the requested schema.`,
        messages: [{ role: 'user', content: params.userPrompt }],
        temperature: params.temperature,
        max_tokens: params.maxOutputTokens ?? 4096,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Anthropic API error (${response.status}): ${errorBody}`);
    }

    const data = (await response.json()) as AnthropicApiResponse;
    const latencyMs = Date.now() - startedAt;
    const rawText =
      data.content
        ?.filter((block) => block.type === 'text')
        .map((block) => block.text ?? '')
        .join('') ?? '';

    const inputTokens = data.usage?.input_tokens ?? 0;
    const outputTokens = data.usage?.output_tokens ?? 0;

    return {
      rawText,
      model: data.model ?? params.model,
      usage: {
        inputTokens,
        outputTokens,
        totalTokens: inputTokens + outputTokens,
        latencyMs,
      },
    };
  },
};
