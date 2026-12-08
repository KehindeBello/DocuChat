import { Request, Response } from "express";
import * as documentService  from "../services/document.service";
import { CreateDocumentInput, DocumentParamsInput, ListDocumentInput } from "../validators/document.validator";

export async function createDocument(req: Request, res: Response) {
  const userId = req.user.id

  const data = await documentService.createDocument(userId, req.body as CreateDocumentInput)
  return res.status(202).json({success: true, data})
}

export async function listDocuemnt(req: Request, res: Response) {
  const userId = req.user.id

  const data = await documentService.listDocuemnt(userId, req.query as unknown as ListDocumentInput)
  return res.status(200).json({success: true, data})
}

export async function getDocument(req: Request, res: Response) {
  const userId = req.user.id
  const documentId = req.params.documentId as string
  
  const data = await documentService.getDocumentById(userId, documentId);
  return res.status(200).json({ success: true, data })
}

export async function deleteDocument(req: Request, res: Response) {
  const userId = req.user.id
  const documentId = req.params.documentId as DocumentParamsInput['documentId']
  
  const data = await documentService.deleteDocument(userId, documentId);
  return res.status(200).json({ success: true, data })
  
}

export async function getDocumentProcessingStatus(req: Request, res: Response) {
  const userId = req.user.id
  const documentId = req.params.documentId as DocumentParamsInput['documentId']

  const data = await documentService.processingStatus(userId, documentId);
  return res.status(200).json({ success: true, data});
}