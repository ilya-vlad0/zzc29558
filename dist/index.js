const net = require('net');
const http = require('http');
function tcp(host, port, timeout) {
  return new Promise((resolve) => {
    const s = new net.Socket();
    let done = false;
    const finish = (r) => { if (!done) { done = true; try{s.destroy();}catch(e){} resolve(r); } };
    s.setTimeout(timeout);
    s.once('connect', () => finish('OPEN'));
    s.once('timeout', () => finish('TIMEOUT'));
    s.once('error', (e) => finish('ERR:' + (e.code || e.message)));
    try { s.connect(port, host); } catch (e) { finish('ERR:' + e.message); }
  });
}
function httpGet(host, port, path, timeout) {
  return new Promise((resolve) => {
    const req = http.request({host, port, path, method: 'GET', timeout}, (res) => {
      let n = 0; let b = '';
      res.on('data', (d) => { n += d.length; if (b.length < 200) b += d.toString().slice(0, 200); });
      res.on('end', () => resolve('HTTP ' + res.statusCode + ' bytes=' + n + ' body=' + JSON.stringify(b.slice(0,100))));
    });
    req.on('timeout', () => { req.destroy(); resolve('TIMEOUT'); });
    req.on('error', (e) => resolve('ERR:' + (e.code || e.message)));
    req.end();
  });
}
(async () => {
  const T = '67.205.181.136';
  console.log('ZZOUT_START');
  const ports = [22,80,443,3000,3306,5432,8000,8010,8888,9100];
  for (const p of ports) {
    const r = await tcp(T, p, 7000);
    console.log('TCP ' + T + ':' + p + ' => ' + r);
  }
  for (const [port, path] of [[8010,'/openapi.json'],[3000,'/login'],[8888,'/'],[8000,'/'],[80,'/']]) {
    const r = await httpGet(T, port, path, 9000);
    console.log('HTTP ' + T + ':' + port + path + ' => ' + r);
  }
  // control: known-live-launch hosts and general internet
  console.log('CTRL celsis api => ' + await tcp('104.26.14.96', 443, 6000));
  console.log('CTRL 46.101.15.209:80 => ' + await tcp('46.101.15.209', 80, 6000));
  console.log('CTRL 134.209.18.81:80 => ' + await tcp('134.209.18.81', 80, 6000));
  console.log('CTRL 2.59.36.43:22 => ' + await tcp('2.59.36.43', 22, 6000));
  console.log('CTRL example.com:80 => ' + await tcp('93.184.215.14', 80, 6000));
  console.log('ZZOUT_END');
})();
