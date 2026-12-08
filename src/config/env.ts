import { treeifyError, z } from 'zod';
import dotenv from 'dotenv';

dotenv.config({ path: process.env.NODE_ENV === 'test' ? '.env.test' : '.env' });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production','test']).default('development'),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string(),
  ACCESS_TOKEN_SECRET: z.string(),
  REFRESH_TOKEN_SECRET: z.string(),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().default(6379)
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.log(`Error parsing env variables`)
  console.log(`Error: ${JSON.stringify(treeifyError(parsed.error))}`)
  process.exit();
}

export const config = parsed.data;