import type { Grave } from '../../../shared/contracts'
import { graveApi, type PhotoUploadResult } from '../../api/client'
import { useStore } from '../../store/store'
import { isPhotoFile } from './model'

function readPhotoPreview(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const reader = new FileReader()
    reader.addEventListener('load', async () => {
      const image = new Image()
      image.src = String(reader.result)
      try {
        await image.decode()
        resolve(image)
      } catch (error) {
        reject(error)
      }
    })
    reader.addEventListener('error', () => reject(reader.error ?? new Error('Photo preview could not be decoded')))
    reader.readAsDataURL(file)
  })
}

export async function ingestPhotoMemory(grave: Grave, file: File): Promise<PhotoUploadResult> {
  const state = useStore.getState()
  if (!isPhotoFile(file)) {
    state.failMemoryIngress(grave.id, file.name, 'Only image files can enter memory.')
    throw new Error('Only image files can enter memory')
  }

  state.beginMemoryIngress(grave.id, file.name)

  try {
    const previewImage = await readPhotoPreview(file)
    const receipt = await graveApi.uploadPhoto(grave.id, file)
    useStore.getState().appendGravePhoto(grave.id, {
      url: receipt.url,
      description: receipt.description,
    })
    useStore.getState().absorbPhotoMemory({
      graveId: grave.id,
      previewImage,
      fileName: file.name,
      memoryId: receipt.memory_id,
    })
    return receipt
  } catch (error) {
    useStore.getState().failMemoryIngress(grave.id, file.name, 'Memory write failed.')
    throw error
  }
}
