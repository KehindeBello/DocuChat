import { appEvents } from "../lib/events";
import { logger } from "../lib/logger";

export const DOCUMENT_EVENTS = {
  DOCUMENT_CREATED: 'document:created',
  DOCUMENT_DELETED: 'document:deleted',
  DOCUMENT_STATUS_CHANGED: 'document:status-changed'
}

appEvents.on(DOCUMENT_EVENTS.DOCUMENT_CREATED, (data) => {
  try {
    logger.info(`Document ${data.documentId} created by user ${data.userId} and queued for processing (job ${data.jobId})`)
  } catch {
    logger.error(`Unable to emit DOCUMENT_CREATED ${JSON.stringify(data)}`)
  }
})

appEvents.on(DOCUMENT_EVENTS.DOCUMENT_DELETED, (data) => {
  try {
    logger.info(`Document ${data.documentId} deleted by user ${data.userId}`)
  } catch {
    logger.error(`Unable to emit DOCUMENT_DELETED ${JSON.stringify(data)}`)
  }
})

appEvents.on(DOCUMENT_EVENTS.DOCUMENT_STATUS_CHANGED, (data) => {
  try {
    logger.info(`Document ${data.documentId} status changed to ${data.status}`)
  } catch {
    logger.error(`Unable to emit DOCUMENT_STATUS_CHANGED ${JSON.stringify(data)}`)
  }
})
