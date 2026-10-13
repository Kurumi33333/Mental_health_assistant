import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      // 沿用仓库既有约定：以 `_` 前缀显式标记「有意不使用」的变量/参数
      // （典型场景：对象解构 rest 语法剔除某个字段时的占位变量）。
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
        },
      ],
      'react-refresh/only-export-components': [
        'error',
        {
          allowConstantExport: true,
          allowExportNames: ['useAuth', 'useTheme'],
        },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/components/ui/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXOpeningElement[name.name='button']",
          message: '业务层禁止直接使用原生 <button>，请统一使用 @/components/ui/button 的 Button 组件。',
        },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/generated/**/*.{ts,tsx}', 'src/lib/motion-config.ts', 'src/lib/chat-ux-config.ts'],
    rules: {
      // 动效域强约束：禁止 className 中出现固定时长魔法值，必须走 motion token / design-system
      'no-restricted-syntax': [
        'error',
        {
          selector: "Literal[value=/\\bduration-(150|200|250|300|400)\\b/]",
          message: '禁止使用 duration-150/200/250/300/400 等动效魔法值，请改用 motion-duration-* 工具类或 design-system 常量。',
        },
        {
          selector: "TemplateElement[value.raw=/\\bduration-(150|200|250|300|400)\\b/]",
          message: '禁止使用 duration-150/200/250/300/400 等动效魔法值，请改用 motion-duration-* 工具类或 design-system 常量。',
        },
        {
          selector: "Property[key.name='transitionDuration'] > Literal",
          message: '禁止直接写 transitionDuration 字面量，请使用 TRANSITIONS.* 或 token 变量。',
        },
        {
          selector: "Property[key.name='transitionDuration'] > TemplateLiteral",
          message: '禁止直接写 transitionDuration 模板字面量，请使用 TRANSITIONS.* 或 token 变量。',
        },
        {
          selector: "Property[key.name='animationDuration'] > Literal",
          message: '禁止直接写 animationDuration 字面量，请使用 MOTION.duration.* 或 token 变量。',
        },
        {
          selector: "Property[key.name='animationDuration'] > TemplateLiteral",
          message: '禁止直接写 animationDuration 模板字面量，请使用 MOTION.duration.* 或 token 变量。',
        },
        {
          selector: "Property[key.name='transition'] > ObjectExpression > Property[key.name='duration'] > Literal",
          message: 'Framer Motion transition.duration 禁止字面量，请复用 FRAMER_MOTION / CHAT_UX 配置。',
        },
        {
          selector: "Property[key.name='transition'] > ObjectExpression > Property[key.name='ease'] > ArrayExpression",
          message: 'Framer Motion transition.ease 禁止数组字面量，请复用 FRAMER_MOTION.easing 或统一配置常量。',
        },
      ],

      // 关闭通用魔法数字告警，避免与业务常量冲突；动效域由 no-restricted-syntax 强约束
      'no-magic-numbers': 'off',
    },
  },
])
