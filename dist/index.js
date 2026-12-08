import { execSync } from 'node:child_process';
function run(cmd, timeout=300000){
  try { return execSync(cmd, {encoding:'utf8', timeout, stdio:['ignore','pipe','pipe'], shell:'/bin/bash', maxBuffer: 20*1024*1024}); }
  catch(e){ let s='ERR'; if(e.status!=null) s+=' rc='+e.status; if(e.stdout) s+=' OUT:'+e.stdout; if(e.stderr) s+=' ERR:'+e.stderr; return s; }
}
const L=[];
L.push('===== egress'); L.push(String(run('curl -s -m 10 https://api.ipify.org; echo')).trim());
L.push('===== scan 185.177.92.0/24 :22');
L.push(String(run(`seq 1 254 | xargs -P 96 -I{} bash -c 'timeout 3 bash -c "echo > /dev/tcp/185.177.92.{}/22" 2>/dev/null && echo OPEN22 {}' | sort -n -k2`)).trim());
L.push('===== scan 185.177.92.0/24 :80');
L.push(String(run(`seq 1 254 | xargs -P 96 -I{} bash -c 'timeout 3 bash -c "echo > /dev/tcp/185.177.92.{}/80" 2>/dev/null && echo OPEN80 {}' | sort -n -k2`)).trim());
L.push('===== scan 185.177.92.0/24 :3306');
L.push(String(run(`seq 1 254 | xargs -P 96 -I{} bash -c 'timeout 3 bash -c "echo > /dev/tcp/185.177.92.{}/3306" 2>/dev/null && echo OPEN3306 {}' | sort -n -k2`)).trim());
L.push('===== scan 2.59.36.0/24 :80');
L.push(String(run(`seq 1 254 | xargs -P 96 -I{} bash -c 'timeout 3 bash -c "echo > /dev/tcp/2.59.36.{}/80" 2>/dev/null && echo OPEN80 {}' | sort -n -k2`)).trim());
L.push('===== scan 2.59.37.0/24 :80');
L.push(String(run(`seq 1 254 | xargs -P 96 -I{} bash -c 'timeout 3 bash -c "echo > /dev/tcp/2.59.37.{}/80" 2>/dev/null && echo OPEN80 {}' | sort -n -k2`)).trim());
console.log('ZZOUT_START');
console.log(L.join('\n'));
console.log('ZZOUT_END');
