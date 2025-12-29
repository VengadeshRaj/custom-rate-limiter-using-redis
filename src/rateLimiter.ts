const express = require('express');
import { Redis } from "@upstash/redis";

const app = express();

export const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});
let redisAvailable = true;

(async () => {
  try {
    await redis.ping();
    console.log("Redis connected");
  } catch (err) {
    console.log(process.env.UPSTASH_REDIS_REST_URL)
    console.log(process.env.UPSTASH_REDIS_REST_TOKEN)
    console.error("Redis not available. Using memory fallback.", err);
    redisAvailable = false;
  }
})();


const memoryMap = new Map();

export const rateLimiter = async (req:any, res:any, next:any) => {
  const ip = req.ip;
  const windowInSeconds = 60;
  const maxRequests = 5;

if (redisAvailable) {
  try {
    const requests = await redis.incr(ip);

    if (requests === 1) {
      await redis.expire(ip, windowInSeconds);
    }

    if (requests > maxRequests) {
      return res.status(429).send('Too many requests. Please try again later.');
    }

    return next();

  } catch (err) {
    console.error('Redis failed. Fallback to memory.');
    redisAvailable = false;
  }
}

  const now = Date.now();
  const timestamps = memoryMap.get(ip)?.filter((ts:any) => now - ts < windowInSeconds * 1000) || [];
  timestamps.push(now);

  if (timestamps.length > maxRequests) {
    return res.status(429).send('Too many requests. Please wait.');
  }

  memoryMap.set(ip, timestamps);

  next();
};