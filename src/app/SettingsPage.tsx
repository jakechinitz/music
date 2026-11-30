import { assistantSettings, providers } from '@/assistant/providers'
import { Card, Field, Notice, Select, Stack } from '@/shared/ui'
import { Page } from '@/shared/ui/Page'

export default function SettingsPage() {
  const settings = assistantSettings.use()
  const provider = providers.find((candidate) => candidate.id === settings.providerId) ?? providers[0]
  const change = (patch: Partial<typeof settings>) => assistantSettings.update((current) => ({ ...current, ...patch }))

  return (
    <Page title="Settings">
      <Stack>
        <Card title="Assistant">
          <Stack>
            <p className="muted">
              The assistant sets songs up from their name and turns requests like “more reverb in the last chorus” into
              changes. Everything else in the app works without it.
            </p>
            <Field label="Service">
              <Select
                value={provider.id}
                options={providers.map(({ id, label }) => ({ value: id, label }))}
                onChange={(providerId) => {
                  const next = providers.find((candidate) => candidate.id === providerId) ?? provider
                  change({ providerId, model: next.models[0].id })
                }}
              />
            </Field>
            <Field label="Model">
              <Select
                value={settings.model}
                options={provider.models.map(({ id, label }) => ({ value: id, label }))}
                onChange={(model) => change({ model })}
              />
            </Field>
            <Field label="API key">
              <input
                type="password"
                value={settings.apiKey}
                placeholder="Paste your key"
                autoComplete="off"
                onChange={(event) => change({ apiKey: event.target.value })}
              />
            </Field>
            <Notice>
              Get a key at{' '}
              <a href={provider.keyHelpUrl} target="_blank" rel="noreferrer">
                {new URL(provider.keyHelpUrl).host}
              </a>
              . It is stored only in this browser, sent only to {provider.label}, and left out of backups. Use a key with a
              spending limit, and do not enter it on a shared computer.
            </Notice>
          </Stack>
        </Card>

        <Card title="Install as an app">
          <p className="muted">
            In Chrome or Edge, use the install icon in the address bar (or menu → “Install Music”). On iPhone or iPad, use
            Share → “Add to Home Screen”. The installed app opens in its own window and works offline. Your data lives on
            this device; use Library → Back up to move it or keep a copy.
          </p>
        </Card>
      </Stack>
    </Page>
  )
}
