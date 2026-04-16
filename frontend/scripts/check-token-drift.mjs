import { execSync } from 'node:child_process';

const GENERATED_FILES = ['src/generated/tokens.css', 'src/generated/tokens.ts'];

const run = (command) => {
  execSync(command, {
    stdio: 'inherit',
    cwd: process.cwd(),
  });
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

  console.log('Token drift check passed.');
} catch (error) {
  console.error('Token drift check failed. Generated files are out of sync.');
  process.exit(1);
}
