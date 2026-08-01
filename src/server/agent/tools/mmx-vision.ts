/**
 * Agent tool: analyze_image
 *
 * Wraps `mmx vision describe` to analyze / describe an image.
 */

import { runMmxJson } from '../../services/mmx.js';
import type { GhostTool } from './types';

export const visionTool: GhostTool = {
  name: 'analyze_image',
  description:
    'Analyze or describe an image using MiniMax vision. Provide an image URL and an optional prompt. Returns a text description.',

  input_schema: {
    type: 'object',
    properties: {
      image_url: {
        type: 'string',
        description: 'URL of the image to analyze.',
      },
      prompt: {
        type: 'string',
        description:
          'Optional instruction for the vision model, e.g. "Describe the scene" or "Extract text".',
      },
    },
    required: ['image_url'],
  },

  async handler(input): Promise<string> {
    const { image_url, prompt } = input as {
      image_url: string;
      prompt?: string;
    };

    const args = [
      'vision',
      'describe',
      '--image', image_url,
      '--output', 'json',
    ];

    if (prompt) {
      args.push('--prompt', prompt);
    }

    const parsed = await runMmxJson<{
      description?: unknown; data?: { description?: unknown }; text?: unknown; content?: unknown
    }>(args);

    // Try common response shapes from the mmx CLI.
    const description =
      parsed.description
      ?? parsed.data?.description
      ?? parsed.text
      ?? parsed.content
      ?? '';

    return typeof description === 'string'
      ? description
      : JSON.stringify(description);
  },
};
