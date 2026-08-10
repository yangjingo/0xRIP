import { useCallback, useRef, useState } from 'react'
import type { Grave } from '../../../shared/contracts'
import { findSuggestions } from './suggestions'

export function useSuggestions(graves: Grave[]) {
  const [suggestions, setSuggestions] = useState(() => findSuggestions('', graves))
  const [selected, setSelected] = useState(0)
  const [visible, setVisible] = useState(false)
  const currentValue = useRef('')
  const dismissedValue = useRef<string | null>(null)

  const update = useCallback((value: string) => {
    currentValue.current = value
    if (dismissedValue.current === value) {
      setSuggestions([])
      setSelected(0)
      setVisible(false)
      return
    }
    dismissedValue.current = null
    const matches = findSuggestions(value, graves)
    setSuggestions(matches)
    setSelected(0)
    setVisible(matches.length > 0)
  }, [graves])

  const dismiss = useCallback(() => {
    dismissedValue.current = currentValue.current
    setVisible(false)
  }, [])

  return { suggestions, selected, setSelected, visible, update, dismiss }
}
