export default [
  {
    files: ['**/*.js'],

    ignores: [
      'node_modules/**',
      'runs/**',
      '.unmute/**',
      'coverage/**'
    ],

    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',

      globals: {
        process: 'readonly',
        console: 'readonly',
        Buffer: 'readonly',
        URL: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly'
      }
    },

    rules: {
      'no-undef': 'error',

      'no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_'
        }
      ],

      'no-unreachable': 'error',
      'no-constant-condition': 'warn'
    }
  }
];
