import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { useStore } from '../../store/store'
import { ingestPhotoMemory } from './photo-ingest'
import { isPhotoFile } from './model'

function firstImage(files: FileList | null | undefined) {
  return Array.from(files ?? []).find(isPhotoFile)
}

/** Drag or paste a photograph into the currently linked Agent's memory. */
export function PhotoMemoryDropTarget() {
  const canvas = useThree((state) => state.gl.domElement)

  useEffect(() => {
    const canIngest = () => {
      const state = useStore.getState()
      return Boolean(state.selectedGrave) && !['uploading', 'absorbing'].includes(state.memoryIngress.state)
    }
    const ingest = (file: File | undefined) => {
      const grave = useStore.getState().selectedGrave
      if (!grave || !file || !canIngest()) return
      void ingestPhotoMemory(grave, file).catch(() => undefined)
    }
    const onDragOver = (event: DragEvent) => {
      const carriesFiles = event.dataTransfer?.types.includes('Files')
      if (!canIngest() || !carriesFiles) return
      event.preventDefault()
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
    }
    const onDrop = (event: DragEvent) => {
      const files = event.dataTransfer?.files
      if (!files?.length || !canIngest()) return
      event.preventDefault()
      const photo = firstImage(files)
      if (!photo) {
        const state = useStore.getState()
        state.failMemoryIngress(state.selectedGrave!.id, files[0]?.name ?? 'unknown', 'Only image files can enter memory.')
        return
      }
      ingest(photo)
    }
    const onPaste = (event: ClipboardEvent) => {
      const photo = firstImage(event.clipboardData?.files)
      if (!photo || !canIngest()) return
      event.preventDefault()
      ingest(photo)
    }

    canvas.addEventListener('dragover', onDragOver)
    canvas.addEventListener('drop', onDrop)
    window.addEventListener('paste', onPaste)
    return () => {
      canvas.removeEventListener('dragover', onDragOver)
      canvas.removeEventListener('drop', onDrop)
      window.removeEventListener('paste', onPaste)
    }
  }, [canvas])

  return null
}
