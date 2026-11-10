import { createClient, type RedisClientType } from "redis";

declare global {
  // eslint-disable-next-line no-var
  var __redisClient: RedisClientType | undefined;
}

function createRedisClient(): RedisClientType {
  const url = process.env.REDIS_URL;

  if (!url) {
    throw new Error("REDIS_URL is not set");
  }

  return createClient({ url });
}

export async function getRedisClient(): Promise<RedisClientType> {
  if (!globalThis.__redisClient) {
    const client = createRedisClient();
    client.on("error", (error) => {
      console.error("Redis client error", error);
    });
    globalThis.__redisClient = client;
  }

  const client = globalThis.__redisClient;

  if (!client.isOpen) {
    await client.connect();
  }

  return client;
}
