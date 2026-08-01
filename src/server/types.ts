export {
  ChatRequestSchema,
  CreateGraveRequestSchema,
  UpdateGraveRequestSchema,
  PromoteRequestSchema,
  GenerateImageRequestSchema,
  GenerateSpeechRequestSchema,
  GenerateVideoRequestSchema,
  rowToGrave,
} from '../shared/contracts'

export type {
  ChatRequest,
  ChatResponse,
  CreateGraveRequest,
  GenerateImageRequest,
  GenerateSpeechRequest,
  GenerateVideoRequest,
  Grave,
  PromoteRequest,
  SessionInfo,
} from '../shared/contracts'

// ── Helpers ─────────────────────────────────────────────────

/** Generate a grave ID: '0x' + 8 lowercase hex chars. */
export function generateGraveId(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  return '0x' + Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

/** Generate a session/memory ID: 32 lowercase hex chars (uuid4 hex). */
export function generateHexId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}
