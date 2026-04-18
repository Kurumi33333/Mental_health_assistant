import { execSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const GENERATED_FILES = ['src/generated/tokens.css', 'src/generated/tokens.ts'];
const SOURCE_ROOT = 'src';
const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.css']);
const IGNORED_DIRECTORIES = new Set(['generated']);

const STYLE_GUARDRAIL_RULES = [
  {
    id: 'duration-magic',
    pattern: /\bduration-(200|300|500)\b/,
    message: '禁止使用 duration-200/300/500，请改用 motion-duration-*',
  },
  {
    id: 'shadow-tailwind-default',
    pattern: /(?<!drop-)\bshadow-(sm|md|lg|xl)\b/,
    message: '禁止使用默认 shadow-*，请改用 token 阴影变量',
  },
  {
    id: 'rounded-tailwind-default',
    pattern: /\brounded-(sm|md|lg|xl|2xl)\b/,
    message: '禁止使用默认 rounded-*，请改用 var(--radius-*)',
  },
  {
    id: 'ease-literal',
    pattern: /ease:\s*['"]easeOut['"]/,
    message: "禁止使用 easeOut 字面量，请改用中心配置 easing",
  },
  {
    id: 'shadow-literal',
    pattern: /shadow-\[[^\]]*(hsl\(|color-mix\()/,
    message: '禁止使用阴影字面量，请改用 token 阴影变量',
  },
];

const run = (command) => {
  execSync(command, {
    stdio: 'inherit',
    cwd: process.cwd(),
  });
};

const collectSourceFiles = (directoryPath) => {
  const entries = readdirSync(directoryPath);
  const files = [];

  for (const entry of entries) {
    const absolutePath = join(directoryPath, entry);
    const stats = statSync(absolutePath);
    if (stats.isDirectory()) {
      if (IGNORED_DIRECTORIES.has(entry)) continue;
      files.push(...collectSourceFiles(absolutePath));
      continue;
    }

    if (!stats.isFile()) continue;
    if (!SOURCE_EXTENSIONS.has(extname(entry))) continue;
    files.push(absolutePath);
  }

  return files;
};

const runStyleGuardrails = () => {
  const sourceFiles = collectSourceFiles(SOURCE_ROOT);
  const violations = [];

  for (const filePath of sourceFiles) {
    const relativeFilePath = relative(process.cwd(), filePath);
    const lines = readFileSync(filePath, 'utf8').split(/\r?\n/);

    lines.forEach((line, index) => {
      STYLE_GUARDRAIL_RULES.forEach((rule) => {
        if (!rule.pattern.test(line)) return;
        violations.push({
          file: relativeFilePath,
          line: index + 1,
          rule: rule.id,
          message: rule.message,
          content: line.trim(),
        });
      });
    });
  }

  if (violations.length > 0) {
    console.error('Style guardrail violations detected:');
    violations.forEach((violation) => {
      console.error(`${violation.file}:${violation.line} [${violation.rule}] ${violation.message}`);
      console.error(`  ${violation.content}`);
    });
    process.exit(1);
  }
};

try {
  run('npm run token:build');
  const status = execSync(`git status --porcelain -- ${GENERATED_FILES.join(' ')}`, {
    encoding: 'utf8',
    cwd: process.cwd(),
  }).trim();

  if (status.length > 0) {
    console.error('Generated token files changed. Please commit regenerated artifacts.');
    console.error(status);
    process.exit(1);
  }

  runStyleGuardrails();
  console.log('Token drift check passed.');
} catch (error) {
  console.error('Token drift check failed.');
  process.exit(1);
}
