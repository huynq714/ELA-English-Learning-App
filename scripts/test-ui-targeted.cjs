const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {mkdirSync,writeFileSync}=require('node:fs');
const {chromium}=require(process.env.ELA_PLAYWRIGHT_MODULE||'D:/ELA-week5-testing/.artifacts/quiz-tools/node_modules/playwright-core');
const root=process.env.ELA_TARGETED_ROOT||'.artifacts/ui-targeted-v61';
const before=process.env.ELA_TARGETED_BEFORE==='1',out=root+(before?'/before':'/after');mkdirSync(out,{recursive:true});
const api='http://127.0.0.1:8080/api/v1',web='http://localhost:8081';
const results={checks:[],captures:[],console:[],pageErrors:[],fixtures:'Dedicated local QA account; failed-turn HTTP 503 interception explicitly marked; successful AI output comes from Gemini.'};
async function main(){
 const email=`targeted-${randomUUID()}@example.test`,password=`Ela9-${randomUUID()}`;
 const reg=await fetch(api+'/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,confirmPassword:password,displayName:'ELA Targeted QA',englishLevel:'A1'})});assert.equal(reg.status,201);const token=(await reg.json()).accessToken;
 async function request(path,body){const r=await fetch(api+path,{method:body?'POST':'GET',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});assert.ok(r.ok,`${path}: ${r.status}`);const text=await r.text();return text?JSON.parse(text):{};}
 const decks=await request('/decks');
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu']});let page;
 try{
  page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'});page.setDefaultTimeout(60000);
  page.on('console',m=>{if(m.type()==='error')results.console.push(m.text());});page.on('pageerror',e=>results.pageErrors.push(e.message));
  const s=id=>page.getByTestId(id).last();
  const pass=name=>{results.checks.push({name,status:'PASS'});console.log('PASS',name);};
  async function realTurn(action){
   let response;
   for(let attempt=0;attempt<3;attempt++){
    const pending=page.waitForResponse(r=>r.url().includes('/turns')&&r.request().method()==='POST');
    if(!attempt)await action();else await s('screen-ai-chat').getByRole('button',{name:'Thử gửi lại',exact:true}).click();
    response=await pending;
    if(response.status()===200)return response;
    const error=await response.json();results.providerRetries??=[];results.providerRetries.push({httpStatus:response.status(),code:error.code,requestId:response.request().postDataJSON().requestId});
    assert.ok([502,503,504].includes(response.status()),'Only transient provider failures can use the existing manual retry action');
    await s('screen-ai-chat').getByTestId('ai-chat-error').waitFor();
   }
   assert.equal(response.status(),200,'Real provider must succeed; no response is fabricated');
  }
  async function navigate(path,id){await page.evaluate(path=>{history.pushState({},'',path);dispatchEvent(new PopStateEvent('popstate'));},path);await s(id).waitFor();}
  async function capture(name,id,all=true){for(const width of all?[320,360,390,430]:[390]){await page.setViewportSize({width,height:width===320?568:width===360?800:width===430?932:844});await s(id).waitFor();await page.waitForTimeout(400);await page.screenshot({path:`${out}/${name}-${width}.png`});results.captures.push({name,width});}await page.setViewportSize({width:390,height:844});}
  async function aboveNavigation(id,node,name){await node.scrollIntoViewIfNeeded();const bounds=await node.boundingBox(),nav=await s(id).getByTestId('tab-home').boundingBox();assert.ok(bounds.x>=19&&bounds.x+bounds.width<=371,name+' horizontal bounds');assert.ok(bounds.y+bounds.height<=nav.y+1,name+' above footer');await capture(name,id,false);}
  await page.goto(web+'/login',{waitUntil:'domcontentloaded',timeout:180000});await s('screen-login').getByLabel('Email',{exact:true}).fill(email);await s('screen-login').getByLabel('Mật khẩu',{exact:true}).fill(password);await s('screen-login').getByTestId('login-submit').click();
  await aboveNavigation('screen-home',s('screen-home').getByRole('button',{name:'Hội thoại cùng AI',exact:true}),'home-bottom');
  await s('screen-home').getByTestId('tab-vocabulary').click();await s('screen-vocabulary').getByText(decks.at(-1).title,{exact:true}).waitFor();
  await aboveNavigation('screen-vocabulary',s('screen-vocabulary').getByText(decks.at(-1).title,{exact:true}),'library-bottom');
  const search=s('screen-vocabulary').getByLabel('Tìm theo tên bộ từ hoặc chủ đề',{exact:true});await search.focus();
  results.focus=await search.evaluate(el=>({innerOutlineWidth:getComputedStyle(el).outlineWidth,outerBorder:getComputedStyle(el.parentElement).borderColor}));
  if(!before){assert.equal(results.focus.innerOutlineWidth,'0px');assert.equal(results.focus.outerBorder,'rgb(79, 70, 229)');}
  await capture('search-focused','screen-vocabulary');await search.fill('zz-no-result');await s('screen-vocabulary').getByText('Không tìm thấy bộ từ',{exact:true}).waitFor();await capture('library-empty','screen-vocabulary');
  if(!before)await s('screen-vocabulary').getByRole('button',{name:'Xóa bộ lọc',exact:true}).click();else await s('screen-vocabulary').getByRole('button',{name:'Xóa từ khóa tìm kiếm',exact:true}).click();
  await s('screen-vocabulary').getByRole('button',{name:'Bộ từ vựng của tôi',exact:true}).click();await s('screen-my-vocabulary').getByText('Chưa có từ đã lưu',{exact:true}).waitFor();await capture('saved-empty','screen-my-vocabulary');
  await aboveNavigation('screen-my-vocabulary',s('screen-my-vocabulary').getByText('Đánh dấu từ trong Flashcards để thêm vào đây.',{exact:true}),'personal-bottom');
  await navigate('/review','screen-review');await s('screen-review').getByText('0 ngày ôn liên tiếp',{exact:true}).waitFor();await capture('review-empty','screen-review');
  await navigate('/ipa','screen-ipa');await s('screen-ipa').getByRole('button',{name:/^Âm /}).last().waitFor();
  await aboveNavigation('screen-ipa',s('screen-ipa').getByRole('button',{name:/^Âm /}).last(),'ipa-vowels-bottom');
  await s('screen-ipa').getByRole('tab',{name:'Phụ âm',exact:true}).click();assert.equal(await s('screen-ipa').getByRole('button',{name:/^Âm /}).count(),24);await aboveNavigation('screen-ipa',s('screen-ipa').getByRole('button',{name:/^Âm /}).last(),'ipa-consonants-bottom');
  await s('screen-ipa').getByTestId('tab-profile').click();await aboveNavigation('screen-profile',s('screen-profile').getByTestId('profile-logout'),'profile-bottom');
  pass('Six protected screen/list scroll boundaries remain reachable above navigation; search focus and empty recovery checked');
  await navigate('/ipa-detail?sound=kit','screen-ipa-detail');await s('screen-ipa-detail').getByText('Cách phát âm',{exact:true}).waitFor();await capture('ipa-detail','screen-ipa-detail');
  await s('screen-ipa-detail').getByRole('button',{name:'Luyện phát âm',exact:true}).click();await s('screen-ipa-practice').getByRole('button',{name:'Bắt đầu ghi âm',exact:true}).waitFor();await capture('ipa-practice','screen-ipa-practice');
  pass('Pronunciation detail and practice render catalogue data and real controls at four widths');
  for(const [index,outcome] of [[0,'pass'],[1,'fail']]){
   const deck=decks[index],words=await request(`/decks/${deck.id}/words`);for(const word of words)await request(`/decks/${deck.id}/study-progress`,{wordId:word.id});
   await navigate(`/quiz?deckId=${deck.id}&deckTitle=${encodeURIComponent(deck.title)}`,'screen-quiz');
   const started=page.waitForResponse(r=>r.url().endsWith('/quiz/attempts')&&r.request().method()==='POST');await s('screen-quiz').getByTestId('quiz-start').click();const quiz=await(await started).json();
   for(const question of quiz.questions){
    const word=words.find(w=>(quiz.direction==='EN_TO_VI'?w.headword:w.meaningVi)===question.prompt);assert.ok(word,'Question matches a real catalogue word');
    const correct=question.options.indexOf(quiz.direction==='EN_TO_VI'?word.meaningVi:word.headword);assert.ok(correct>=0);
    const graded=page.waitForResponse(r=>r.url().includes('/answers')&&r.request().method()==='POST');await s('screen-quiz').getByRole('radio').nth(outcome==='pass'?correct:(correct+1)%question.options.length).click();assert.equal((await(await graded).json()).correct,outcome==='pass');
    await s('screen-quiz').getByTestId('quiz-answer-feedback').waitFor();await s('screen-quiz').getByTestId('quiz-advance').click();
   }
   await s('screen-quiz').getByTestId('quiz-result').waitFor();assert.ok((await s('screen-quiz').getByTestId('quiz-result').innerText()).includes(outcome==='pass'?'5/5':'0/5'));await capture('quiz-'+outcome,'screen-quiz');
   await s('screen-quiz').getByRole('button',{name:outcome==='pass'?'Hoàn thành':'Ôn lại Flashcards',exact:true}).click();
  }
  pass('Quiz real 5/5 PASS and 0/5 FAIL keep actual backend thresholds and next actions');
  await navigate('/ai','screen-ai-modes');await s('screen-ai-modes').getByRole('button',{name:/^Roleplay/}).waitFor();await page.waitForTimeout(500);await capture('ai-history-empty','screen-ai-modes');
  await s('screen-ai-modes').getByRole('button',{name:/^Roleplay/}).click();await s('screen-ai-scenarios').getByRole('button',{name:/^Ordering Food/}).click();await s('screen-ai-chat').getByLabel('Câu tiếng Anh của bạn',{exact:true}).waitFor();await capture('ai-chat','screen-ai-chat');
  const bodies=[];const failed=async route=>{bodies.push(route.request().postDataJSON());await new Promise(r=>setTimeout(r,700));await route.fulfill({status:503,json:{code:'AI_PROVIDER_ERROR',message:'Dịch vụ AI tạm thời chưa phản hồi. Bạn có thể thử lại.'}});};
  await page.route('**/conversation/sessions/*/turns',failed);
  await s('screen-ai-chat').getByLabel('Câu tiếng Anh của bạn',{exact:true}).fill('I would like a vegetable soup, please.');await s('screen-ai-chat').getByRole('button',{name:'Gửi câu trả lời',exact:true}).click();
  await s('screen-ai-chat').getByText('Chưa gửi được',{exact:true}).waitFor();await capture('ai-failed','screen-ai-chat');
  if(before){results.status='BASELINE_WITH_KNOWN_DEFECTS';results.unexpectedText=results.console.filter(x=>x.includes('Unexpected text node'));return;}
  const notice=await s('screen-ai-chat').getByTestId('ai-chat-error').boundingBox(),input=await s('screen-ai-chat').getByLabel('Câu tiếng Anh của bạn',{exact:true}).boundingBox();assert.ok(notice.y+notice.height<=input.y);
  await s('screen-ai-chat').getByRole('button',{name:'Thử gửi lại',exact:true}).click();await s('screen-ai-chat').getByText('Chưa gửi được',{exact:true}).waitFor();assert.equal(bodies.length,2);assert.equal(bodies[0].requestId,bodies[1].requestId);
  await page.unroute('**/conversation/sessions/*/turns',failed);
  const real=await realTurn(()=>s('screen-ai-chat').getByRole('button',{name:'Thử gửi lại',exact:true}).click());const turn=await real.json();assert.equal(turn.session.validLearnerTurnCount,1);assert.equal(turn.session.history.filter(m=>m.role==='user'&&m.text===bodies[0].text).length,1);
  await s('screen-ai-chat').getByText(turn.feedback.aiReply,{exact:true}).waitFor();await s('screen-ai-chat').getByTestId('ai-chat-error').waitFor({state:'hidden'});await capture('ai-sent','screen-ai-chat');
  pass('Chat pending/failed/manual retry/sent preserve the request ID and produce exactly one real learner turn; no raw text warning');
  for(const text of ['I would like some water, please.','I do not eat meat.','The soup is delicious.','Could I have the bill, please?']){
   await s('screen-ai-chat').getByLabel('Câu tiếng Anh của bạn',{exact:true}).fill(text);const r=await realTurn(()=>s('screen-ai-chat').getByRole('button',{name:'Gửi câu trả lời',exact:true}).click());await s('screen-ai-chat').getByText((await r.json()).feedback.aiReply,{exact:true}).waitFor();
  }
  const scrolling=await s('screen-ai-chat').evaluate(root=>{const e=[...root.querySelectorAll('*')].find(e=>e.scrollHeight>e.clientHeight+30&&/(auto|scroll)/.test(getComputedStyle(e).overflowY));if(!e)return false;e.scrollTop=0;return true;});assert.ok(scrolling);await page.waitForTimeout(300);await page.setViewportSize({width:360,height:800});await page.waitForTimeout(400);
  const top=await s('screen-ai-chat').evaluate(root=>[...root.querySelectorAll('*')].find(e=>e.scrollHeight>e.clientHeight+30&&/(auto|scroll)/.test(getComputedStyle(e).overflowY)).scrollTop);assert.ok(top<10,'Reading history must not jump to the bottom on layout');
  await capture('ai-history-reading','screen-ai-chat',false);
  await s('screen-ai-chat').getByRole('button',{name:'Kết thúc và xem báo cáo',exact:true}).click();await page.getByRole('button',{name:'Kết thúc',exact:true}).click();await s('screen-ai-summary').waitFor();await capture('ai-summary','screen-ai-summary');
  pass('Real five-turn history stays readable during resizing and generates the actual final report');
  assert.deepEqual(results.pageErrors,[]);assert.deepEqual(results.console.filter(x=>x.includes('Unexpected text node')),[]);results.status='PASS';
 }catch(e){results.status='FAIL';results.failure=e.message;if(page)await page.screenshot({path:out+'/failure.png'}).catch(()=>{});throw e;}
 finally{await browser.close();writeFileSync(root+(before?'/targeted-before.json':'/targeted-results.json'),JSON.stringify(results,null,2));}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
