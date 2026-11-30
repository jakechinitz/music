import { ExerciseScreen } from './screens/ExerciseScreen'
import { PracticeScreen } from './screens/PracticeScreen'
import { ProfileScreen } from './screens/ProfileScreen'
import { ResourcesScreen } from './screens/ResourcesScreen'
import { RoutineScreen } from './screens/RoutineScreen'
import { SingTabs } from './screens/SingTabs'
import './sing.css'

/**
 * Routes within the Sing section:
 *   #/sing                  practice (routine, range, exercise list)
 *   #/sing/profile          voice profile
 *   #/sing/resources        recommended reading
 *   #/sing/routine          today's five-minute routine
 *   #/sing/exercise/<id>    one exercise
 */
export default function SingPage({ path }: { path: string[] }) {
  const [screen, id] = path
  switch (screen) {
    case 'exercise':
      return <ExerciseScreen exerciseId={id} />
    case 'routine':
      return <RoutineScreen />
    case 'profile':
      return (
        <SingTabs tab="profile">
          <ProfileScreen />
        </SingTabs>
      )
    case 'resources':
      return (
        <SingTabs tab="resources">
          <ResourcesScreen />
        </SingTabs>
      )
    default:
      return (
        <SingTabs tab="practice">
          <PracticeScreen />
        </SingTabs>
      )
  }
}
