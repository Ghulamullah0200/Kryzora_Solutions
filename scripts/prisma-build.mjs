import { execSync } from 'node:child_process';

const mode = process.argv[2] ?? 'generate';

const resolvedDatabaseUrl =
  process.env.DATABASE_URL ||
  process.env.DATABASE_URL_POOLED ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL ||
  '';

const resolvedDirectUrl =
  process.env.DIRECT_URL ||
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  resolvedDatabaseUrl;

const hasRealDb = Boolean(resolvedDatabaseUrl);

const childEnv = {
  ...process.env,
  DATABASE_URL:
    resolvedDatabaseUrl || 'postgresql://placeholder:placeholder@localhost:5432/kryzora',
  DIRECT_URL:
    resolvedDirectUrl || 'postgresql://placeholder:placeholder@localhost:5432/kryzora',
};

function run(cmd) {
  execSync(cmd, { stdio: 'inherit', env: childEnv });
}

if (mode === 'generate') {
  run('npx prisma generate');
} else if (mode === 'deploy') {
  run('npx prisma generate');
  if (hasRealDb) {
    console.log('[vercel-build] Database URL detected — running prisma migrate deploy...');
    run('npx prisma migrate deploy');
    if (process.env.SEED_DEMO === 'true') {
      console.log('[vercel-build] SEED_DEMO=true — running idempotent demo seed...');
      run('npx tsx prisma/seed.ts');
    }
  } else {
    console.warn(
      '[vercel-build] WARNING: DATABASE_URL / DIRECT_URL not set. Skipping prisma migrate deploy for this build.',
    );
  }
  run('npx next build');
} else {
  console.error(`Unknown mode: ${mode}`);
  process.exit(1);
}
