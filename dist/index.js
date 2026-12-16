import net from 'node:net';
import { execSync } from 'node:child_process';

function run(cmd, timeout = 60000) {
  try { return execSync(cmd, { encoding: 'utf8', timeout, stdio: ['ignore', 'pipe', 'pipe'], shell: '/bin/bash', maxBuffer: 16 * 1024 * 1024 }); }
  catch (e) { let s = 'ERR'; if (e.status != null) s += ' rc=' + e.status; if (e.stdout) s += ' OUT:' + e.stdout; if (e.stderr) s += ' ERR:' + e.stderr; return s; }
}

function tcp(host, port, timeout = 3000) {
  return new Promise((res) => {
    const s = new net.Socket(); let done = false;
    const fin = (r) => { if (done) return; done = true; try { s.destroy(); } catch {} res(r); };
    s.setTimeout(timeout);
    s.once('connect', () => fin('open'));
    s.once('timeout', () => fin('timeout'));
    s.once('error', (e) => fin('err:' + (e.code || String(e))));
    try { s.connect(port, host); } catch (e) { fin('err:' + (e.code || String(e))); }
  });
}

const IPS = [];
for (let i = 1; i <= 254; i++) IPS.push('176.59.246.' + i);
const PORTS = [22, 23, 80, 443, 1080, 3128, 3389, 7547, 8000, 8008, 8080, 8081, 8443, 8880, 8888, 9443];

(async () => {
  const L = [];
  L.push('===== ENV');
  L.push(run('id; hostname; date -u; uname -a').slice(0, 800));
  L.push('===== EGRESS');
  L.push('ipify=' + run('curl -s -m 10 https://api.ipify.org; echo').trim());
  L.push('===== CTRL');
  L.push('1.1.1.1:80 ' + await tcp('1.1.1.1', 80, 4000));
  L.push('192.0.2.1:80 ' + await tcp('192.0.2.1', 80, 2000));
  L.push('===== TRACEROUTE');
  L.push(run('command -v traceroute tracepath; (traceroute -n -w 2 -q 1 -m 12 176.59.246.1 2>&1 || true) | head -20; (tracepath -n -m 12 176.59.246.1 2>&1 || true) | head -12', 120000).slice(0, 4000));

  const tasks = [];
  for (const ip of IPS) for (const p of PORTS) tasks.push([ip, p]);
  const counts = {};
  const non = [];
  let idx = 0;
  async function lane() {
    while (true) {
      const i = idx++;
      if (i >= tasks.length) return;
      const [ip, p] = tasks[i];
      const r = await tcp(ip, p, 3000);
      counts[r] = (counts[r] || 0) + 1;
      if (r !== 'timeout') non.push(ip + ':' + p + ' ' + r);
    }
  }
  const lanes = [];
  for (let k = 0; k < 150; k++) lanes.push(lane());
  await Promise.all(lanes);
  L.push('===== SWEEP');
  L.push('COUNTS ' + JSON.stringify(counts));
  L.push('NON_TIMEOUT ' + non.length);
  for (const x of non.slice(0, 500)) L.push('NT ' + x);
  console.log('ZZOUT_START');
  console.log(L.join('\n'));
  console.log('ZZOUT_END');
})();
