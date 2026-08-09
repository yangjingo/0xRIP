import { useCallback, useState } from 'react'
import type { Grave } from '../../../shared/contracts'
import { graveApi, mediaApi } from '../../api/client'
import type { TerminalLine } from '../terminal/model'
import { BURIAL_PROMPTS, BURIAL_STEPS, toBurialRequest } from './model'
import { ingestPhotoMemory } from '../memory/photo-ingest'

interface BurialRitualOptions {
  graves: Grave[]
  setGraves: (graves: Grave[]) => void
  append: (...lines: TerminalLine[]) => void
  requestPhoto: () => void
  finish: () => void
}

/** Owns all eight burial steps and their API side effects. */
export function useBurialRitual(options: BurialRitualOptions) {
  const { graves, setGraves, append, requestPhoto, finish } = options
  const [step, setStep] = useState(0)
  const [data, setData] = useState<Record<string, string>>({})
  const [photo, setPhoto] = useState<File | null>(null)
  const [voices, setVoices] = useState<string[]>([])

  const advance = useCallback((next: number) => {
    setStep(next)
    const field = BURIAL_STEPS[next]
    if (field === 'voice') {
      mediaApi.listVoices()
        .then((items) => {
          setVoices(items)
          append(
            ...items.map((voice, index) => ({ text: `  ${index + 1}. ${voice}`, type: 'output' as const })),
            { text: BURIAL_PROMPTS.voice, type: 'system' },
          )
        })
        .catch(() => append({ text: BURIAL_PROMPTS.voice, type: 'system' }))
      return
    }
    if (field === 'photo') requestPhoto()
    append({ text: BURIAL_PROMPTS[field], type: 'system' })
  }, [append, requestPhoto])

  const start = useCallback(() => {
    setStep(0)
    setData({})
    setPhoto(null)
    setVoices([])
    append(
      { text: 'BURIAL RITUAL', type: 'system' },
      { text: `${BURIAL_PROMPTS.name} who rests here?`, type: 'system' },
    )
  }, [append])

  const selectPhoto = useCallback((file: File) => {
    setPhoto(file)
    append({ text: `[photo: ${file.name}]`, type: 'input' })
    advance(step + 1)
  }, [advance, append, step])

  const submit = useCallback(async (text: string) => {
    append({ text, type: 'input' })
    const field = BURIAL_STEPS[step]
    if (['photo', 'voice', 'requiem', 'memorial'].includes(field) && !text.trim()) {
      advance(step + 1)
      return
    }
    if (field === 'voice') {
      const selected = voices[Number.parseInt(text, 10) - 1]
      if (selected) setData((current) => ({ ...current, voice_id: selected }))
      advance(step + 1)
      return
    }
    if (field === 'photo') {
      advance(step + 1)
      return
    }
    if (field === 'confirm') {
      if (text.toLowerCase().startsWith('y')) {
        append({ text: 'Sealing...', type: 'system' })
        try {
          const grave = await graveApi.create(toBurialRequest(data))
          setGraves([...graves, grave])
          if (photo) {
            append({ text: `Writing ${photo.name} into Agent memory...`, type: 'system' })
            try {
              const receipt = await ingestPhotoMemory(grave, photo)
              append({ text: `Memory absorbed: ${receipt.memory_id}`, type: 'system' })
            } catch {
              append({ text: 'Grave sealed, but the photo memory was rejected.', type: 'error' })
            }
          }
          append(
            { text: `Grave sealed: ${grave.id}`, type: 'system' },
            { text: `  ${grave.name} — "${grave.epitaph}"`, type: 'output' },
          )
        } catch {
          append({ text: 'Ritual failed.', type: 'error' })
        }
      } else {
        append({ text: 'Aborted.', type: 'system' })
      }
      setPhoto(null)
      finish()
      return
    }
    setData((current) => ({ ...current, [field]: text }))
    advance(step + 1)
  }, [advance, append, data, finish, graves, photo, setGraves, step, voices])

  return { step, start, submit, selectPhoto }
}
