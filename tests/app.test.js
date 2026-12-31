import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const files = ['index.html', ...readdirSync(join(root, 'src'), { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => join(f.parentPath, f.name).slice(root.length + 1).replaceAll('\\', '/'))];

test('the Windows app carries an exact copy of every file of the game', { skip: process.platform !== 'win32' }, () => {
  const folder = mkdtempSync(join(tmpdir(), 'late-na-ko-'));
  try {
    const exe = join(folder, 'game.exe');
    execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(root, 'tools', 'build-app.ps1'), '-Out', exe], { stdio: 'pipe' });
    const packed = readFileSync(exe); // Windows keeps packed files as they are, after a list of their names.
    for (const f of files) assert.ok(packed.includes(`${f}\0`) && packed.includes(readFileSync(join(root, f))), f);
  } finally { rmSync(folder, { recursive: true, force: true }); }
});

test('the app never lets Edge sign in with the owner\'s Windows account', () => {
  const source = readFileSync(join(root, 'tools', 'LateNaKo.cs'), 'utf8');
  for (const flag of ['--disable-features=msImplicitSignin', '--allow-browser-signin=false', '--disable-sync']) assert.ok(source.includes(flag), flag);
  assert.match(source, /--app=.*Port, Records, NoAccount,/);
});

test('the app knows the type of every file it carries', () => {
  const source = readFileSync(join(root, 'tools', 'LateNaKo.cs'), 'utf8');
  for (const f of files) assert.ok(source.includes(`"${f.slice(f.lastIndexOf('.'))}"`), f);
});
