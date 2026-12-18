import { Redis } from "@upstash/redis";
import "dotenv/config";

const redis = Redis.fromEnv();

async function test() {
  try {
    await redis.set("meterline:test", "connected");

    const result = await redis.get("meterline:test");

    console.log("Redis connection successful!");
    console.log("Test result:", result);

    await redis.del("meterline:test");
  } catch (error) {
    console.error("Redis connection failed:", error);
  }
}

test();