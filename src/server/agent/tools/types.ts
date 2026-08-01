export interface GhostTool {
  name: string
  description: string
  input_schema: object
  handler: (input: Record<string, unknown>) => Promise<string>
}
