// Real JWT/backend/Gemini. A test-only HTTP bridge directs the existing Expo web UI to the isolated DB.
// This is not an iPhone/LAN/CORS or microphone acceptance test.
const {chromium,request}=require('../../.artifacts/ai-playwright/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const out=path.resolve(__dirname,'../../.artifacts/ai-conversation-ui');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const api=await request.newContext({baseURL:'http://127.0.0.1:58091'});
 const password=crypto.randomBytes(16).toString('hex')+'Aa1',email=`ai-ui-${crypto.randomUUID()}@example.test`;
 const registered=await api.post('/api/v1/auth/register',{data:{email,displayName:'Isolated AI UI test',password,confirmPassword:password,englishLevel:'A2'}});
 if(registered.status()!==201)throw Error('Isolated registration failed');
 const browser=await chromium.launch({headless:true,executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'});
 const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1});const page=await context.newPage();
 const errors=[],failed=[];page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>failed.push({path:new URL(r.url()).pathname,error:r.failure()?.errorText}));page.setDefaultTimeout(60000);
 await page.route('**/api/v1/**',async route=>{
  if(route.request().method()==='OPTIONS'){await route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'Authorization,Content-Type,Accept','access-control-allow-methods':'GET,POST,PATCH,OPTIONS'}});return;}
  const url=new URL(route.request().url());const headers={...route.request().headers()};delete headers.origin;delete headers.host;
  const response=await route.fetch({url:'http://127.0.0.1:58091'+url.pathname+url.search,headers,timeout:90000});
  await route.fulfill({response,headers:{...response.headers(),'access-control-allow-origin':'*'}});
 });
 async function screen(name){await page.getByTestId('screen-ai-'+name).waitFor();await page.screenshot({path:path.join(out,name+'.png')});}
 async function noOverflow(){const width=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth}));if(width.scroll>width.width+1)throw Error('Horizontal overflow '+JSON.stringify(width));}
 try{
  await page.goto('http://127.0.0.1:8081/login',{waitUntil:'domcontentloaded',timeout:90000});
  await page.getByPlaceholder('Email',{exact:true}).fill(email);await page.getByPlaceholder('Mật khẩu',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
  await page.getByRole('button',{name:'AI chat',exact:true}).click();await screen('modes');await noOverflow();
  await page.getByText('Roleplay',{exact:true}).click();await screen('scenarios');await noOverflow();
  await page.getByText('Ordering Food',{exact:true}).click();await screen('chat');
  await page.getByRole('textbox',{name:'Câu tiếng Anh của bạn'}).fill('I want order a chicken sandwich.');
  await page.getByRole('button',{name:'Gửi câu trả lời',exact:true}).click();
  await page.getByTestId('ai-typing-indicator').waitFor();
  await page.getByRole('textbox',{name:'Câu tiếng Anh của bạn'}).fill('My next draft');
  await page.getByRole('button',{name:'Xem góp ý',exact:true}).waitFor();
  if(await page.getByRole('textbox',{name:'Câu tiếng Anh của bạn'}).inputValue()!=='My next draft')throw Error('Draft was erased by the AI reply');
  if(await page.getByTestId('screen-ai-feedback').count())throw Error('Feedback interrupted the chat');
  await page.getByRole('button',{name:'Xem góp ý',exact:true}).click();await screen('feedback');await noOverflow();
  await page.getByRole('button',{name:'Quay lại chat',exact:true}).click();await screen('chat');
  await page.getByRole('textbox',{name:'Câu tiếng Anh của bạn'}).blur();
  await page.getByRole('button',{name:'Quay lại',exact:true}).click();
  await page.getByText('Thoát cuộc hội thoại?',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Ở lại',exact:true}).click();
  await page.getByRole('button',{name:'Hội thoại giọng nói',exact:true}).click();await screen('voice');await noOverflow();
  await page.getByRole('button',{name:'Nhập bằng bàn phím',exact:true}).click();
  await page.getByText('Kết thúc và xem báo cáo',{exact:true}).click();
  await page.getByRole('button',{name:'Kết thúc',exact:true}).click();await screen('summary');await noOverflow();
  await page.getByText('Phiên chưa đủ 5 lượt hợp lệ.',{exact:true}).waitFor();
  await page.setViewportSize({width:320,height:568});await noOverflow();await page.screenshot({path:path.join(out,'summary-320.png')});
  await page.getByRole('button',{name:'Về Trang chủ AI Chat',exact:true}).click();await page.getByText('Lịch sử gần đây',{exact:true}).waitFor();
  if(errors.length)throw Error('Browser runtime errors: '+errors.join('; '));
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'PASS',views:['modes','scenarios','chat','voice','feedback','summary'],viewport:['390x844','320x568'],ai:'REAL GEMINI',authentication:'real ELA login/JWT on isolated PostgreSQL via test-only bridge',continuousChat:'PASS',typingIndicator:'PASS',draftPreservation:'PASS',exitConfirmation:'PASS',voice:'layout only; microphone NOT TESTED',iphone:'NOT TESTED'},null,2));
  console.log('PASS: 6 views, actual JWT/Gemini/history via test bridge, 390/320 layout. iPhone/microphone NOT TESTED.');
 }catch(e){fs.writeFileSync(path.join(out,'failure-details.json'),JSON.stringify({errors,failed},null,2));await page.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});throw e;}
 finally{await browser.close();await api.dispose();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
