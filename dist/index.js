import { execSync } from 'node:child_process';

function run(cmd, timeout = 120000) {
  try {
    return execSync(cmd, { encoding: 'utf8', timeout, stdio: ['ignore', 'pipe', 'pipe'], shell: '/bin/bash', maxBuffer: 16 * 1024 * 1024 });
  } catch (e) {
    let s = 'ERR';
    if (e.status != null) s += ' rc=' + e.status;
    if (e.stdout) s += ' OUT:' + String(e.stdout).slice(0, 8000);
    if (e.stderr) s += ' ERR:' + String(e.stderr).slice(0, 3000);
    return s;
  }
}
const L = [];
function sec(t, cmd, timeout) { L.push('===== ' + t); L.push(run(cmd, timeout)); }

sec('HOST', 'id; hostname; date -u; curl -s -m 8 https://api.ipify.org; echo');

const SCAN = `python3 - <<'PY'
import socket, time, concurrent.futures as cf, json
hosts=["46.101.15.209","46.101.31.234","157.245.33.107","104.248.162.220"]
ports=[21,22,80,443,2222,3000,3306,5000,5432,5672,6379,8000,8001,8080,8081,8082,8089,8090,8443,8880,8888,9000,9001,9090,9091,9200,9443,10000,11211,12443,13306,15672,27017,33060]
targets=[(h,p) for h in hosts for p in ports]
def one(a):
    h,p=a
    t=time.time(); s=socket.socket(); s.settimeout(5)
    try:
        s.connect((h,p)); dt=time.time()-t
        out=f"{h}:{p} OPEN {dt:.2f}s"
        try:
            s.settimeout(3)
            if p in (80,8080,8081,8089,8000,8001,8888,9000,9090,3000,5000,9200,10000,8443):
                s.sendall(b"GET / HTTP/1.0\\r\\nHost: admin.celsiuscasino.com\\r\\nConnection: close\\r\\n\\r\\n")
            b=s.recv(120)
            out+=f" banner={b[:80]!r}"
        except Exception:
            out+=" nobanner"
        return out
    except Exception:
        return None
    finally:
        s.close()
with cf.ThreadPoolExecutor(max_workers=40) as ex:
    for r in ex.map(one, targets):
        if r: print(r, flush=True)
print("SCAN_DONE")
PY`;
sec('PORTSCAN', SCAN, 200000);

const SOCK = `python3 - <<'PY'
import socket, json, time
def probe(host,port,payloads,wait=4):
    for name,data in payloads:
        try:
            s=socket.socket(); s.settimeout(6); s.connect((host,port)); s.settimeout(wait)
            if data: s.sendall(data)
            chunks=[]
            t=time.time()
            try:
                while time.time()-t<wait:
                    b=s.recv(4096)
                    if not b: break
                    chunks.append(b)
            except Exception: pass
            s.close()
            out=b''.join(chunks)
            print(f"{host}:{port} [{name}] sent={len(data or b'')} recv={len(out)} {out[:300]!r}", flush=True)
        except Exception as e:
            print(f"{host}:{port} [{name}] ERR {e}", flush=True)
P=[("bare",None),
   ("json-identify", json.dumps({"type":"identify","id":"1","auth_key":"test"}).encode()),
   ("json-identify2", json.dumps({"type":"identify","id":"1','x":"y","auth_key":"test"}).encode()),
   ("http", b"GET / HTTP/1.0\\r\\nHost: x\\r\\n\\r\\n"),
   ("socketio", b"GET /socket.io/?EIO=4&transport=polling HTTP/1.0\\r\\nHost: x\\r\\n\\r\\n")]
probe("46.101.15.209",8880,P,4)
probe("46.101.15.209",8080,[("http",P[3][1])],4)
PY`;
sec('SOCKPROBE', SOCK, 120000);

console.log('ZZOUT_START');
console.log(L.join('\n'));
console.log('ZZOUT_END');
