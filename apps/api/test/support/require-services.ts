import { existsSync } from 'node:fs';
import { Socket } from 'node:net';

/**
 * Vitest global setup: fails the e2e run in seconds when Postgres or Redis is down.
 * Without it every test file boots the whole app, Prisma and BullMQ keep reconnecting forever,
 * and the run hangs while its workers grow until they run out of memory.
 */
export default async function requireServices(): Promise<void> {
  // CI passes the variables directly; locally they live in .env.
  if (existsSync('.env')) {
    process.loadEnvFile('.env');
  }
  const services = { DATABASE_URL: 'Postgres', REDIS_URL: 'Redis' } as const;
  const down: string[] = [];
  for (const [variable, service] of Object.entries(services)) {
    const url = process.env[variable];
    if (!url || !(await isReachable(new URL(url)))) {
      down.push(`${service} (${variable}=${url ?? 'unset'})`);
    }
  }
  if (down.length > 0) {
    throw new Error(`e2e tests need ${down.join(' and ')}. Start them with: docker compose up -d`);
  }
}

function isReachable({ hostname, port }: URL, timeoutMs = 2_000): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new Socket();
    const finish = (reachable: boolean) => {
      socket.destroy();
      resolve(reachable);
    };
    socket.setTimeout(timeoutMs, () => finish(false));
    socket.once('error', () => finish(false));
    socket.connect(Number(port), hostname, () => finish(true));
  });
}
