import type { Video } from '@/shared/ui/VideoList'

/**
 * YouTube lessons for each skill, from teachers beginner communities widely
 * recommend. Each video was found by search and confirmed to exist when added;
 * see `skills/README.md` for the helper used. Keyed by skill id.
 */
export const skillVideos: Record<string, Video[]> = {}

export function videosFor(skillId: string): Video[] {
  return skillVideos[skillId] ?? []
}
