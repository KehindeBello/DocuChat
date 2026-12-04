/*
  Warnings:

  - You are about to drop the `UserRole` table. Existing assignments are copied into "User"."roleId" first.
  - A user with several roles keeps the one assigned earliest.
  - Users with no role get the default role. If any users exist but no default Role row does, SET NOT NULL will fail. Seed roles first.

*/
-- AlterTable (nullable first so existing rows can be backfilled)
ALTER TABLE "User" ADD COLUMN "roleId" TEXT;

-- Backfill from UserRole
UPDATE "User" u
SET "roleId" = ur."roleId"
FROM (
  SELECT DISTINCT ON ("userId") "userId", "roleId"
  FROM "UserRole"
  ORDER BY "userId", "assignedAt" ASC
) ur
WHERE u."id" = ur."userId";

-- Backfill remaining users with the default role
UPDATE "User"
SET "roleId" = (SELECT "id" FROM "Role" WHERE "isDefault" = true LIMIT 1)
WHERE "roleId" IS NULL;

-- AlterTable
ALTER TABLE "User" ALTER COLUMN "roleId" SET NOT NULL;

-- DropForeignKey
ALTER TABLE "UserRole" DROP CONSTRAINT "UserRole_userId_fkey";

-- DropForeignKey
ALTER TABLE "UserRole" DROP CONSTRAINT "UserRole_roleId_fkey";

-- DropTable
DROP TABLE "UserRole";

-- CreateIndex
CREATE INDEX "User_roleId_idx" ON "User"("roleId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- DropForeignKey / AddForeignKey: RolePermission must CASCADE to match schema.prisma (add_rbac created these as RESTRICT)
ALTER TABLE "RolePermission" DROP CONSTRAINT "RolePermission_roleId_fkey";
ALTER TABLE "RolePermission" DROP CONSTRAINT "RolePermission_permissionId_fkey";
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission"("id") ON DELETE CASCADE ON UPDATE CASCADE;
