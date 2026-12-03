import "./env.js";
import { createClient } from "redis";

const redis = createClient({
  url: process.env.REDIS_URL,
  socket: {
    reconnectStrategy: (retries) => {
      if (retries >= 2) {
        return new Error("Redis connection failed");
      }
      return 500;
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
    await redis.connect();
    console.log("redis connected !");
  } catch {
    console.error(
      'Redis is not running on port 6379! Start Memurai ("C:\\Program Files\\Memurai\\memurai.exe" --port 6379 --save "") for OTP endpoints.'
    );
  }
};

export { redis, connectRedis };

