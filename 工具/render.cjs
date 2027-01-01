'use strict';
const {run,target,fileUrl}=require('./browser.cjs');
const {PDFDocument,PDFName,PDFRawStream,decodePDFRawStream}=require('pdf-lib');
const fs=require('node:fs');
const assert=require('node:assert/strict');
// Some font subsets give several visible Han glyphs a Kangxi radical in the
// text layer. Normalize only those mapped Unicode destinations. Leave glyphs alone.
function fixHanText(doc){
  const ctx=doc.context;
  let changed=0;
  const normalize=hex=>{
    const code=parseInt(hex,16);
    const simplified={0x2ed3:'长',0x2ed4:'门',0x2eda:'页'};
    if(!(code in simplified)&&(code<0x2f00||code>0x2fd5))return hex;
    const text=simplified[code]||String.fromCharCode(code).normalize('NFKC');
    if(text.length!==1)return hex;
    changed++;
    return text.charCodeAt(0).toString(16).padStart(4,'0').toUpperCase();
  };
  for(const [,font] of ctx.enumerateIndirectObjects()){
    const ref=font.get?.(PDFName.of('ToUnicode'));
    if(!ref)continue;
    const stream=ctx.lookup(ref);
    if(!(stream instanceof PDFRawStream))continue;
    const map=Buffer.from(decodePDFRawStream(stream).decode()).toString('ascii');
    const clean=map.replace(/beginbfchar[\s\S]*?endbfchar/g,
      block=>block.replace(/(<[0-9a-f]+>\s+)<(2[ef][0-9a-f]{2})>/gi,(_,from,hex)=>from+'<'+normalize(hex)+'>'));
    if(clean!==map)ctx.assign(ref,ctx.flateStream(clean));
  }
  console.log('已标准化中文文本映射',changed);
}
async function exportPdf(browser,key,count,name){
  const page=await browser.newPage({offline:true,viewport:{width:1200,height:1680}});
  await page.emulateMedia({media:'print'});
  await page.goto(fileUrl('tmp','build',key+'.html'));
  await page.evaluate(()=>document.fonts.ready);
  const over=await page.evaluate(()=>[...document.querySelectorAll('.sheet,.pocket,.ticket,.half,.face,.app-window')].filter(e=>
    e.scrollHeight>e.clientHeight+2||e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.scrollHeight-e.clientHeight,e.scrollWidth-e.clientWidth]));
  console.log(key,'overflow',over);
  assert.equal(over.length,0);
  assert(await page.evaluate(()=>[...document.querySelectorAll('.a3 h1')].every(e=>e.offsetHeight<2.1*parseFloat(getComputedStyle(e).lineHeight))),'海报标题折行');
  const data=await page.pdf({preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false,tagged:true});
  const doc=await PDFDocument.load(data,{updateMetadata:false});
  fixHanText(doc);
  const fixed=new Date('2027-01-01T00:00:00Z');
  doc.setTitle(name);doc.setCreator('AI Gym');doc.setProducer('AI Gym');
  doc.setCreationDate(fixed);doc.setModificationDate(fixed);
  console.log(key,doc.getPageCount(),'pages',doc.getPage(0).getSize());
  assert.equal(doc.getPageCount(),count);
  const output=target('活动包','现场',name+'.pdf');
  fs.writeFileSync(output,await doc.save());
  await page.close();
}
async function exportScreens(browser){
  const page=await browser.newPage({offline:true,viewport:{width:1920,height:1440}});
  await page.goto(fileUrl('tmp','build','screens.html'));
  await page.evaluate(()=>document.fonts.ready);
  const names=['等候屏','竖版邀请','通知头图'];
  const designs=page.locator('.design');
  for(let i=0;i<7;i++){
    const dest=i===6?target('预览','首页.png'):target('活动包','屏幕', (i<3?'01':'02')+'-'+names[i%3]+'.png');
    const area=designs.nth(i);
    const lines=await area.locator('h1').evaluate(e=>e.offsetHeight/parseFloat(getComputedStyle(e).lineHeight));
    assert(lines<=2.1,'屏幕标题折行 '+i);
    await area.screenshot({path:dest});
  }
  await page.close();
}
run(async browser=>{
  if(!process.argv.includes('--screens-only')){
    await exportPdf(browser,'A3',2,'01-双周海报-A3');
    await exportPdf(browser,'A4',8,'02-现场印刷包-A4');
  }
  if(!process.argv.includes('--print-only'))await exportScreens(browser);
}).catch(e=>{console.error(e);process.exitCode=1});
