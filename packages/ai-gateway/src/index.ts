/**
 * @careerflow/ai-gateway
 * Provider-agnostic AI execution engine & capability router (ADR-0001).
 */
export const AI_GATEWAY_VERSION = '1.0.0';

export * from './types.js';
export * from './json-guard.js';
export * from './router.js';
export * from './gateway.js';
export { geminiAdapter } from './adapters/gemini.js';
export { anthropicAdapter } from './adapters/anthropic.js';
export { openaiAdapter } from './adapters/openai.js';
