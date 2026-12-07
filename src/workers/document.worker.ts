import { Worker, Job, UnrecoverableError } from "bullmq";
import { redisConenection } from "../queues/connection";
import prisma from "../lib/db";
import { DOCUMENT_PROCESSING_QUEUE } from "../queues/queue.constants";
import { logger } from "../lib/logger";
import { getDocumentById, updateDocumentStatus } from "../services/document.service";
import { DocumentStatus } from "../generated/prisma/enums";
import { estimateTokens, splitIntoChunks } from "../lib/chunker";
import { ProcessDocumentJob } from "../queues/document.queue";
import { DEAD_LETTER_JOB, deadletterQueue } from "../queues/dead-letter.queue";
import { NotFoundError } from "../lib/errors";


const worker = new Worker<ProcessDocumentJob>(DOCUMENT_PROCESSING_QUEUE, async (job: Job) => {
  const { documentId, userId } = job.data;
  logger.info(`Processing document ${documentId} attempt ${job.attemptsMade}`)

  // Fetch the document
  const document = await getDocumentById(userId, documentId).catch((error) => {
    throw error instanceof NotFoundError ? new UnrecoverableError(error.message) : error;
  });
  
  // Mark as processing
  await updateDocumentStatus( documentId, DocumentStatus.PROCESSING);

  try {
    await job.updateProgress(10);

    const chunks = splitIntoChunks(document.content, 500);
    await job.updateProgress(40);

    // store chunks in db
    await prisma.$transaction(async (tx) => {
      // delete any existing chunks for the document
      await tx.chunk.deleteMany({ where: { documentId }});

      await tx.chunk.createMany({
        data: chunks.map((text, index) => ({
          documentId,
          chunkIndex: index,
          content: text,
          tokenCount: estimateTokens(text)
        })),
      });

      await tx.document.update({
        where: { id: documentId },
        data: { status: DocumentStatus.READY }
      });
    });

    await job.updateProgress(100);

    return { success: true, chunks: chunks.length };

  } catch (error) {
    if (job.attemptsMade >= (job.opts.attempts ?? 3) - 1) {
      await updateDocumentStatus(documentId, DocumentStatus.FAILED);
    }

    throw error;
  }
}, { connection: redisConenection, concurrency: 3 });

//Listeners
worker.on('completed', (job) => {
  logger.info(`Job ${job.id} completed: ${job.returnvalue.chunks} chunks`)
});

worker.on('failed', async (job, error) => {
  if (!job) return;

  if (job.attemptsMade >= (job.opts.attempts ?? 3)) {
    logger.info(`Job ${job.id} permanently failed, Moving to DLQ`);

    await deadletterQueue.add(DEAD_LETTER_JOB, {
      originalJobId: job.id as string,
      originalQueue: DOCUMENT_PROCESSING_QUEUE,
      data: job.data,
      error: error.message,
      failedAt: new Date().toISOString(),
      attempts: job.attemptsMade
    });
  }
  logger.error(`Job ${job.id} failed: ${error.message}`);
});

worker.on('error', (error) => {
  logger.error(`Worker error: ${error.message}`)
});

export { worker };