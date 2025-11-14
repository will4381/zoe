export interface LoggedAction {
  id: string
  chatId: string
  type: string
  note?: string
  payload?: Record<string, unknown>
  createdAt: number
}

export class ActionLogger {
  private actions: LoggedAction[] = []

  log(chatId: string, type: string, payload?: Record<string, unknown>, note?: string) {
    const entry: LoggedAction = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      chatId,
      type,
      note,
      payload,
      createdAt: Date.now()
    }
    this.actions.push(entry)
    return entry
  }

  list() {
    return [...this.actions]
  }
}
