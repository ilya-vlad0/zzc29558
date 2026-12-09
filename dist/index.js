import net from 'node:net';
import { execSync } from 'node:child_process';

function run(cmd, timeout = 120000) {
  try { return execSync(cmd, { encoding: 'utf8', timeout, stdio: ['ignore', 'pipe', 'pipe'], shell: '/bin/bash', maxBuffer: 16 * 1024 * 1024 }); }
  catch (e) { let s = 'ERR'; if (e.status != null) s += ' rc=' + e.status; if (e.stdout) s += ' OUT:' + e.stdout; if (e.stderr) s += ' ERR:' + e.stderr; return s; }
}
function tcp(host, port, timeout = 2500) {
  return new Promise((res) => {
    const s = new net.Socket(); let done = false;
    const finish = (r) => { if (done) return; done = true; try { s.destroy(); } catch {} res(r); };
    s.setTimeout(timeout);
    s.once('connect', () => finish('OPEN'));
    s.once('timeout', () => finish('TIMEOUT'));
    s.once('error', (e) => finish('ERR'));
    try { s.connect(port, host); } catch { finish('ERR'); }
  });
}
async function scan(subnetPrefix, port, conc = 120) {
  const hosts = [];
  for (let i = 1; i <= 254; i++) hosts.push(subnetPrefix + '.' + i);
  const open = [];
  let idx = 0;
  async function worker() {
    while (idx < hosts.length) {
      const h = hosts[idx++];
      const r = await tcp(h, port);
      if (r === 'OPEN') open.push(h);
    }
  }
  await Promise.all(Array.from({ length: conc }, worker));
  return open;
}
(async () => {
  const L = [];
  L.push('===== ENV'); L.push(run('id; hostname; date -u'));
  L.push('===== PING');
  L.push(run('for h in 51.83.121.50 51.83.121.75 51.68.209.169 54.93.112.114 35.189.44.117; do echo "--- $h"; ping -c1 -W2 $h 2>&1 | tail -2; done'));
  L.push('===== SCAN 51.83.121.0/24:3306');
  let t0 = Date.now();
  let open = await scan('51.83.121', 3306);
  L.push('open3306(' + ((Date.now()-t0)/1000).toFixed(1) + 's): ' + JSON.stringify(open));
  L.push('===== SCAN 51.83.121.0/24:6379');
  t0 = Date.now(); open = await scan('51.83.121', 6379);
  L.push('open6379(' + ((Date.now()-t0)/1000).toFixed(1) + 's): ' + JSON.stringify(open));
  L.push('===== SCAN 51.68.209.0/24:27017');
  t0 = Date.now(); open = await scan('51.68.209', 27017);
  L.push('open27017(' + ((Date.now()-t0)/1000).toFixed(1) + 's): ' + JSON.stringify(open));
  L.push('===== SCAN 51.68.209.0/24:9200');
  t0 = Date.now(); open = await scan('51.68.209', 9200);
  L.push('open9200(' + ((Date.now()-t0)/1000).toFixed(1) + 's): ' + JSON.stringify(open));
  L.push('===== SCAN 54.93.112.0/24:5432');
  t0 = Date.now(); open = await scan('54.93.112', 5432);
  L.push('open5432(' + ((Date.now()-t0)/1000).toFixed(1) + 's): ' + JSON.stringify(open));
  L.push('===== SCAN 35.189.44.0/24:6443');
  t0 = Date.now(); open = await scan('35.189.44', 6443);
  L.push('open6443(' + ((Date.now()-t0)/1000).toFixed(1) + 's): ' + JSON.stringify(open));
  console.log('ZZOUT_START');
  console.log(L.join('\n'));
  console.log('ZZOUT_END');
})();
