import { Request, Response } from "express"
import * as conversationService from '../services/conversation.service'
import { CreateConversationInput, ListConversationInput, SendMessageInput } from "../validators/conversation.validator"


export async function createConversation(req: Request, res: Response) {
  const userId = req.user.id

  const data = await conversationService.createConversation(userId, req.body as CreateConversationInput)
  return res.status(201).json({ success: true, data })
}

export async function listConversation(req: Request, res:Response) {
  const userId = req.user.id
  const { page, limit } = req.query as unknown as ListConversationInput['query']

  const data = await conversationService.listConversation(userId, { page, limit })
  return res.status(200).json({ success: true, data })
}

export async function sendMessage(req: Request, res: Response) {
  const userId = req.user.id
  const params = req.params as SendMessageInput['params']
  const body = req.body as SendMessageInput['body']

  const data = await conversationService.sendMessage(userId, { params, body })
  return res.status(201).json({ success: true, data })
}