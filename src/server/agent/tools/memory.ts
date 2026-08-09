import { evolveMemory, type MemoryRevision } from '../../services/memory'
import type { GhostTool } from './types'

type Evolve = (graveId: string, revision: MemoryRevision) => Promise<{
  key: string
  version: number
  confidence: number
}>

export function createMemoryTools(graveId: string, evolve: Evolve = evolveMemory): GhostTool[] {
  return [{
    name: 'evolve_memory',
    description: 'Create or revise one durable fact about the visitor, relationship, world, or current goals. Reusing a key evolves that memory to a new version.',
    input_schema: {
      type: 'object',
      properties: {
        key: { type: 'string', description: 'Stable semantic key, for example visitor-preferred-name.' },
        content: { type: 'string', description: 'The latest concise and self-contained understanding.' },
        confidence: { type: 'number', minimum: 0, maximum: 1 },
      },
      required: ['key', 'content'],
      additionalProperties: false,
    },
    async handler(input) {
      const result = await evolve(graveId, {
        key: String(input.key ?? ''),
        content: String(input.content ?? ''),
        confidence: typeof input.confidence === 'number' ? input.confidence : undefined,
      })
      return `Memory ${result.key} evolved to v${result.version} (confidence ${result.confidence.toFixed(2)}).`
    },
  }]
}
