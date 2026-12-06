//TODO: Create, list, sendMessage

import prisma from "../lib/db";
import { NotFoundError } from "../lib/errors";
import { logger } from "../lib/logger";
import { CreateConversationInput, SendMessageInput } from "../validators/conversation.validator";
import { getDocumentById } from "./document.service";

export async function createConversation(userId: string, createConversationInput: CreateConversationInput) {
  const { title, documentId } = createConversationInput

  await getDocumentById(userId, documentId);

  const conversation = await prisma.conversation.create({
    data: {
      title: title || 'New Conversation',
      documentId,
      userId
    }
  })

  logger.info(`Conversation ${title} successfully created!`)
  return { id: conversation.id, title: conversation.title}
  
}

export async function verifyConversation(userId: string, conversationId: string) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId, userId: userId, deletedAt: null }
  });

  if (!conversation) {
    throw new NotFoundError('Conversation not found');
  }

  return conversation;
}

export async function listConversation( userId:string, options: { page: number, limit: number} ) {
  const { page, limit } = options;

  const [ conversations, total ] = await Promise.all ([
    prisma.conversation.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc'},
      skip: (page - 1) * limit,
      take: limit,
      include: {
        messages: {
          orderBy: { createdAt: 'desc'},
          take: 1,
          select: {
            content: true,
            role: true,
            createdAt: true
          },
        },
        _count: {
          select: { messages: true }
        },
      },
    }),

    prisma.conversation.count({ where: { userId }})
  ]);

  logger.info(`Conversations: ${JSON.stringify(conversations)}`);
  logger.info(`Conversation count: ${total}`)

  const data = conversations.map(conv => ({
    id: conv.id,
    title: conv.title,
    messageCount: conv._count.messages,
    lastMessage: conv.messages[0] || null,
    updatedAt: conv.updatedAt,
  }))

  return {
    data,
    meta: {
      page,
      limit,
      total
    }
  }
}

export async function sendMessage( userId: string, data: SendMessageInput ) {
  const { params, body } = data
  const { conversationId } = params;
  const { content } = body;

  const conversation = await verifyConversation(userId, conversationId);

  if (!conversation.documentId) {
    throw new NotFoundError('Document not found');
  }

  await getDocumentById(userId, conversation.documentId);

  // All these should be done in a transction
  return prisma.$transaction(async (tx) => {
    const userMessage = await tx.message.create({
      data: {
        conversationId: conversationId,
        role: 'USER',
        content: content
      }
    });
    
    // Update the conversation's updatedAt
    await tx.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() }
    });

    // Placeholder assistant message
    const assistantMessage = await tx.message.create({
      data: {
        conversationId: conversationId,
        role: 'ASSISTANT',
        content: 'AI Response Placeholder'
      },
    });

    // Log usage
    await tx.usageLog.create({
      data: {
        action: 'chat',
        tokens: 0,
        costUsd: 0,
        userId: userId,
        metadata: { conversationId }
      },
    });

    return { userMessage, assistantMessage }
  });
}