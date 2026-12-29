import ts from 'typescript-eslint'
export default [
  ...ts.configs.recommended,
  {
    rules: {
      'max-lines': ['error', { max: 400, skipBlankLines: true, skipComments: true }],
      'no-empty': 'error',
      'no-debugger': 'error',
      '@typescript-eslint/no-explicit-any': 'error'
    }
  },
  {
    files: ['web/src/{sim,domain,content}/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        'Date',
        'document',
        'window',
        'Audio',
        'AudioContext',
        'OffscreenCanvas',
        'HTMLCanvasElement',
        'navigator',
        'performance',
        'localStorage',
        'indexedDB',
        'setInterval',
        'setTimeout'
      ],
      'no-restricted-properties': ['error', { object: 'Math', property: 'random' }]
    }
  }
]
