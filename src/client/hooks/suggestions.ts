import { useState, useCallback } from 'react'
import type { Grave } from '../store/store'
import { findSuggestions } from '../features/terminal/suggestions'

export function useSuggestions(graves: Grave[]) {
  const [suggestions, setSuggestions] = useState(() => findSuggestions('', graves))
  const [selected, setSelected] = useState(0)
  const [visible, setVisible] = useState(false)

  const update = useCallback((value: string) => {
    const matches = findSuggestions(value, graves)
    setSuggestions(matches)
    setSelected(0)
    setVisible(matches.length > 0)
  }, [graves])

  const dismiss = useCallback(() => setVisible(false), [])

  return { suggestions, selected, setSelected, visible, update, dismiss }
}
