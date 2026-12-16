import { execSync } from 'node:child_process';
import net from 'node:net';
import http from 'node:http';
import https from 'node:https';

function run(cmd, timeout=120000){
  try { return execSync(cmd, {encoding:'utf8', timeout, stdio:['ignore','pipe','pipe'], shell:'/bin/bash', maxBuffer: 20*1024*1024}); }
  catch(e){ let s='ERR'; if(e.status!=null) s+=' rc='+e.status; if(e.stdout) s+=' OUT:'+e.stdout; if(e.stderr) s+=' ERR:'+e.stderr; return s; }
}

function tcp(host, port, timeout=9000){
  return new Promise((resolve)=>{
    const t0=Date.now();
    const s=net.connect({host, port});
    let done=false;
    const fin=(v)=>{ if(done) return; done=true; try{s.destroy();}catch{} resolve(v); };
    s.setTimeout(timeout);
    s.on('connect', ()=> fin({ok:true, ms:Date.now()-t0}));
    s.on('timeout', ()=> fin({ok:false, err:'timeout', ms:Date.now()-t0}));
    s.on('error', (e)=> fin({ok:false, err:e.code||String(e), ms:Date.now()-t0}));
  });
}

function httpget(url, timeout=12000, tls=false){
  return new Promise((resolve)=>{
    try {
      const u = new URL(url);
      const mod = tls ? https : http;
      const req = mod.request({host: u.hostname, port: u.port || (tls?443:80), path: u.pathname + u.search, method: 'GET',
        headers: {'User-Agent':'curl/8.5','Accept':'*/*'}, timeout, rejectUnauthorized:false}, (res)=>{
        let b='';
        res.setEncoding('utf8');
        res.on('data', d=>{ if (b.length < 4000) b += d; });
        res.on('end', ()=> resolve({status: res.statusCode, headers: res.headers, body: b.slice(0,1200)}));
      });
      req.on('timeout', ()=>{ req.destroy(new Error('timeout')); });
      req.on('error', (e)=> resolve({err: String(e).slice(0,200)}));
      req.end();
    } catch(e){ resolve({err: String(e).slice(0,200)}); }
  });
}

const L=[];
function sec(t, s){ L.push('===== '+t); L.push(s); }

async function main(){
  sec('id', run('id; hostname; date -u; uname -a'));
  sec('egress', run('echo -n ipify=; curl -sS -m 15 https://api.ipify.org; echo; echo -n ifconfig=; curl -sS -m 15 https://ifconfig.me/ip; echo'));

  const HOSTS=[['201.79.7.37',51821],['201.79.7.37',80],['201.79.7.37',443],['201.79.7.37',22],
               ['46.101.15.209',80],['46.101.15.209',22],['1.1.1.1',443]];
  for (const [h,p] of HOSTS){
    const r = await tcp(h,p,9000);
    L.push('===== TCP '+h+':'+p+' '+(r.ok?'OPEN':'CLOSED')+' ms='+r.ms+(r.err?' err='+r.err:''));
  }
  // curl-based double-check for the three intent ports
  for (const u of ['http://201.79.7.37:51821/','http://201.79.7.37:80/','https://201.79.7.37:443/']){
    const r = run('curl -sS -k -m 12 -D - -o /tmp/zzbody_29716 "'+u+'" 2>&1 | head -c 1200; echo; echo ---BODY---; head -c 500 /tmp/zzbody_29716 2>/dev/null');
    L.push('===== CURL '+u);
    L.push(r.slice(0,3000));
  }
  // HTTP GET via node for the wg-easy panel
  const r1 = await httpget('http://201.79.7.37:51821/api/session', 12000, false);
  L.push('===== NODE GET /api/session: '+JSON.stringify(r1).slice(0,1000));
  const r2 = await httpget('http://201.79.7.37:51821/', 12000, false);
  L.push('===== NODE GET /: '+JSON.stringify(r2).slice(0,1500));
  const r3 = await httpget('http://201.79.7.37:51821/api/release', 12000, false);
  L.push('===== NODE GET /api/release: '+JSON.stringify(r3).slice(0,600));

  console.log('ZZOUT_START');
  console.log(L.join('\n'));
  console.log('ZZOUT_END');
}
main().catch(e=>{ console.log('ZZOUT_START'); console.log('FATAL '+e.stack); console.log('ZZOUT_END'); });
