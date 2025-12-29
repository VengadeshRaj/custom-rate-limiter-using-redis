const express = require('express');
const redis = require('redis');

const app = express();
const client = redis.createClient({
  url: "redis://127.0.0.1:6379",
});

let redisAvailable = true;

client.connect().catch((err:any) => {
  console.error('Redis not available. Using memory fallback.',err);
  redisAvailable = false;
});

const memoryMap = new Map();

export const rateLimiter = async (req:any, res:any, next:any) => {
  const ip = req.ip;
  const windowInSeconds = 60;
  const maxRequests = 5;

if (redisAvailable) {
  try {
    const requests = await client.incr(ip);

    if (requests === 1) {
      await client.expire(ip, windowInSeconds);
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