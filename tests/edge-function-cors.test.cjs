const assert = require('node:assert/strict');
const test = require('node:test');

test('Edge Function preflight allows the Capacitor Android origin and Supabase headers', async () => {
  const { handleCorsPreflight } = await import('../supabase/functions/_shared/cors.mjs');
  const request = new Request('https://project.supabase.co/functions/v1/manage-user', {
    method: 'OPTIONS',
    headers: {
      Origin: 'https://localhost',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'apikey, authorization, content-type, x-client-info',
    },
  });

  const response = handleCorsPreflight(request);

  assert.equal(response.status, 204);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), 'https://localhost');
  assert.equal(response.headers.get('Access-Control-Allow-Methods'), 'POST, OPTIONS');
  assert.match(response.headers.get('Access-Control-Allow-Headers'), /authorization/);
  assert.match(response.headers.get('Access-Control-Allow-Headers'), /apikey/);
  assert.match(response.headers.get('Access-Control-Allow-Headers'), /content-type/);
});

test('non-preflight requests pass through to function handlers', async () => {
  const { handleCorsPreflight } = await import('../supabase/functions/_shared/cors.mjs');
  const request = new Request('https://project.supabase.co/functions/v1/manage-user', {
    method: 'POST',
  });

  assert.equal(handleCorsPreflight(request), null);
});
