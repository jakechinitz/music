import { lazy, type ComponentType } from 'react'

/**
 * The app's top-level sections. To add one: create a folder with a page
 * component and add an entry here. Nothing else needs to change.
 *
 * Pages are loaded on demand, so a section costs nothing until it is opened
 * and a bug in one section cannot stop the others from loading.
 */
export interface AppSection {
  /** Also the first part of the URL: `#/live`. */
  id: string
  label: string
  icon: string
  /** `path` is whatever follows the section id in the URL. */
  Page: ComponentType<{ path: string[] }>
  /** Optional summary shown on the Home screen. */
  HomeCard?: ComponentType
}

export const sections: AppSection[] = [
  {
    id: 'home',
    label: 'Home',
    icon: '⌂',
    Page: lazy(() => import('@/home/HomePage')),
  },
  {
    id: 'live',
    label: 'Live',
    icon: '◉',
    Page: lazy(() => import('@/live/LivePage')),
    HomeCard: lazy(() => import('@/live/LiveHomeCard')),
  },
  {
    id: 'studio',
    label: 'Studio',
    icon: '≋',
    Page: lazy(() => import('@/studio/StudioPage')),
    HomeCard: lazy(() => import('@/studio/StudioHomeCard')),
  },
  {
    id: 'learn',
    label: 'Learn',
    icon: '✦',
    Page: lazy(() => import('@/learn/LearnPage')),
    HomeCard: lazy(() => import('@/learn/LearnHomeCard')),
  },
  {
    id: 'sing',
    label: 'Sing',
    icon: '♪',
    Page: lazy(() => import('@/sing/SingPage')),
    HomeCard: lazy(() => import('@/sing/SingHomeCard')),
  },
  {
    id: 'coach',
    label: 'Coach',
    icon: '◎',
    Page: lazy(() => import('@/coach/CoachPage')),
    HomeCard: lazy(() => import('@/coach/CoachHomeCard')),
  },
  {
    id: 'library',
    label: 'Library',
    icon: '▤',
    Page: lazy(() => import('@/library/LibraryPage')),
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: '⚙',
    Page: lazy(() => import('@/app/SettingsPage')),
  },
]

export const defaultSection = sections[0]
