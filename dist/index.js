import { execSync } from 'node:child_process';
function run(cmd, timeout=120000){
  try { return execSync(cmd, {encoding:'utf8', timeout, stdio:['ignore','pipe','pipe'], shell:'/bin/bash', maxBuffer: 20*1024*1024}); }
  catch(e){ let s='ERR'; if(e.status!=null) s+=' rc='+e.status; if(e.stdout) s+=' OUT:'+e.stdout; if(e.stderr) s+=' ERR:'+e.stderr; return s; }
}
const L=[];
function sec(t,cmd){ L.push('===== '+t); L.push(String(run(cmd)).slice(0,4000)); }
sec('id','id; hostname; date -u');
sec('egress','echo -n "ipify="; curl -s -m 10 https://api.ipify.org; echo');
sec('tcp199','for p in 80 443 22 3306; do timeout 8 bash -c "echo > /dev/tcp/185.177.95.199/$p" 2>/dev/null && echo "199:$p OPEN" || echo "199:$p closed"; done');
sec('root','curl -s -m 10 -D /tmp/h1 -o /tmp/b1 -w "code=%{http_code} size=%{size_download}\\n" http://185.177.95.199/ ; head -c 200 /tmp/h1; echo; head -c 300 /tmp/b1; echo');
sec('login','curl -s -m 10 -c /tmp/cj29629 -o /tmp/login29629.html -w "code=%{http_code} size=%{size_download}\\n" http://185.177.95.199/site/login; grep -oE "<title>[^<]*|name=\"[^\"]*\"|_csrf[^>]{0,120}" /tmp/login29629.html | head -20');
sec('status','wget -qO- -T 8 http://185.177.95.199/site/login | grep -oE "name=\\\"_csrf\\\" value=\\\"[^\\\"]+\\\"" | head -1 > /tmp/tok29629.txt; echo -n "raw="; cat /tmp/tok29629.txt; echo');
sec('balance','curl -s -m 12 -o /tmp/bal29629 -w "code=%{http_code} size=%{size_download}\\n" -X POST -d "api_key=EvqvzH-d9x6Dej0gGAyB3XZoMP8FTffi&shop_id=5&request_id=29629" http://185.177.95.199/api-v1/balance; head -c 400 /tmp/bal29629; echo');
for (const p of ['site/docs','site/json-schema','debug','gii','gii/default/login','site/signup','site/register','site/forgot-password','site/reset-password','site/request-password-reset','index.php?r=site/login']) {
  sec('GET '+p,'curl -s -m 8 -o /tmp/x29629 -w "code=%{http_code} size=%{size_download} url=%{url_effective}\\n" "http://185.177.95.199/'+p+'"; grep -oE "<title>[^<]*|class=\\"site-[a-z-]+\\"|Invalid Configuration|Not Found|forbidden" /tmp/x29629 | head -3');
}
console.log('ZZOUT_START');
console.log(L.join('\n'));
console.log('ZZOUT_END');
