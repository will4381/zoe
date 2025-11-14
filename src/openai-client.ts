import OpenAI from 'openai'
import { z } from 'zod'
import type { ChatContext } from './context-store'

const responseSchema = z.object({
  reply_text: z.string(),
  actions: z
    .array(
      z.object({
        type: z.string(),
        payload: z.record(z.any()).optional(),
        note: z.string().optional()
      })
    )
    .default([]),
  followups: z.array(z.string()).default([])
})

export type ZoeModelResponse = z.infer<typeof responseSchema>

export interface GenerateReplyParams {
  systemPrompt: string
  developerPrompt: string
  userPrompt: string
  context: ChatContext
}

export class ZoeOpenAIClient {
  private client: OpenAI

  constructor(apiKey: string) {
    this.client = new OpenAI({ apiKey })
  }

  async generateReply(params: GenerateReplyParams): Promise<ZoeModelResponse> {
    const { systemPrompt, developerPrompt, userPrompt } = params

    const response = await this.client.responses.create({
      model: 'gpt-5.1',
      input: [
        {
          role: 'system',
          content: [{ type: 'text', text: systemPrompt }]
        },
        {
          role: 'developer',
          content: [{ type: 'text', text: developerPrompt }]
        },
        {
          role: 'user',
          content: [{ type: 'text', text: userPrompt }]
        }
      ],
      temperature: 0.3
    })

    const outputText = (response as any).output_text ?? this.flattenOutput(response)

    try {
      return responseSchema.parse(JSON.parse(outputText))
    } catch (error) {
      throw new Error(
        `Failed to parse Zoe response. Expected JSON contract, received: ${outputText}\n${error}`
      )
    }
  }

  private flattenOutput(response: any): string {
    const output = response?.output
    if (!Array.isArray(output)) {
      return ''
    }
    const textChunks: string[] = []
    for (const item of output) {
      if (item.type === 'output_text') {
        textChunks.push(item.text)
      }
      if (item.type === 'message') {
        for (const content of item.content ?? []) {
          if (content.type === 'text') {
            textChunks.push(content.text)
          }
        }
      }
    }
    return textChunks.join('\n').trim()
  }
}
