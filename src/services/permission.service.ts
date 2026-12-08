// Export a function that get users permissions and return it as a Set of String... 
// Fetche userRole by userId, include permisssion relationship

import prisma from "../config/db";

export async function getUserRole(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      role: {
        select: { name: true }
      }
    },
  })

  return user?.role.name;
}

export async function getUserPermissions(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      role: {
        select: {
          rolePermissions: {
            select: {
              permission: { select: { name: true } }
            },
          },
        },
      },
    },
  });

  const permissions = new Set<string>();
  if (!user) return permissions;

  for (const rolePermission of user.role.rolePermissions) {
    permissions.add(rolePermission.permission.name)
  }

  return permissions;
}