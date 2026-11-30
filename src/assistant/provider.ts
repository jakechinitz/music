import type { z } from 'zod'

/**
 * The one thing the app needs from a language model: given instructions and a
 * conversation, return an object matching a schema. Implement this interface
 * to connect a different model, then list it in `providers.ts`.
 */
export interface LlmProvider {
  id: string
  label: string
  models: readonly { id: string; label: string }[]
  /** Where a user gets an API key, shown in Settings. */
  keyHelpUrl: string
  generate<T>(request: LlmRequest<T>, connection: LlmConnection): Promise<T>
}

export interface LlmRequest<T> {
  system: string
  messages: ChatMessage[]
  /** The shape the answer must have. */
  schema: z.ZodType<T>
  /** How hard the model should think. Drafting a whole song deserves more than a small tweak. */
  effort: 'low' | 'medium' | 'high'
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  text: string
  /** Pictures for the model to look at, shown before the text. */
  images?: ChatImage[]
}

export interface ChatImage {
  mediaType: 'image/jpeg' | 'image/png'
  /** The image bytes, base64-encoded (no "data:" prefix). */
  base64: string
}

export interface LlmConnection {
  apiKey: string
  model: string
}

/** An error whose message is safe and useful to show to the user as-is. */
export class AssistantError extends Error {}
