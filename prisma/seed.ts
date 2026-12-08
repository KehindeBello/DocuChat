import prisma from '../src/config/db';
import { UserUncheckedCreateInput } from '../src/generated/prisma/models';
import { hashPassword } from '../src/lib/password'
import {
  PERMISSIONS,
  ROLES,
  ROLE_PERMISSIONS,
  type Permission,
  type RoleName,
} from "../src/constants/permissions";

async function seed() {
  const users: Omit<UserUncheckedCreateInput, 'roleId'>[] = [
    {
    name: 'Kehinde',
    email: 'kehinde@example.com',
    passwordHash: 'password'
    },
    {
    name: 'Taiwo',
    email: 'taiwo@example.com',
    passwordHash: 'password'
    },
    {
    name: 'Idowu',
    email: 'idowu@example.com',
    passwordHash: 'password'
    }
  ]

  const defaultRole = await prisma.role.findFirstOrThrow({ where: { isDefault: true } })

  await prisma.user.deleteMany()
  for (const user of users ) {
    user.passwordHash = await hashPassword(user.passwordHash)
    await prisma.user.create({data: { ...user, roleId: defaultRole.id }})
  }

  console.log(`${users.length} users seeded into the DB`)
}

// Record<Permission, ...> makes TS error if you add a permission without a description
const PERMISSION_DESCRIPTIONS: Record<Permission, string> = {
  "documents:create": "Upload documents",
  "documents:read": "View documents",
  "documents:update": "Edit document metadata",
  "documents:delete": "Delete documents",
  "conversations:create": "Start conversations",
  "conversations:read": "View conversations",
  "users:read": "View user list",
  "users:manage": "Manage user accounts",
  "roles:manage": "Manage roles and permissions",
};

const ROLE_META: Record<RoleName, { description: string; isDefault?: boolean }> = {
  [ROLES.ADMIN]: { description: "Full system access" },
  [ROLES.MEMBER]: { description: "Standard user", isDefault: true },
  [ROLES.VIEWER]: { description: "Read-only access" },
};

async function seedRBAC() {
  // 1. Permissions: resource/action are derived from the name, so they can't drift
  const permissionIds = new Map<Permission, string>();

  for (const name of Object.values(PERMISSIONS)) {
    const [resource, action] = name.split(":");
    const description = PERMISSION_DESCRIPTIONS[name];

    const perm = await prisma.permission.upsert({
      where: { name },
      update: { description },
      create: { name, resource, action, description },
    });
    permissionIds.set(name, perm.id);
  }

  // 2. Roles + their permission links
  for (const roleName of Object.values(ROLES)) {
    const { description, isDefault = false } = ROLE_META[roleName];

    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: { description, isDefault },
      create: { name: roleName, description, isDefault },
    });

    for (const permName of ROLE_PERMISSIONS[roleName]) {
      const permissionId = permissionIds.get(permName);
      if (!permissionId) throw new Error(`Permission not seeded: ${permName}`);

      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId } },
        update: {},
        create: { roleId: role.id, permissionId },
      });
    }
  }

  console.log(
    `RBAC seeded: ${Object.keys(ROLES).length} roles, ${permissionIds.size} permissions`
  );
}

async function seedUserRoles() {
  const assignments: { email: string; roleName: RoleName }[] = [
    { email: "kehinde@example.com", roleName: ROLES.ADMIN },
    { email: "taiwo@example.com", roleName: ROLES.MEMBER },
    { email: "idowu@example.com", roleName: ROLES.MEMBER },
  ];

  for (const { email, roleName } of assignments) {
    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    const role = await prisma.role.findUniqueOrThrow({ where: { name: roleName } });

    await prisma.user.update({
      where: { id: user.id },
      data: { roleId: role.id },
    });
  }

  console.log("User roles seeded: Kehinde as admin; Taiwo and Idowu as members");
}

async function main() {
  await seedRBAC();
  await seed();
  await seedUserRoles();
}

main()
  .catch((error) => {
    console.error('Seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });