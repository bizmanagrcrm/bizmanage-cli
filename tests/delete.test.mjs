import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { ApiService } from '../dist/services/api.js';

const run = promisify(execFile);
const bin = fileURLToPath(new URL('../bin/index.js', import.meta.url));

test('page and script deletion use live IDs and the existing core routes', async (t) => {
  const requests = [];
  const server = createServer((req, res) => {
    requests.push(`${req.method} ${req.url}`);
    res.setHeader('Content-Type', 'application/json');
    assert.equal(req.headers['x-api-key'], 'test-key');
    const responses = {
      'GET /restapi/admin/custom-pages/all': [{ id: 12, name: 'Dashboard', url: 'dashboard' }],
      'GET /restapi/be-scripts/list': [
        { id: 23, name: 'nightly_sync' },
        { id: 24, name: 'duplicate' },
        { id: 25, name: 'duplicate' }
      ],
      'DELETE /restapi/custom-pages/12': { success: true },
      'POST /restapi/be-scripts/delete/23': { success: true }
    };
    res.end(JSON.stringify(responses[requests.at(-1)] ?? { success: false }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const config = { instanceUrl: `http://127.0.0.1:${server.address().port}`, apiKey: 'test-key' };
  const home = await mkdtemp(path.join(tmpdir(), 'bizmanage-delete-'));
  t.after(() => rm(home, { recursive: true, force: true }));
  await mkdir(path.join(home, '.bizmanage'));
  await writeFile(path.join(home, '.bizmanage', 'config.json'), JSON.stringify({ staging: config }));
  const options = { cwd: home, env: { ...process.env, USERPROFILE: home, HOME: home } };

  const { stdout } = await run(process.execPath, [bin, 'delete', 'page', 'dashboard', '-a', 'staging', '--dry-run'], options);
  assert.match(stdout, /staging.*127\.0\.0\.1/);
  assert.match(stdout, /all versions/);
  assert.match(stdout, /No deletion was requested/);
  await assert.rejects(
    run(process.execPath, [bin, 'delete', 'script', 'nightly_sync', '-a', 'staging'], options),
    /requires an interactive terminal/
  );
  assert.deepEqual(requests, [
    'GET /restapi/admin/custom-pages/all',
    'GET /restapi/be-scripts/list'
  ]);

  const terminal = path.join(home, 'terminal.cjs');
  await writeFile(terminal, 'process.stdin.isTTY = process.stdout.isTTY = true;');
  const answers = [
    ['', false],
    ['ywrong', false],
    ['yes extra', false],
    ['y', true],
    ['yes', true],
    ['y\x7f', false],
    ['yx\x7f', true],
    ['yx\x1b[D\x1b[3~', true]
  ];
  for (const [answer, confirmed] of answers) {
    const start = requests.length;
    const child = run(process.execPath, [
      '--require', terminal, bin, 'delete', 'script', 'nightly_sync', '-a', 'staging'
    ], { ...options, timeout: 10000 });
    assert.ok(child.child.stdout);
    child.child.stdout.on('data', (output) => {
      if (output.includes('Proceed with deletion?')) child.child.stdin.end(answer + '\n');
    });
    const result = await child;
    assert.match(result.stdout, confirmed ? /Moved script/ : /Deletion cancelled/);
    assert.equal(requests.slice(start).includes('POST /restapi/be-scripts/delete/23'), confirmed);
  }

  const api = new ApiService(config);
  await assert.rejects(api.findDeleteTarget('script', 'duplicate'), /Multiple scripts/);
  await assert.rejects(api.findDeleteTarget('page', 'Dashboard'), /No page matches/);
  const page = await api.findDeleteTarget('page', 'dashboard');
  const script = await api.findDeleteTarget('script', 'nightly_sync');
  await api.deleteCustomization('page', page.id);
  await api.deleteCustomization('script', script.id);
  assert.deepEqual(requests.slice(-2), [
    'DELETE /restapi/custom-pages/12',
    'POST /restapi/be-scripts/delete/23'
  ]);
});
