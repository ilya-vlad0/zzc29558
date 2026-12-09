import { spawnSync } from 'node:child_process';
const L=[]; const out=(...a)=>{const s=a.map(String).join(' '); L.push(s); console.log(s);};
function sh(cmd, timeout=150000){
  try { const r=spawnSync('bash',['-lc',cmd],{timeout,encoding:'utf8',maxBuffer:8*1024*1024});
    return (((r.stdout||'')+(r.stderr||'')).trim());
  } catch(e){ return 'SHERR '+e.message; }
}
out('=== PROBE START '+new Date().toISOString());
out('EGRESS '+sh('curl -s -4 -m 10 https://icanhazip.com; hostname; uname -a'));
out('TOOLS '+sh('which ssh sshpass python3 nc; ssh -V 2>&1 | head -1'));
for (const p of [22,80,801,3306,8443,8880,9100]) {
  out('TCP 164.90.234.12:'+p+' => '+sh(`timeout 8 bash -c 'exec 3<>/dev/tcp/164.90.234.12/${p}' 2>/dev/null && echo OPEN || echo FAIL`));
}
out('TCP 94.101.118.18:22 => '+sh(`timeout 8 bash -c 'exec 3<>/dev/tcp/94.101.118.18/22' 2>/dev/null && echo OPEN || echo FAIL`));
out('TCP 94.101.118.43:22 => '+sh(`timeout 8 bash -c 'exec 3<>/dev/tcp/94.101.118.43/22' 2>/dev/null && echo OPEN || echo FAIL`));
out('TCP 67.205.181.136:5432 => '+sh(`timeout 8 bash -c 'exec 3<>/dev/tcp/67.205.181.136/5432' 2>/dev/null && echo OPEN || echo FAIL`));
// ssh test only if 22 open
const open22 = sh(`timeout 6 bash -c 'exec 3<>/dev/tcp/164.90.234.12/22' 2>/dev/null && echo OPEN || echo FAIL`).includes('OPEN');
out('OPEN22='+open22);
if (open22) {
  out('BANNER '+sh(`timeout 12 bash -c 'exec 3<>/dev/tcp/164.90.234.12/22; head -c 120 <&3' 2>&1`));
  sh(`printf '%s' '9aRxHgZysWxAx936zLuw' > /tmp/apw.txt; printf '#!/bin/sh\\ncat /tmp/apw.txt\\n' > /tmp/ap.sh; chmod +x /tmp/ap.sh`);
  for (const u of ['root','adminroot','ubuntu']) {
    const r = sh(`SSH_ASKPASS=/tmp/ap.sh SSH_ASKPASS_REQUIRE=force DISPLAY=:0 setsid -w timeout 35 ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o ConnectTimeout=12 -o PreferredAuthentications=password -o PubkeyAuthentication=no -o NumberOfPasswordPrompts=1 ${u}@164.90.234.12 'id; hostname' </dev/null 2>&1`);
    out('SSH '+u+' => '+r.split('\n').slice(-4).join(' | ').slice(0,400));
  }
}
out('=== PROBE END '+new Date().toISOString());
console.log('ZZOUT_START'); console.log(L.join('\n')); console.log('ZZOUT_END');
