import type { IMessageSDK, Message } from '@photon-ai/imessage-kit'
import { logger } from './logger'

const MENTION_REGEX = /\b(zoe|@zoe|assistant)\b/i

export interface InvocationEvent {
  chatId: string
  sender: string
  text: string
  isGroup: boolean
  mentionText: string
  raw: Message
}

export type InvocationHandler = (event: InvocationEvent) => Promise<void>

export class WatcherService {
  constructor(private sdk: IMessageSDK, private handler: InvocationHandler) {}

  async start() {
    logger.info('Starting Zoe watcher')
    await this.sdk.startWatching({
      onDirectMessage: (message) => this.handleDirect(message),
      onGroupMessage: (message) => this.handleGroup(message),
      onError: (error) => logger.error({ error }, 'Watcher error')
    })
  }

  async stop() {
    await this.sdk.stopWatching()
  }

  private async handleDirect(message: Message) {
    if (message.isFromMe) return
    await this.emit({
      chatId: message.chatId,
      sender: message.sender,
      text: message.text ?? '',
      isGroup: false,
      mentionText: 'direct-thread',
      raw: message
    })
  }

  private async handleGroup(message: Message) {
    if (message.isFromMe) return
    const text = message.text ?? ''
    const mention = this.extractMention(text)
    if (!mention) {
      return
    }
    await this.emit({
      chatId: message.chatId,
      sender: message.sender,
      text,
      isGroup: true,
      mentionText: mention,
      raw: message
    })
  }

  private extractMention(text: string): string | null {
    const match = text.match(MENTION_REGEX)
    return match ? match[0] : null
  }

  private async emit(event: InvocationEvent) {
    try {
      await this.handler(event)
    } catch (error) {
      logger.error({ error, chatId: event.chatId }, 'Failed to process invocation event')
    }
  }
}
