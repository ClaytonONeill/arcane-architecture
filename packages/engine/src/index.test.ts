import { describe, expect, it } from 'vitest';
import { PACKAGE_NAME } from './index.js';

describe('@arcane/engine public entry', () => {
  it('exports its package name', () => {
    expect(PACKAGE_NAME).toBe('@arcane/engine');
  });
});
