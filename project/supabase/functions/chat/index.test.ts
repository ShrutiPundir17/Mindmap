import { expect, it, vi } from 'vitest';

// Runs the real entry point, with only Deno itself replaced.
it('answers preflight checks and crisis messages without any keys', async () => {
  let serve!: (request: Request) => Promise<Response>;
  vi.stubGlobal('Deno', { env: { get: () => undefined }, serve: (handler: typeof serve) => (serve = handler) });
  await import('./index.ts');

  const preflight = await serve(new Request('http://localhost/chat', { method: 'OPTIONS' }));
  expect(preflight.status).toBe(200);
  expect(preflight.headers.get('Access-Control-Allow-Headers')).toContain('apikey');

  const body = JSON.stringify({ turns: [{ role: 'user', content: 'I want to die' }] });
  const reply = await serve(new Request('http://localhost/chat', { method: 'POST', body }));
  expect(await reply.text()).toContain('{"type":"crisis"}');
});
