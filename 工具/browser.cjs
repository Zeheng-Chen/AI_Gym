'use strict';
// 仅离线测试和导出时使用。学员直接打开 HTML，不需 Node 或 Playwright。
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const local=(...p)=>path.join(root,...p);
const fileUrl=(...p)=>pathToFileURL(local(...p)).href;
function target(...p){const dest=local(...p);fs.mkdirSync(path.dirname(dest),{recursive:true});return dest}
async function run(job){
  const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>p&&fs.existsSync(p));
  const browser=await chromium.launch({headless:true,executablePath,args:['--disable-sync','--disable-background-networking','--no-first-run']});
  try{await job(browser)}finally{await browser.close()}
}
module.exports={run,root,local,fileUrl,target};
