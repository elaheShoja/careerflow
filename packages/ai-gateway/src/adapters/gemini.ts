import type {
  AiProviderAdapter,
  ProviderInvokeParams,
  ProviderRawResult,
} from '../types.js';

interface GeminiApiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
}

export const geminiAdapter: AiProviderAdapter = {
  provider: 'gemini',

  async invoke(params: ProviderInvokeParams): Promise<ProviderRawResult> {
    const baseUrl =
      params.baseUrl ??
      '[https://generativelanguage.googleapis.com/v1beta](https://generativelanguage.googleapis.com/v1beta)';
    const url = `${baseUrl}/models/${encodeURIComponent(params.model)}:generateContent?key=${encodeURIComponent(params.apiKey)}`;

    const generationConfig: Record<string, unknown> = {
      temperature: params.temperature,
      responseMimeType: 'application/json',
    };
    if (params.maxOutputTokens !== undefined) {
      generationConfig['maxOutputTokens'] = params.maxOutputTokens;
    }

    const startedAt = Date.now();
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: params.systemInstruction }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: params.userPrompt }],
          },
        ],
        generationConfig,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Gemini API error (${response.status}):${errorBody}`);
    }

    const data = (await response.json()) as GeminiApiResponse;
    const latencyMs = Date.now() - startedAt;
    const rawText =
      data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ??
      '';

    const inputTokens = data.usageMetadata?.promptTokenCount ?? 0;
    const outputTokens = data.usageMetadata?.candidatesTokenCount ?? 0;
    const totalTokens =
      data.usageMetadata?.totalTokenCount ?? inputTokens + outputTokens;

    return {
      rawText,
      model: params.model,
      usage: {
        inputTokens,
        outputTokens,
        totalTokens,
        latencyMs,
      },
    };
  },
};
