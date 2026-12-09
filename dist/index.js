import { spawnSync } from 'node:child_process';
import net from 'node:net';
const L=[]; const out=(...a)=>{L.push(a.join(' ')); console.log(a.join(' '));};
function sh(cmd, timeout=120000){ try { const r=spawnSync('bash',['-lc',cmd],{timeout,encoding:'utf8',maxBuffer:4*1024*1024}); return (((r.stdout||'')+(r.stderr||'')).trim()); } catch(e){ return 'ERR '+e.message; } }
function tcp(host,port,ms=8000){ return new Promise(res=>{ const s=net.connect({host,port}); let done=false; const fin=(r)=>{ if(done) return; done=true; try{s.destroy();}catch(e){} res(r); }; s.setTimeout(ms); s.on('connect',()=>fin('OPEN')); s.on('timeout',()=>fin('TIMEOUT')); s.on('error',e=>fin('ERR '+e.code)); }); }
function banner(host,port,ms=10000){ return new Promise(res=>{ const s=net.connect({host,port}); let buf=Buffer.alloc(0); let done=false; const fin=(r)=>{ if(done) return; done=true; try{s.destroy();}catch(e){} res(r); }; s.setTimeout(ms); s.on('data',d=>{ buf=Buffer.concat([buf,d]); if(buf.length>=32) fin('HEX '+buf.slice(0,64).toString('hex')); }); s.on('timeout',()=>fin('TIMEOUT len='+buf.length+' HEX '+buf.toString('hex'))); s.on('error',e=>fin('ERR '+e.code)); }); }
out('EGRESS '+sh('curl -s -4 -m 10 https://icanhazip.com'));
out('DATE '+sh('date -u'));
for (const [h,p] of [['161.35.168.104',25060],['161.35.168.104',3306],['67.205.181.136',5432],['46.101.31.234',443],['144.126.237.166',443],['143.110.165.26',443],['64.227.39.155',443],['139.59.165.210',443],['46.101.15.209',80],['185.177.92.60',3306],['185.177.92.60',80]]) {
  out('TCP '+h+':'+p+' => '+await tcp(h,p));
}
out('MYSQLBANNER 161.35.168.104:25060 => '+await banner('161.35.168.104',25060,12000));
out('WHICH mysql: '+sh('which mysql || true'));
out('ZZOUT_START'); console.log(L.join('\n')); console.log('ZZOUT_END');
