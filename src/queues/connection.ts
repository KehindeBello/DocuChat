import Redis from "ioredis";
import { config } from "../lib/config";

const { REDIS_HOST, REDIS_PORT } = config

export const redisConenection = new Redis({
  host: REDIS_HOST,
  port: REDIS_PORT,
  maxRetriesPerRequest: null
});