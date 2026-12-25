import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import test from 'node:test';
import yaml from 'js-yaml';

test('released sideload IPA is distinct from App Store without changing other apps', () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  // Under the repository so the copied generator resolves the same node_modules.
  const temp = mkdtempSync(path.join(root, '.sideload-test-'));
  try {
    const shipping = process.env.SHIPPING_ROOT ?? path.resolve(root, '../../0.shipping');
    for (const dir of readdirSync(shipping)) {
      let content;
      try { content = readFileSync(path.join(shipping, dir, 'shipping.yml'), 'utf8'); } catch { continue; }
      const manifest = yaml.load(content);
      if (manifest.app.id === 'earth') {
        delete manifest.store.ios;
        manifest.release = { ios: 'https://github.com/example/sideload/releases/latest' };
      }
      mkdirSync(path.join(temp, 'shipping', dir), { recursive: true });
      writeFileSync(path.join(temp, 'shipping', dir, 'shipping.yml'), yaml.dump(manifest));
    }
    mkdirSync(path.join(temp, 'scripts'));
    mkdirSync(path.join(temp, 'data'));
    copyFileSync(path.join(root, 'scripts/sync-apps.mjs'), path.join(temp, 'scripts/sync-apps.mjs'));
    copyFileSync(path.join(root, 'data/languages.json'), path.join(temp, 'data/languages.json'));
    execFileSync(process.execPath, [path.join(temp, 'scripts/sync-apps.mjs')], { env: { ...process.env, SHIPPING_ROOT: path.join(temp, 'shipping') } });
    const generated = readFileSync(path.join(temp, 'data/apps.generated.ts'), 'utf8');
    const apps = JSON.parse(generated.match(/= (\[[\s\S]*\]);/)[1]);
    const sideload = apps.find(app => app.id === 'earth');
    assert.equal(sideload.status, 'released');
    assert.deepEqual(sideload.downloads.find(link => link.platform === 'ios'), {
      platform: 'ios', distribution: 'direct', label: 'IPA 다운로드',
      url: 'https://github.com/example/sideload/releases/latest',
    });
    for (const app of apps.filter(app => app.id !== 'earth')) {
      for (const link of app.downloads.filter(link => link.platform === 'ios')) {
        assert.equal(link.distribution, 'store');
        assert.equal(link.label, 'App Store');
      }
    }
  } finally { rmSync(temp, { recursive: true, force: true }); }
});
