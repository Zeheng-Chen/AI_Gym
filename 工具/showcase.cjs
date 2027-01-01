'use strict';
// 使用真实印刷版和实际页面输出制作现场物料一览。
const {run,fileUrl,target,local}=require('./browser.cjs');
const fs=require('node:fs');
run(async browser=>{
 const shot=await browser.newPage({offline:true,viewport:{width:1450,height:1640}});
 await shot.emulateMedia({media:'print'});
 const pick=async selector=>{
   const bytes=await shot.locator(selector).first().screenshot();
   return 'data:image/png;base64,'+bytes.toString('base64')
 };
 await shot.goto(fileUrl('tmp','build','A3.html'));
 await shot.evaluate(()=>document.fonts.ready);
 const a=await pick('.a3'),b=await pick('.alt');
 await shot.goto(fileUrl('tmp','build','A4.html'));
 await shot.evaluate(()=>document.fonts.ready);
 const tent=await pick('.tent .front'),card=await pick('.pocket'),journal=await pick('.a4:nth-child(4) .pocket');
 await shot.emulateMedia({media:'screen'});
 await shot.goto(fileUrl('活动包','学员','AI-Gym练习场.html'));
 await shot.setViewportSize({width:1280,height:800});
 await shot.evaluate(()=>document.fonts.ready);
 const screen='data:image/png;base64,'+(await shot.screenshot()).toString('base64');
 const css=fs.readFileSync(local('源文件','公共.css'),'utf8');
 const mark=fs.readFileSync(local('源文件','图形','标志.svg'),'utf8');
 const page=await browser.newPage({offline:true,viewport:{width:1680,height:1000}});
 await page.setContent(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>${css}
 body{width:1680px;height:1000px;overflow:hidden;background:linear-gradient(128deg,#c3e1ce,#93c2b3);position:relative}
 .lane{border:5px solid #ffffff7a;border-radius:260px;position:absolute;width:1350px;height:520px;top:319px;left:882px;transform:rotate(-37deg)}
 .lane.b{inset:30px;transform:none;width:auto;height:auto}
 .lane.c{inset:64px;transform:none;width:auto;height:auto}
 .line{position:absolute;top:134px;width:1850px;height:22px;left:-400px;background:repeating-linear-gradient(120deg,#f8f7ef 0 20px,transparent 20px 36px);transform:rotate(-29deg);opacity:.64}
 .caption{position:relative;z-index:1;height:100px;background:#082f30;color:#f8f7ef;display:flex;align-items:center;justify-content:space-between;padding:0 64px;font-size:26px;font-weight:750;letter-spacing:.04em}
 .caption .brand{color:var(--lime);font-size:44px}
 .caption small{display:flex;align-items:center;gap:24px;font-size:22px;letter-spacing:.05em}
 .caption .checks{width:56px;height:28px;background-size:28px 28px;color:var(--lime)}
 img,.tent,.screen{display:block;position:absolute;box-shadow:1px 2px 2px #25483d47,3px 9px 12px -5px #19342f42,16px 32px 32px -15px #123d326b}
 .p1{top:184px;left:72px;width:442px;transform:rotate(-4deg)}
 .p2{top:168px;left:521px;width:442px;transform:rotate(3deg)}
 .screen{top:180px;left:1032px;width:576px;border:16px solid #122927;border-bottom-width:23px;outline:2px solid #6b8981;border-radius:21px;overflow:hidden;transform:rotate(.5deg)}
 .screen img{position:static;width:100%}
 .card{width:186px;top:659px;left:898px;transform:rotate(-9deg)}
 .j{width:186px;top:646px;left:683px;transform:rotate(1deg)}
 .tent{width:431px;height:215px;top:680px;left:1151px;transform:rotate(3deg) skewX(-9deg);background:#f8f7ef}
 .tent img{width:100%;transform:rotate(180deg);box-shadow:none}
 .tent:before{content:"";position:absolute;right:-79px;border-bottom:215px solid #35584e;border-right:79px solid transparent}
 .label{position:absolute;left:62px;bottom:60px;font-size:29px;line-height:1.55;font-weight:850;letter-spacing:.025em}
 .label strong{font-size:17px;display:block;letter-spacing:.02em}
 .line,.lane{pointer-events:none}
 </style><body>
 <div class="lane"><div class="lane b"></div><div class="lane c"></div></div><div class="line"></div>
 <div class="caption"><span class="brand">${mark}<span>AI Gym</span></span><small>双周练习　/　现场物料一览 <i class="checks"></i></small></div>
 <img class="p2" src="${b}"><img class="p1" src="${a}">
 <div class="screen"><img src="${screen}"></div>
 <img class="j" src="${journal}"><img class="card" src="${card}">
 <div class="tent"><img src="${tent}"></div>
 <div class="label">从门口到工位<strong>两期海报　/　离线练习场　/　随身卡与续做卡　/　带练桌牌</strong></div></body></html>`);
 await page.evaluate(()=>document.fonts.ready);
 await page.screenshot({path:target('预览','现场物料.png')});
 await page.close();await shot.close();
}).catch(e=>{console.error(e);process.exitCode=1});
