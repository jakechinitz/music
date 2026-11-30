import { generalResources, practiceAdvice, resourcesFor } from './resources'
import type { Curriculum } from './types'
import { videosFor } from './videos'

/**
 * The curriculum as Markdown, for the acoustic-guitar-coach skill in `skills/`.
 * `markdown.test.ts` checks the skill's copy is current; run
 * `UPDATE_SKILLS=1 npx vitest run src/learn` to rewrite it after changing lessons.
 */
export function learningPathMarkdown(curriculum: Curriculum): string {
  const { skills, stages, instrument } = curriculum
  const lines: string[] = [
    `# The ${curriculum.title.toLowerCase()} learning path`,
    '',
    'The order most teachers and beginner communities recommend. Use it to place the player (which skills look solid, which is the next one) and to point them at the right lesson and drill. Nothing is locked: the order is a recommendation, and a player can work on any skill.',
    '',
    'Videos were found by search and confirmed to exist when they were added; other links were collected from search results. Offer them as lessons worth trying, not as something you have checked.',
    '',
    '## Contents',
    ...stages.map((stage, index) => `- Stage ${index + 1}: ${stage} — ${titlesInStage(curriculum, index + 1).join(', ')}`),
    '- How to practise',
    '- Recommended courses',
    '',
  ]

  stages.forEach((stage, index) => {
    lines.push(`## Stage ${index + 1}: ${stage}`, '')
    for (const skill of skills.filter((candidate) => candidate.stage === index + 1)) {
      const buildsOn = skill.requires.map((id) => skills.find((other) => other.id === id)?.title).filter(Boolean)
      lines.push(`### ${skill.title}`, '', skill.summary + (buildsOn.length ? ` Builds on: ${buildsOn.join(', ')}.` : ''), '')
      lines.push('**What to learn**', '', ...skill.steps.map((step, i) => `${i + 1}. ${step}`), '')
      lines.push('**Drills**', '', ...skill.drills.map((drill) => `- **${drill.title}** (${drill.minutes} min): ${drill.how}`), '')
      lines.push(`**Got it when:** ${skill.checkpoint}`, '')

      const videos = videosFor(skill.id)
      if (videos.length) {
        lines.push('**Watch**', '', ...videos.map((v) => `- [${v.title}](https://www.youtube.com/watch?v=${v.videoId}) — ${v.channel}. ${v.why}`), '')
      }
      const reading = resourcesFor(skill.id)
      if (reading.length) {
        lines.push('**Read and courses**', '', ...reading.map((r) => `- [${r.title}](${r.url}) — ${r.source}. ${r.why}`), '')
      }
    }
  })

  lines.push('## How to practise', '', ...practiceAdvice[instrument].map((advice) => `- ${advice}`), '')
  lines.push('## Recommended courses', '', ...generalResources[instrument].map((r) => `- [${r.title}](${r.url}) — ${r.source}. ${r.why}`))
  return lines.join('\n') + '\n'
}

function titlesInStage(curriculum: Curriculum, stage: number): string[] {
  return curriculum.skills.filter((skill) => skill.stage === stage).map((skill) => skill.title)
}
