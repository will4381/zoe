import type { AppConfig } from './config'
import { ActionLogger } from './action-logger'
import { ContextStore } from './context-store'
import { buildPrompts } from './prompt-builder'
import { ZoeOpenAIClient } from './openai-client'
import { Responder } from './responder'
import type { InvocationEvent } from './watcher'
import { logger } from './logger'

export class Orchestrator {
  constructor(
    private config: AppConfig,
    private contextStore: ContextStore,
    private responder: Responder,
    private openAi: ZoeOpenAIClient,
    private actionLogger: ActionLogger
  ) {}

  async handleInvocation(event: InvocationEvent) {
    logger.info({ chatId: event.chatId, sender: event.sender }, 'Handling Zoe invocation')

    this.ensureContext(event.chatId)

    this.contextStore.addMessage(event.chatId, {
      role: 'user',
      sender: event.sender,
      text: event.text,
      timestamp: Date.now()
    })

    const context = this.contextStore.getContext(event.chatId)
    if (!context) throw new Error('Context missing after update')

    if (!context.participants.includes(event.sender)) {
      this.contextStore.setParticipants(event.chatId, [...context.participants, event.sender])
    }

    const prompts = buildPrompts(
      this.config,
      this.contextStore.getContext(event.chatId)!,
      event.isGroup ? 'group' : 'direct',
      event.mentionText
    )

    const aiResponse = await this.responder.withTyping(event.chatId, () =>
      this.openAi.generateReply({
        systemPrompt: prompts.systemPrompt,
        developerPrompt: prompts.developerPrompt,
        userPrompt: prompts.userPrompt,
        context: this.contextStore.getContext(event.chatId)!
      })
    )

    await this.responder.send(event.chatId, aiResponse)

    if (aiResponse.actions.length > 0) {
      for (const action of aiResponse.actions) {
        const logged = this.actionLogger.log(event.chatId, action.type, action.payload, action.note)
        this.contextStore.appendPendingAction(event.chatId, `${logged.type}: ${logged.note ?? ''}`.trim())
      }
    }

    this.contextStore.addMessage(event.chatId, {
      role: 'assistant',
      sender: 'Zoe',
      text: aiResponse.reply_text,
      timestamp: Date.now()
    })
  }

  private ensureContext(chatId: string) {
    const existing = this.contextStore.getContext(chatId)
    if (!existing) {
      this.contextStore.upsertContext({ chatId, participants: [], messages: [] })
    }
  }
}
