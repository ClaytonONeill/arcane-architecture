/// <reference types="node" />
// Node types are referenced here only: engine source must not see Node globals.
/**
 * Proves the engine boundary rules in the root eslint.config.mjs (docs/design.md Sections 3 and 6.5).
 * Each sample is linted as if it were a file inside packages/engine/src.
 */
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const repoRoot = fileURLToPath(new URL('../../../', import.meta.url));
const eslint = new ESLint({ cwd: repoRoot });

async function ruleIdsFor(code: string, file = 'packages/engine/src/sample.ts'): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: `${repoRoot}${file}` });
  return (result?.messages ?? []).map((m) => m.ruleId ?? `fatal: ${m.message}`);
}

describe('engine import boundaries', () => {
  it.each([
    ["import 'react';", 'react'],
    ["import 'react-dom/client';", 'react-dom subpath'],
    ["import 'next';", 'next'],
    ["import 'next/server';", 'next subpath'],
    ["import '../../../apps/web/src/x';", 'a relative apps/* path'],
    ["import 'apps/web/src/x';", 'a bare apps/* path'],
    ["import '@arcane/web';", 'the web app package'],
    ["import '@arcane/ui';", 'the ui package'],
    ["import '@arcane/content-build';", 'the content-build package'],
    ["import '@arcane/schema/src/index';", 'a deep import into schema'],
    ["import 'node:fs';", 'Node I/O'],
    ["import 'lodash';", 'lodash'],
    ["import 'lodash-es';", 'lodash-es'],
    ["import 'lodash.merge';", 'a lodash per-method package'],
  ])('rejects %s (%s)', async (code) => {
    expect(await ruleIdsFor(code)).toContain('no-restricted-imports');
  });

  it.each([
    ['export const r = Math.random();', 'Math.random'],
    ['export const t = Date.now();', 'Date.now'],
  ])('rejects %s (%s)', async (code) => {
    expect(await ruleIdsFor(code)).toContain('no-restricted-properties');
  });

  it('allows the schema public entry', async () => {
    expect(await ruleIdsFor("export { PACKAGE_NAME } from '@arcane/schema';")).toEqual([]);
  });

  it('does not apply engine-only rules to other packages', async () => {
    const ids = await ruleIdsFor("import 'react';", 'packages/ui/src/sample.ts');
    expect(ids).not.toContain('no-restricted-imports');
  });

  it('still blocks apps/* imports from other packages', async () => {
    const ids = await ruleIdsFor("import '@arcane/web';", 'packages/ui/src/sample.ts');
    expect(ids).toContain('no-restricted-imports');
  });
});
