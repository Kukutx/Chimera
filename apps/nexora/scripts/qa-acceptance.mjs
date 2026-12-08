import { spawn } from 'node:child_process';

const root = process.cwd();
const spawned = [];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function isReady(url) {
  try {
    const response = await fetch(url);
    return response.ok;
  } catch {
    return false;
  }
}

async function waitFor(url, label, timeoutMs = 120_000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (await isReady(url)) {
      console.log(`READY ${label} ${url}`);
      return;
    }
    await sleep(1000);
  }
  throw new Error(`${label} did not become ready: ${url}`);
}

function start(command, label, env = {}) {
  const child = spawn(command, {
    cwd: root,
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, ...env },
  });
  child.stdout.on('data', (chunk) => process.stdout.write(`[${label}] ${chunk}`));
  child.stderr.on('data', (chunk) => process.stderr.write(`[${label}] ${chunk}`));
  spawned.push(child);
  return child;
}

function run(command, label) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, { cwd: root, shell: true, stdio: 'inherit', env: process.env });
    child.on('exit', (code) => code === 0 ? resolve() : reject(new Error(`${label} failed with exit code ${code}`)));
    child.on('error', reject);
  });
}

async function stop(child) {
  if (!child || child.exitCode !== null) return;
  if (process.platform === 'win32') {
    await new Promise((resolve) => {
      const killer = spawn(`taskkill /PID ${child.pid} /T /F`, { shell: true, stdio: 'ignore' });
      killer.on('exit', resolve);
      killer.on('error', resolve);
    });
  } else {
    child.kill('SIGTERM');
  }
}

let webStarted = false;
let mobileStarted = false;
try {
  if (!(await isReady('http://127.0.0.1:3100'))) {
    start('pnpm --filter web exec next dev -H 127.0.0.1 -p 3100', 'web', { CI: 'true' });
    webStarted = true;
  }
  if (!(await isReady('http://localhost:3101'))) {
    start('pnpm --filter mobile exec expo start --web --port 3101', 'mobile', { CI: 'true', BROWSER: 'none' });
    mobileStarted = true;
  }

  await Promise.all([
    waitFor('http://127.0.0.1:3100', 'Web'),
    waitFor('http://localhost:3101', 'Mobile Web'),
  ]);

  await run('node scripts/qa-web.mjs', 'Web QA');
  await run('node scripts/qa-mobile-web.mjs', 'Mobile Web QA');
  await run('node scripts/qa-mobile-parity.mjs', 'Mobile parity QA');
  console.log('ACCEPTANCE PASS');
} finally {
  if (webStarted || mobileStarted) {
    await Promise.all(spawned.map(stop));
  }
}
