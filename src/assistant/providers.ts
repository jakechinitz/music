import { createStore } from '@/shared/storage/documents'
import { anthropic } from './anthropic'
import { AssistantError, type LlmProvider, type LlmRequest } from './provider'

/** Every model service the app can talk to. Add new ones to this list. */
export const providers: readonly LlmProvider[] = [anthropic]

export interface AssistantSettings {
  providerId: string
  apiKey: string
  model: string
}

/** Stored on this device only; `shared/storage/backup.ts` keeps it out of backups. */
export const assistantSettings = createStore<AssistantSettings>('assistant', {
  providerId: anthropic.id,
  apiKey: '',
  model: anthropic.models[0].id,
})

export function isAssistantReady(settings: AssistantSettings): boolean {
  return settings.apiKey.trim().length > 0
}

/** Sends a request to whichever provider and model the user has chosen. */
export function generate<T>(request: LlmRequest<T>): Promise<T> {
  const settings = assistantSettings.get()
  const provider = providers.find((candidate) => candidate.id === settings.providerId) ?? providers[0]
  if (!isAssistantReady(settings)) throw new AssistantError('Add an API key in Settings to use the assistant.')
  return provider.generate(request, { apiKey: settings.apiKey.trim(), model: settings.model })
}
