const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { mkdirSync, writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
// Reuse the existing QA tooling without adding a mobile runtime dependency.
const { chromium } = require(process.env.ELA_PLAYWRIGHT_MODULE || resolve('.artifacts/quiz-tools/node_modules/playwright-core'));
const artifactRoot = process.env.ELA_UI_ARTIFACT_ROOT || '.artifacts/ui-redesign';
const output = artifactRoot + '/after';
mkdirSync(output, { recursive: true });
const results = { checks: [], errors: [], responses: [], viewports: [] };
const api = process.env.ELA_UI_API_URL || 'http://127.0.0.1:8080/api/v1';
const web = process.env.ELA_UI_WEB_URL || 'http://localhost:8081';
if (![api, web].every(value => ['localhost', '127.0.0.1', '[::1]'].includes(new URL(value).hostname))) {
  throw new Error('Run UI fixture creation only against local development servers.');
}
const widths = process.env.ELA_UI_PREMIUM === '1' ? [320, 360, 390, 430] : [320, 390, 430];
const polish = process.env.ELA_UI_POLISH === '1';
const email = `ui-redesign-${randomUUID()}@example.test`;
let password = `Ela7-${randomUUID()}`;
let token;
function save() { writeFileSync(artifactRoot + '/ui-results.json', JSON.stringify(results, null, 2)); }
async function apiGet(path) {
  const r = await fetch(api + path, { headers: { Authorization: `Bearer ${token}` } });
  assert.equal(r.status, 200, path); return r.json();
}
async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-gpu'] });
  let page;
  try {
    page = await browser.newPage({ viewport: { width: 390, height: 844 },
      reducedMotion: process.env.ELA_UI_REDUCED_MOTION === '0' ? 'no-preference' : 'reduce' });
    page.setDefaultTimeout(120000);
    page.on('pageerror', e => { results.errors.push(e.message); save(); });
    page.on('response', r => { if (r.url().includes('/api/v1/')) results.responses.push({ path: new URL(r.url()).pathname, status: r.status() }); });
    const screen = id => page.getByTestId(id).last();
    async function checkpoint(name, action) {
      await action(); results.checks.push({ name, status: 'PASS' }); save(); console.log('PASS', name);
    }
    async function capture(name, id, allWidths = false) {
      for (const width of allWidths ? widths : [390]) {
        await page.setViewportSize({ width, height: width === 320 ? 568 : width === 360 ? 800 : width === 430 ? 932 : 844 });
        await screen(id).waitFor({ state: 'visible' });
        await screen(id).evaluate(root => {
          for (const element of root.querySelectorAll('*')) {
            if (element.scrollHeight > element.clientHeight && /(auto|scroll)/.test(getComputedStyle(element).overflowY)) element.scrollTop = 0;
          }
        });
        await page.waitForTimeout(700);
        const bounds = await screen(id).boundingBox();
        assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1, `${name} exceeds width ${width}`);
        await page.screenshot({ path: `${output}/${name}-${width}.png`, fullPage: false });
        if (polish && name === 'welcome') {
          const button = await screen(id).getByTestId('welcome-start').boundingBox();
          results.welcomeBounds ??= [];
          results.welcomeBounds.push({ width, button, height: page.viewportSize().height });
          if (process.env.ELA_UI_BEFORE !== '1') {
            assert.ok(button.x >= 19 && button.x + button.width <= width - 19, 'Welcome horizontal padding');
            assert.ok(button.y + button.height <= page.viewportSize().height - 15, 'Welcome CTA bottom breathing room');
          }
        }
        results.viewports.push({ screen: name, width, screenshot: `${name}-${width}.png` }); save();
      }
      await page.setViewportSize({ width: 390, height: 844 });
    }
    await checkpoint('Login and registration UI', async () => {
      await page.goto(web + '/login', { timeout: 180000, waitUntil: 'domcontentloaded' });
      await screen('screen-login').waitFor();
      await capture('login', 'screen-login', true);
      await page.getByRole('link', { name: 'Đăng ký', exact: true }).click();
      await screen('screen-register').waitFor();
      await capture('register', 'screen-register');
      await screen('screen-register').getByLabel('Tên hiển thị', { exact: true }).fill('ELA UI QA');
      await screen('screen-register').getByLabel('Email', { exact: true }).fill(email);
      await screen('screen-register').getByLabel('Mật khẩu', { exact: true }).fill(password);
      await screen('screen-register').getByLabel('Xác nhận mật khẩu', { exact: true }).fill(password);
      await screen('screen-register').getByRole('button', { name: /^Trình độ tiếng Anh,/ }).click();
      await screen('screen-register').getByRole('button', { name: /^A1 —/ }).click();
      const response = page.waitForResponse(r => new URL(r.url()).pathname === '/api/v1/auth/register' && r.request().method() === 'POST');
      await screen('screen-register').getByTestId('register-submit').click();
      const registered = await response; assert.equal(registered.status(), 201);
      token = (await registered.json()).accessToken;
      await screen('screen-home').waitFor();
    });
    await checkpoint('Home uses real zero metrics, responsive at three widths', async () => {
      await page.waitForFunction(() => document.querySelector('[data-testid="home-metric-learned-value"]')?.textContent === '0');
      await screen('screen-home').getByRole('button', { name: 'Khám phá từ vựng', exact: true }).waitFor();
      assert.equal(await screen('screen-home').getByRole('button', { name: 'Ôn tập SRS', exact: true }).count(), 0);
      await capture('home', 'screen-home', true);
      if (polish) {
        const ai = screen('screen-home').getByRole('button', { name: 'Hội thoại cùng AI', exact: true });
        await ai.scrollIntoViewIfNeeded();
        const aiBounds = await ai.boundingBox();
        const nav = await screen('screen-home').getByRole('tablist').boundingBox();
        assert.ok(aiBounds.y + aiBounds.height <= nav.y + 1, 'Home AI entry remains above navigation after scrolling');
        await page.screenshot({ path: `${output}/home-bottom-390.png` });
        await screen('screen-home').getByTestId('home-metric-due-value').click();
        await screen('screen-review').getByRole('heading', { name: 'Chưa có từ để ôn', exact: true }).waitFor();
        await screen('screen-review').getByRole('button', { name: 'Khám phá từ vựng', exact: true }).waitFor();
        await capture('review-empty', 'screen-review', true);
        await screen('screen-review').getByRole('button', { name: 'Quay lại', exact: true }).click();
      }
    });
    const decks = await apiGet('/decks'); const deck = decks[0];
    const words = await apiGet(`/decks/${deck.id}/words`);
    await checkpoint('Vocabulary search, empty state and flashcard navigation', async () => {
      await screen('screen-home').getByTestId('tab-vocabulary').click();
      await screen('screen-vocabulary').waitFor();
      await screen('screen-vocabulary').getByText(deck.title, { exact: true }).waitFor();
      await capture('vocabulary', 'screen-vocabulary', true);
      if (polish) {
        await screen('screen-vocabulary').getByRole('tab', { name: 'Chủ đề', exact: true }).click();
        await screen('screen-vocabulary').getByRole('button', { name: /^Chủ đề / }).nth(1).click();
        await capture('vocabulary-topics', 'screen-vocabulary', true);
        await screen('screen-vocabulary').getByRole('button', { name: 'Chủ đề Tất cả chủ đề', exact: true }).click();
        await screen('screen-vocabulary').getByRole('tab', { name: 'Tất cả', exact: true }).click();
      }
      const input = screen('screen-vocabulary').getByLabel('Tìm theo tên bộ từ hoặc chủ đề');
      await input.fill('zzzz-ui-no-result');
      await screen('screen-vocabulary').getByText('Không tìm thấy bộ từ', { exact: true }).waitFor();
      await capture('vocabulary-empty', 'screen-vocabulary');
      await input.fill('');
      await screen('screen-vocabulary').getByText(deck.title, { exact: true }).click();
      await screen('screen-flashcard').getByTestId('flashcard-headword').waitFor();
      await capture('flashcard-front', 'screen-flashcard', true);
      await screen('screen-flashcard').getByTestId('flashcard-flip').click();
      await screen('screen-flashcard').getByTestId('flashcard-meaning').waitFor();
      await capture('flashcard-back', 'screen-flashcard', process.env.ELA_UI_REFERENCE === '1');
      await screen('screen-flashcard').getByRole('button', { name: 'Lưu từ', exact: true }).click();
      await screen('screen-flashcard').getByRole('button', { name: 'Bỏ lưu từ', exact: true }).waitFor();
    });
    if (process.env.ELA_UI_SLICE_ONLY === '1') { results.status = 'PASS'; save(); return; }
    await checkpoint('Learn a real deck and complete a five-question Quiz', async () => {
      for (let i = 0; i < words.length; i++) {
        if (i) {
          await screen('screen-flashcard').getByTestId('flashcard-headword').waitFor();
          await screen('screen-flashcard').getByTestId('flashcard-flip').click();
          await screen('screen-flashcard').getByTestId('flashcard-meaning').waitFor();
        }
        const response = page.waitForResponse(r => r.url().includes('/study-progress') && r.request().method() === 'POST');
        await screen('screen-flashcard').getByRole('button', { name: 'Good', exact: true }).click();
        assert.equal((await response).status(), 200);
      }
      await page.getByTestId('flashcards-completed').waitFor();
      await screen('screen-flashcard').getByTestId('flashcard-start-quiz').click();
      await screen('screen-quiz').getByTestId('quiz-start').click();
      let correct = 0;
      for (let i = 0; i < 5; i++) {
        const graded = page.waitForResponse(r => r.url().includes('/answers') && r.request().method() === 'POST');
        await screen('screen-quiz').getByRole('radio').first().click();
        const response = await graded; assert.equal(response.status(), 200);
        correct += Number((await response.json()).correct);
        await screen('screen-quiz').getByTestId('quiz-answer-feedback').waitFor();
        if (!i) await capture('quiz-feedback', 'screen-quiz', true);
        await screen('screen-quiz').getByTestId('quiz-advance').click();
      }
      await screen('screen-quiz').getByTestId('quiz-result').waitFor();
      assert.ok((await screen('screen-quiz').getByTestId('quiz-result').innerText()).includes(`${correct}/5`));
      await capture('quiz-result', 'screen-quiz');
      await screen('screen-quiz').getByRole('button', { name: 'Quay lại', exact: true }).click();
      await screen('screen-flashcard').waitFor();
      await screen('screen-flashcard').getByRole('button', { name: 'Quay lại', exact: true }).click();
      await screen('screen-vocabulary').waitFor();
    });
    await checkpoint('Saved vocabulary, folders, and saved flashcards', async () => {
      await screen('screen-vocabulary').getByRole('button', { name: 'Bộ từ vựng của tôi', exact: true }).click();
      await screen('screen-my-vocabulary').getByText(deck.title, { exact: true }).waitFor();
      await capture('saved', 'screen-my-vocabulary', true);
      await screen('screen-my-vocabulary').getByText(deck.title, { exact: true }).click();
      await screen('screen-my-vocabulary-folder').waitFor();
      await capture('saved-folder', 'screen-my-vocabulary-folder');
      await screen('screen-my-vocabulary-folder').getByRole('button', { name: 'Ôn tập bộ từ', exact: true }).click();
      await screen('screen-saved-flashcards').getByTestId('flashcard-headword').waitFor();
      await capture('saved-flashcards', 'screen-saved-flashcards');
      await screen('screen-saved-flashcards').getByRole('button', { name: 'Quay lại', exact: true }).click();
      await screen('screen-my-vocabulary-folder').getByRole('button', { name: 'Quay lại Bộ từ vựng của tôi', exact: true }).click();
      await screen('screen-my-vocabulary').getByRole('button', { name: 'Quay lại Từ vựng', exact: true }).click();
    });
    await checkpoint('IPA chart, lesson, audio controls, and recorder controls', async () => {
      await screen('screen-vocabulary').getByTestId('tab-ipa').click();
      await screen('screen-ipa').getByRole('button', { name: /^Âm / }).first().waitFor();
      await capture('ipa', 'screen-ipa', true);
      if (polish) {
        const phonemes = screen('screen-ipa').getByRole('button', { name: /^Âm / });
        assert.equal(await phonemes.count(), 20);
        await screen('screen-ipa').getByRole('tab', { name: 'Phụ âm', exact: true }).click();
        assert.equal(await phonemes.count(), 24);
        for (const button of await phonemes.all()) {
          const symbol = (await button.getAttribute('aria-label')).slice(3);
          assert.ok(!symbol.includes('\uFFFD'));
          await button.getByText(symbol, { exact: true }).waitFor({ state: 'attached' });
        }
        await capture('ipa-consonants', 'screen-ipa', true);
        await phonemes.last().scrollIntoViewIfNeeded();
        await page.screenshot({ path: `${output}/ipa-consonants-bottom-390.png` });
        await screen('screen-ipa').getByRole('tab', { name: 'Nguyên âm', exact: true }).click();
        await phonemes.last().scrollIntoViewIfNeeded();
        await page.screenshot({ path: `${output}/ipa-vowels-bottom-390.png` });
      }
      await screen('screen-ipa').getByRole('button', { name: /^Âm / }).first().click();
      await screen('screen-ipa-detail').getByText('Cách phát âm', { exact: true }).waitFor();
      await capture('ipa-detail', 'screen-ipa-detail', true);
      assert.ok(await screen('screen-ipa-detail').getByRole('button', { name: /^Nghe phát âm/ }).count());
      await screen('screen-ipa-detail').getByRole('button', { name: 'Luyện phát âm', exact: true }).click();
      await screen('screen-ipa-practice').getByRole('button', { name: 'Bắt đầu ghi âm', exact: true }).waitFor();
      await capture('ipa-practice', 'screen-ipa-practice');
      await screen('screen-ipa-practice').getByRole('button', { name: 'Quay lại', exact: true }).click();
      await screen('screen-ipa-detail').getByRole('button', { name: 'Quay lại', exact: true }).click();
      await screen('screen-ipa').waitFor();
    });
    await checkpoint('AI modes, unavailable provider and roleplay scenarios', async () => {
      await screen('screen-ipa').getByTestId('tab-ai').click();
      await screen('screen-ai-modes').waitFor();
      await capture('ai', 'screen-ai-modes', true);
      await screen('screen-ai-modes').getByRole('button', { name: /^Roleplay/ }).click();
      await screen('screen-ai-scenarios').waitFor();
      await capture('ai-scenarios', 'screen-ai-scenarios');
      await screen('screen-ai-scenarios').getByRole('button', { name: 'Quay lại', exact: true }).click();
      await screen('screen-ai-modes').getByTestId('tab-profile').click();
    });
    await checkpoint('Profile edit and change-password controls', async () => {
      await screen('screen-profile').getByTestId('profile-save').waitFor();
      await screen('screen-profile').getByLabel('Tên hiển thị', { exact: true }).fill('ELA UI QA cập nhật');
      await screen('screen-profile').getByTestId('profile-save').click();
      await page.getByTestId('profile-save-success').waitFor();
      await page.getByTestId('profile-save-success').getByRole('button', { name: 'Đã hiểu', exact: true }).click();
      assert.equal(await screen('screen-profile').getByLabel('Tên hiển thị', { exact: true }).inputValue(), 'ELA UI QA cập nhật');
      await capture('profile', 'screen-profile', true);
      await screen('screen-profile').getByRole('button', { name: 'Đổi mật khẩu', exact: true }).click();
      await screen('screen-change-password').waitFor();
      await capture('change-password', 'screen-change-password', true);
      const oldPassword = screen('screen-change-password').getByLabel('Mật khẩu cũ', { exact: true });
      await oldPassword.fill(password);
      await screen('screen-change-password').getByRole('button', { name: 'Hiện mật khẩu cũ', exact: true }).click();
      assert.equal(await oldPassword.evaluate(input => input.type), 'text');
      await screen('screen-change-password').getByRole('button', { name: 'Ẩn mật khẩu cũ', exact: true }).click();
      const nextPassword = `Ela8-${randomUUID()}`;
      await screen('screen-change-password').getByLabel('Mật khẩu mới', { exact: true }).fill(nextPassword);
      await screen('screen-change-password').getByLabel('Xác nhận mật khẩu', { exact: true }).fill(nextPassword);
      await screen('screen-change-password').getByTestId('change-password-submit').click();
      await page.getByTestId('change-password-success').waitFor();
      password = nextPassword;
      await page.getByTestId('change-password-success').getByRole('button', { name: 'Đã hiểu', exact: true }).click();
      await screen('screen-profile').getByTestId('profile-logout').click();
      await screen('screen-welcome').waitFor();
      await capture('welcome', 'screen-welcome', true);
      await screen('screen-welcome').getByTestId('welcome-start').click();
      await screen('screen-login').getByRole('link', { name: 'Quên mật khẩu?', exact: true }).click();
      await screen('password-recovery-email').waitFor();
      await capture('forgot-password', 'password-recovery-email', true);
      await screen('password-recovery-email').getByRole('link', { name: 'Quay lại đăng nhập', exact: true }).click();
    });
    await checkpoint('Login validation and changed password accepted by backend', async () => {
      await screen('screen-login').getByTestId('login-submit').click();
      await screen('screen-login').getByText('Vui lòng nhập email hợp lệ.', { exact: true }).waitFor();
      await screen('screen-login').getByLabel('Email', { exact: true }).fill(email);
      await screen('screen-login').getByLabel('Mật khẩu', { exact: true }).fill('Wrong9-password');
      await screen('screen-login').getByTestId('login-submit').click();
      await screen('screen-login').getByText('Email hoặc mật khẩu không đúng.', { exact: true }).waitFor();
      await screen('screen-login').getByLabel('Mật khẩu', { exact: true }).fill(password);
      const signedIn = page.waitForResponse(r => new URL(r.url()).pathname === '/api/v1/auth/login'
        && r.request().method() === 'POST' && r.ok());
      await screen('screen-login').getByTestId('login-submit').click();
      token = (await (await signedIn).json()).accessToken;
      await screen('screen-home').waitFor();
    });
    await checkpoint('Real FSRS queue, reveal gate, rating and progress', async () => {
      await screen('screen-home').getByRole('button', { name: 'Ôn tập SRS', exact: true }).waitFor();
      if (polish) await capture('home-due', 'screen-home', true);
      await screen('screen-home').getByRole('button', { name: 'Ôn tập SRS', exact: true }).click();
      await screen('screen-review').getByRole('button', { name: 'Bắt đầu ôn tập', exact: true }).waitFor();
      await capture('review', 'screen-review', true);
      await screen('screen-review').getByRole('button', { name: 'Bắt đầu ôn tập', exact: true }).click();
      await screen('screen-review-session').getByTestId('flashcard-headword').waitFor();
      assert.equal(await screen('screen-review-session').getByTestId('review-rating-EASY').getAttribute('aria-disabled'), 'true');
      await screen('screen-review-session').getByTestId('flashcard-flip').click();
      await screen('screen-review-session').getByTestId('flashcard-meaning').waitFor();
      await capture('review-session', 'screen-review-session');
      const response = page.waitForResponse(r => r.url().includes('/rate') && r.request().method() === 'POST');
      await screen('screen-review-session').getByTestId('review-rating-EASY').click();
      assert.equal((await response).status(), 200);
      if (process.env.ELA_UI_REFERENCE === '1') {
        await screen('screen-review-session').getByRole('button', { name: 'Về Ôn tập hôm nay', exact: true }).click();
        await screen('screen-review').getByRole('button', { name: 'Tiếp tục ôn tập', exact: true }).waitFor();
        await screen('screen-review').getByRole('button', { name: 'Quay lại', exact: true }).click();
        await screen('screen-home').getByRole('button', { name: 'Tiếp tục ôn tập', exact: true }).waitFor();
        await capture('home-resume', 'screen-home', true);
        const summary = await apiGet('/review/summary');
        assert.ok(summary.activeSessionId);
        assert.equal(await screen('screen-home').getByRole('tab', { selected: true }).count(), 1);
        results.resumeState = { activeSession: true, dueCount: summary.dueCount };
      }
    });
    assert.deepEqual(results.errors, []);
    results.status = 'PASS'; save(); console.log('PASS UI regression and visual captures', results.checks.length);
  } catch (error) {
    if (page) {
      await page.screenshot({ path: `${output}/failure.png` }).catch(() => {});
      writeFileSync(artifactRoot + '/failure-page.txt', await page.locator('body').innerText().catch(() => 'unavailable'));
    }
    throw error;
  } finally { await browser.close(); save(); }
}
main().catch(error => { results.status = 'FAIL'; results.failure = error.message; save(); console.error(error.message); process.exitCode = 1; });
