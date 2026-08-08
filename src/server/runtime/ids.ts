/** Generate a grave ID: `0x` plus eight lowercase hexadecimal characters. */
export function generateGraveId(): string {
  const bytes = new Uint8Array(4)
  crypto.getRandomValues(bytes)
  return `0x${Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')}`
}

/** Generate a 32-character lowercase hexadecimal session, memory, or task ID. */
export function generateHexId(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}
