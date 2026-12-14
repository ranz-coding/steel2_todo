const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');

const root = path.resolve(__dirname, '..');
const webDirectory = path.join(root, 'android-web');

function readSupabaseConfig() {
  const values = {};
  const envPath = path.join(root, '.env');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8').replace(/^\uFEFF/, '');
    for (const line of content.split(/\r?\n/)) {
      const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (!match || !['VITE_PROJECT_URL', 'VITE_PUBLISHABLE_KEY'].includes(match[1])) {
        continue;
      }
      let value = match[2];
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      values[match[1]] = value;
    }
  }

  const url = process.env.VITE_PROJECT_URL || values.VITE_PROJECT_URL;
  const key = process.env.VITE_PUBLISHABLE_KEY || values.VITE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      'Set VITE_PROJECT_URL and VITE_PUBLISHABLE_KEY in the environment or .env before building the Android app.',
    );
  }
  const parsedUrl = new URL(url);
  if (parsedUrl.protocol !== 'https:') {
    throw new Error('VITE_PROJECT_URL must use HTTPS.');
  }
  if (/^sb_secret_/i.test(key)) {
    throw new Error('VITE_PUBLISHABLE_KEY must not contain a Supabase secret key.');
  }
  const jwtPayload = key.split('.')[1];
  if (jwtPayload) {
    let payload;
    try {
      payload = JSON.parse(Buffer.from(jwtPayload, 'base64url').toString('utf8'));
    } catch {
      payload = null;
    }
    if (payload?.role === 'service_role') {
      throw new Error('VITE_PUBLISHABLE_KEY must not contain a service-role key.');
    }
  }
  return { url: parsedUrl.toString().replace(/\/+$/, ''), key };
}

async function main() {
  const { url, key } = readSupabaseConfig();
  fs.rmSync(webDirectory, { recursive: true, force: true });
  fs.mkdirSync(webDirectory, { recursive: true });

  for (const file of ['styles.css', 'renderer.js']) {
    fs.copyFileSync(path.join(root, file), path.join(webDirectory, file));
  }
  fs.cpSync(path.join(root, 'components'), path.join(webDirectory, 'components'), {
    recursive: true,
  });

  const html = fs.readFileSync(path.join(root, 'renderer.html'), 'utf8')
    .replace(
      /<meta\s+http-equiv="Content-Security-Policy"[\s\S]*?>/i,
      `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ${url} wss://${new URL(url).host};">`,
    )
    .replace(
      '<script src="./renderer.js" defer></script>',
      '<script src="./android-adapter.js" defer></script>\n    <script src="./renderer.js" defer></script>',
    );
  fs.writeFileSync(path.join(webDirectory, 'index.html'), html);

  await esbuild.build({
    entryPoints: [path.join(root, 'android-adapter.js')],
    outfile: path.join(webDirectory, 'android-adapter.js'),
    bundle: true,
    platform: 'browser',
    format: 'iife',
    target: ['es2020'],
    define: {
      __SUPABASE_URL__: JSON.stringify(url),
      __SUPABASE_PUBLISHABLE_KEY__: JSON.stringify(key),
    },
    minify: true,
    legalComments: 'none',
  });

  const manifestPath = path.join(root, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
  if (fs.existsSync(manifestPath)) {
    let manifest = fs.readFileSync(manifestPath, 'utf8');
    if (!manifest.includes('android:scheme="steel2todo"')) {
      const deepLinkIntent = `
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="steel2todo" android:host="auth" android:path="/reset-password" />
            </intent-filter>`;
      const activityPattern = /(<activity\b(?=[^>]*android:name="[^"]*MainActivity")[\s\S]*?)(\s*<\/activity>)/;
      if (!activityPattern.test(manifest)) {
        throw new Error('Could not find the Capacitor MainActivity in AndroidManifest.xml.');
      }
      manifest = manifest.replace(activityPattern, `$1${deepLinkIntent}$2`);
      fs.writeFileSync(manifestPath, manifest);
    }
  }
  console.log(`Android web assets generated at ${webDirectory}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
