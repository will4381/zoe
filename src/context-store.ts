export type Role = 'user' | 'assistant'

export interface ChatMessage {
  role: Role
  sender: string
  text: string
  timestamp: number
}

export interface ChatContext {
  chatId: string
  participants: string[]
  messages: ChatMessage[]
  goal?: string
  pendingActions?: string[]
}

const DEFAULT_HISTORY_LIMIT = 30

export class ContextStore {
  private conversations = new Map<string, ChatContext>()

  constructor(private historyLimit = DEFAULT_HISTORY_LIMIT) {}

  upsertContext(context: ChatContext) {
    this.conversations.set(context.chatId, {
      ...context,
      messages: context.messages.slice(-this.historyLimit)
    })
  }

  addMessage(chatId: string, message: ChatMessage) {
    const existing = this.conversations.get(chatId)
    if (!existing) {
      this.conversations.set(chatId, {
        chatId,
        participants: [message.sender],
        messages: [message]
      })
      return
    }

    existing.messages.push(message)
    if (existing.messages.length > this.historyLimit) {
      existing.messages.splice(0, existing.messages.length - this.historyLimit)
    }
  }

  setParticipants(chatId: string, participants: string[]) {
    const existing = this.conversations.get(chatId) ?? {
      chatId,
      participants: [],
      messages: []
    }
    existing.participants = participants
    this.conversations.set(chatId, existing)
  }

  setGoal(chatId: string, goal: string | undefined) {
    const existing = this.conversations.get(chatId) ?? {
      chatId,
      participants: [],
      messages: []
    }
    existing.goal = goal
    this.conversations.set(chatId, existing)
  }

  appendPendingAction(chatId: string, action: string) {
    const existing = this.conversations.get(chatId) ?? {
      chatId,
      participants: [],
      messages: [],
      pendingActions: []
    }
    existing.pendingActions = [...(existing.pendingActions ?? []), action]
    this.conversations.set(chatId, existing)
  }

  getContext(chatId: string): ChatContext | undefined {
    return this.conversations.get(chatId)
  }
}
