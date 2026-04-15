import { exec } from 'child_process';
import { EventEmitter } from 'events';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';

const execAsync = promisify(exec);

// ─── paths ────────────────────────────────────────────────────────────────────
export const FIFO_PATH   = '/tmp/evilginx_cmd.fifo';
export const OUTPUT_PATH = '/tmp/evilginx_output.log';
const SCREEN_SESSION     = 'evilginx';

// Evilginx binary name — built as "evilginx" (not "evilginx2") in our setup.
// EVILGINX_PATH env var can override if needed.
const EVILGINX_BIN = process.env.EVILGINX_PATH
  ? path.basename(process.env.EVILGINX_PATH)
  : 'evilginx';

// ─── event emitter for streaming output ───────────────────────────────────────
export const terminalEvents = new EventEmitter();

// ─── output ring buffer (last 500 lines) ──────────────────────────────────────
const MAX_LINES = 500;
let outputBuffer: string[] = [];
let outputWatcher: fs.FSWatcher | null = null;

function appendToBuffer(line: string) {
  outputBuffer.push(line);
  if (outputBuffer.length > MAX_LINES) outputBuffer.shift();
  terminalEvents.emit('line', line);
}

// ─── strip ANSI color codes ───────────────────────────────────────────────────
function stripAnsi(str: string): string {
  // eslint-disable-next-line no-control-regex
  return str.replace(/\x1B\[[0-9;]*[a-zA-Z]/g, '');
}

// ─── initialise: touch output log and start watching it ──────────────────────
export async function initTerminal(): Promise<void> {
  // Also create FIFO as fallback for future direct stdin use
  try {
    await execAsync(`[ -p ${FIFO_PATH} ] || mkfifo ${FIFO_PATH}`);
  } catch (_) {}

  // Touch output log so watcher doesn't fail on missing file
  if (!fs.existsSync(OUTPUT_PATH)) {
    fs.writeFileSync(OUTPUT_PATH, '');
  }

  // Read existing output into buffer
  try {
    const existing = fs.readFileSync(OUTPUT_PATH, 'utf8');
    const lines = existing.split('\n').filter(Boolean);
    outputBuffer = lines.slice(-MAX_LINES).map(l => stripAnsi(l));
  } catch (_) {}

  startOutputWatcher();
  console.log(`✅ Terminal output watcher started: ${OUTPUT_PATH}`);
}

function startOutputWatcher() {
  if (outputWatcher) { outputWatcher.close(); outputWatcher = null; }

  let size = 0;
  try { size = fs.statSync(OUTPUT_PATH).size; } catch (_) {}

  outputWatcher = fs.watch(OUTPUT_PATH, () => {
    try {
      const stat = fs.statSync(OUTPUT_PATH);
      if (stat.size > size) {
        const fd = fs.openSync(OUTPUT_PATH, 'r');
        const buf = Buffer.alloc(stat.size - size);
        fs.readSync(fd, buf, 0, buf.length, size);
        fs.closeSync(fd);
        size = stat.size;
        const newText = stripAnsi(buf.toString('utf8'));
        newText.split('\n').filter(Boolean).forEach(l => appendToBuffer(l));
      } else if (stat.size < size) {
        // File rotated/cleared
        size = stat.size;
      }
    } catch (_) {}
  });
}

// ─── send a command to evilginx ──────────────────────────────────────────────
// PRIMARY: screen -S evilginx -X stuff "cmd\n"
//   This sends the command directly to the screen session PTY which evilginx's
//   readline is connected to. This works whether started via install.sh or
//   any other method that puts evilginx in a screen session named "evilginx".
// FALLBACK: write to FIFO (for future use if evilginx is started with stdin=FIFO)
export async function sendCommand(cmd: string): Promise<void> {
  const clean = cmd.trim();
  if (!clean) return;

  appendToBuffer(`> ${clean}`);

  await new Promise<void>((resolve) => {
    const timer = setTimeout(() => {
      appendToBuffer(`[N0vapanel] ⚠ Command timed out — is evilginx running in screen session '${SCREEN_SESSION}'?`);
      resolve();
    }, 3000);

    // Use screen -X stuff to send to the evilginx PTY.
    // The trailing \n simulates pressing Enter.
    // We escape the command for shell safety with JSON.stringify.
    const stuffCmd = `screen -S ${SCREEN_SESSION} -X stuff ${JSON.stringify(clean + '\n')}`;

    execAsync(stuffCmd)
      .then(() => {
        clearTimeout(timer);
        resolve();
      })
      .catch(async (e: any) => {
        clearTimeout(timer);
        // screen not available or session not found — try FIFO fallback
        try {
          await execAsync(`echo ${JSON.stringify(clean)} > ${FIFO_PATH}`);
        } catch (_) {
          appendToBuffer(`[N0vapanel] ⚠ Command failed: ${e?.message || e}`);
        }
        resolve();
      });
  });
}

// ─── get buffered output ─────────────────────────────────────────────────────
export function getOutput(): string[] {
  return [...outputBuffer];
}

// ─── clear output buffer + file ──────────────────────────────────────────────
export async function clearOutput(): Promise<void> {
  outputBuffer = [];
  try { fs.writeFileSync(OUTPUT_PATH, ''); } catch (_) {}
  terminalEvents.emit('line', '[N0vapanel] Output cleared');
}

// ─── check if evilginx process is running ────────────────────────────────────
// FIX: was pgrep -a evilginx2 but binary is named "evilginx"
export async function getEvilginxStatus(): Promise<{
  running: boolean; pid?: number; uptime?: string; inScreen?: boolean;
}> {
  try {
    // Check for running process — match by binary name "evilginx" (not "evilginx2")
    const { stdout } = await execAsync(`pgrep -f "${EVILGINX_BIN}" | head -5`);
    const line = stdout.trim();
    if (!line) return { running: false };
    const pid = parseInt(line.split('\n')[0]);

    let uptime = '';
    try {
      const { stdout: stat } = await execAsync(`ps -o etime= -p ${pid}`);
      uptime = stat.trim();
    } catch (_) {}

    // Also check if it's running inside a screen session
    let inScreen = false;
    try {
      const { stdout: sc } = await execAsync(`screen -ls`);
      inScreen = sc.includes(SCREEN_SESSION);
    } catch (_) {}

    return { running: true, pid, uptime, inScreen };
  } catch (_) {
    return { running: false };
  }
}

// ─── parse evilginx config.yaml ──────────────────────────────────────────────
const CONFIG_YAML_PATHS = [
  `${process.env.HOME || '/root'}/.evilginx/config.yaml`,
  '/root/.evilginx/config.yaml',
];

export async function getEvilginxConfig(): Promise<Record<string, any> | null> {
  for (const p of CONFIG_YAML_PATHS) {
    if (fs.existsSync(p)) {
      try {
        const raw = fs.readFileSync(p, 'utf8');
        const result: Record<string, any> = {};
        raw.split('\n').forEach(line => {
          const m = line.match(/^\s*([a-z_]+):\s*(.*)$/);
          if (m) result[m[1].trim()] = m[2].trim().replace(/^['"]|['"]$/g, '');
        });
        return result;
      } catch (_) {}
    }
  }
  return null;
}

// ─── list phishlets ───────────────────────────────────────────────────────────
export async function listPhishlets(): Promise<string[]> {
  const dirs = [
    process.env.PHISHLETS_PATH,
    path.resolve(process.cwd(), '../phishlets'),
    path.resolve(process.cwd(), 'phishlets'),
    `${process.env.HOME || '/root'}/.evilginx/phishlets`,
  ].filter(Boolean) as string[];

  for (const d of dirs) {
    if (fs.existsSync(d)) {
      try {
        return fs.readdirSync(d)
          .filter(f => f.endsWith('.yaml') || f.endsWith('.yml'))
          .map(f => f.replace(/\.(ya?ml)$/, ''));
      } catch (_) {}
    }
  }
  return [];
}

