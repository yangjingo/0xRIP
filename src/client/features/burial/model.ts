export const BURIAL_STEPS = [
  'name', 'epitaph', 'date', 'photo', 'voice', 'requiem', 'memorial', 'confirm',
] as const

export type BurialStep = typeof BURIAL_STEPS[number]

export const BURIAL_PROMPTS: Record<BurialStep, string> = {
  name: 'NAME:',
  epitaph: 'EPITAPH:',
  date: 'DATE (YYYY-MM-DD):',
  photo: 'PHOTO? [click to upload, Enter to skip]:',
  voice: 'VOICE? [pick a number, Enter to skip]:',
  requiem: 'REQUIEM? (y/n):',
  memorial: 'MEMORIAL IMAGE? (y/n):',
  confirm: 'SEAL (y/n):',
}

export function toBurialRequest(data: Record<string, string>) {
  return {
    name: data.name,
    epitaph: data.epitaph,
    date: data.date,
    ...(data.voice_id ? { voice_id: data.voice_id } : {}),
    generate_requiem: data.requiem?.toLowerCase().startsWith('y') ?? false,
    generate_memorial_image: data.memorial?.toLowerCase().startsWith('y') ?? false,
  }
}
