import Anthropic from '@anthropic-ai/sdk';

// The model is a single constant so it's easy to change in one place.
// Default: Claude Opus 4.8 (most capable). For this kind of light extraction /
// Q&A you can drop to a cheaper tier to save money on repeated runs —
// 'claude-haiku-4-5' is ~5x cheaper and plenty for structured extraction.
export const MODEL = 'claude-opus-4-8';

// Fail fast at a system boundary with a clear message, rather than letting the
// SDK throw a less obvious auth error deep in a request.
export function makeClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error(
      'ANTHROPIC_API_KEY is not set. Get a key from https://console.anthropic.com ' +
        'and run:  export ANTHROPIC_API_KEY=sk-ant-...',
    );
  }
  // The SDK reads ANTHROPIC_API_KEY from the environment automatically.
  return new Anthropic();
}
