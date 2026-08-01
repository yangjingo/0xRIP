import { useCallback } from 'react'
import { summonApi } from '../../api/client'
import type { TerminalLine } from '../terminal/model'

interface DreamRitualOptions {
  append: (...lines: TerminalLine[]) => void
  enterDream: () => void
}

/** Keeps dream submission and presentation outside the terminal shell. */
export function useDreamRitual({ append, enterDream }: DreamRitualOptions) {
  const create = useCallback(async (graveId: string) => {
    enterDream()
    append({ text: `Compiling dream for ${graveId}...`, type: 'system' })
    try {
      const dream = await summonApi.createDream(graveId)
      append(
        { text: `Dream generating: ${dream.dream_id}`, type: 'system' },
        { text: `Prompt: ${dream.prompt.slice(0, 200)}...`, type: 'output' },
        { text: `Check back with /dreams ${graveId}`, type: 'system' },
      )
    } catch {
      append({ text: 'Dream generation failed.', type: 'error' })
    }
  }, [append, enterDream])

  const list = useCallback(async (graveId: string) => {
    enterDream()
    append({ text: `Dreams for ${graveId}:`, type: 'system' })
    try {
      const dreams = await summonApi.listDreams(graveId)
      if (!dreams.length) {
        append({ text: '  No dreams yet. /dream to create one.', type: 'system' })
        return
      }
      append(...dreams.map((dream) => {
        const date = dream.createdAt ? new Date(dream.createdAt).toLocaleDateString() : 'unknown'
        const status = dream.status === 'completed'
          ? `[${dream.videoUrl || 'done'}]`
          : `[${dream.status}]`
        return {
          text: `  ${date}  ${status}  ${dream.prompt?.slice(0, 80) || ''}...`,
          type: 'output' as const,
        }
      }))
    } catch {
      append({ text: 'Failed to fetch dreams.', type: 'error' })
    }
  }, [append, enterDream])

  return { create, list }
}
