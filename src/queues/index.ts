import { documentQueue } from "./document.queue";
import { deadletterQueue } from "./dead-letter.queue";

export * from "./document.queue";
export * from "./dead-letter.queue";

export const allQueues = [documentQueue, deadletterQueue];
