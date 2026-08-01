/**
 * Agent tool: generate_image
 *
 * Wraps `mmx image generate` to produce AI images from a text prompt.
 */

import { runMmxJson } from '../../services/mmx.js';
import type { GhostTool } from './types';

export const imageTool: GhostTool = {
  name: 'generate_image',
  description:
    'Generate one or more AI images from a text prompt using MiniMax. Returns image URLs.',

  input_schema: {
    type: 'object',
    properties: {
      prompt: {
        type: 'string',
        description: 'Text description of the image to generate.',
      },
      aspect_ratio: {
        type: 'string',
        description:
          'Desired aspect ratio, e.g. "1:1", "16:9", "9:16". Defaults to "1:1".',
      },
    },
    required: ['prompt'],
  },

  async handler(input): Promise<string> {
    const { prompt, aspect_ratio } = input as {
      prompt: string;
      aspect_ratio?: string;
    };

    const args = [
      'image',
      'generate',
      '--prompt', prompt,
      '--aspect-ratio', aspect_ratio ?? '1:1',
      '--output', 'json',
    ];

    const parsed = await runMmxJson<{
      image_urls?: string[]; data?: { image_urls?: string[] }; images?: string[]; url?: string
    }>(args);

    const image_urls = parsed.image_urls
      ?? parsed.data?.image_urls
      ?? parsed.images
      ?? (parsed.url ? [parsed.url] : []);

    return JSON.stringify({ image_urls });
  },
};
