import { PACKAGE_NAME as ENGINE } from '@arcane/engine';
import { PACKAGE_NAME as SCHEMA } from '@arcane/schema';
import { PACKAGE_NAME as UI } from '@arcane/ui';

export const site = {
  name: 'Arcane Architecture',
  description: 'A card game that teaches software engineering.',
} as const;

/** Workspace packages the app is wired to. Proves the dependency graph builds end to end. */
export const workspacePackages = [SCHEMA, ENGINE, UI] as const;
