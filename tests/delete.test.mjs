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

test('customization deletion uses live IDs and the existing core routes', async (t) => {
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
      'POST /restapi/be-scripts/delete/23': { success: true },
      'GET /restapi/c-reports/delete-target?internal_name=monthly_revenue': [
        { id: 34, internal_name: 'monthly_revenue', display_name: 'Monthly Revenue' }
      ],
      'GET /restapi/c-reports/delete-target?internal_name=duplicate': [
        { id: 35, internal_name: 'duplicate' },
        { id: 36, internal_name: 'duplicate' }
      ],
      'GET /restapi/customization/actions/custom.projects': { menus: [
        { id: 45, action_name: 'send_reminder__c', title: 'Send Reminder' },
        { id: 46, action_name: 'edit', is_system: true }
      ] },
      'DELETE /restapi/c-reports/34': { success: true },
      'DELETE /restapi/customization/action/45': { success: true }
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
    ['\x03', false],
    ['y', false],
    ['Y', false],
    ['YES', true],
    ['yes', true],
    ['y\x7f', false],
    ['yesx\x7f', true],
    ['yesx\x1b[D\x1b[3~', true]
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
    assert.ok(result.stdout.indexOf('Warning:') < result.stdout.indexOf('Proceed with deletion?'));
    assert.match(result.stdout, /created by another user/);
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

  for (const [type, name, lookup, deletion] of [
    ['report', 'monthly_revenue', 'GET /restapi/c-reports/delete-target?internal_name=monthly_revenue', 'DELETE /restapi/c-reports/34'],
    ['action', 'custom.projects:send_reminder__c', 'GET /restapi/customization/actions/custom.projects', 'DELETE /restapi/customization/action/45']
  ]) {
    const args = [bin, 'delete', type, name, '--alias', 'staging'];
    let start = requests.length;
    const preview = await run(process.execPath, [...args, '--dry-run'], options);
    assert.match(preview.stdout, /No deletion was requested/);
    assert.deepEqual(requests.slice(start), [lookup]);
    start = requests.length;
    const child = run(process.execPath, ['--require', terminal, ...args], { ...options, timeout: 10000 });
    child.child.stdout.on('data', (output) => {
      if (output.includes('Proceed with deletion?')) child.child.stdin.end('yes\n');
    });
    const result = await child;
    assert.match(result.stdout, new RegExp(`Moved ${type}`));
    if (type === 'report') {
      assert.match(result.stdout, /created by another user/);
      assert.ok(result.stdout.indexOf('Warning:') < result.stdout.indexOf('Proceed with deletion?'));
    } else {
      assert.doesNotMatch(result.stdout, /created by another user/);
    }
    assert.deepEqual(requests.slice(start), [lookup, lookup, deletion]);
  }

  const start = requests.length;
  await assert.rejects(api.findDeleteTarget('action', 'send_reminder__c'), /table:action/);
  assert.equal(requests.length, start);
  await assert.rejects(api.findDeleteTarget('action', 'custom.projects:edit'), /built in/);
  await assert.rejects(api.findDeleteTarget('report', 'duplicate'), /Multiple reports/);
  assert.ok(requests.slice(start).every(request => request.startsWith('GET ')));
});
