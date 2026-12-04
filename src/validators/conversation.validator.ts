import { z } from 'zod'; 

export const createConversationSchema = z.object({
  body: z.object({ 
    title: z.string().max(200).optional(), 
    documentId: z.cuid2().optional(),
  }), 
}); 


export const sendMessageSchema = z.object({
  params: z.object({
    id: z.cuid2('Invalid conversation ID'),
  }), 
  body: z.object({
    content: z.string() 
      .min(1, 'Message cannot be empty')
      .max(10000, 'Message too long'), 
    documentId: z.string().uuid().optional(), 
}), 
});