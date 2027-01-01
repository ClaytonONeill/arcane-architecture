// @ts-check
import js from '@eslint/js';
import nextPlugin from '@next/eslint-plugin-next';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Boundary rules from docs/design.md Section 3.
 *
 * `no-restricted-imports` does not merge across config objects (a later object replaces the
 * rule's options), so each scope below builds its full list from these shared pieces.
 */

/** Each package exposes one public entry (src/index.ts). */
const noDeepImports = {
  regex: '^@arcane/[^/]+/.+',
  message: 'Import @arcane/* packages only through their public entry, e.g. "@arcane/schema".',
};

/** No package imports from apps/*. */
const noAppImports = [
  {
    regex: '(^|/)apps(/|$)',
    message: 'Packages must not import from apps/*. Dependencies point toward packages/schema.',
  },
  {
    regex: '^@arcane/web(/|$)',
    message: 'Packages must not import the web app.',
  },
];

/** The engine is pure: no UI frameworks, no lodash, no workspace packages except schema. */
const enginePurity = [
  {
    regex: '^(react|react-dom|next)(/|$)',
    message: 'packages/engine is pure TypeScript: no React or Next.js (ADR 007).',
  },
  {
    regex: '^@arcane/(ui|content-build)(/|$)',
    message: 'packages/engine may import only @arcane/schema among workspace packages.',
  },
  {
    regex: '^lodash([-.]|/|$)',
    message: 'packages/engine does not use lodash (.claude/rules/engine.md).',
  },
];

/** The engine does no I/O. Engine tests are exempt so they can read the repo. */
const engineNoIo = {
  regex: '^(node:)?(fs|fs/promises|path|http|https|net|child_process|os|process|worker_threads)$',
  message: 'packages/engine does no I/O (Section 6.5).',
};

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.next/**',
      '**/coverage/**',
      '**/storybook-static/**',
      '**/.turbo/**',
      '**/next-env.d.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { ...globals.node },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-restricted-imports': ['error', { patterns: [noDeepImports] }],
    },
  },

  // packages/*: no imports from apps.
  {
    files: ['packages/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [noDeepImports, ...noAppImports] }],
    },
  },

  // packages/engine: pure, deterministic (Sections 3 and 6.5).
  {
    files: ['packages/engine/**'],
    languageOptions: {
      globals: { ...globals['shared-node-browser'] },
    },
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [noDeepImports, ...noAppImports, ...enginePurity, engineNoIo] },
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'Use the seeded RNG from engine state (ADR 007).',
        },
        { object: 'Date', property: 'now', message: 'The engine takes time as input (ADR 007).' },
      ],
    },
  },
  {
    // Tests may use Node built-ins (for example, the boundary test reads the repo root).
    files: ['packages/engine/**/*.test.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [noDeepImports, ...noAppImports, ...enginePurity] },
      ],
    },
  },

  // React code: hooks rules.
  {
    files: ['packages/ui/**/*.{ts,tsx}', 'apps/web/**/*.{ts,tsx}'],
    ...reactHooks.configs.flat['recommended-latest'],
    languageOptions: { globals: { ...globals.browser } },
  },

  // Next.js app.
  {
    files: ['apps/web/**/*.{ts,tsx,js,mjs}'],
    plugins: { '@next/next': nextPlugin },
    rules: {
      ...nextPlugin.configs['core-web-vitals'].rules,
      // App Router only: this rule targets pages/ and warns when there is none.
      '@next/next/no-html-link-for-pages': 'off',
    },
  },
);
