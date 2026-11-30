import type { Video } from '@/shared/ui/VideoList'
import type { Instrument } from './types'

/**
 * Videos that teach the fix for each Coach finding. Keys are
 * `guitar:<finding id>`, `piano:<finding id>` or `voice:<finding id>`,
 * because the same finding (say, rushing) is fixed differently on each.
 */
export const findingVideos: Record<string, Video[]> = {}

export function videosForFinding(findingId: string, instrument: Instrument, isVoice: boolean): Video[] {
  return findingVideos[`${isVoice ? 'voice' : instrument}:${findingId}`] ?? []
}
