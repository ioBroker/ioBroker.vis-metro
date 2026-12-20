import config, { reactConfig } from '@iobroker/eslint-config';
import globals from 'globals';

export default [
    ...config,
    ...reactConfig,
    {
        languageOptions: {
            parserOptions: {
                projectService: {
                    allowDefaultProject: ['*.mjs', 'test/*.js'],
                },
                tsconfigRootDir: import.meta.dirname,
            },
        },
    },
    {
        // the mocha tests are CommonJS
        files: ['test/**/*.js'],
        languageOptions: {
            globals: globals.mocha,
        },
        rules: {
            '@typescript-eslint/no-require-imports': 'off',
        },
    },
    {
        // `widgets/` holds the hand-maintained vis-1 widget set plus the generated vis-2 bundle
        ignores: [
            'widgets/**/*',
            'src-widgets/build/**/*',
            'src-widgets/node_modules/**/*',
            'src-widgets/.__mf__temp/**/*',
            'src-widgets/vite.config.*',
            'src-widgets/tools/**/*',
            'src-widgets/public/**/*',
            'src-widgets/preview/**/*',
            'src-widgets/src/styles/**/*',
        ],
    },
    {
        rules: {
            'jsdoc/require-jsdoc': 'off',
            'jsdoc/require-param': 'off',
            'prettier/prettier': [
                'error',
                {
                    endOfLine: 'auto',
                },
            ],
        },
    },
];
