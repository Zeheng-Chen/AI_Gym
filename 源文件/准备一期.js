const form=one('.left');
const fields=all('input[id],textarea[id]',form);
const needed={topic:'题目',where:'材料位置',expected:'核对依据',support:'练习答疑',env:'环境求助'};
const stable=new Set(['support','env','entry','tools','setup','history']);
const source=JSON.parse(one('#student-source').textContent);
const startArt=one('#art').firstElementChild.cloneNode(true);
const otherArt=one('#other-art').content.firstElementChild;
const schema='ai-gym-issue-v1';
let pending=null,valid=false,previous='';
function readIssue(){
  const data={mode:one('input[name=mode]:checked').value};
  for(const el of fields)data[el.id]=el.value.trim();
  return data;
}
function linkOK(value){
  if(!value)return true;
  if(!/^https:\/\//i.test(value)||/[\s<>"\\]/.test(value))return false;
  try{
    const url=new URL(value);
    if(!url.hostname||url.protocol!=='https:'||url.username||url.password)return false;
    if(/[?&#](?:access_token|token|password|key|api_key|sig|signature|code|auth|x-amz-signature)=/i.test(decodeURIComponent(value)))return false;
    return true;
  }catch{return false}
}
function notice(d,plain=false){
  const relay=d.mode==='relay';
  return [
    ['AI Gym',d.period,d.topic||'本期练习'].filter(Boolean).join('　·　'),
    d.when,
    '',
    relay?'这次把好用的原对话留着，另开一个聊天。只看四行记录，试着找回成果，自己复核一处。':'没写过代码也能参加。先用三分钟试试，遇到说不清的问题，怎样让 AI 先问你。',
    plain?'直接按下面的步骤练。':d.entry?'固定入口　'+d.entry:'打开与通知同发的「AI-Gym练习场.html」，选择“'+(relay?'试一次换聊天':'试个 3 分钟示范')+'”。',
    '',
    d.where?'材料　'+d.where:null,d.material||null,d.example?'示例　'+d.example:null,
    d.expected?'做对的样子　'+d.expected:null,d.verify?'再试一次　'+d.verify:null,
    d.tools?'获准工具　'+d.tools:null,'',
    d.support?'练习答疑　'+d.support:null,
    d.env?'环境检查与求助　'+d.env:null,d.setup||null,
    d.history?'往期　'+d.history:null,
    '',
    '只用获准工具和练习副本。遇到权限、安全提示、正式记录或客户系统先停下找相应负责人。无需上交个人聊天。'
  ].filter(v=>v!=null).join('\n').replace(/\n{3,}/g,'\n\n').trim();
}
function inspectIssue(d){
  const missing=Object.keys(needed).filter(key=>!d[key]);
  const wrong=fields.filter(el=>el.type==='url'&&!linkOK(d[el.id]));
  const unfinished=fields.filter(el=>/【[^】]*】/.test(d[el.id]));
  fields.forEach(el=>el.setAttribute('aria-invalid',String(wrong.includes(el)||unfinished.includes(el))));
  if(wrong.length)return '请检查链接。只用获准的 HTTPS 地址，不能带登录信息或授权码。';
  if(unfinished.length)return '请先替换【】中的占位内容。';
  if(missing.length)return '还缺 '+missing.length+' 项　'+missing.map(k=>needed[k]).join('、');
  return '';
}
function lock(){
  const blocked=!valid||!one('#ok').checked;
  for(const el of all('#make,#copy,#text'))el.disabled=blocked;
}
function refresh(){
  const d=readIssue(),relay=d.mode==='relay';
  if(previous!==d.mode){
    one('#art').replaceChildren((relay?otherArt:startArt).cloneNode(true));
    one('#mode-name').textContent=relay?'续做练习':'开口练习';
    one('#headline').textContent=relay?'换个窗口接着练。':'让 AI 来问你。';
    previous=d.mode;
  }
  const problem=inspectIssue(d);valid=!problem;
  one('#progress').textContent=problem||'本期内容已填齐，请核对预览。';
  one('#progress').classList.toggle('error',!valid&&problem.indexOf('还缺')!==0);
  one('#message').value=notice(d);
  one('#review').textContent=d.entry
    ?'下载不会更新固定页。请先替换入口处的学员页和材料，按通知链接用学员权限核对本期题目与主题，再发通知。'
    :'工具不会发布内容或测试内部链接。请先用学员权限试开文件，核对本期题目与主题，再发通知。';
  one('#ok').checked=false;one('#ok').disabled=!valid;lock();
}
function reviewed(){
  const d=readIssue();
  if(inspectIssue(d)||one('#message').value!==notice(d)||!one('#ok').checked){refresh();say('信息有变动，请重新核对。');return null}
  return d;
}
form.addEventListener('input',refresh);
one('#ok').onchange=lock;
one('#make').onclick=()=>{
  const d=reviewed();if(!d)return;
  delete d.entry;
  d.support='练习答疑　'+d.support+'\n环境检查与求助　'+d.env;
  const json=JSON.stringify(d).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026');
  const marker='id="issue">{}';
  if(source.split(marker).length!==2){say('未找到学员模板，请改用纯文字。');return}
  const html=source.replace(marker,()=>('id="issue">'+json));
  download('AI-Gym练习场.html',html,'text/html');
  say(d.entry?'请更新固定入口，再按通知链接试开。记得另存底稿。':'请核对生成的学员页，记得另存底稿。尚未发送。');
};
one('#text').onclick=()=>{
  const d=reviewed();if(!d)return;
  const appendix=[
    '三分钟示范（以下内容为虚构，正式练习见上方题目）',
    d.mode==='relay'?'昨天的续做卡写着“练习 › 试改02”。保存窗口却显示“归档 › 试改02”。AI 说末尾相同就能保存。你会怎么检查？':'运行记录写着“已保存到「结果」文件夹”，可桌面上没找到。对方问“最后一行写了什么？”你会去哪里看？',
    d.mode==='relay'?'先不保存。对比完整位置，上一级不同。核对位置和新文件名，确认不会覆盖原件后再继续。':'先看运行记录，按提示找「结果」。时间只能帮你找到文件，打开后还要和示例逐行核对。',
    '',
    '回到本期练习',
    '先看示例，自己说出预期。复制练习文件夹，核对完整读写位置，确认只影响副本再动手。',
    '如果卡住，把刚才看到的现象告诉 AI，再加一句“请先问我一个看着屏幕就能回答的问题，等我回答。先别改东西。”',
    '做完或暂停时，打开记事本，给自己写一张四行续做卡。',
    '1　目标和不能改的部分',
    '2　已核对的版本与重新操作的步骤',
    '3　试过的例子和未验证的情况',
    '4　有用的问法、卡点与下一步',
    '把旧聊天收起来。不发真实路径，只用允许提供的练习信息开一个新聊天，亲自复核一处。'
  ];
  download('AI-Gym双周练习.txt',[notice(d,true),'',...appendix].join('\n').replace(/\r?\n/g,'\r\n'));
  say('请检查纯文字版，连同获准的材料一起发放。');
};
one('#export').onclick=()=>{
  const data=readIssue();
  if(fields.some(el=>el.type==='url'&&!linkOK(data[el.id]))){say('请去掉不合适的链接后再保存。');return}
  download('AI-Gym-内部底稿.local.json',JSON.stringify({schema,data},null,2),'application/json');
  say('底稿留在获准的内部位置，不要发给学员。');
};
one('#import').onclick=()=>one('#open-json').click();
one('#open-json').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{
    if(file.size>65536)throw Error();
    const input=JSON.parse(await file.text());
    if(input?.schema!==schema||!['ask','relay'].includes(input?.data?.mode))throw Error();
    const d=input.data;
    for(const el of fields){
      const value=d[el.id];
      if(typeof value!=='string'||value.length>el.maxLength||el.type==='url'&&!linkOK(value))throw Error();
    }
    pending=d;
    one('#picked').textContent=[d.period,d.topic].filter(Boolean).join(' · ')||'空白底稿';
    one('#restore').showModal();
  }catch{say('没有读入。请选本工具保存的完整底稿，当前内容已保留。')}
};
function restore(allFields){
  if(!pending)return;
  for(const el of fields)el.value=allFields||stable.has(el.id)?pending[el.id]:'';
  if(allFields)one('input[value="'+pending.mode+'"]').checked=true;
  one('#urls').open=fields.some(el=>el.type==='url'&&el.value);
  pending=null;one('#restore').close();refresh();one('#topic').focus();
  if(!allFields)say('固定信息已沿用。请另选本期主题，再补题目、材料和核对依据。');
}
one('#cancel').onclick=()=>one('#restore').close();
one('#restore').onclose=()=>{pending=null};
one('#reuse').onclick=()=>restore(false);
one('#recover').onclick=()=>restore(true);
refresh();
