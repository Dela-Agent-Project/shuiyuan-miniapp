import { build as buildClient } from 'vite';
import { build as buildNode } from 'esbuild';

await buildClient();
await buildNode({
  entryPoints: ['src/server/index.ts'],
  outfile: 'miniapp/node/server.mjs',
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  // Third-party parser diagnostics can contain post content. Runtime logging uses context.logger.
  drop: ['console'],
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
});
console.log('Mini App 已构建：miniapp/client + miniapp/node/server.mjs');
