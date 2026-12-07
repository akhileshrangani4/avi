// Lets `node --test` resolve the repo's bare `lib/...` and `app/...` imports
// (tsconfig `paths: { "*": ["./*"] }`) and extensionless relative imports.
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const EXTENSIONS = ['.ts', '.js', '.mjs', '/index.ts'];

function candidates(base) {
  return EXTENSIONS.map(ext => base + ext);
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    let base = null;
    if (/^(lib|app)\//.test(specifier)) {
      base = path.join(root, specifier);
    } else if (
      specifier.startsWith('.') &&
      context.parentURL?.startsWith('file:') &&
      !path.extname(specifier)
    ) {
      base = path.resolve(
        path.dirname(fileURLToPath(context.parentURL)),
        specifier
      );
    }
    // next ships CJS entry points like next/server.js without an exports map.
    if (
      /^next\/[^./]+$/.test(specifier) &&
      !context.parentURL?.includes('/node_modules/')
    ) {
      return nextResolve(specifier + '.js', context);
    }
    if (base) {
      const found = candidates(base).find(existsSync);
      if (found) return { url: pathToFileURL(found).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
