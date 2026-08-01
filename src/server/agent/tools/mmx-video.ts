/**
 * Agent tool: generate_video
 *
 * Wraps `mmx video generate --async` to start an asynchronous video
 * generation task and return its task_id for later polling.
 *
 */

import { runMmxJson } from '../../services/mmx.js';
import type { GhostTool } from './types';

export const videoTool: GhostTool = {
  name: 'generate_video',
  description:
    'Start an asynchronous AI video generation task using MiniMax. Returns a task_id that can be polled later.',

  input_schema: {
    type: 'object',
    properties: {
      prompt: {
        type: 'string',
        description: 'Text description of the video to generate.',
      },
    },
    required: ['prompt'],
  },

  async handler(input): Promise<string> {
    const { prompt } = input as { prompt: string };

    const args = ['video', 'generate', '--prompt', prompt, '--async'];

    const parsed = await runMmxJson<{ task_id?: string; data?: { task_id?: string }; id?: string }>(args);

    const task_id: string =
      parsed.task_id
      ?? parsed.data?.task_id
      ?? parsed.id
      ?? '';

    return JSON.stringify({ task_id });
  },
};
