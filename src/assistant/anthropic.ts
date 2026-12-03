import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { AssistantError, type ChatMessage, type LlmConnection, type LlmProvider, type LlmRequest } from './provider'

/**
 * Claude, called straight from the browser with the user's own API key.
 * There is no server in between: the key is stored on this device and sent
 * only to Anthropic.
 */
export const anthropic: LlmProvider = {
  id: 'anthropic',
  label: 'Claude (Anthropic)',
  keyHelpUrl: 'https://platform.claude.com/settings/keys',
  models: [
    { id: 'claude-opus-5-5', label: 'Claude Opus 5.5 — recommended' },
    { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 — faster, cheaper' },
    { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 — fastest' },
    { id: 'claude-fable-5-2', label: 'Claude Fable 5.2 — most capable' },
  ],

  async generate<T>(request: LlmRequest<T>, connection: LlmConnection): Promise<T> {
    const client = new Anthropic({ apiKey: connection.apiKey, dangerouslyAllowBrowser: true })

    try {
      // Streaming keeps long answers from hitting HTTP timeouts.
      const message = await client.beta.messages
        .stream({
          model: connection.model,
          max_tokens: 32000,
          system: request.system,
          messages: request.messages.map(toMessageParam),
          output_config: { effort: request.effort, format: betaZodOutputFormat(request.schema) },
          // If the model declines a request, let the API retry it on another model.
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
        })
        .finalMessage()

      if (message.stop_reason === 'refusal') throw new AssistantError('Claude declined to answer that request.')
      if (message.stop_reason === 'max_tokens') throw new AssistantError('The answer was too long and got cut off. Try asking for less at once.')
      if (message.parsed_output == null) throw new AssistantError('Claude answered in an unexpected format. Please try again.')
      return message.parsed_output
    } catch (error) {
      throw explain(error)
    }
  },
}

function toMessageParam({ role, text, images = [] }: ChatMessage): Anthropic.Beta.BetaMessageParam {
  if (images.length === 0) return { role, content: text }
  return {
    role,
    content: [
      ...images.map((image) => ({
        type: 'image' as const,
        source: { type: 'base64' as const, media_type: image.mediaType, data: image.base64 },
      })),
      { type: 'text' as const, text },
    ],
  }
}

function explain(error: unknown): Error {
  if (error instanceof AssistantError) return error
  if (error instanceof Anthropic.AuthenticationError) {
    return new AssistantError('That API key was not accepted. Check it in Settings.')
  }
  if (error instanceof Anthropic.PermissionDeniedError) {
    return new AssistantError('This API key is not allowed to use that model. Pick another model in Settings.')
  }
  if (error instanceof Anthropic.NotFoundError) {
    return new AssistantError('That model is not available to this API key. Pick another model in Settings.')
  }
  if (error instanceof Anthropic.RateLimitError) {
    return new AssistantError('Claude is rate-limiting this key right now. Wait a moment and try again.')
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return new AssistantError('Could not reach Claude. Check your internet connection.')
  }
  if (error instanceof Anthropic.APIError) {
    return new AssistantError(`Claude returned an error (${error.status}): ${error.message}`)
  }
  return error instanceof Error ? error : new Error(String(error))
}
