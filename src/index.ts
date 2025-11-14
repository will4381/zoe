import { IMessageSDK } from '@photon-ai/imessage-kit'
import { getConfig } from './config'
import { ContextStore } from './context-store'
import { ZoeOpenAIClient } from './openai-client'
import { Responder } from './responder'
import { WatcherService } from './watcher'
import { Orchestrator } from './orchestrator'
import { ActionLogger } from './action-logger'
import { logger } from './logger'

async function bootstrap() {
  const config = getConfig()
  const sdk = new IMessageSDK({
    debug: config.env === 'dev',
    maxConcurrent: config.watcherMaxConcurrent
  })

  const contextStore = new ContextStore()
  const responder = new Responder(sdk)
  const openAi = new ZoeOpenAIClient(config.openAIApiKey)
  const actionLogger = new ActionLogger()
  const orchestrator = new Orchestrator(config, contextStore, responder, openAi, actionLogger)

  const watcher = new WatcherService(sdk, async (event) => orchestrator.handleInvocation(event))

  await watcher.start()
  logger.info('Zoe assistant is live in iMessage 🎉')

  const shutdown = async () => {
    logger.info('Shutting down Zoe...')
    await watcher.stop()
    await sdk.close()
    process.exit(0)
  }

  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

bootstrap().catch((error) => {
  logger.error({ error }, 'Failed to start Zoe')
  process.exit(1)
})
