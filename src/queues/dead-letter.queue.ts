import { Queue } from "bullmq";
import { redisConenection } from "../config/redis";

export const DEAD_LETTER_QUEUE = 'dead-letter-queue';
export const DEAD_LETTER_JOB= 'failed-job';

export type DeadLetterJob = {
  originalJobId: string,
  originalQueue: string,
  data: Record<string, any>,
  error: any,
  failedAt: Date | string,
  attempts: number
}

export const deadletterQueue = new Queue<DeadLetterJob>(DEAD_LETTER_QUEUE, {
  connection: redisConenection,
})