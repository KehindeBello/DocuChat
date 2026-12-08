import prisma from '../../src/config/db';
import bcrypt from 'bcryptjs'

export async function resetDatabase() {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('resetDatabase can only run against the test database');
  }

  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();
}

export async function createTestUser(overrides = {}) {
  const hash = await bcrypt.hash('#Password1', 4)
  const defaultRole = await prisma.role.findFirstOrThrow({ where: { isDefault: true } })
  return prisma.user.create({
    data: {
      name: 'Test User',
      email: 'test@example.com',
      passwordHash: hash,
      roleId: defaultRole.id,
      ...overrides
    }
  });
}