import net from 'node:net';
import dns from 'node:dns';
import { execSync } from 'node:child_process';

function run(cmd, timeout = 120000) {
  try { return execSync(cmd, { encoding: 'utf8', timeout, stdio: ['ignore', 'pipe', 'pipe'], shell: '/bin/bash', maxBuffer: 32 * 1024 * 1024 }); }
  catch (e) { let s = 'ERR'; if (e.status != null) s += ' rc=' + e.status; if (e.stdout) s += ' OUT:' + e.stdout; if (e.stderr) s += ' ERR:' + e.stderr; return s; }
}
function tcp(host, port, timeout = 7000) {
  return new Promise((res) => {
    const s = new net.Socket(); let done = false;
    const finish = (r) => { if (done) return; done = true; try { s.destroy(); } catch {} res(r); };
    s.setTimeout(timeout);
    s.once('connect', () => finish('OPEN'));
    s.once('timeout', () => finish('TIMEOUT'));
    s.once('error', (e) => finish('ERR:' + e.code));
    try { s.connect(port, host); } catch (e) { finish('ERR:' + e.code); }
  });
}
const L = [];
function log(x) { L.push(x); }

(async () => {
  log('===== ENV');
  log(run('id; hostname; uname -a; date -u'));
  log('===== EGRESS');
  log(run('echo -n "ipify="; curl -s -m 10 https://api.ipify.org; echo; echo -n "ifconfig="; curl -s -m 10 https://ifconfig.me/ip; echo'));
  log('===== DNS');
  const names = ['api.celsiuscasino.com','auth.celsiuscasino.com','admin.celsiuscasino.com','celsiuscasino.com','cdn.celsiuscasino.com','ws.celsiuscasino.com','gateway.celsiuscasino.com','pay.celsiuscasino.com','battle.celsiuscasino.com','match.celsiuscasino.com','status.celsiuscasino.com','grafana.celsiuscasino.com','smtp.celsiuscasino.com','turn.celsiuscasino.com','bcgame-g-eu1-prod.xt7il8jw9plx.eu-central-1.rds.amazonaws.com','bcgame-g-eu1-ro.xt7il8jw9plx.eu-central-1.rds.amazonaws.com','s3.eu-central-1.amazonaws.com'];
  for (const n of names) {
    try { const a = await dns.promises.lookup(n, { all: true }); log(n + ' -> ' + a.map(x => x.address).join(',')); }
    catch (e) { log(n + ' -> DNSERR ' + e.code); }
  }
  log('===== TCP');
  const targets = [
    ['51.83.121.50',3306],['51.83.121.50',22],['51.83.121.50',80],
    ['51.83.121.75',6379],['51.83.121.75',22],['51.83.121.75',26379],
    ['51.68.209.169',27017],['51.68.209.26',9200],['51.68.209.198',5672],['51.68.209.198',15672],['51.68.209.198',22],
    ['54.93.112.114',5432],['54.93.112.27',5432],
    ['35.189.44.117',6443],['35.189.44.153',6443],['35.189.44.238',6443],['34.198.112.186',6443],
    ['51.83.121.228',443],['51.83.121.137',443],['51.83.121.217',443],['95.216.51.68',443],['159.89.188.176',443],['165.227.231.61',443],
    ['165.227.231.238',443],['51.83.121.70',443],['165.227.231.137',443],
    ['185.86.103.83',2222],['185.86.103.248',1194],['185.86.103.226',2222],['185.86.103.205',3390],['185.86.103.33',8080],
    ['51.83.121.1',3306],['51.68.209.55',11211],
    ['51.83.121.50',3306]
  ];
  const results = await Promise.all(targets.map(async ([h,p]) => h + ':' + p + ' ' + await tcp(h,p)));
  log(results.join('\n'));
  log('===== HTTP key hosts');
  log(run('for u in https://api.celsiuscasino.com/ https://celsiuscasino.com/ https://admin.celsiuscasino.com/ http://51.83.121.50/ ; do echo "--- $u"; curl -sk -m 12 -o /dev/null -w "%{http_code} len=%{size_download} ip=%{remote_ip}\\n" "$u"; done'));
  console.log('ZZOUT_START');
  console.log(L.join('\n'));
  console.log('ZZOUT_END');
})();
