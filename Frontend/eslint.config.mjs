// @ts-check
import eslint from '@eslint/js';
import angular from 'angular-eslint';
import boundaries from 'eslint-plugin-boundaries';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

// Dependency direction: features -> shared -> core. Core imports nothing app-specific, shared never imports a
// feature, a feature never imports another feature. The shell (app.*) and main.ts may use everything.
const architecture = {
  plugins: { boundaries },
  settings: {
    'boundaries/legacy-templates': false,
    'boundaries/include': ['src/**/*.ts'],
    'boundaries/elements': [
      // Folder patterns from the project root. The first matching descriptor wins: most specific first.
      {
        type: 'feature',
        pattern: 'src/app/features/*',
        partialMatch: false,
        capture: ['featureName'],
      },
      { type: 'core', pattern: 'src/app/core', partialMatch: false },
      { type: 'shared', pattern: 'src/app/shared', partialMatch: false },
      { type: 'shell', pattern: 'src/app', partialMatch: false },
      { type: 'environment', pattern: 'src/environments', partialMatch: false },
      { type: 'main', pattern: 'src', partialMatch: false },
    ],
    'import/resolver': { typescript: { alwaysTryTypes: true, project: './tsconfig.app.json' } },
  },
  rules: {
    'boundaries/dependencies': [
      'error',
      {
        default: 'disallow',
        message:
          '{{ from.element.types.[0] }} may not import {{ to.element.types.[0] }} (features -> shared -> core)',
        policies: [
          {
            from: { element: { type: 'main' } },
            allow: { to: { element: { types: ['shell', 'environment'] } } },
          },
          {
            from: { element: { type: 'shell' } },
            allow: {
              to: { element: { types: ['shell', 'core', 'shared', 'feature', 'environment'] } },
            },
          },
          {
            from: { element: { type: 'core' } },
            allow: { to: { element: { types: ['core', 'environment'] } } },
          },
          {
            from: { element: { type: 'shared' } },
            allow: { to: { element: { types: ['shared', 'core', 'environment'] } } },
          },
          {
            from: { element: { type: 'feature' } },
            allow: { to: { element: { types: ['core', 'shared', 'environment'] } } },
          },
          {
            from: { element: { type: 'feature' } },
            allow: {
              to: {
                element: {
                  type: 'feature',
                  captured: { featureName: '{{ from.element.captured.featureName }}' },
                },
              },
            },
          },
        ],
      },
    ],
  },
};

export default defineConfig([
  {
    ignores: [
      'dist/**',
      'coverage/**',
      '.angular/**',
      'node_modules/**',
      'playwright-report/**',
      'test-results/**',
    ],
  },
  {
    files: ['src/**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      angular.configs.tsRecommended,
    ],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'pod', style: 'camelCase' },
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'pod', style: 'kebab-case' },
      ],
      '@angular-eslint/component-class-suffix': 'error',
      '@angular-eslint/directive-class-suffix': 'error',
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@ngrx/store',
              message: 'State lives in services with signals; do not add NgRx.',
            },
          ],
        },
      ],
    },
  },
  { files: ['src/**/*.ts'], ...architecture },
  {
    // The map's artwork builders are the prototype's SVG string functions, ported verbatim and proved equal to it by
    // golden tests: they interpolate coordinates throughout, and their 0 / '' fallbacks (size || 96) are deliberate. The
    // living-world rules (life.ts) keep the prototype's falsy fallbacks too (windKmh || 8 also replaces NaN). So does the
    // roleplay (its art, rig and choreography, ported call for call).
    files: [
      'src/app/features/map/art/**/*.ts',
      'src/app/features/map/scene/**/*.ts',
      'src/app/features/map/roleplay/**/*.ts',
      'src/app/core/domain/map/life.ts',
    ],
    rules: {
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/prefer-nullish-coalescing': 'off',
    },
  },
  {
    // Only services call the API: components, directives and pipes never touch HttpClient.
    files: ['src/**/*.component.ts', 'src/**/*.directive.ts', 'src/**/*.pipe.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@ngrx/store',
              message: 'State lives in services with signals; do not add NgRx.',
            },
            { name: '@angular/common/http', message: 'Only services call the API.' },
          ],
        },
      ],
    },
  },
  {
    files: ['src/**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {
      '@angular-eslint/template/prefer-control-flow': 'error',
      '@angular-eslint/template/use-track-by-function': 'off',
      // A button is a labelable element in HTML: the map's Talk labels its help switch (a button) by wrapping it.
      '@angular-eslint/template/label-has-associated-control': [
        'error',
        { controlComponents: ['button'] },
      ],
    },
  },
  {
    files: ['e2e/**/*.ts', '*.config.ts'],
    extends: [eslint.configs.recommended, tseslint.configs.recommended],
  },
]);
