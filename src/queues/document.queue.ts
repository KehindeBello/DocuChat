import { Queue } from "bullmq";
import { redisConenection } from "./connection";
import { DOCUMENT_PROCESSING_JOB, DOCUMENT_PROCESSING_QUEUE } from "./queue.constants";

export type ProcessDocumentJob = {documentId: string, userId: string, queuedAt: number}
export const documentQueue = new Queue<ProcessDocumentJob>(DOCUMENT_PROCESSING_QUEUE, {
  connection: redisConenection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000
    },
    removeOnComplete: { count: 200 },
    removeOnFail: { count: 500 }
  },
});

export async function queueDocumentForProcessing(documentId: string, userId: string) {
  const job = await documentQueue.add(
    DOCUMENT_PROCESSING_JOB,
    { documentId, userId, queuedAt: Date.now() },
    { jobId: documentId }
  );
  return job.id;
}