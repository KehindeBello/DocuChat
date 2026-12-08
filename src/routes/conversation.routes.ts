import { Router } from "express";
import { validate } from "../middlewares/validate";
import * as conversationController from '../controllers/conversation.controller'
import { authenticate, requirePermission } from "../middlewares/auth";
import { createConversationSchema, listConversationSchema, sendMessageSchema } from "../validators/conversation.validator";
import { PERMISSIONS } from "../constants/permissions";

const router = Router();
router.use(authenticate);

/**
 * @swagger
 * /conversation:
 *   post:
 *     summary: Create a conversation
 *     description: Creates a conversation about a document, owned by the authenticated user.
 *     tags: [Conversations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [documentId]
 *             properties:
 *               title:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 200
 *               documentId:
 *                 type: string
 *           example:
 *             title: Questions about project notes
 *             documentId: clx1a2b3c0000abcd1234efgh
 *     responses:
 *       '201':
 *         description: Conversation created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     title:
 *                       type: string
 *       '400':
 *         description: Invalid conversation input
 *       '401':
 *         description: Authentication is required
 *       '403':
 *         description: Missing conversations:create permission
 */
router.post('/', requirePermission(PERMISSIONS.CONVERSATIONS_CREATE), validate(createConversationSchema), (req, res) => conversationController.createConversation(req, res));

/**
 * @swagger
 * /conversation:
 *   get:
 *     summary: List the authenticated user's conversations
 *     description: Returns conversations belonging to the authenticated user, most recently active first, with message count and last message.
 *     tags: [Conversations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number.
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Number of conversations per page.
 *     responses:
 *       '200':
 *         description: Conversations retrieved successfully
 *       '400':
 *         description: Invalid pagination parameters
 *       '401':
 *         description: Authentication is required
 *       '403':
 *         description: Missing conversations:read permission
 */
router.get('/', requirePermission(PERMISSIONS.CONVERSATIONS_READ), validate(listConversationSchema), (req, res) => conversationController.listConversation(req, res));

/**
 * @swagger
 * /conversation/{conversationId}/messages:
 *   post:
 *     summary: Send a message
 *     description: Adds a user message to a conversation owned by the authenticated user and returns it with the assistant's reply.
 *     tags: [Conversations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: conversationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Conversation ID.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [content]
 *             properties:
 *               content:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 10000
 *           example:
 *             content: What are the key points in this document?
 *     responses:
 *       '201':
 *         description: Message sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     userMessage:
 *                       type: object
 *                     assistantMessage:
 *                       type: object
 *       '400':
 *         description: Invalid message input
 *       '401':
 *         description: Authentication is required
 *       '403':
 *         description: Missing conversations:create permission
 *       '404':
 *         description: Conversation or document not found
 */
router.post('/:conversationId/messages', requirePermission(PERMISSIONS.CONVERSATIONS_CREATE), validate(sendMessageSchema), (req, res) => conversationController.sendMessage(req, res));

export default router;
