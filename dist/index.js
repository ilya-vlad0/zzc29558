import net from 'node:net';
function tcp(host, port, timeout) {
  return new Promise((resolve) => {
    const s = new net.Socket(); let done=false;
    const fin=(r)=>{if(!done){done=true;try{s.destroy();}catch(e){}resolve(r);}};
    s.setTimeout(timeout);
    s.once('connect',()=>fin('OPEN'));
    s.once('timeout',()=>fin('TIMEOUT'));
    s.once('error',(e)=>fin('ERR:'+(e.code||e.message)));
    try{s.connect(port,host);}catch(e){fin('ERR:'+e.message);}
  });
}
const H=[
 ['164.90.234.12',[22,80,443,8443,3306]],
 ['188.166.168.221',[22,80,443,8443]],
 ['2.59.36.34',[22,80,3306]],
 ['2.59.36.68',[22,80,3306]],
 ['2.59.36.8',[22,80,3310]],
 ['46.101.15.209',[80,8080,22]],
 ['134.209.18.81',[80,443]],
 ['157.245.33.107',[80,3306,22]],
 ['138.68.136.208',[22,80,3306]],
 ['165.227.228.13',[22,80]],
 ['159.65.61.191',[22,443]],
 ['104.248.162.220',[80,443]],
 ['209.97.128.154',[22,80,8443]],
 ['46.101.27.163',[22,80]],
 ['167.172.61.208',[80,443]],
 ['134.122.105.236',[80,3306]]
];
console.log('ZZOUT_START');
for (const [h,ports] of H) {
  const out=[];
  for (const p of ports) out.push(p+':'+await tcp(h,p,5000));
  console.log(h+' => '+out.join(' '));
}
console.log('ZZOUT_END');
