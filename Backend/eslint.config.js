// @ts-check
import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

const repositoryOnly = {
  group: ['**/repositories/*'],
  message: 'Only services use repositories (route -> controller -> service -> repository).',
};
const noExpress = {
  name: 'express',
  message: 'Services and repositories know nothing about req/res.',
};
const noPg = { name: 'pg', message: 'Only db.ts and repositories talk to PostgreSQL.' };

export default defineConfig([
  { ignores: ['dist/**', 'coverage/**', 'node_modules/**'] },
  {
    files: ['**/*.ts', '**/*.js'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      'no-console': 'error',
      'no-restricted-properties': [
        'error',
        {
          object: 'process',
          property: 'env',
          message: 'Read configuration through src/config.ts.',
        },
      ],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  { files: ['eslint.config.js'], extends: [tseslint.configs.disableTypeChecked] },
  { files: ['src/config.ts', 'vitest.config.ts'], rules: { 'no-restricted-properties': 'off' } },
  { files: ['src/utils/logger.ts'], rules: { 'no-console': 'off' } },
  {
    files: ['src/routes/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [noPg],
          patterns: [
            repositoryOnly,
            {
              group: ['**/services/*', '**/db.ts'],
              message: 'Routes only wire middleware and controllers.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/controllers/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [noPg],
          patterns: [
            repositoryOnly,
            { group: ['**/db.ts'], message: 'Controllers call services only.' },
          ],
        },
      ],
    },
  },
  {
    files: ['src/services/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { paths: [noExpress, noPg] }] },
  },
  {
    files: ['src/repositories/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { paths: [noExpress] }] },
  },
  {
    files: [
      'src/middleware/**/*.ts',
      'src/validators/**/*.ts',
      'src/utils/**/*.ts',
      'src/types/**/*.ts',
    ],
    rules: { 'no-restricted-imports': ['error', { paths: [noPg], patterns: [repositoryOnly] }] },
  },
  {
    files: ['tests/**/*.ts'],
    rules: {
      // supertest response bodies are untyped JSON; assertions check their shape.
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },
]);
