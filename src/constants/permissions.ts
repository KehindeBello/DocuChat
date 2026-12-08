export const PERMISSIONS = {
  DOCUMENTS_CREATE: "documents:create",
  DOCUMENTS_READ: "documents:read",
  DOCUMENTS_UPDATE: "documents:update",
  DOCUMENTS_DELETE: "documents:delete",
  CONVERSATIONS_CREATE: "conversations:create",
  CONVERSATIONS_READ: "conversations:read",
  USERS_READ: "users:read",
  USERS_MANAGE: "users:manage",
  ROLES_MANAGE: "roles:manage",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLES = {
  ADMIN: "admin",
  MEMBER: "member",
  VIEWER: "viewer",
} as const;

export type RoleName = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_PERMISSIONS: Record<RoleName, readonly Permission[]> = {
  [ROLES.ADMIN]: Object.values(PERMISSIONS),
  [ROLES.MEMBER]: [
    PERMISSIONS.DOCUMENTS_CREATE,
    PERMISSIONS.DOCUMENTS_READ,
    PERMISSIONS.DOCUMENTS_UPDATE,
    PERMISSIONS.CONVERSATIONS_CREATE,
    PERMISSIONS.CONVERSATIONS_READ,
  ],
  [ROLES.VIEWER]: [PERMISSIONS.DOCUMENTS_READ, PERMISSIONS.CONVERSATIONS_READ],
};