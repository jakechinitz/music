import { dayKey } from '@/shared/format'
import { navigate } from '@/shared/router'
import { Chip, Tabs } from '@/shared/ui'
import { Page } from '@/shared/ui/Page'
import { curricula, findSkill, instruments, isInstrument } from './curriculum'
import { InstrumentTab } from './InstrumentTab'
import { PlacementPage } from './PlacementPage'
import { PracticeTab } from './PracticeTab'
import { learnProgress, streak } from './progress'
import { SessionTab } from './SessionTab'
import { SkillPage } from './SkillPage'
import { ToolsTab } from './tools/ToolsTab'
import './learn.css'

const TABS = [
  ...instruments,
  { value: 'practice', label: 'Daily 5 min' },
  { value: 'session', label: 'Long session' },
  { value: 'tools', label: 'Tools' },
] as const

type TabId = (typeof TABS)[number]['value']

/**
 * Routes within the Learn section:
 *   #/learn/guitar | piano             the skill tree
 *   #/learn/guitar/all                 every lesson on one page
 *   #/learn/guitar/skill/<skill id>    one skill
 *   #/learn/guitar/placement           tests that find where to start
 *   #/learn/practice | session | tools
 */
export default function LearnPage({ path }: { path: string[] }) {
  const progress = learnProgress.use()
  const tab: TabId = TABS.find((candidate) => candidate.value === path[0])?.value ?? progress.instrument
  const days = streak(progress.days, dayKey())

  return (
    <Page
      title="Learn"
      subtitle="Guitar and piano from zero: a skill tree with tests you play to pass, five minutes a day, and long sessions when you want to push."
      actions={days > 0 && <Chip tone="good">{days}-day streak</Chip>}
    >
      <div className="stack">
        <div className="learn-tabs">
          <Tabs value={tab} tabs={TABS} onChange={(next) => navigate(`learn/${next}`)} />
        </div>
        <TabContent tab={tab} path={path} />
      </div>
    </Page>
  )
}

function TabContent({ tab, path }: { tab: TabId; path: string[] }) {
  if (tab === 'practice') return <PracticeTab />
  if (tab === 'session') return <SessionTab />
  if (tab === 'tools') return <ToolsTab />
  if (!isInstrument(tab)) return null

  const curriculum = curricula[tab]
  const skill = path[1] === 'skill' ? findSkill(curriculum, path[2] ?? '') : undefined
  if (skill) return <SkillPage curriculum={curriculum} skill={skill} />
  if (path[1] === 'placement') return <PlacementPage key={tab} curriculum={curriculum} />
  return <InstrumentTab curriculum={curriculum} view={path[1] === 'all' ? 'all' : 'tree'} />
}
