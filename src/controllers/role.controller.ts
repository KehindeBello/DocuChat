import { Request, Response } from "express";
import * as roleService from "../services/role.service";
import { AssignRoleInput, RevokeRoleInput } from "../validators/role.validator";

export async function listRoles(req: Request, res: Response) {
  const data = await roleService.listRoles()
  return res.status(200).json({ success: true, data })
}

export async function assignRole(req: Request, res: Response) {
  const { userId } = req.params as AssignRoleInput['params']
  const { roleName } = req.body as AssignRoleInput['body']

  const data = await roleService.assignRole(req.user.id, userId, roleName)
  return res.status(200).json({ success: true, data })
}

export async function revokeRole(req: Request, res: Response) {
  const { userId, roleName } = req.params as RevokeRoleInput

  const data = await roleService.revokeRole(req.user.id, userId, roleName)
  return res.status(200).json({ success: true, data })
}
