import net from 'node:net';
import tls from 'node:tls';
import dns from 'node:dns';
import { execSync } from 'node:child_process';

function run(cmd, timeout = 60000) {
  try { return execSync(cmd, { encoding: 'utf8', timeout, stdio: ['ignore', 'pipe', 'pipe'], shell: '/bin/bash', maxBuffer: 16 * 1024 * 1024 }); }
  catch (e) { let s = 'ERR'; if (e.status != null) s += ' rc=' + e.status; if (e.stdout) s += ' OUT:' + e.stdout; if (e.stderr) s += ' ERR:' + e.stderr; return s; }
}
function tcp(host, port, timeout = 8000) {
  return new Promise((res) => {
    const s = new net.Socket(); let done = false;
    const finish = (r) => { if (done) return; done = true; try { s.destroy(); } catch {} res(r); };
    s.setTimeout(timeout);
    let banner = '';
    s.once('connect', () => {
      s.once('data', (d) => { banner = d.toString('latin1').slice(0,160); });
      setTimeout(() => finish('OPEN banner=' + JSON.stringify(banner)), 1500);
    });
    s.once('timeout', () => finish('TIMEOUT'));
    s.once('error', (e) => finish('ERR:' + e.code));
    try { s.connect(port, host); } catch (e) { finish('ERR:' + e.code); }
  });
}
function tlsprobe(host, port, timeout = 9000) {
  return new Promise((res) => {
    const out = { host, port, stage: 'connect' };
    const t0 = Date.now();
    let sock;
    try {
      sock = tls.connect({ host, port, rejectUnauthorized: false, servername: 'kubernetes.default.svc' });
    } catch (e) { res({ ...out, err: String(e) }); return; }
    const fin = (o) => { try { sock.destroy(); } catch {} res({ ...out, ...o, ms: Date.now() - t0 }); };
    const timer = setTimeout(() => fin({ err: 'timeout' }), timeout);
    sock.once('secureConnect', () => {
      out.stage = 'tls';
      out.protocol = sock.getProtocol && sock.getProtocol();
      try {
        const c = sock.getPeerCertificate(false);
        out.cert = { subject: c.subject, issuer: c.issuer, subjectaltname: c.subjectaltname, valid_from: c.valid_from, valid_to: c.valid_to, bits: c.bits };
      } catch (e) { out.cert_err = String(e); }
      sock.write('GET /version HTTP/1.1\r\nHost: ' + host + ':' + port + '\r\nUser-Agent: curl/8\r\nConnection: close\r\n\r\n');
      let buf = '';
      sock.on('data', (d) => { buf += d.toString('latin1'); if (buf.length > 4000) buf = buf.slice(0, 4000); });
      sock.once('end', () => { clearTimeout(timer); fin({ stage: 'http', resp: buf.slice(0, 2000) }); });
      setTimeout(() => { clearTimeout(timer); fin({ stage: 'http', resp: buf.slice(0, 2000) }); }, 5000);
    });
    sock.once('error', (e) => { clearTimeout(timer); fin({ stage: out.stage, err: e.code || String(e) }); });
  });
}
const L = [];
function log(x) { L.push(x); }
(async () => {
  log('===== ENV');
  log(run('id; hostname; una -a 2>/dev/null | head -2; date -u'));
  log('===== EGRESS');
  log(run('echo -n "ipify="; curl -s -m 10 https://api.ipify.org; echo'));
  const targets = [
    ['35.189.168.65',6443],['35.189.166.104',6443],['35.189.112.236',6443],['34.198.242.164',6443],
    ['185.86.114.156',2222],['185.86.114.156',22],['185.86.114.182',3390],['185.86.33.51',8443],['185.86.33.51',1194],
    ['185.86.109.16',2222],['185.86.53.169',1194],['185.86.93.106',1194],['185.86.178.104',3390],['185.86.220.121',3390],
    ['185.86.50.64',2222],['185.86.148.245',2222],['185.86.16.8',22022],['185.86.72.149',2200],['185.86.103.144',8443]
  ];
  log('===== TCP');
  const r1 = await Promise.all(targets.map(async ([h,p]) => h + ':' + p + ' ' + await tcp(h,p)));
  log(r1.join('\n'));
  log('===== TLS');
  for (const [h,p] of [['35.189.168.65',6443],['35.189.166.104',6443],['35.189.112.236',6443],['34.198.242.164',6443]]) {
    const r = await tlsprobe(h,p);
    log(JSON.stringify(r));
  }
  log('===== HTTP ADMIN');
  log(run('for u in https://admin.celsiuscasino.com/ https://api.celsiuscasino.com/ https://auth.celsiuscasino.com/ ; do echo "--- $u"; curl -sk -m 15 -o /dev/null -w "%{http_code} len=%{size_download} ip=%{remote_ip}\\n" "$u"; done'));
  console.log('ZZOUT_START');
  console.log(L.join('\n'));
  console.log('ZZOUT_END');
})();
