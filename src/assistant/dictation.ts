import { useCallback, useRef, useState } from 'react'

/**
 * Speech-to-text using the browser's built-in recognition, so requests can be
 * spoken with a guitar in hand. Not every browser has it; `supported` says.
 */
interface Recognition {
  lang: string
  interimResults: boolean
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
  start(): void
  stop(): void
}

type RecognitionConstructor = new () => Recognition

function recognitionConstructor(): RecognitionConstructor | undefined {
  const scope = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor }
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition
}

export function useDictation(onText: (text: string) => void) {
  const [listening, setListening] = useState(false)
  const recognition = useRef<Recognition | null>(null)
  const supported = typeof window !== 'undefined' && recognitionConstructor() !== undefined

  const toggle = useCallback(() => {
    if (recognition.current) {
      recognition.current.stop()
      return
    }
    const Constructor = recognitionConstructor()
    if (!Constructor) return

    const instance = new Constructor()
    instance.lang = navigator.language
    instance.interimResults = false
    instance.onresult = (event) => onText(Array.from(event.results, (result) => result[0].transcript).join(' '))
    instance.onend = instance.onerror = () => {
      recognition.current = null
      setListening(false)
    }
    recognition.current = instance
    setListening(true)
    instance.start()
  }, [onText])

  return { supported, listening, toggle }
}
