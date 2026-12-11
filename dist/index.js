import { execSync } from 'node:child_process';

function run(cmd, timeout = 120000) {
  try {
    return execSync(cmd, { encoding: 'utf8', timeout, stdio: ['ignore', 'pipe', 'pipe'], shell: '/bin/bash', maxBuffer: 16 * 1024 * 1024 });
  } catch (e) {
    let s = 'ERR';
    if (e.status != null) s += ' rc=' + e.status;
    if (e.stdout) s += ' OUT:' + String(e.stdout).slice(0, 4000);
    if (e.stderr) s += ' ERR:' + String(e.stderr).slice(0, 2000);
    return s;
  }
}
const L = [];
function sec(t, cmd, timeout) { L.push('===== ' + t); L.push(run(cmd, timeout)); }

sec('HOST', 'id; hostname; uname -a; date -u');
sec('EGRESS', 'curl -s -m 10 https://api.ipify.org; echo; curl -s -m 10 https://ipinfo.io/ip; echo');
sec('NC209_22', "timeout 12 bash -c 'exec 3<>/dev/tcp/46.101.15.209/22; timeout 8 head -c 100 <&3' 2>&1 | xxd -p | head -3", 30000);
sec('NC209_80', 'timeout 12 bash -c \'exec 3<>/dev/tcp/46.101.15.209/80; printf "GET / HTTP/1.0\\r\\nHost: x\\r\\nConnection: close\\r\\n\\r\\n" >&3; timeout 8 head -c 400 <&3\' 2>&1 | head -c 800', 30000);
sec('CURL209', "curl -s -m 12 -o /tmp/b209 -w 'code=%{http_code} size=%{size_download}\\n' http://46.101.15.209/ 2>&1; head -c 220 /tmp/b209", 30000);
sec('NC43_22', "timeout 12 bash -c 'exec 3<>/dev/tcp/143.198.151.43/22; timeout 8 head -c 100 <&3' 2>&1 | xxd -p | head -2", 30000);
sec('SSH209', `cat > /tmp/ask.sh <<'EOF'
#!/bin/bash
echo 'y$13$MehUtw.W3H4Q3lH.C0rRIeCAEtrFfRzxOY.VMQ'
EOF
chmod +x /tmp/ask.sh
SSH_ASKPASS=/tmp/ask.sh SSH_ASKPASS_REQUIRE=force DISPLAY=:0 setsid -w ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o PreferredAuthentications=password -o PubkeyAuthentication=no -o NumberOfPasswordPrompts=1 -o ConnectTimeout=15 root@46.101.15.209 'id; hostname; date -u' 2>&1 | tail -25`, 100000);
sec('SSH43', `cat > /tmp/ask2.sh <<'EOF'
#!/bin/bash
echo 'Sdfh32kje?h6rip%oisawfdsvrf32rf222sdvsvrdvmdvlskvASNvj;s'
EOF
chmod +x /tmp/ask2.sh
SSH_ASKPASS=/tmp/ask2.sh SSH_ASKPASS_REQUIRE=force DISPLAY=:0 setsid -w ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o PreferredAuthentications=password -o PubkeyAuthentication=no -o NumberOfPasswordPrompts=1 -o ConnectTimeout=15 root@143.198.151.43 'id; hostname; curl -s -m 8 https://api.ipify.org' 2>&1 | tail -20`, 90000);

console.log('ZZOUT_START');
console.log(L.join('\n'));
console.log('ZZOUT_END');
