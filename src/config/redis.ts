import Redis from "ioredis";
import { config } from "./env";

const { REDIS_HOST, REDIS_PORT } = config

export const redisConenection = new Redis({
  host: REDIS_HOST,
  port: REDIS_PORT,
  maxRetriesPerRequest: null
});