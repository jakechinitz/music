import type { Video } from '@/shared/ui/VideoList'

/**
 * Lesson videos for singing topics, from teachers the singing communities
 * regard as sound and mainstream. Each was confirmed to exist when added.
 */
export const topicVideos: Record<string, Video[]> = {}

/** Which topics each exercise draws on. */
const EXERCISE_TOPICS: Record<string, string[]> = {
  'range-finder': ['sing:range'],
  sirens: ['sing:warm-up', 'sing:sovt'],
  'pitch-matching': ['sing:pitch-matching'],
  'long-tones': ['sing:long-tones', 'sing:breath'],
  scales: ['sing:scales'],
  intervals: ['sing:intervals'],
  vibrato: ['sing:vibrato'],
}

export function videosForExercise(exerciseId: string): Video[] {
  return (EXERCISE_TOPICS[exerciseId] ?? []).flatMap((topic) => topicVideos[topic] ?? [])
}

/** Which video topics each reading-list topic (in `resources.ts`) shows. */
const RESOURCE_TOPICS: Record<string, string[]> = {
  's-warmups': ['sing:warm-up', 'sing:sovt'],
  's-breath': ['sing:breath', 'sing:long-tones'],
  's-pitch-matching': ['sing:pitch-matching', 'sing:intervals', 'sing:scales'],
  's-range': ['sing:range'],
  's-registers': ['sing:registers'],
  's-vibrato': ['sing:vibrato'],
  's-resonance-tone': ['sing:resonance'],
  's-vocal-health': ['sing:vocal-health'],
}

export function videosForTopic(resourceTopicId: string): Video[] {
  return (RESOURCE_TOPICS[resourceTopicId] ?? []).flatMap((topic) => topicVideos[topic] ?? [])
}
