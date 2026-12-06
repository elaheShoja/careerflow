import type {
  AiProviderAdapter,
  ProviderInvokeParams,
  ProviderRawResult,
} from '../types.js';

interface OpenAiApiResponse {
  model?: string;
  choices?: Array<{
    message?: { content?: string | null };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

export const openaiAdapter: AiProviderAdapter = {
  provider: 'openai',

  async invoke(params: ProviderInvokeParams): Promise<ProviderRawResult> {
    const baseUrl =
      params.baseUrl ??
      '[https://api.openai.com/v1](https://api.openai.com/v1)';
    const url = `${baseUrl}/chat/completions`;

    const body: Record<string, unknown> = {
      model: params.model,
      messages: [
        { role: 'system', content: params.systemInstruction },
        { role: 'user', content: params.userPrompt },
      ],
      temperature: params.temperature,
      response_format: { type: 'json_object' },
    };
    if (params.maxOutputTokens !== undefined) {
      body['max_tokens'] = params.maxOutputTokens;
    }

    const startedAt = Date.now();
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`OpenAI API error (${response.status}): ${errorBody}`);
    }

    const data = (await response.json()) as OpenAiApiResponse;
    const latencyMs = Date.now() - startedAt;
    const rawText = data.choices?.[0]?.message?.content ?? '';

    const inputTokens = data.usage?.prompt_tokens ?? 0;
    const outputTokens = data.usage?.completion_tokens ?? 0;
    const totalTokens = data.usage?.total_tokens ?? inputTokens + outputTokens;

    return {
      rawText,
      model: data.model ?? params.model,
      usage: {
        inputTokens,
        outputTokens,
        totalTokens,
        latencyMs,
      },
    };
  },
};
