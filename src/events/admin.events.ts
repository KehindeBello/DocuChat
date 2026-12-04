import { appEvents } from "../lib/events";
import { logger } from "../lib/logger";

export const ADMIN_EVENTS = {
  ROLE_ASSIGNED: 'admin:role-assigned',
  ROLE_REVOKED: 'admin:role-revoked'
}

appEvents.on(ADMIN_EVENTS.ROLE_ASSIGNED, (data) => {
  try {
    logger.info(`[AUDIT] Admin ${data.actorId} assigned role ${data.role} to user ${data.userId} (previous role: ${data.previousRole})`)
  } catch {
    logger.error(`Unable to emit ROLE_ASSIGNED ${data}`)
  }
})

appEvents.on(ADMIN_EVENTS.ROLE_REVOKED, (data) => {
  try {
    logger.info(`[AUDIT] Admin ${data.actorId} revoked role ${data.previousRole} from user ${data.userId} (now: ${data.role})`)
  } catch {
    logger.error(`Unable to emit ROLE_REVOKED ${data}`)
  }
})
