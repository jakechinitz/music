import { Component, type ReactNode } from 'react'
import { Button, Notice, Stack } from '@/shared/ui'

/** Shows a readable message instead of a blank screen when a section throws. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <Stack>
        <Notice tone="bad">Something went wrong in this section: {error.message}</Notice>
        <div>
          <Button onClick={() => this.setState({ error: null })}>Try again</Button>
        </div>
      </Stack>
    )
  }
}
