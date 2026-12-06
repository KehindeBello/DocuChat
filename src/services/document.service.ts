import { appEvents } from "../lib/events";
import prisma from "../lib/db";
import { logger } from "../lib/logger";
import { CreateDocumentInput, ListDocumentInput, DocumentParamsInput} from "../validators/document.validator";
import { DocumentStatus } from "../generated/prisma/enums";
import { NotFoundError } from "../lib/errors";

export async function createDocument(userId: string, data: CreateDocumentInput) {
  const { title, content } = data

  const document = await prisma.document.create({
    data: { title, content, status: DocumentStatus.READY, userId }
  })

  logger.info(`Document ${title} succssfully created`);

  return { id: document.id, title: document.title }
  
}

export async function listDocuemnt(userId: string, query: ListDocumentInput ) {
  const { page, limit, status } = query

  const skip = (page - 1) * limit;
  const where = { userId, status: status ?? {} };

  const documents = await prisma.document.findMany({ 
    where: where,
    skip: skip,
    take: limit,
    orderBy: { createdAt: 'desc'}
  })

  const total = await prisma.document.count({ where })

  return {
    documents,
    meta: {
      page,
      limit,
      total: total,
      totalPages: Math.ceil(total / limit),
      hasNext: page < Math.ceil(total / limit)
    }
  }

}

export async function getDocumentById(userId: string, documentId: string) {
  const document = await prisma.document.findFirst({
    where: { id: documentId, userId, deletedAt: null }
  });

  if (!document) {
    throw new NotFoundError('Document not found')
  };

  return document;
}

export async function deleteDocument(userId: string, documentId: string) {
  const document = await prisma.document.findUnique({ where: { id: documentId }})
  
  if (!document || document.deletedAt) {
    throw new NotFoundError('Document not found')
  }

  if (document.userId !== userId) {
    throw new NotFoundError('Document not found')
  }

  await prisma.document.update({
    where: { id: document.id },
    data: {
      deletedAt: new Date(),
      deletedBy: userId,
    },
  });

  return;
}