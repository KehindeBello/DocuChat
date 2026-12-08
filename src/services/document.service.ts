import { appEvents } from "../events/emitter";
import { DOCUMENT_EVENTS } from "../events/document.events";
import prisma from "../config/db";
import { CreateDocumentInput, ListDocumentInput, DocumentParamsInput} from "../validators/document.validator";
import { DocumentStatus } from "../generated/prisma/enums";
import { NotFoundError } from "../lib/errors";
import { documentQueue, getDocumentJob, queueDocumentForProcessing } from "../queues/document.queue";

export async function createDocument(userId: string, data: CreateDocumentInput) {
  const { title, content } = data

  const document = await prisma.document.create({
    data: { title, content, status: DocumentStatus.PENDING, userId }
  })

  const jobId = await queueDocumentForProcessing(document.id, userId)
  appEvents.emit(DOCUMENT_EVENTS.DOCUMENT_CREATED, { documentId: document.id, userId, jobId })

  return { document: document, jobId }
  
}

export async function listDocuemnt(userId: string, query: ListDocumentInput ) {
  const { page, limit, status } = query

  const skip = (page - 1) * limit;
  const where = { userId, status: status ?? {}, deletedAt: null };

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

  appEvents.emit(DOCUMENT_EVENTS.DOCUMENT_DELETED, { documentId: document.id, userId })

  return;
}

export async function updateDocumentStatus(documentId:string, status: DocumentStatus) {
  const document = await prisma.document.update({
    where: { id: documentId },
    data: { status }
  });

  appEvents.emit(DOCUMENT_EVENTS.DOCUMENT_STATUS_CHANGED, { documentId, status })

  return document;
}

export async function processingStatus(userId: string, documentId: string) {
  const document = await prisma.document.findUnique({
    where: { id: documentId, userId, deletedAt: null },
    select: { id: true, status: true }
  })

  if (!document) {
    throw new NotFoundError('Document not found')
  }

  const job = await getDocumentJob(documentId);
  return { 
    status: document.status,
    progress: job ? job.progress : null
  }
}