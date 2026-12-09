const net = require('net');
const http = require('http');

const H60 = '185.177.92.60';
const H207 = '185.177.93.207';

function tcp(host, port, timeout, readFirst) {
  return new Promise((resolve) => {
    const s = new net.Socket();
    let done = false;
    const finish = (r) => { if (!done) { done = true; try { s.destroy(); } catch (e) {} resolve(r); } };
    let buf = Buffer.alloc(0);
    s.setTimeout(timeout);
    s.once('connect', () => {
      if (!readFirst) return finish('OPEN');
      s.setTimeout(3500);
      s.once('data', (d) => { buf = Buffer.concat([buf, d]); finish('OPEN data=' + JSON.stringify(buf.slice(0, 80).toString('latin1'))); });
      s.once('timeout', () => finish('OPEN nodata'));
      s.once('error', (e) => finish('OPEN err=' + (e.code || e.message)));
    });
    s.once('timeout', () => finish('TIMEOUT'));
    s.once('error', (e) => finish('ERR:' + (e.code || e.message)));
    try { s.connect(port, host); } catch (e) { finish('ERR:' + e.message); }
  });
}

function httpGet(host, port, path, timeout) {
  return new Promise((resolve) => {
    const req = http.request({ host, port, path, method: 'GET', timeout }, (res) => {
      let n = 0; let b = '';
      res.on('data', (d) => { n += d.length; if (b.length < 160) b += d.toString().slice(0, 160); });
      res.on('end', () => resolve('HTTP ' + res.statusCode + ' bytes=' + n + ' body=' + JSON.stringify(b.slice(0, 120))));
    });
    req.on('timeout', () => { req.destroy(); resolve('TIMEOUT'); });
    req.on('error', (e) => resolve('ERR:' + (e.code || e.message)));
    req.end();
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const L = [];
  const END = Date.now() + 8 * 60 * 1000; // ~8 minutes
  L.push('=== AZURE WATCH START ' + new Date().toISOString());
  let cycle = 0;
  while (Date.now() < END) {
    cycle++;
    const rows = [];
    for (const [h, p, rd] of [[H60, 3306, true], [H60, 80, false], [H60, 22, false], [H207, 22, false], [H207, 80, false]]) {
      if (p === 80) {
        rows.push(h + ':' + p + ' ' + await httpGet(h, p, '/', 6000));
      } else {
        rows.push(h + ':' + p + ' ' + await tcp(h, p, 6000, rd));
      }
    }
    L.push('CYCLE ' + cycle + ' ' + new Date().toISOString() + ' | ' + rows.join(' | '));
    await sleep(20000);
  }
  L.push('=== AZURE WATCH END ' + new Date().toISOString() + ' cycles=' + cycle);
  console.log('ZZOUT_START');
  console.log(L.join('\n'));
  console.log('ZZOUT_END');
})();
