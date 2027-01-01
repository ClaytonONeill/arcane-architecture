import { describe, expect, it } from 'vitest';
import { site, workspacePackages } from './site';

describe('site', () => {
  it('names the app', () => {
    expect(site.name).toBe('Arcane Architecture');
  });

  it('resolves every workspace package through its public entry', () => {
    expect(workspacePackages).toEqual(['@arcane/schema', '@arcane/engine', '@arcane/ui']);
  });
});
