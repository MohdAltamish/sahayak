// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*', 'node_modules/*'],
  },
  {
    rules: {
      // Screens load rows from SQLite on mount and then subscribe to changes.
      // That is syncing with an external store, so keep this as a warning.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
  {
    files: ['jest.setup.js', '**/*.test.ts', '**/*.test.tsx'],
    languageOptions: { globals: { jest: 'readonly' } },
    // Tests re-require modules after jest.resetModules().
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
]);
