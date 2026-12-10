// @ts-check
import eslint from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['eslint.config.mjs', 'src/generated/**', 'dist/**'],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  eslintPluginPrettierRecommended,
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
      sourceType: 'commonjs',
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-unsafe-argument': 'error',
      'no-console': 'error',
      'prettier/prettier': ['error', { endOfLine: 'auto' }],
    },
  },
  // Regla de dependencias entre capas (gobernanza 4.2): el dominio y los casos de uso no conocen
  // NestJS, Prisma, HTTP, JWT, CSV ni bcrypt; las dependencias apuntan hacia el dominio.
  {
    files: ['src/**/domain/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@nestjs/*', '@prisma/*', 'csv-parse*', 'bcrypt', 'express', 'class-*'],
              message: 'domain/ no importa librerías de infraestructura.',
            },
            {
              group: [
                '**/application/**',
                '**/infrastructure/**',
                '**/interfaces/**',
                '**/generated/**',
              ],
              message: 'domain/ no importa de otras capas.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/**/application/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@nestjs/*', '@prisma/*', 'csv-parse*', 'bcrypt', 'express', 'class-*'],
              message: 'application/ no importa librerías de infraestructura; usa un puerto.',
            },
            {
              group: ['**/infrastructure/**', '**/interfaces/**', '**/generated/**'],
              message: 'application/ solo depende de domain/ y de sus puertos.',
            },
          ],
        },
      ],
    },
  },
  // Valores centralizados (gobernanza 4.2): enums, constantes y mensajes son TypeScript puro que
  // cualquier capa puede importar; por eso no dependen de librerías ni de otras capas.
  {
    files: ['src/common/{enums,constants,messages}/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@nestjs/*', '@prisma/*', 'csv-parse*', 'bcrypt', 'express', 'class-*'],
              message: 'common/{enums,constants,messages} no importa librerías.',
            },
            {
              group: [
                '**/domain/**',
                '**/application/**',
                '**/infrastructure/**',
                '**/interfaces/**',
                '**/generated/**',
              ],
              message: 'common/{enums,constants,messages} solo se importan entre sí.',
            },
          ],
        },
      ],
    },
  },
);
