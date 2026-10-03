import { chromium } from 'playwright';
import fs from 'node:fs/promises';

const origin = process.env.CAPTURE_ORIGIN ?? 'http://localhost:5173';
const password = process.env.CAPTURE_PASSWORD;
const output = process.env.CAPTURE_OUTPUT ?? '../ui-captures';

if (!password) throw new Error('CAPTURE_PASSWORD is required');
await fs.mkdir(output, { recursive: true });

function attachDiagnostics(page, label) {
  page.on('console', (message) => console.log(`[${label}:console:${message.type()}] ${message.text()}`));
  page.on('pageerror', (error) => console.log(`[${label}:pageerror] ${error.message}`));
  page.on('requestfailed', (request) => console.log(`[${label}:requestfailed] ${request.method()} ${request.url()} :: ${request.failure()?.errorText}`));
}

async function signIn(page, email) {
  await page.goto(`${origin}/auth`, { waitUntil: 'domcontentloaded' });
  await page.getByLabel('邮箱').fill(email);
  await page.getByLabel('密码').fill(password);

  const loginResponsePromise = page.waitForResponse(
    (response) => response.url().includes('/api/v1/auth/login') && response.request().method() === 'POST',
    { timeout: 15000 },
  );
  await page.getByRole('button', { name: '登录', exact: true }).click();
  const loginResponse = await loginResponsePromise;
  console.log(`[auth] ${email} login -> ${loginResponse.status()}`);
  if (!loginResponse.ok()) {
    console.log(`[auth] login body -> ${await loginResponse.text()}`);
  }

  try {
    await page.waitForURL('**/chat', { timeout: 15000 });
  } catch (error) {
    console.log(`[auth] navigation stalled at ${page.url()}`);
    console.log(`[auth] visible text -> ${(await page.locator('body').innerText()).slice(0, 1800)}`);
    await page.screenshot({ path: `${output}/00_auth_failure.png`, fullPage: false });
    throw error;
  }
}

async function capture(page, filename, settleMs = 900) {
  await page.waitForTimeout(settleMs);
  await page.screenshot({ path: `${output}/${filename}.png`, fullPage: false });
}

const browser = await chromium.launch({ headless: true });
try {
  const studentContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const studentPage = await studentContext.newPage();
  attachDiagnostics(studentPage, 'student');
  await signIn(studentPage, 'student.capture@example.com');

  const newChat = studentPage.getByRole('button', { name: '新建聊天' });
  await newChat.waitFor({ state: 'visible', timeout: 15000 });
  await newChat.click();
  await studentPage.getByText('今天，你感觉怎么样？', { exact: true }).waitFor({ state: 'visible', timeout: 15000 });
  await capture(studentPage, '01_chat_welcome', 2200);

  await studentPage.getByText('最近有点压力', { exact: true }).click();
  await studentPage.getByText('最近课程和项目堆在一起，我有点焦虑，晚上也总想着没做完的事。', { exact: true }).waitFor({ state: 'visible', timeout: 15000 });
  await capture(studentPage, '02_chat_active');

  await studentPage.goto(`${origin}/assessment`, { waitUntil: 'domcontentloaded' });
  await studentPage.getByText('心理自测量表', { exact: true }).waitFor({ state: 'visible', timeout: 15000 });
  await capture(studentPage, '03_assessment_list');

  // The capture database is recreated for every run; the primary student's first
  // result is therefore deterministic and represents the real product result state.
  await studentPage.goto(`${origin}/assessment/result/1`, { waitUntil: 'domcontentloaded' });
  await studentPage.getByText('测评结果', { exact: true }).waitFor({ state: 'visible', timeout: 15000 });
  await capture(studentPage, '04_assessment_result');

  await studentPage.goto(`${origin}/mood`, { waitUntil: 'domcontentloaded' });
  await studentPage.getByText('此刻的心情更像哪一种？', { exact: true }).waitFor({ state: 'visible', timeout: 15000 });
  await capture(studentPage, '05_mood_checkin');
  await studentContext.close();

  const teacherContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const teacherPage = await teacherContext.newPage();
  attachDiagnostics(teacherPage, 'teacher');
  await signIn(teacherPage, 'teacher.capture@example.com');
  await teacherPage.goto(`${origin}/teacher`, { waitUntil: 'domcontentloaded' });
  await teacherPage.getByText('教师看板', { exact: true }).waitFor({ state: 'visible', timeout: 15000 });
  await capture(teacherPage, '06_teacher_aggregate');

  await teacherPage.getByRole('button', { name: '查看脱敏明细' }).click();
  await teacherPage.getByText('当前级别：脱敏明细', { exact: true }).waitFor({ state: 'visible', timeout: 15000 });
  await capture(teacherPage, '07_teacher_masked');
  await teacherContext.close();
} finally {
  await browser.close();
}
