const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { mkdirSync, writeFileSync } = require('node:fs');
const { chromium } = require(process.env.ELA_PLAYWRIGHT_MODULE || 'D:/ELA-week5-testing/.artifacts/quiz-tools/node_modules/playwright-core');
const root = process.env.ELA_PREMIUM_ARTIFACT_ROOT || '.artifacts/ui-premium-v61';
const output = root + '/after';
mkdirSync(output, { recursive: true });
const api = 'http://127.0.0.1:8080/api/v1', web = 'http://localhost:8081';
const results = { checks: [], captures: [], errors: [], limitations: [] };
async function main() {
  const email = `premium-${randomUUID()}@example.test`, password = `Ela9-${randomUUID()}`;
  const registration = await fetch(api + '/auth/register', { method: 'POST', headers: { 'Content-Type':'application/json' },
    body: JSON.stringify({ email, password, confirmPassword: password, displayName: 'Nguyễn Thị Minh Anh · ELA Premium QA', englishLevel:'A1' }) });
  assert.equal(registration.status,201);
  const token = (await registration.json()).accessToken;
  const scenarios = await (await fetch(api + '/conversation/scenarios', { headers:{Authorization:`Bearer ${token}`} })).json();
  const browser = await chromium.launch({ channel:'chrome', headless:true, args:['--disable-gpu'] });
  let page;
  try {
    page = await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'});
    page.setDefaultTimeout(45000);
    page.on('pageerror',e=>results.errors.push(e.message));
    const screen=id=>page.getByTestId(id).last();
    const pass=name=>{results.checks.push({name,status:'PASS'});console.log('PASS',name);};
    async function capture(name,id,all=false) {
      for(const width of all?[320,360,390,430]:[390]) {
        await page.setViewportSize({width,height:width===320?568:width===360?800:width===430?932:844});
        await screen(id).waitFor();
        await screen(id).evaluate(root=>{for(const e of root.querySelectorAll('*'))if(e.scrollHeight>e.clientHeight&&/(auto|scroll)/.test(getComputedStyle(e).overflowY))e.scrollTop=0;});
        await page.waitForTimeout(500);
        const bounds=await screen(id).boundingBox();assert.ok(bounds.x>=-1&&bounds.x+bounds.width<=width+1);
        await page.screenshot({path:`${output}/${name}-${width}.png`});results.captures.push({name,width});
      }
      await page.setViewportSize({width:390,height:844});
    }
    await page.goto(web+'/login',{waitUntil:'domcontentloaded',timeout:180000});
    await screen('screen-login').getByRole('link',{name:'Quên mật khẩu?',exact:true}).click();
    await screen('password-recovery-email').getByRole('button',{name:'Gửi mã OTP',exact:true}).click();
    await screen('password-recovery-email').getByText('Hãy nhập địa chỉ email hợp lệ.',{exact:true}).waitFor();
    await capture('recovery-validation','password-recovery-email');
    await screen('password-recovery-email').getByLabel('Email',{exact:true}).fill(email);
    const sent=page.waitForResponse(r=>r.url().includes('/auth/forgot-password')&&r.request().method()==='POST');
    await screen('password-recovery-email').getByRole('button',{name:'Gửi mã OTP',exact:true}).click();
    const sentResponse=await sent;results.recoveryRequestStatus=sentResponse.status();
    if(sentResponse.ok()) {
      await screen('password-recovery-otp').waitFor();
      await capture('recovery-otp','password-recovery-otp',true);
      await screen('password-recovery-otp').getByLabel('Mã OTP',{exact:true}).fill('12');
      await screen('password-recovery-otp').getByRole('button',{name:'Xác minh',exact:true}).click();
      await screen('password-recovery-otp').getByText('Hãy nhập mã OTP gồm 6 chữ số.',{exact:true}).waitFor();
      await screen('password-recovery-otp').getByRole('link',{name:'Dùng email khác',exact:true}).click();
      results.limitations.push('OTP delivery/verification and reset success require a real mailbox/code; no token or response fabricated.');
    } else {
      await screen('password-recovery-email').getByRole('alert').waitFor();
      await capture('recovery-unavailable','password-recovery-email',true);
      results.limitations.push('Local password recovery service unavailable; OTP/reset guards retained and forms reviewed, success path not certified.');
    }
    await screen('password-recovery-email').getByRole('link',{name:'Quay lại đăng nhập',exact:true}).click();
    pass('Recovery validation and actual backend availability; no bypassed OTP/reset guard');
    await screen('screen-login').getByLabel('Email',{exact:true}).fill(email);
    await screen('screen-login').getByLabel('Mật khẩu',{exact:true}).fill(password);
    await screen('screen-login').getByTestId('login-submit').click();
    await screen('screen-home').getByTestId('home-metric-learned-value').waitFor();
    await page.waitForTimeout(800);
    await capture('home-long-name','screen-home',true);
    pass('Real long Vietnamese display name remains readable at four widths');
    await screen('screen-home').getByTestId('tab-vocabulary').click();
    const search=screen('screen-vocabulary').getByLabel('Tìm theo tên bộ từ hoặc chủ đề',{exact:true});
    await search.fill('a non matching collection');
    await screen('screen-vocabulary').getByRole('button',{name:'Xóa từ khóa tìm kiếm',exact:true}).click();
    assert.equal(await search.inputValue(),'');
    pass('Library search clears through the existing query handler');
    await screen('screen-vocabulary').getByTestId('tab-ipa').click();
    const glyphs=[];
    for(const [tab,count] of [['Nguyên âm',20],['Phụ âm',24]]) {
      await screen('screen-ipa').getByRole('tab',{name:tab,exact:true}).click();
      assert.equal(await screen('screen-ipa').getByRole('tab',{name:tab,exact:true}).getAttribute('aria-selected'),'true');
      const names=await screen('screen-ipa').getByRole('button',{name:/^Âm /}).evaluateAll(items=>items.map(e=>e.getAttribute('aria-label')));
      assert.equal(names.length,count);
      for(const name of names) {
        await screen('screen-ipa').getByRole('button',{name,exact:true}).click();
        await screen('screen-ipa-detail').getByText(`/${name.slice(3)}/`,{exact:true}).first().waitFor();
        await screen('screen-ipa-detail').getByText('Cách phát âm',{exact:true}).waitFor();
        glyphs.push(name);
        await screen('screen-ipa-detail').getByRole('button',{name:'Quay lại',exact:true}).click();
      }
    }
    assert.equal(new Set(glyphs).size,44);results.verifiedIpaGlyphs=glyphs;
    pass('All 44 IPA glyphs open their real detail and guidance; segmented selection is exposed');
    await screen('screen-ipa').getByTestId('tab-home').click();
    await screen('screen-home').getByTestId('tab-ai').click();
    await screen('screen-ai-modes').getByRole('button',{name:/^Roleplay/}).click();
    await screen('screen-ai-scenarios').getByText(scenarios[0].name,{exact:true}).waitFor();
    await capture('ai-scenarios','screen-ai-scenarios',true);
    const created=page.waitForResponse(r=>r.url().endsWith('/conversation/sessions')&&r.request().method()==='POST');
    await screen('screen-ai-scenarios').getByText(scenarios[0].name,{exact:true}).click();
    assert.ok((await created).ok());
    await screen('screen-ai-chat').getByLabel('Câu tiếng Anh của bạn',{exact:true}).waitFor();
    await capture('ai-chat-history','screen-ai-chat',true);
    await screen('screen-ai-chat').getByLabel('Câu tiếng Anh của bạn',{exact:true}).fill('Hello, I would like to practice.');
    if(process.env.ELA_PREMIUM_BEFORE==='1') {
      await screen('screen-ai-chat').getByLabel('Câu tiếng Anh của bạn',{exact:true}).press('Tab');
      await page.waitForTimeout(200);
      results.baselineIssues=['Composer toolbar changes height on input blur; baseline check moves focus before clicking Send.'];
    }
    const turn=page.waitForResponse(r=>r.url().includes('/turns')&&r.request().method()==='POST');
    await screen('screen-ai-chat').getByRole('button',{name:'Gửi câu trả lời',exact:true}).click();
    const turnResponse=await turn;results.conversationTurnStatus=turnResponse.status();
    if(!turnResponse.ok()) {
      await screen('screen-ai-chat').getByRole('alert').waitFor();
      await capture('ai-chat-unavailable','screen-ai-chat',true);
      results.limitations.push('No configured AI provider; real request error captured, no generated replies/feedback/report fabricated.');
    }
    await screen('screen-ai-chat').getByRole('button',{name:'Quay lại',exact:true}).click();
    await page.getByRole('button',{name:'Thoát',exact:true}).click();
    await screen('screen-ai-modes').getByRole('button',{name:/^Mở hội thoại đã lưu:/}).waitFor();
    await capture('ai-history','screen-ai-modes',true);
    pass('Real scenario/session/history and composer error preserve actual AI availability');

    await page.evaluate(()=>{history.pushState({},'', '/ipa-result?sound=kit&word=ship&invalid=1');window.dispatchEvent(new PopStateEvent('popstate'));});
    const result=page.getByTestId('screen-ipa-chivox-result').or(page.getByTestId('screen-ipa-result')).or(page.getByTestId('screen-ipa-contrast-result')).last();
    await result.waitFor({timeout:15000});
    const id=await result.getAttribute('data-testid');
    await capture('ipa-result-unavailable',id,true);
    assert.ok(!/\b\d{1,3}\s*\/\s*100\b/.test(await result.innerText()),'Invalid recording must not produce a numeric grade');
    pass('Deep-linked pronunciation result retains invalid/unavailable guard without fabricated scores');
    assert.deepEqual(results.errors,[]);results.status='PASS';
  } catch(e) {results.status='FAIL';results.failure=e.message;if(page)await page.screenshot({path:output+'/premium-failure.png'}).catch(()=>{});throw e;}
  finally {await browser.close();writeFileSync(root+'/premium-results.json',JSON.stringify(results,null,2));}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
