import { appEvents } from "../events/emitter";
import { ADMIN_EVENTS } from "../events/admin.events";
import prisma from "../config/db";
import { logger } from "../config/logger";
import { ConflictError, NotFoundError } from "../lib/errors";

export async function listRoles() {
  const roles = await prisma.role.findMany({
    select: {
      id: true,
      name: true,
      description: true,
      isDefault: true,
      rolePermissions: {
        select: {
          permission: { select: { name: true } }
        },
      },
      _count: {
        select: { users: { where: { deletedAt: null } } }
      },
    },
    orderBy: { name: 'asc' }
  })

  return roles.map(role => ({
    id: role.id,
    name: role.name,
    description: role.description,
    isDefault: role.isDefault,
    permissions: role.rolePermissions.map(rolePermission => rolePermission.permission.name),
    userCount: role._count.users,
  }))
}

export async function assignRole(actorId: string, userId: string, roleName: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { role: true }
  })
  if (!user || user.deletedAt) {
    throw new NotFoundError('User not found')
  }

  const role = await prisma.role.findUnique({ where: { name: roleName } })
  if (!role) {
    throw new NotFoundError('Role not found')
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { roleId: role.id }
  })

  appEvents.emit(ADMIN_EVENTS.ROLE_ASSIGNED, { actorId, userId: user.id, role: role.name, previousRole: user.role.name })

  return { userId: user.id, role: role.name }
}

export async function revokeRole(actorId: string, userId: string, roleName: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { role: true }
  })
  if (!user || user.deletedAt) {
    throw new NotFoundError('User not found')
  }

  if (user.role.name !== roleName) {
    throw new NotFoundError('User does not have this role')
  }

  const defaultRole = await prisma.role.findFirst({ where: { isDefault: true } })
  if (!defaultRole) {
    logger.error(`No default role configured`)
    throw new Error('No default role configured')
  }

  if (defaultRole.id === user.roleId) {
    throw new ConflictError('Cannot revoke the default role')
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { roleId: defaultRole.id }
  })

  appEvents.emit(ADMIN_EVENTS.ROLE_REVOKED, { actorId, userId: user.id, role: defaultRole.name, previousRole: roleName })

  return { userId: user.id, role: defaultRole.name }
}
