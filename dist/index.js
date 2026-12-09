import net from 'node:net';
import tls from 'node:tls';

const L = [];
const out = (...a) => { const s = a.join(' '); L.push(s); console.log(s); };

function tcp(host, port, timeout = 7000, readFirst = false, sendText = null) {
  return new Promise((resolve) => {
    const s = new net.Socket();
    let done = false;
    let buf = Buffer.alloc(0);
    const finish = (r) => { if (!done) { done = true; try { s.destroy(); } catch (e) {} resolve(r); } };
    s.setTimeout(timeout);
    s.once('connect', () => {
      if (sendText) { try { s.write(sendText); } catch (e) {} }
      if (!readFirst && !sendText) return finish('OPEN');
      s.setTimeout(4000);
      s.once('data', (d) => { buf = Buffer.concat([buf, d]); finish('OPEN data=' + JSON.stringify(buf.slice(0, 200).toString('latin1'))); });
      s.once('timeout', () => finish('OPEN nodata'));
      s.once('error', (e) => finish('OPEN err=' + (e.code || e.message)));
    });
    s.once('timeout', () => finish('TIMEOUT'));
    s.once('error', (e) => finish('ERR:' + (e.code || e.message)));
    try { s.connect(port, host); } catch (e) { finish('ERR:' + e.message); }
  });
}

function tlsprobe(host, port, servername, request, timeout = 8000) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (r) => { if (!done) { done = true; try { s.destroy(); } catch (e) {} resolve(r); } };
    const s = tls.connect({ host, port, servername, rejectUnauthorized: false, timeout }, () => {
      try { s.write(request || ('GET / HTTP/1.1\r\nHost: ' + servername + '\r\nConnection: close\r\n\r\n')); } catch (e) {}
    });
    let buf = Buffer.alloc(0);
    s.on('data', (d) => { buf = Buffer.concat([buf, d]); if (buf.length > 400) finish('TLS data=' + JSON.stringify(buf.slice(0, 300).toString('latin1'))); });
    s.on('end', () => finish('TLS end data=' + JSON.stringify(buf.slice(0, 300).toString('latin1'))));
    s.on('timeout', () => finish('TLS TIMEOUT'));
    s.on('error', (e) => finish('TLS ERR:' + (e.code || e.message)));
  });
}

const probes = [
  ['116.203.36.126', 80, false], ['116.203.36.126', 443, false], ['116.203.36.126', 22, true],
  ['185.177.92.27', 22, true], ['185.177.92.27', 3306, true], ['185.177.92.27', 80, false], ['185.177.92.27', 8888, false],
  ['195.201.239.152', 22, true], ['195.201.239.152', 80, false],
  ['94.101.118.43', 22, false], ['94.101.118.43', 80, false],
  ['2.59.36.68', 22, true], ['2.59.36.68', 80, false],
  ['95.216.184.110', 22, true], ['95.216.184.110', 80, false], ['95.216.184.110', 443, false],
  ['157.90.172.173', 22, true], ['157.90.172.173', 80, false], ['157.90.172.173', 443, false],
  ['5.75.184.238', 22, true], ['5.75.184.238', 443, false], ['5.75.184.238', 25, true],
  ['185.177.95.194', 8888, false], ['185.177.95.194', 3306, true],
  ['178.105.35.149', 80, false], ['178.105.35.149', 443, false],
  ['136.243.76.138', 80, false], ['136.243.76.138', 443, false],
  ['37.27.241.242', 443, false],
];

const main = async () => {
  out('=== AZURE REACH 24776 START ' + new Date().toISOString());
  for (const [h, p, rd] of probes) {
    out('TCP ' + h + ':' + p + ' => ' + await tcp(h, p, 7000, rd));
  }
  out('HTTPGIT ' + await tcp('116.203.36.126', 80, 9000, true, 'GET /api/v4/version HTTP/1.1\r\nHost: gitlab.hotcoin.io\r\nConnection: close\r\n\r\n'));
  out('TLSGIT ' + await tlsprobe('116.203.36.126', 443, 'gitlab.hotcoin.io', 'GET /api/v4/version HTTP/1.1\r\nHost: gitlab.hotcoin.io\r\nConnection: close\r\n\r\n'));
  out('TLSEXB ' + await tlsprobe('95.216.184.110', 443, 'bo-sandbox-api.exbase.io', null));
  out('=== AZURE REACH 24776 END ' + new Date().toISOString());
  console.log('ZZOUT_START');
  console.log(L.join('\n'));
  console.log('ZZOUT_END');
};
main();
