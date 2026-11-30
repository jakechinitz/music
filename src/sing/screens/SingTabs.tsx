import type { ReactNode } from 'react'
import { navigate } from '@/shared/router'
import { Stack, Tabs } from '@/shared/ui'
import { Page } from '@/shared/ui/Page'

export type SingTab = 'practice' | 'profile' | 'resources'

const TABS = [
  { value: 'practice', label: 'Practice' },
  { value: 'profile', label: 'Voice profile' },
  { value: 'resources', label: 'Resources' },
] as const

/** The frame shared by the three main Sing screens. */
export function SingTabs(props: { tab: SingTab; children: ReactNode }) {
  return (
    <Page title="Sing" subtitle="Sing into the microphone, see what your voice is doing, and train what needs it most.">
      <Stack>
        <Tabs value={props.tab} tabs={TABS} onChange={(tab) => navigate(tab === 'practice' ? 'sing' : `sing/${tab}`)} />
        {props.children}
      </Stack>
    </Page>
  )
}
