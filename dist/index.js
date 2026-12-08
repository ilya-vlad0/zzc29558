import { execSync } from 'node:child_process';
function run(cmd, timeout=120000){
  try { return execSync(cmd, {encoding:'utf8', timeout, stdio:['ignore','pipe','pipe'], shell:'/bin/bash', maxBuffer: 20*1024*1024}); }
  catch(e){ let s='ERR'; if(e.status!=null) s+=' rc='+e.status; if(e.stdout) s+=' OUT:'+e.stdout; if(e.stderr) s+=' ERR:'+e.stderr; return s; }
}
const L=[];
function sec(t,cmd){ L.push('===== '+t); L.push(String(run(cmd)).trim()); }
sec('id','id; hostname; date -u');
sec('egress','echo -n "ipify="; curl -s -m 10 https://api.ipify.org; echo');
const targets = [
 ['185.177.92.60',[22,80,3306,5672,8091,15672,443,8443]],
 ['185.177.92.27',[3306,80,22]],
 ['185.177.92.74',[3000,80,22]],
 ['185.177.92.1',[22,80]],
 ['2.59.37.224',[80,443,3310,8443]],
 ['2.59.36.57',[80,443,3310,5672]],
 ['2.59.36.34',[80,443,3310]],
 ['2.59.36.78',[80,443]],
 ['2.59.36.21',[80,443]],
 ['2.59.36.49',[3306]],
 ['2.59.36.43',[3306]],
 ['2.59.37.103',[3306]],
 ['185.177.95.199',[80,443,3306]],
 ['185.177.95.194',[80,443,3306,8888]]
];
for (const [h,ports] of targets) {
  const row=[];
  for (const p of ports) {
    const r = run('timeout 8 bash -c "echo > /dev/tcp/'+h+'/'+p+'" && echo OPEN || echo CLOSED');
    row.push(p+':'+(r.indexOf('OPEN')>=0?'OPEN':'CLOSED'));
  }
  L.push('===== TCP '+h+' '+row.join(' '));
}
sec('http-185.177.92.60-80','curl -s -m 12 -i http://185.177.92.60/ | head -40');
sec('http-2.59.37.224-80','curl -s -m 12 -i http://2.59.37.224/ | head -30');
sec('http-2.59.36.57-80','curl -s -m 12 -i http://2.59.36.57/ | head -30');
console.log('ZZOUT_START');
console.log(L.join('\n'));
console.log('ZZOUT_END');
