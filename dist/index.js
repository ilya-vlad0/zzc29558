import { spawnSync } from 'node:child_process';
const L=[]; const out=(...a)=>{L.push(a.join(' ')); console.log(a.join(' '));};
function sh(cmd, timeout=60000){ try { const r=spawnSync('bash',['-lc',cmd],{timeout,encoding:'utf8',maxBuffer:1024*1024}); return (((r.stdout||'')+(r.stderr||'')).trim()); } catch(e){ return 'ERR '+e.message; } }
out('EGRESS '+sh('curl -s -4 -m 8 https://icanhazip.com'));
for (const ip of ['164.90.234.12','67.205.181.136','167.172.61.208','209.97.128.154','94.101.118.48','94.101.118.18','94.101.118.43']) {
  out('PING '+ip+' => '+sh(`ping -c 2 -W 3 ${ip} 2>&1 | tail -2 | tr '\\n' '|'`));
}
out('PTR 164.90.234.12 => '+sh(`dig +short -x 164.90.234.12 2>&1 | head -2`));
out('PTR 167.172.61.208 => '+sh(`dig +short -x 167.172.61.208 2>&1 | head -2`));
out('ZZOUT_START'); console.log(L.join('\n')); console.log('ZZOUT_END');
