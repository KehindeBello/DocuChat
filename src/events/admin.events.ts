import { appEvents } from "./emitter";
import prisma from "../config/db";
import { logger } from "../config/logger";

export const ADMIN_EVENTS = {
  ROLE_ASSIGNED: 'admin:role-assigned',
  ROLE_REVOKED: 'admin:role-revoked'
}

appEvents.on(ADMIN_EVENTS.ROLE_ASSIGNED, async (data) => {
  try {
    logger.info(`[AUDIT] Admin ${data.actorId} assigned role ${data.role} to user ${data.userId} (previous role: ${data.previousRole})`)
    await prisma.usageLog.create({
      data: {
        userId: data.actorId,
        action: 'role_assigned',
        metadata: { targetUserId: data.userId, role: data.role, previousRole: data.previousRole }
      }
    })
  } catch {
    logger.error(`Unable to emit ROLE_ASSIGNED ${JSON.stringify(data)}`)
  }
})

appEvents.on(ADMIN_EVENTS.ROLE_REVOKED, async (data) => {
  try {
    logger.info(`[AUDIT] Admin ${data.actorId} revoked role ${data.previousRole} from user ${data.userId} (now: ${data.role})`)
    await prisma.usageLog.create({
      data: {
        userId: data.actorId,
        action: 'role_revoked',
        metadata: { targetUserId: data.userId, role: data.role, previousRole: data.previousRole }
      }
    })
  } catch {
    logger.error(`Unable to emit ROLE_REVOKED ${JSON.stringify(data)}`)
  }
})
