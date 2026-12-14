const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const buildScript = path.join(root, 'scripts', 'build-android.cjs');

function runBuild(key) {
  return spawnSync(process.execPath, [buildScript], {
    cwd: root,
    encoding: 'utf8',
    env: {
      ...process.env,
      VITE_PROJECT_URL: 'https://test-project.supabase.co',
      VITE_PUBLISHABLE_KEY: key,
    },
  });
}

test('Android build bundles only the configured public Supabase key and reset deep link', () => {
  const result = runBuild('sb_publishable_android_test');
  assert.equal(result.status, 0, result.stderr);

  const bundle = fs.readFileSync(path.join(root, 'android-web', 'android-adapter.js'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'android-web', 'index.html'), 'utf8');
  const manifest = fs.readFileSync(
    path.join(root, 'android', 'app', 'src', 'main', 'AndroidManifest.xml'),
    'utf8',
  );
  assert.ok(bundle.includes('sb_publishable_android_test'));
  assert.ok(!bundle.includes('sb_secret_android_test'));
  assert.ok(html.includes('android-adapter.js'));
  assert.ok(manifest.includes('android:scheme="steel2todo"'));
});

test('Android build refuses a Supabase secret key', () => {
  const result = runBuild('sb_secret_android_test');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /must not contain a Supabase secret key/);
});

test('Android build refuses a legacy service-role JWT', () => {
  const payload = Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64url');
  const result = runBuild(`eyJhbGciOiJub25lIn0.${payload}.test`);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /must not contain a service-role key/);
});
