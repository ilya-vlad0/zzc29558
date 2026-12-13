#!/bin/bash
# zz29174 fresh runner-egress verification (controlled probe)
set +e
echo "==ZZ29174 START $(date -u +%FT%TZ) host=$(hostname) run=${GITHUB_RUN_ID:-?} ev=${GITHUB_EVENT_NAME:-?}"
echo "IMDS=$(curl -s -m 4 -H Metadata:true 'http://169.254.169.254/metadata/instance/compute/location?api-version=2021-02-01&format=text' 2>/dev/null)"
echo "EGRESS=$(curl -s -m 8 https://api.ipify.org)"
probe(){ local h=$1 p=$2; if timeout 5 bash -c "echo > /dev/tcp/$h/$p" 2>/dev/null; then echo "OPEN $h:$p"; else echo "CLOSED $h:$p"; fi; }
for hp in 46.101.15.209:22 46.101.15.209:80 46.101.15.209:8080 46.101.15.209:8880 134.209.18.81:80 134.209.18.81:22 143.198.151.43:22 46.101.88.160:8443 185.177.92.60:80 49.13.76.239:80 2.59.36.34:3306; do probe ${hp%:*} ${hp#*:}; done
echo "==HTTP209=="
curl -sS -m 12 -o /tmp/zz209 -w "HTTP209 code=%{http_code} size=%{size_download}\n" -H 'Host: admin.celsiuscasino.com' http://46.101.15.209/ 2>&1
head -c 160 /tmp/zz209 2>/dev/null; echo
echo "==ZZ29174 END $(date -u +%FT%TZ)"
