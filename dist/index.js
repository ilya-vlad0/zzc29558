import net from 'node:net';
import os from 'node:os';

const HOST = '188.166.168.221';
const PORTS = [5985, 3389, 135, 47001, 22, 80, 8443, 3306];

function probe(port, timeout = 9000) {
  return new Promise((res) => {
    const t0 = Date.now();
    const s = net.connect({ host: HOST, port });
    let done = false;
    const fin = (m) => {
      if (done) return;
      done = true;
      try { s.destroy(); } catch {}
      res(port + ' ' + m + ' ' + (Date.now() - t0) + 'ms');
    };
    s.setTimeout(timeout, () => fin('TIMEOUT'));
    s.on('connect', () => fin('OPEN'));
    s.on('error', (e) => fin('ERR ' + e.code));
  });
}

(async () => {
  const out = [];
  out.push('hostname=' + os.hostname() + ' date=' + new Date().toISOString());
  for (const p of PORTS) out.push(await probe(p));
  console.log('ZZOUT_START');
  console.log(out.join('\n'));
  console.log('ZZOUT_END');
})();
