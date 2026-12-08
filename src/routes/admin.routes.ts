import { Router } from "express";
import { validate } from "../middlewares/validate";
import * as roleController from '../controllers/role.controller'
import { authenticate, requirePermission } from "../middlewares/auth";
import { assignRoleSchema, revokeRoleSchema } from "../validators/role.validator";
import { PERMISSIONS } from "../constants/permissions";

const router = Router();
router.use(authenticate, requirePermission(PERMISSIONS.ROLES_MANAGE));

/**
 * @swagger
 * /admin/roles:
 *   get:
 *     summary: List roles
 *     description: Returns all roles with their permissions and active user counts.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Roles retrieved successfully
 *       '401':
 *         description: Authentication is required
 *       '403':
 *         description: Missing roles:manage permission
 */
router.get('/roles', (req, res) => roleController.listRoles(req, res));

/**
 * @swagger
 * /admin/users/{userId}/roles:
 *   post:
 *     summary: Assign a role to a user
 *     description: Replaces the user's current role with the given role.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [roleName]
 *             properties:
 *               roleName:
 *                 type: string
 *           example:
 *             roleName: admin
 *     responses:
 *       '200':
 *         description: Role assigned successfully
 *       '400':
 *         description: Invalid input
 *       '401':
 *         description: Authentication is required
 *       '403':
 *         description: Missing roles:manage permission
 *       '404':
 *         description: User or role not found
 */
router.post('/users/:userId/roles', validate(assignRoleSchema), (req, res) => roleController.assignRole(req, res));

/**
 * @swagger
 * /admin/users/{userId}/roles/{roleName}:
 *   delete:
 *     summary: Revoke a role from a user
 *     description: Revokes the user's role and moves them back to the default role.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: roleName
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Role revoked successfully
 *       '400':
 *         description: Invalid input
 *       '401':
 *         description: Authentication is required
 *       '403':
 *         description: Missing roles:manage permission
 *       '404':
 *         description: User not found or does not have this role
 *       '409':
 *         description: The default role cannot be revoked
 */
router.delete('/users/:userId/roles/:roleName', validate(revokeRoleSchema), (req, res) => roleController.revokeRole(req, res));

export default router;
