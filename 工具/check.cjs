'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const {run,fileUrl,local,target}=require('./browser.cjs');
const issues=[];
const student=['活动包','学员','AI-Gym练习场.html'];
const sizes=[[320,680],[390,844],[768,1024],[920,768],[1280,800],[1920,1080]];
async function openPage(browser,file,width=1280,height=800,js=true){
  const page=await browser.newPage({offline:true,javaScriptEnabled:js,viewport:{width,height}});
  page.setDefaultTimeout(4500);
  page.on('pageerror',e=>issues.push(String(e)));
  page.on('request',r=>{if(!/^(file:|data:|blob:|about:)/.test(r.url()))issues.push(r.url())});
  page.on('console',msg=>{if(msg.type()==='error')issues.push(msg.text())});
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{
      if(innerWidth===320)throw Error('Mock clipboard denied');
      window.testClipboard=t;
    }}});
  });
  await page.goto(fileUrl(...file));
  await page.evaluate(()=>document.fonts.ready);
  return page;
}
async function layout(page){
  const state=await page.evaluate(()=>{
    const ids=[...document.querySelectorAll('[id]')].map(x=>x.id);
    const anchors=[...document.querySelectorAll('a[href^="#"]')].map(x=>x.hash.slice(1));
    return {overflow:document.documentElement.scrollWidth-innerWidth,
      duplicates:ids.filter((x,i)=>ids.indexOf(x)!==i), broken:anchors.filter(id=>!ids.includes(id))}
  });
  assert.deepEqual(state,{overflow:0,duplicates:[],broken:[]});
}
async function downloaded(page,selector){
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator(selector).click()]);
  assert.equal(await download.failure(),null);return {name:download.suggestedFilename(),bytes:fs.readFileSync(await download.path())};
}
async function checkStudent(browser){
  for(const [w,h] of sizes){
    const page=await openPage(browser,student,w,h);
    await layout(page);
    await page.locator('.hero a[href="#demo"]').click();
    for(let i=0;i<3;i++){
      const pane=page.locator('#scene-'+i);
      assert(await pane.isVisible());
      await pane.locator('[data-hint]').click();
      assert(await pane.locator('.hint').isVisible());
      await layout(page);
      await pane.locator('[data-go]').click();
    }
    assert(await page.locator('#scene-3').isVisible());
    await page.fill('#phenomenon','练习副本里找不到刚才的文件');
    assert.match(await page.innerText('#takeaway'),/^练习副本里找不到刚才的文件。请先问/);
    await page.locator('#restart').click();
    assert(await page.locator('#scene-0').isVisible());
    assert(!await page.locator('#hint-0').isVisible());
    await page.click('.demo-select [href="#relay"]');
    assert(await page.locator('.relay-card').isVisible());
    await page.click('#trust-ai');assert(await page.locator('#relay-hint').isVisible());
    await page.click('#verify-path');assert(await page.locator('#relay-end').isVisible());
    await layout(page);await page.click('#relay-reset');
    assert(await page.locator('#relay-start').isVisible());
    await page.click('.demo-select [href="#demo"]');
    assert(await page.locator('#scene-0').isVisible());
    await page.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));
    await layout(page);
    assert.equal(await page.locator('.moves details').count(),6);
    for(const btn of await page.locator('button[data-copy]:visible').all()){
      const src=await btn.getAttribute('data-copy');
      await btn.click();
      const clipboard=await page.evaluate(()=>innerWidth===320?String(getSelection()):window.testClipboard);
      assert.equal(clipboard,await page.locator('#'+src).evaluate(el=>(el.value??el.innerText).trim()),src);
    }
    await page.click('[data-move="2"]');
    await page.fill('#variant','用我习惯的三行来讲。');
    await page.fill('#evidence','找到窗口最后一行。');
    await page.selectOption('#preference','new');
    await page.selectOption('#choose-move','1');
    assert(!await page.inputValue('#evidence'));
    await page.selectOption('#choose-move','2');
    assert.equal(await page.inputValue('#variant'),'用我习惯的三行来讲。');
    assert.equal(await page.inputValue('#preference'),'new');
    const personal=await downloaded(page,'#save-method');
    assert(personal.bytes.toString().includes('用我习惯的三行来讲。'));
    assert(!personal.bytes.toString().includes('原问法'));
    await page.selectOption('#preference','stop');
    await page.click('#preview-method');
    assert(!(await page.inputValue('#method-text')).includes('用我习惯的三行来讲。'));
    await page.locator('#preview').click();
    assert.equal(await page.locator('#j1').evaluate(e=>e===document.activeElement),true);
    const sentinel='私有草稿-离线-XY596';
    await page.fill('#j1',sentinel+'\n保留原件');await page.fill('#j4','</textarea><b>纯文本</b>');
    await page.click('#preview');assert(await page.locator('#journal-result').isVisible());
    await page.fill('#j3','三行一致');assert(!await page.locator('#journal-result').isVisible());
    const result=await downloaded(page,'#save');
    assert.match(result.name,/^我的续做卡-\d{14}\.txt$/);
    const rows=result.bytes.toString('utf8').trim().split('\r\n');
    assert.equal(rows.length,4);assert(rows[0].includes(sentinel));
    assert(rows[1].includes('待确认')&&rows[2].includes('三行一致')&&rows[3].endsWith('<b>纯文本</b>'));
    assert.equal(await page.locator('#journal-text').inputValue(),rows.join('\n'));
    await page.click('#next-chat summary');
    assert((await page.inputValue('#handoff')).includes('请先复述什么不能改'));
    await page.fill('#handoff','只保留可分享的一句话。');
    await page.click('#preview');
    assert.equal(await page.inputValue('#handoff'),'只保留可分享的一句话。');
    assert((await page.inputValue('#journal-text')).includes(sentinel));
    await page.emulateMedia({media:'print'});
    assert(!await page.locator('#j1').isVisible());
    if(w===1280)await page.pdf({path:target('tmp','试印-学员.pdf'),format:'A4',margin:{top:'14mm',bottom:'14mm',left:'12mm',right:'12mm'}});
    await page.emulateMedia({media:'screen'});
    await page.reload();
    assert.equal(await page.locator('#j1').inputValue(),'');
    assert.equal(await page.evaluate(()=>[localStorage.length,sessionStorage.length].join(',')),'0,0');
    await page.close();console.log('学员页',w,'通过');
  }
  const p=await openPage(browser,student,375,760,false);
  await layout(p);
  assert.equal(await p.locator('button:visible').count(),0);
  assert((await p.locator('body').innerText()).includes('互动功能已关闭'));
  await p.close();
}
async function checkOrganizer(browser){
  const host=['活动包','组织者','准备一期.html'];
  for(const [w,h] of sizes){
    const p=await openPage(browser,host,w,h);
    await layout(p);
    await p.click('#urls summary');
    await layout(p);
    await p.close();
  }
  const p=await openPage(browser,host);
  const data={
    period:'第 2 期',when:'开放自练',topic:'核对样例－测试 $& "安全符号" <示意> & 文本',where:'见本期通知附件',
    expected:'三行一致，保留原件。\n上下两行均需对照。',verify:'检查不同文件夹的同名情况。',
    support:'带练桌',env:'环境负责人',tools:'已获准的培训工具',
    entry:'https://example.invalid/home',material:'https://example.invalid/练习材料',
    setup:'https://example.invalid/setup',history:'https://example.invalid/history',example:'https://example.invalid/result'
  };
  assert(await p.isDisabled('#make'));
  await p.click('#urls summary');
  await p.check('input[value=relay]');
  for(const [id,val] of Object.entries(data))await p.fill('#'+id,val);
  assert(!await p.isDisabled('#ok'));
  assert((await p.innerText('#review')).includes('下载不会更新固定页'));
  await p.check('#ok');assert(!await p.isDisabled('#make'));
  await p.fill('#period','【期次】');assert(await p.isDisabled('#ok'));assert(await p.isDisabled('#make'));
  await p.fill('#period',data.period);
  for(const bad of ['缺少协议','https://example.invalid/?sig=example','https://example.invalid/?token=demo']){
    await p.fill('#material',bad);assert(await p.isDisabled('#ok'));
  }
  await p.fill('#material',data.material);
  const draft=await downloaded(p,'#export');
  const doc=JSON.parse(draft.bytes.toString('utf8'));assert.deepEqual(doc.data,{mode:'relay',...data});
  await p.check('#ok');await p.click('#copy');
  assert((await p.evaluate(()=>window.testClipboard)).includes(data.entry));
  await p.click('#art-tools summary');
  await p.fill('#short','换个窗口，重做一次核对');
  assert(await p.isDisabled('#make'));
  await p.check('#ok');
  async function imageTest(mode){
    for(const [shape,w,h] of [['header',1600,520],['screen',1920,1080],['invite',1080,1440]]){
      await p.selectOption('#shape',shape);
      await p.waitForSelector('#custom:visible');
      const art=await downloaded(p,'#png');
      assert.equal(art.bytes.readUInt32BE(16),w);assert.equal(art.bytes.readUInt32BE(20),h);
      assert(art.bytes.length>60000);fs.writeFileSync(target('tmp',mode+'-'+shape+'.png'),art.bytes);
    }
  }
  await imageTest('relay');
  await p.fill('#short','比较两处位置');
  await p.fill('#topic','长标题测试'.repeat(14));await p.selectOption('#shape','header');
  await p.waitForFunction(()=>document.getElementById('image-warning').textContent.includes('放不下'));
  assert(await p.isDisabled('#png'));await p.fill('#topic',data.topic);
  await p.fill('#short','换个窗口，重做一次核对');await p.check('#ok');
  const res=await downloaded(p,'#make'),txt=await downloaded(p,'#text');
  assert.equal(res.name,'AI-Gym练习场.html');
  const msg=txt.bytes.toString('utf8');
  assert(!msg.includes('html')&&msg.includes(data.topic)&&msg.includes('续')&&msg.includes(data.material));
  assert(!res.bytes.toString().includes('example.invalid/home'));
  fs.writeFileSync(target('tmp','测试导出.html'),res.bytes);
  const s=await openPage(browser,['tmp','测试导出.html']);
  await layout(s);
  assert.equal(await s.locator('#topic').innerText(),data.topic);
  assert((await s.locator('#hero-title').innerText()).includes('原对话'));
  assert((await s.locator('#support').innerText()).includes(data.env));
  assert.equal(await s.locator('#expected').innerText(),data.expected);
  assert.equal(await s.locator('#material-link a').getAttribute('href'),new URL(data.material).href);
  assert.equal(await s.locator('a[target="_blank"]').count(),4);
  assert.equal(await s.locator('a[target="_blank"][rel="noopener noreferrer"]').count(),4);
  await s.click('#hero-button');assert(await s.isVisible('#relay-start'));
  await s.click('#verify-path');assert(await s.isVisible('#relay-end'));
  await s.click('#relay-end a[href="#demo"]');assert(await s.isVisible('#scene-0'));
  await s.click('#hero-button');assert(await s.isVisible('#relay-end'));
  await s.close();
  const up=async buffer=>p.setInputFiles('#open-json',{name:draft.name,mimeType:'application/json',buffer});
  await p.fill('#topic','现在的草稿');
  await up(Buffer.from('这不是底稿'));await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('没有读入'));
  assert.equal(await p.inputValue('#topic'),'现在的草稿');
  await up(draft.bytes);await p.click('#cancel');assert.equal(await p.inputValue('#topic'),'现在的草稿');
  await up(draft.bytes);await p.click('#reuse');assert.equal(await p.inputValue('#topic'),'');
  for(const id of ['material','example','expected','where','verify','when','period'])assert.equal(await p.inputValue('#'+id),'');
  assert.equal(await p.inputValue('#setup'),data.setup);
  assert(await p.isDisabled('#ok'));
  await up(draft.bytes);await p.click('#recover');
  for(const [id,val] of Object.entries(data))assert.equal(await p.inputValue('#'+id),val);
  await p.check('input[value=ask]');
  await p.fill('#short','先看窗口的最后一行');await p.check('#ok');
  await imageTest('ask');
  await p.fill('#entry','');await p.fill('#material','');await p.fill('#example','');await p.fill('#setup','');await p.fill('#history','');
  await p.check('#ok');
  assert((await p.inputValue('#message')).includes('AI-Gym练习场.html'));
  const plain=await downloaded(p,'#make');
  fs.writeFileSync(target('tmp','无链接导出.html'),plain.bytes);
  const offline=await openPage(browser,['tmp','无链接导出.html'],390,844);
  assert.equal(await offline.locator('a[target="_blank"]').count(),0);
  assert(await offline.isVisible('#demo'));await layout(offline);
  await offline.close();await p.close();
  console.log('组织者页　底稿、纯文本、通知、两种导出和离线接手均通过');
}
async function checkLive(browser){
  const page=await openPage(browser,['活动包','组织者','现场带练.html']);
  const over=[];
  await page.clock.install();
  await page.reload();
  for(const [width,height] of [[320,660],[390,844],[960,540],[1024,768],[1152,648],[1280,720],[1366,768],[1440,900],[1536,864],[1920,1080]]){
    await page.setViewportSize({width,height});
    const list=await page.evaluate(()=>{
      const result=[];
      for (const mode of ['ask','relay']){
        document.querySelector('#mode').value=mode;loadMode();
        for(let i=0;i<8;i++){
          step(i);
          const record=state=>{
            const x=document.documentElement.scrollWidth-innerWidth,y=document.documentElement.scrollHeight-innerHeight;
            if(x>0||(innerWidth>=900&&y>1))result.push([mode,i,state,x,y])
          };
          record('start');
          if(!document.querySelector('#timebox').hidden){remaining=0;renderTime();record('end')}
        }
      }
      return result;
    });
    if(list.length)over.push([width,list]);
  }
  if(over.length)console.log('投屏溢出',JSON.stringify(over));
  assert.equal(over.length,0);
  await page.setViewportSize({width:1280,height:720});
  await page.locator('nav button').nth(3).click();
  await page.keyboard.press('t');
  await page.clock.fastForward(12500);
  assert.match(await page.locator('#clock').innerText(),/^00:4[78]$/);
  await page.keyboard.press('t');const t=await page.locator('#clock').innerText();
  await page.clock.fastForward(90000);assert.equal(await page.locator('#clock').innerText(),t);
  await page.click('#start');await page.clock.fastForward(51000);
  assert.equal(await page.locator('#clock').innerText(),'00:00');
  assert.equal(await page.locator('nav [aria-current]').innerText(),'保留');
  await page.click('#reset');assert.equal(await page.locator('#clock').innerText(),'01:00');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#clock').innerText(),'02:00');
  await page.click('#start');await page.click('#next');
  await page.clock.fastForward(7000);
  assert.equal(await page.locator('#clock').innerText(),'03:00');
  await page.selectOption('#mode','ask');
  assert.equal(await page.locator('nav [aria-current]').innerText(),'等候');
  await page.close();
  console.log('投屏页　两套主题、八个环节、计时与切换通过');
}
async function checkExtracted(browser){
  const base=process.env.AI_GYM_EXTRACTED;
  if(!base)throw Error('Run via package_kit.py --test-browser');
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}});
  page.on('pageerror',e=>issues.push(String(e)));
  page.on('request',r=>{if(!/^(file:|data:|blob:|about:)/.test(r.url()))issues.push(r.url())});
  page.setDefaultTimeout(5000);
  for(const file of ['学员体验包/AI-Gym练习场.html','组织者完整包/学员/AI-Gym练习场.html']){
    await page.goto(pathToFileURL(path.join(base,file)).href);
    await page.click('#hero-button');
    for(let i=1;i<=3;i++)await page.click('[data-go="'+i+'"]');
    assert(await page.isVisible('#scene-3'));
    await page.click('#scene-3 a[href="#relay"]');await page.click('#verify-path');assert(await page.isVisible('#relay-end'));
    await page.fill('#j2','保留01');const text=await downloaded(page,'#save');
    assert(text.bytes.toString('utf8').includes('保留01'));
    await layout(page);
  }
  await page.goto(pathToFileURL(path.join(base,'组织者完整包/现场带练.html')).href);
  await page.click('#next');await page.click('#start');
  assert.equal(await page.innerText('#start'),'暂停');
  await page.goto(pathToFileURL(path.join(base,'组织者完整包/准备一期.html')).href);
  for(const [key,val] of Object.entries({topic:'已定题单中的示例',where:'随通知发放',expected:'三行一致',support:'带练桌',env:'现场协助'})){
    await page.fill('#'+key,val);
  }
  await page.check('#ok');
  const delivered=await downloaded(page,'#make');
  const dest=path.join(base,'一次独立发放.html');fs.writeFileSync(dest,delivered.bytes);
  await page.goto(pathToFileURL(dest).href);await layout(page);
  assert.equal(await page.innerText('#topic'),'已定题单中的示例');
  assert(await page.isVisible('#demo'));
  await page.close();
  console.log('独立解压后两个包的四份网页及再次导出的文件均通过');
}
run(async browser=>{
  const only=process.argv.find(a=>a.endsWith('-only'));
  if(only)assert(['--student-only','--prep-only','--live-only','--packages-only'].includes(only));
  if(only==='--packages-only')await checkExtracted(browser);
  if(!only||only==='--student-only')await checkStudent(browser);
  if(!only||only==='--prep-only')await checkOrganizer(browser);
  if(!only||only==='--live-only')await checkLive(browser);
  assert.deepEqual(issues,[]);
  console.log('离线检查完成，未访问外部地址。');
}).catch(e=>{console.error(e);process.exitCode=1});
