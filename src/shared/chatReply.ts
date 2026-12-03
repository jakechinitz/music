/**
 * Finds a JSON object in text that may be a bare file or a whole chat reply
 * with a code block around it. `accept` says which object is the one wanted,
 * so a reply holding several blocks still gives the right one.
 */
export function findJson(text: string, accept: (value: Record<string, unknown>) => boolean): Record<string, unknown> | null {
  const candidates = [text, ...[...text.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map((match) => match[1])]
  const first = text.indexOf('{')
  const last = text.lastIndexOf('}')
  if (first >= 0 && last > first) candidates.push(text.slice(first, last + 1))

  for (const candidate of candidates) {
    try {
      const value = JSON.parse(candidate.trim())
      if (value && typeof value === 'object' && !Array.isArray(value) && accept(value)) return value
    } catch {
      // Not this one; try the next candidate.
    }
  }
  return null
}
