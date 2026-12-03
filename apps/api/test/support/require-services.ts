import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { Socket } from 'node:net';

/**
 * Vitest global setup for the e2e suite:
 * - fails the run in seconds when Postgres or Redis is down. Without it every test file boots the
 *   whole app, Prisma and BullMQ keep reconnecting forever, and the workers grow until they run out
 *   of memory;
 * - points the suite at its own `<name>_test` database (migrated here) and Redis database, so test
 *   users and books never show up in the development data and a running dev API can't steal jobs.
 */
export default async function setupE2e(): Promise<void> {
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

  // Workers start after this and inherit the environment, so they all use the test database.
  process.env.DATABASE_URL = testDatabaseUrl(process.env.DATABASE_URL ?? '');
  // A separate Redis database too, or a running dev API would take the suite's email jobs off the queue.
  process.env.REDIS_URL = testRedisUrl(process.env.REDIS_URL ?? '');
  // Creates the database on first run, then applies any new migrations.
  execFileSync('prisma', ['migrate', 'deploy'], { stdio: 'ignore', env: process.env });
}

function testDatabaseUrl(databaseUrl: string): string {
  const url = new URL(databaseUrl);
  const name = url.pathname.slice(1);
  if (!name.endsWith('_test')) {
    url.pathname = `/${name}_test`;
  }
  return url.toString();
}

const TEST_REDIS_DATABASE = '/1';

function testRedisUrl(redisUrl: string): string {
  const url = new URL(redisUrl);
  url.pathname = TEST_REDIS_DATABASE;
  return url.toString();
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
