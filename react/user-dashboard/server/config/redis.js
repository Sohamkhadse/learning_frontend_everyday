import "./env.js";
import { createClient } from "redis";

const redis = createClient({
  url: process.env.REDIS_URL || "redis://127.0.0.1:6379",
  socket: {
    reconnectStrategy: (retries) => {
      if (retries >= 2) {
        return new Error("Redis connection failed");
      }
      return 300;
    },
  },
});

redis.on("error", (err) => {
  console.log(
    "an error occured while connecting redis : ",
    err?.message || err?.code || "Connection refused on port 6379"
  );
});

const connectRedis = async () => {
  try {
    if (!redis.isOpen) {
      await redis.connect();
    }
    console.log("redis connected !");
    return true;
  } catch {
    console.error(
      'Redis is not running on port 6379! Run "npm run redis" in another terminal for OTP endpoints.'
    );
    return false;
  }
};

/**
 * Connects on demand if Redis was started after the Express server.
 */
const ensureRedisConnected = async () => {
  if (redis.isOpen) return true;
  return connectRedis();
};

export { redis, connectRedis, ensureRedisConnected };
