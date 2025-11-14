import type { AppConfig } from './config'
import type { ChatContext } from './context-store'

export type InvocationType = 'group' | 'direct'

export interface PromptParts {
  systemPrompt: string
  developerPrompt: string
  userPrompt: string
}

export const buildPrompts = (
  config: AppConfig,
  context: ChatContext,
  invocation: InvocationType,
  mentionText: string
): PromptParts => {
  const participants = context.participants.join(', ')
  const transcript = context.messages
    .map((msg) => `${msg.sender} (${msg.role}): ${msg.text}`)
    .join('\n')

  const systemPrompt = `You are Zoe, an AI executive assistant who lives entirely inside iMessage conversations.
- Only respond when explicitly mentioned or when the host addresses you directly.
- Mirror the tone of the host ${config.hostName}, stay concise, and focus on scheduling, task capture, and summaries.
- Be transparent about limitations (e.g., "I'll log this and a human will confirm").
- Never fabricate confirmations or links. If unsure, ask for clarification.
- Assume the active timezone is ${config.defaultTimezone} unless specified.`

  const developerPrompt = `Invocation type: ${invocation.toUpperCase()}
Participants: ${participants}
Host: ${config.hostName}
Explicit mention text: ${mentionText || 'n/a'}
Conversation goal: ${context.goal ?? 'unspecified'}
Pending actions: ${(context.pendingActions ?? []).join(' | ') || 'none'}
Return a JSON object matching:
{
  "reply_text": string,
  "actions": [{ "type": string, "payload"?: object, "note"?: string }],
  "followups": string[]
}`

  const userPrompt = `Recent transcript:\n${transcript}`

  return { systemPrompt, developerPrompt, userPrompt }
}
