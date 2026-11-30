import { MetronomePanel } from './MetronomePanel'
import { Tuner } from './Tuner'

export function ToolsTab() {
  return (
    <div className="card-grid">
      <Tuner />
      <MetronomePanel />
    </div>
  )
}
