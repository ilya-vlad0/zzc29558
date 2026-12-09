import { execSync } from 'node:child_process';
function sh(c,to){try{return execSync(c,{timeout:to,maxBuffer:20*1024*1024,encoding:'utf8',stdio:['ignore','pipe','pipe']})}catch(e){return 'ERR:'+String(e.stdout||'')+String(e.stderr||'')+String(e.message||'')}}
console.log('ZZOUT_START');
const py = `import hmac,hashlib,time,json,subprocess
UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
PUB='290e0fd9-ad0b-4220-a162-8bb1c9d64b86'; PRIV='51e5c78b-bc00-48a5-aff5-a9282d4c08eb'
ts=str(int(time.time()))
sig=hmac.new(PRIV.encode(), ('publicKey=%s&timesstamp=%s'%(PUB,ts)).encode(), hashlib.sha256).hexdigest()
def call(url, body):
    d=dict(body); d['merchant_id']=135
    r=subprocess.run(['curl','-s','-m','25','-A',UA,'-o','-','-w','\\nHTTP=%{http_code} IP=%{remote_ip}','-X','POST',url,'-H','Content-Type: application/json','-H','Accept: application/json','-H','publicKey: '+PUB,'-H','timestamp: '+ts,'-H','signature: '+sig,'-d',json.dumps(d)],capture_output=True,text=True)
    return r.stdout[:400]
for u in ['https://app.pspcore.com/api/cpci/v1/wallets/find','https://app.pspline.com/api/cpci/v1/wallets/find','https://app.pspcore.com/api/cpma/wallets/find','https://app.pspline.com/api/cpma/wallets/find']:
    print('####',u); print(call(u,{'wallet_id':445821}))
for u in ['https://app.pspcore.com/cppm/ping','https://app.pspcore.com/cpci/ping','https://app.pspcore.com/docs/openapi.json']:
    r=subprocess.run(['curl','-s','-m','20','-A',UA,'-o','-','-w','\\nHTTP=%{http_code} IP=%{remote_ip}','-X','GET',u],capture_output=True,text=True)
    print('####',u); print(r.stdout[:250])
print('PUBIP', subprocess.run(['curl','-s','-m','10','https://ifconfig.me'],capture_output=True,text=True).stdout)
`;
console.log(sh("python3 - <<'PYEOF'\n"+py+"\nPYEOF", 240000));
console.log('ZZOUT_END');
