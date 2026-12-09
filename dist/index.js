import https from 'node:https';
import tls from 'node:tls';
import fs from 'node:fs';

function req(url, token, timeout = 10000) {
  return new Promise((resolve) => {
    const u = new URL(url);
    const o = { hostname: u.hostname, port: u.port || 443, path: u.pathname + u.search, method: 'GET', timeout, rejectUnauthorized: false, headers: { 'Accept': 'application/json' } };
    if (token) o.headers['Authorization'] = 'Bearer ' + token;
    const r = https.request(o, (res) => {
      let d = '';
      res.on('data', (c) => d += c);
      res.on('end', () => resolve({ status: res.statusCode, body: d.slice(0, 600) }));
    });
    r.on('timeout', () => { r.destroy(); resolve({ status: 'TIMEOUT' }); });
    r.on('error', (e) => resolve({ status: 'ERR', err: e.code || String(e) }));
    r.end();
  });
}
function cert(host, port) {
  return new Promise((resolve) => {
    const s = tls.connect({ host, port, servername: host, rejectUnauthorized: false, timeout: 8000 }, () => {
      const c = s.getPeerCertificate();
      resolve({ subject: c.subject, issuer: c.issuer, san: c.subjectaltname, valid_to: c.valid_to });
      s.end();
    });
    s.on('error', (e) => resolve({ err: e.code || String(e) }));
    s.on('timeout', () => { s.destroy(); resolve({ err: 'TIMEOUT' }); });
  });
}
(async () => {
  const H = '35.189.44.165';
  const L = [];
  L.push('===== CERT');
  L.push(JSON.stringify(await cert(H, 6443)));
  L.push('===== /version noauth');
  L.push(JSON.stringify(await req('https://' + H + ':6443/version')));
  const tok = 'eyJhbGciOiJSUzI1NiIsImtpZCI6IjlON3phVzl0Uzlwc3piTFdkNU1KNFhvTExiT3RtLXdjQ3VtOUJLRkRKay0ifQ.eyJpc3MiOiJrdWJlcm5ldGVzL3NlcnZpY2VhY2NvdW50Iiwia3ViZXJuZXRlcy5pby9zZXJ2aWNlYWNjb3VudC9uYW1lc3BhY2UiOiJiY2dhbWUtZy1wcm9kIiwia3ViZXJuZXRlcy5pby9zZXJ2aWNlYWNjb3VudC9zZWNyZXQubmFtZSI6ImRlcGxveWVyLXRva2VuLXFsbzJkIiwia3ViZXJuZXRlcy5pby9zZXJ2aWNlYWNjb3VudC9zZXJ2aWNlLWFjY291bnQubmFtZSI6ImRlcGxveWVyIiwic3ViIjoic3lzdGVtOnNlcnZpY2VhY2NvdW50OmJjZ2FtZS1nLXByb2Q6ZGVwbG95ZXIifQ.4BqKGD3qH5oofZqFk0PGbgeHaKuJIpr0vz9d310wawXTrBCAIxJtboOkDcf-CcZRTyjnnOQ-OAJGnYjpy_2FxR3CH4YhArrPwN0AbzZNzibG9BFMfZyVgoRlq9F6ZMFvwpq-FL0URq-yMZEu4I1r-B-zN05AlP34yhmUvDWyNizU6wVCgQ5w4oSyQfbjD4TGpyUBJmOOVCvf7dRywCVSHvKCPovuNm1VEka9VgtB86aHHJeS73MrUyiW1eB6zGl3yotw2vQUYWPIPDz6NGDbzwZ8chAXoB8jwpIzqh3xBZrdQxA2ufw7n-dGE0sbt1dV5DgepJBQ_fbcZTsbEmPLSO';
  L.push('===== /version with canonical token');
  L.push(JSON.stringify(await req('https://' + H + ':6443/version', tok)));
  L.push('===== /api with token');
  L.push(JSON.stringify(await req('https://' + H + ':6443/api', tok)));
  L.push('===== /api/v1/namespaces with token');
  L.push(JSON.stringify(await req('https://' + H + ':6443/api/v1/namespaces', tok)));
  L.push('===== /healthz');
  L.push(JSON.stringify(await req('https://' + H + ':6443/healthz', tok)));
  console.log('ZZOUT_START');
  console.log(L.join('\n'));
  console.log('ZZOUT_END');
})();
