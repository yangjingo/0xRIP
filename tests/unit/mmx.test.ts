import { describe, expect, test } from 'bun:test'
import {
  MmxError,
  classifyMmxFailure,
  parseMmxJson,
  runMmx,
  runMmxJson,
  type MmxExecutor,
} from '../../src/server/services/mmx'

function execution(exitCode: number, stdout = '', stderr = ''): MmxExecutor {
  return () => ({
    exited: Promise.resolve(exitCode),
    stdout: Promise.resolve(stdout),
    stderr: Promise.resolve(stderr),
  })
}

describe('mmx adapter failures', () => {
  test.each([
    ['spawn mmx ENOENT', false, 'binary_missing'],
    ['401 unauthorized API key', false, 'auth'],
    ['quota exceeded', false, 'quota'],
    ['permission denied', false, 'filesystem'],
    ['No such file or directory: .rip/output.mp3', false, 'filesystem'],
    ['anything else', false, 'process_failed'],
    ['anything', true, 'timeout'],
  ] as const)('classifies %s', (output, aborted, code) => {
    expect(classifyMmxFailure(output, aborted)).toBe(code)
  })

  test('marks malformed provider output without retaining raw output', () => {
    expect(() => parseMmxJson('<secret provider dump>', 'image generate')).toThrow(MmxError)
    try {
      parseMmxJson('<secret provider dump>', 'image generate')
    } catch (error) {
      expect(error).toBeInstanceOf(MmxError)
      expect((error as MmxError).code).toBe('invalid_response')
      expect((error as Error).message).not.toContain('secret provider dump')
    }
  })

  test('returns successful fake runner output and parses JSON', async () => {
    expect(await runMmx(['speech', 'voices'], undefined, execution(0, 'voice-a'))).toBe('voice-a')
    expect(await runMmxJson<{ task_id: string }>(
      ['video', 'generate'], undefined, execution(0, '{"task_id":"task-1"}'),
    )).toEqual({ task_id: 'task-1' })
  })

  test('classifies non-zero fake runner exits without exposing stderr', async () => {
    try {
      await runMmx(['video', 'generate'], undefined, execution(7, '', 'quota exceeded: secret prompt'))
      throw new Error('expected mmx error')
    } catch (error) {
      expect(error).toBeInstanceOf(MmxError)
      expect((error as MmxError).code).toBe('quota')
      expect((error as MmxError).diagnostic).toBe('exit 7')
      expect((error as Error).message).not.toContain('secret prompt')
    }
  })

  test('classifies executor spawn failures', async () => {
    const missing: MmxExecutor = () => { throw new Error('spawn mmx ENOENT') }
    await expect(runMmx(['speech', 'voices'], undefined, missing)).rejects.toMatchObject({
      code: 'binary_missing', operation: 'speech voices',
    })
  })

  test('aborts a fake runner at the configured timeout', async () => {
    const hanging: MmxExecutor = (_argv, signal) => ({
      exited: new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted')))),
      stdout: Promise.resolve(''),
      stderr: Promise.resolve(''),
    })
    await expect(runMmx(['music', 'generate'], { timeout: 5 }, hanging)).rejects.toMatchObject({
      code: 'timeout', operation: 'music generate',
    })
  })
})
