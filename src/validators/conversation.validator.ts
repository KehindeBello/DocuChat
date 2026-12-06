import { z } from 'zod'; 

export const createConversationSchema = z.object({
  body: z.object({ 
    title: z.string().trim().min(1).max(200).default('New conversation').optional(), 
    documentId: z.cuid2(),
  }), 
}); 

export const listConversationSchema = z.object({
  query: z.object({
    page: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).max(100).default(20)
  })
})

export const sendMessageSchema = z.object({
  params: z.object({
    conversationId: z.cuid2('Invalid conversation ID'),
  }), 
  body: z.object({
    content: z.string() 
      .min(1, 'Message cannot be empty')
      .max(10000, 'Message too long'),
  }), 
});

export type ListConversationInput = z.infer<typeof listConversationSchema>
export type CreateConversationInput = z.infer<typeof createConversationSchema>['body']
export type SendMessageInput = z.infer<typeof sendMessageSchema>