import { Router } from "express";
import { validate } from "../middlewares/validate";
import * as documentController from '../controllers/document.controller'
import { authenticate, requirePermission } from "../middlewares/auth";
import { createDocumentSchema, listDocumentSchema, documentParamsSchema } from "../validators/document.validator";
import { PERMISSIONS } from "../constants/permissions";

const router = Router();
router.use(authenticate);

/**
 * @swagger
 * /document:
 *   post:
 *     summary: Create a document
 *     description: Creates a document owned by the authenticated user.
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, content]
 *             properties:
 *               title:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 500
 *               content:
 *                 type: string
 *                 minLength: 1
 *           example:
 *             title: Project notes
 *             content: Notes about the project...
 *     responses:
 *       '202':
 *         description: Document accepted and queued for processing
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
 *                     document:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                         title:
 *                           type: string
 *                         status:
 *                           type: string
 *                           example: PENDING
 *                     jobId:
 *                       type: string
 *       '400':
 *         description: Invalid document input
 *       '401':
 *         description: Authentication is required
 */
router.post('/', requirePermission(PERMISSIONS.DOCUMENTS_CREATE), validate(createDocumentSchema), (req, res) => documentController.createDocument(req, res));

/**
 * @swagger
 * /document:
 *   get:
 *     summary: List the authenticated user's documents
 *     description: Returns documents belonging to the authenticated user, newest first.
 *     tags: [Documents]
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
 *         description: Number of documents per page.
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, PROCESSING, READY, FAILED]
 *         description: Filter documents by processing status.
 *     responses:
 *       '200':
 *         description: Documents retrieved successfully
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
 *                     documents:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           title:
 *                             type: string
 *                           content:
 *                             type: string
 *                           status:
 *                             type: string
 *                             enum: [PENDING, PROCESSING, READY, FAILED]
 *                           url:
 *                             type: string
 *                             nullable: true
 *                           createdAt:
 *                             type: string
 *                             format: date-time
 *                           updatedAt:
 *                             type: string
 *                             format: date-time
 *                           userId:
 *                             type: string
 *                     meta:
 *                       type: object
 *                       properties:
 *                         page:
 *                           type: integer
 *                         limit:
 *                           type: integer
 *                         total:
 *                           type: integer
 *                         totalPages:
 *                           type: integer
 *                         hasNext:
 *                           type: boolean
 *       '400':
 *         description: Invalid pagination or status filter
 *       '401':
 *         description: Authentication is required
 */
router.get('/', validate(listDocumentSchema), (req, res) => documentController.listDocuemnt(req, res));

/**
 * @swagger
 * /document/{documentId}:
 *   get:
 *     summary: Get a document
 *     description: Returns a single document belonging to the authenticated user.
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: documentId
 *         required: true
 *         schema:
 *           type: string
 *         description: Document ID.
 *     responses:
 *       '200':
 *         description: Document retrieved successfully
 *       '401':
 *         description: Authentication is required
 *       '404':
 *         description: Document not found
 */
router.get('/:documentId', requirePermission(PERMISSIONS.DOCUMENTS_READ), validate(documentParamsSchema), (req, res) => documentController.getDocument(req, res));

/**
 * @swagger
 * /document/{documentId}:
 *   delete:
 *     summary: Delete a document
 *     description: Soft deletes a document belonging to the authenticated user.
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: documentId
 *         required: true
 *         schema:
 *           type: string
 *         description: Document ID.
 *     responses:
 *       '200':
 *         description: Document deleted successfully
 *       '401':
 *         description: Authentication is required
 *       '404':
 *         description: Document not found
 */
router.delete('/:documentId', requirePermission(PERMISSIONS.DOCUMENTS_DELETE), validate(documentParamsSchema), (req, res) => documentController.deleteDocument(req, res));

/**
 * @swagger
 * /document/{documentId}/status:
 *   get:
 *     summary: Get a document's processing status
 *     description: Returns the processing status of a document belonging to the authenticated user.
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: documentId
 *         required: true
 *         schema:
 *           type: string
 *         description: Document ID.
 *     responses:
 *       '200':
 *         description: Processing status retrieved successfully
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
 *                     status:
 *                       type: string
 *                       enum: [PENDING, PROCESSING, READY, FAILED]
 *                     progress:
 *                       type: number
 *                       nullable: true
 *                       example: 40
 *       '401':
 *         description: Authentication is required
 *       '404':
 *         description: Document not found
 */
router.get('/:documentId/status', requirePermission(PERMISSIONS.DOCUMENTS_READ), validate(documentParamsSchema), (req, res) => documentController.getDocumentProcessingStatus(req, res));

export default router;