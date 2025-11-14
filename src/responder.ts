import type { IMessageSDK } from '@photon-ai/imessage-kit'
import type { ZoeModelResponse } from './openai-client'
import { logger } from './logger'

export class Responder {
  constructor(private sdk: IMessageSDK) {}

  private async toggleTyping(chatId: string, isTyping: boolean) {
    const candidate = this.sdk as IMessageSDK & { typing?: (chatId: string, typing: boolean) => Promise<void> }
    if (typeof candidate.typing === 'function') {
      try {
        await candidate.typing(chatId, isTyping)
      } catch (error) {
        logger.debug({ error }, 'Failed to toggle typing indicator')
      }
    }
  }

  async send(chatId: string, response: ZoeModelResponse) {
    await this.toggleTyping(chatId, false)
    logger.info({ chatId, text: response.reply_text }, 'Sending Zoe reply')
    await this.sdk.send(chatId, response.reply_text)
  }

  async withTyping<T>(chatId: string, fn: () => Promise<T>): Promise<T> {
    await this.toggleTyping(chatId, true)
    try {
      const result = await fn()
      return result
    } finally {
      await this.toggleTyping(chatId, false)
    }
  }
}
