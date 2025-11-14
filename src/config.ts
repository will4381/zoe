import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config()

const configSchema = z.object({
  openAIApiKey: z.string().min(1, 'OPENAI_API_KEY is required'),
  env: z.enum(['dev', 'prod']).default('dev'),
  defaultTimezone: z.string().default('America/Los_Angeles'),
  hostName: z.string().default('Zoe Host'),
  watcherMaxConcurrent: z.coerce.number().int().positive().default(5)
})

export type AppConfig = z.infer<typeof configSchema>

export const getConfig = (): AppConfig =>
  configSchema.parse({
    openAIApiKey: process.env.OPENAI_API_KEY,
    env: process.env.ZOE_ENV,
    defaultTimezone: process.env.ZOE_DEFAULT_TIMEZONE,
    hostName: process.env.ZOE_HOST_NAME,
    watcherMaxConcurrent: process.env.ZOE_WATCHER_MAX_CONCURRENT
  })
