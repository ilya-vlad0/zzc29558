import { execSync } from 'node:child_process';
function run(cmd, timeout=240000){
  try { return execSync(cmd, {encoding:'utf8', timeout, stdio:['ignore','pipe','pipe'], shell:'/bin/bash', maxBuffer: 20*1024*1024}); }
  catch(e){ let s='ERR'; if(e.status!=null) s+=' rc='+e.status; if(e.stdout) s+=' OUT:'+e.stdout; if(e.stderr) s+=' ERR:'+e.stderr; return s; }
}
const L=[];
function sec(t,cmd){ L.push('===== '+t); L.push(String(run(cmd)).slice(0,3500)); }
sec('id','id; hostname; date -u');
sec('egress','echo -n ipify=; curl -s -m 8 https://api.ipify.org; echo');
sec('tcp','for hp in 134.209.191.49:22 134.209.191.49:80 104.248.162.220:22 104.248.162.220:80 134.209.18.81:22 134.209.18.81:80 143.198.151.43:22 157.245.33.107:22 209.97.128.154:22 46.101.15.209:22 46.101.15.209:80 185.177.95.199:80; do h=${hp%:*}; p=${hp#*:}; timeout 6 bash -c "echo > /dev/tcp/$h/$p" 2>/dev/null && echo "$hp OPEN" || echo "$hp closed"; done');
sec('tools','command -v sshpass || echo nosshpass; command -v ssh; command -v python3; command -v nc');
console.log('ZZOUT_START'); console.log(L.join('\n')); console.log('ZZOUT_END');
