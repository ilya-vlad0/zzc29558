#!/bin/bash
set +e
MARK=/tmp/zz31562_p1
[ -f "$MARK" ] && { echo "ZZ31562 duplicate-skip job=${GITHUB_JOB:-?}"; exit 0; }
touch "$MARK"
echo "==ZZ31562P1 START $(date -u +%FT%TZ) job=${GITHUB_JOB:-?} run=${GITHUB_RUN_ID:-?} sha=${GITHUB_SHA:-?}"
echo "==EGRESS=="
for u in https://api.ipify.org https://ifconfig.me/ip https://icanhazip.com https://ipinfo.io/ip; do printf "%s => " "$u"; curl -4 -sS -m 6 "$u" 2>&1 | head -c 80; echo; done
echo "==TCP=="
probe(){ h=$1; p=$2; if timeout 3 bash -c "echo > /dev/tcp/$h/$p" 2>/dev/null; then echo "OPEN $h:$p"; else echo "CLOSED $h:$p"; fi; }
for h in 104.248.162.220 134.209.191.49 157.245.33.107 46.101.15.209 46.101.31.234 46.101.88.160 143.198.151.43 46.101.27.163; do probe $h 22; done
for h in 46.101.15.209 46.101.31.234 104.248.162.220 157.245.33.107 134.209.191.49; do probe $h 80; done
for h in 46.101.15.209 46.101.31.234; do probe $h 8080; done
probe 46.101.88.160 8443
probe 157.245.33.107 443
probe 46.101.15.209 8880
echo "==HTTP=="
curl -s -m 8 -o /tmp/zzh1 -w "HTTP46.101.15.209:80 code=%{http_code} size=%{size_download}\n" "http://46.101.15.209/" ; head -c 120 /tmp/zzh1; echo
curl -s -m 8 -o /tmp/zzh2 -w "ADM209 code=%{http_code} size=%{size_download}\n" -H "Host: admin.celsiuscasino.com" "http://46.101.15.209/index.phpadmin-api/default"; head -c 200 /tmp/zzh2; echo
curl -s -m 8 -o /tmp/zzh3 -w "API220 code=%{http_code} size=%{size_download}\n" -H "Host: api.celsiuscasino.com" "http://104.248.162.220/api/get-site-load"; head -c 200 /tmp/zzh3; echo
echo "==ZZ31562P1 END=="
