import { Plugin } from '@opencode/plugin';
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Idea portada de INK-Q/agy-fast (MIT): instantánea ≤1.5 KB al arrancar la sesión
// (git, estructura del directorio, manifiestos) para evitar la exploración en frío.
const MAX_BYTES = 1500;

function run(cmd, args, cwd) {
  try {
    return execFileSync(cmd, args, {
      cwd,
      timeout: 800,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return '';
  }
}

function cap(text, max = MAX_BYTES) {
  if (Buffer.byteLength(text) <= max) return text;
  let out = '';
  for (const line of text.split('\n')) {
    if (Buffer.byteLength(out + line + '\n') > max - 3) break;
    out += line + '\n';
  }
  return out + '…';
}

export function buildSnapshot(cwd) {
  const lines = [`# Snapshot (${cwd})`];
  const branch = run('git', ['rev-parse', '--abbrev-ref', 'HEAD'], cwd);
  if (branch) {
    lines.push(`git: ${branch}`);
    lines.push(...run('git', ['status', '--short', '--branch'], cwd).split('\n').slice(0, 8));
  } else {
    lines.push('git: no es un repositorio');
  }
  const listing = run('sh', ['-c', 'ls -1ap 2>/dev/null | head -25'], cwd);
  if (listing) lines.push('dirs/files:', listing);
  const manifests = ['package.json', 'pyproject.toml', 'Cargo.toml', 'go.mod', 'requirements.txt']
    .filter((f) => run('sh', ['-c', `test -f ${f} && echo yes`], cwd) === 'yes');
  if (manifests.length) lines.push(`manifests: ${manifests.join(', ')}`);
  return cap(lines.join('\n'));
}

export default Plugin.define({
  id: 'session-snapshot',
  async setup(ctx) {
    const cache = new Map();
    await ctx.session.hook('context', (event) => {
      const cwd = process.cwd();
      if (!cache.has(cwd)) cache.set(cwd, buildSnapshot(cwd));
      const snapshot = cache.get(cwd);
      if (!snapshot) return;
      const block = `<session_snapshot>\n${snapshot}\n</session_snapshot>`;
      if (event.system.some((p) => p.type === 'text' && typeof p.text === 'string' && p.text.includes('<session_snapshot>'))) return;
      const part = event.system.find((p) => p.type === 'text');
      if (part) part.text += `\n\n${block}`;
      else event.system.push({ type: 'text', text: block });
      if (process.env.SNAPSHOT_DEBUG) {
        appendFileSync(join(tmpdir(), 'session-snapshot.log'), `${new Date().toISOString()} cwd=${cwd} bytes=${Buffer.byteLength(block)}\n`);
      }
    });
  },
});
