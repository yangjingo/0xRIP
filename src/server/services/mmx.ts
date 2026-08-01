/**
 * mmx CLI subprocess wrapper.
 *
 * Uses Bun.spawn (NOT Node child_process) to interact with the mmx binary.
 */

export interface MmxOptions {
  timeout?: number; // ms, default 60000
}

export interface MmxExecution {
  exited: Promise<number>
  stdout: Promise<string>
  stderr: Promise<string>
}

export type MmxExecutor = (argv: string[], signal: AbortSignal) => MmxExecution

export type MmxFailureCode =
  | 'binary_missing'
  | 'auth'
  | 'quota'
  | 'timeout'
  | 'process_failed'
  | 'invalid_response'
  | 'filesystem'

export class MmxError extends Error {
  constructor(
    public readonly code: MmxFailureCode,
    public readonly operation: string,
    message: string,
    public readonly diagnostic?: string,
  ) {
    super(message)
    this.name = 'MmxError'
  }
}

export function classifyMmxFailure(output: string, aborted = false): MmxFailureCode {
  if (aborted) return 'timeout'
  if (/ENOENT|not recognized|not found/i.test(output)) return 'binary_missing'
  if (/unauthori[sz]ed|api.?key|authentication|forbidden/i.test(output)) return 'auth'
  if (/quota|rate.?limit|insufficient.?balance/i.test(output)) return 'quota'
  if (/EACCES|permission denied|no such file|directory/i.test(output)) return 'filesystem'
  return 'process_failed'
}

function operationName(args: string[]): string {
  return args.slice(0, 2).join(' ') || 'unknown'
}

const DEFAULT_TIMEOUT = 60_000;

const executeMmx: MmxExecutor = (argv, signal) => {
  const process = Bun.spawn(argv, { stdout: 'pipe', stderr: 'pipe', signal })
  return {
    exited: process.exited,
    stdout: new Response(process.stdout).text(),
    stderr: new Response(process.stderr).text(),
  }
}

/**
 * Execute an mmx command and return raw stdout.
 * Throws on non-zero exit with stderr in the error message.
 */
export async function runMmx(
  args: string[],
  options?: MmxOptions,
  execute: MmxExecutor = executeMmx,
): Promise<string> {
  const timeout = options?.timeout ?? DEFAULT_TIMEOUT;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  const operation = operationName(args);

  try {
    const process = execute(['mmx', ...args], controller.signal)
    const exitCode = await process.exited
    const [stdout, stderr] = await Promise.all([process.stdout, process.stderr])

    if (exitCode !== 0) {
      const output = stderr.trim() || stdout.trim();
      const code = classifyMmxFailure(output, controller.signal.aborted);
      throw new MmxError(code, operation, `mmx ${operation} failed`, `exit ${exitCode}`);
    }

    return stdout;
  } catch (cause) {
    if (cause instanceof MmxError) throw cause;
    const detail = cause instanceof Error ? cause.message : String(cause);
    const code = classifyMmxFailure(detail, controller.signal.aborted);
    throw new MmxError(code, operation, `mmx ${operation} failed`, cause instanceof Error ? cause.name : undefined);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Execute an mmx command and parse the result as JSON.
 */
export async function runMmxJson<T = unknown>(
  args: string[],
  options?: MmxOptions,
  execute?: MmxExecutor,
): Promise<T> {
  const raw = await runMmx(args, options, execute);
  return parseMmxJson<T>(raw, operationName(args));
}

export function parseMmxJson<T = unknown>(raw: string, operation = 'unknown'): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new MmxError('invalid_response', operation, `mmx ${operation} returned an invalid response`, 'invalid JSON');
  }
}
