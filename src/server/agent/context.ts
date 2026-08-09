/**
 * Context manager for persistent 0xRIP Role Agent conversations.
 *
 * Assembles the provider-independent message array sent through Pi:
 *   [system_prompt, ...conversation_history, user_message]
 *
 * Short-term memory lives on the filesystem (.rip/<grave_id>/sessions/).
 * Long-term memory lives in PostgreSQL (promoted from short-term).
 */

import type { Grave } from '../../shared/contracts';
import { addMemory, listEvolvingMemories, readGraveShortTerm } from '../services/memory';
import { getRoleSkillBody } from '../services/roles';
import { db, eq } from '../db/client';
import { memories } from '../db/schema';
import { buildRolePrompt } from './prompts/role';

// ── Types ──────────────────────────────────────────────────────

export interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

// ── ContextManager ─────────────────────────────────────────────

export class ContextManager {
  /**
   * Build the full messages array for a Pi Agent turn.
   * Order: [system_prompt, ...history, user_message]
   */
  async buildMessages(
    grave: Grave,
    sessionId: string,
    userMessage: string,
  ): Promise<Message[]> {
    const systemPrompt = await this.getSystemPrompt(grave);
    const history = await this.getConversationHistory(grave.id, sessionId);
    const memoryCtx = await this.getMemoryContext(grave.id);

    let userContent = userMessage;
    if (memoryCtx) {
      userContent = `[Relevant memories]\n${memoryCtx}\n\n[Message]\n${userMessage}`;
    }

    return [
      { role: 'system', content: systemPrompt },
      ...history,
      { role: 'user', content: userContent },
    ];
  }

  private roleSkillCache: Map<string, string | null> = new Map();

  /**
   * Return the system prompt combining the durable Role identity and its Skill context.
   */
  async getSystemPrompt(grave: Grave): Promise<string> {
    const roleSlug = grave.skillType;
    let roleSkill: string | null = null;

    if (roleSlug) {
      if (this.roleSkillCache.has(roleSlug)) {
        roleSkill = this.roleSkillCache.get(roleSlug)!;
      } else {
        roleSkill = await getRoleSkillBody(roleSlug);
        this.roleSkillCache.set(roleSlug, roleSkill);
      }
    }

    return buildRolePrompt({
      name: grave.name,
      epitaph: grave.epitaph,
      roleSlug,
      roleSkill,
      voiceId: grave.voiceId ?? null,
      photos: grave.photos ?? undefined,
    });
  }

  /**
   * Load and merge short-term (filesystem) and long-term (PostgreSQL) memories
   * for a grave. Returns a formatted string or empty string if none exist.
   */
  async getMemoryContext(graveId: string): Promise<string> {
    const parts: string[] = [];

    const evolving = await listEvolvingMemories(graveId);
    if (evolving.length > 0) {
      const semanticText = evolving.map((memory) => (
        `- ${memory.key} [v${memory.version}, confidence ${memory.confidence.toFixed(2)}]: ${memory.content}`
      )).join('\n');
      parts.push(`[Evolving Memory]\n${semanticText}`);
    }

    // Short-term: filesystem (.rip/<grave_id>/sessions/)
    const shortTerm = await readGraveShortTerm(graveId);
    if (shortTerm) {
      parts.push(`[Short-term Memory]\n${shortTerm}`);
    }

    // Long-term: PostgreSQL
    const rows = await db
      .select({ content: memories.content })
      .from(memories)
      .where(eq(memories.grave_id, graveId))
      .limit(40);

    if (rows.length > 0) {
      const longTermText = rows.map((r) => r.content).join('\n');
      parts.push(`[Long-term Memory]\n${longTermText}`);
    }

    return parts.join('\n\n');
  }

  /**
   * Parse short-term memory files for this session.
   * Each file uses "Visitor: ...\nGhost: ..." format.
   * Convert to Message[] and keep only the last 10 turns.
   */
  async getConversationHistory(
    graveId: string,
    sessionId: string,
  ): Promise<Message[]> {
    const shortTerm = await readGraveShortTerm(graveId);
    if (!shortTerm) return [];

    // Extract only the section for the current session
    const sessionBlock = this.extractSessionBlock(shortTerm, sessionId);
    if (!sessionBlock) return [];

    const messages: Message[] = [];

    // Split into exchange pairs: each "Visitor:" ..."Ghost: ..." is a turn
    const exchanges = sessionBlock.split(/(?=Visitor:)/).filter(Boolean);

    for (const exchange of exchanges) {
      const visitorMatch = exchange.match(/^Visitor:\s*([\s\S]*?)(?=\nGhost:|$)/);
      const ghostMatch = exchange.match(/\nGhost:\s*([\s\S]*?)$/);

      if (visitorMatch) {
        messages.push({
          role: 'user',
          content: visitorMatch[1].trim(),
        });
      }

      if (ghostMatch) {
        messages.push({
          role: 'assistant',
          content: ghostMatch[1].trim(),
        });
      }
    }

    // Sliding window: keep only last 10 turns (20 messages max: 10 user + 10 assistant)
    const maxMessages = 20;
    if (messages.length > maxMessages) {
      return messages.slice(messages.length - maxMessages);
    }

    return messages;
  }

  /**
   * Save a user/assistant exchange as a short-term memory file.
   */
  async saveExchange(
    graveId: string,
    sessionId: string,
    userMsg: string,
    assistantReply: string,
  ): Promise<void> {
    const content = `Visitor: ${userMsg}\nGhost: ${assistantReply}`;
    await addMemory(graveId, sessionId, content);
  }

  // ── Private helpers ──────────────────────────────────────────

  /**
   * Extract the block for a specific session from the merged short-term text.
   * The format from readGraveShortTerm is:
   *   [session <session_id>]\n<contents>
   */
  private extractSessionBlock(
    shortTerm: string,
    sessionId: string,
  ): string | null {
    // Match "[session <sessionId>]" followed by content until the next
    // "[session ..." or end of string.
    const pattern = new RegExp(
      `\\[session ${this.escapeRegex(sessionId)}\\]\\n([\\s\\S]*?)(?=\\n\\[session |$)`,
    );
    const match = shortTerm.match(pattern);
    return match ? match[1].trim() : null;
  }

  private escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
