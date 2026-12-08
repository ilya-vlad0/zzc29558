import net from 'node:net';
import https from 'node:https';

const out = [];
function log(x){ out.push(x); console.log(x); }

function tcp(host, port, ms=8000, send=null){
  return new Promise((res)=>{
    const t0=Date.now(); let done=false;
    const s=net.connect({host,port});
    function fin(v){ if(done) return; done=true; try{s.destroy();}catch(e){} res(v); }
    s.setTimeout(ms);
    s.on('connect', ()=>{ if(send){ try{s.write(send);}catch(e){} } });
    let buf=Buffer.alloc(0);
    s.on('data', d=>{ buf=Buffer.concat([buf,d]); if(buf.length>=160) fin({host,port,ok:true,ms:Date.now()-t0,banner:buf.slice(0,160).toString('latin1').replace(/[^\x20-\x7e]/g,'.')}); });
    s.on('timeout', ()=>fin({host,port,ok:false,err:'timeout',ms:Date.now()-t0}));
    s.on('error', e=>fin({host,port,ok:false,err:String(e.code||e.message),ms:Date.now()-t0}));
    s.on('close', ()=>{ if(buf.length) fin({host,port,ok:true,ms:Date.now()-t0,banner:buf.slice(0,160).toString('latin1').replace(/[^\x20-\x7e]/g,'.')}); else fin({host,port,ok:false,err:'closed',ms:Date.now()-t0}); });
    setTimeout(()=>fin({host,port,ok:false,err:'hard-timeout',ms:Date.now()-t0}), ms+500);
  });
}

async function main(){
  log('ZZTAG='+Date.now());
  const targets=[['2.59.36.78',80,true],['2.59.36.78',443,false],['2.59.36.34',80,true],['2.59.36.34',443,false],['2.59.36.34',3306,false],['2.59.36.34',3310,false],['2.59.36.8',80,true],['2.59.36.68',80,true],['2.59.36.100',80,false],['2.59.39.186',80,false],['185.177.92.60',80,false],['185.177.92.60',22,false]];
  for(const [h,p,http] of targets){
    const req = http ? `GET / HTTP/1.1\r\nHost: ${h}.sslip.io\r\nUser-Agent: Mozilla/5.0\r\nConnection: close\r\n\r\n` : null;
    const r = await tcp(h,p,7000,req);
    log('TCP '+JSON.stringify(r));
  }
  // MySQL greeting check on 3310 and 3306 explicitly (no send)
  for(const [h,p] of [['2.59.36.34',3310],['2.59.36.34',3306]]){
    const r = await tcp(h,p,7000,null);
    log('MYSQL '+JSON.stringify(r));
  }
  // HTTPS attempt
  await new Promise((res)=>{
    const req=https.request({host:'2.59.36.78.sslip.io',port:443,path:'/',method:'GET',rejectUnauthorized:false,timeout:8000},(r)=>{let b='';r.on('data',d=>b+=d);r.on('end',()=>{log('HTTPS status='+r.statusCode+' body='+b.slice(0,120).replace(/\n/g,' '));res();});});
    req.on('timeout',()=>{log('HTTPS timeout');req.destroy();res();});
    req.on('error',e=>{log('HTTPS err='+(e.code||e.message));res();});
    req.end();
  });
  log('ZZDONE23747');
}
main().catch(e=>{log('FATAL '+e); log('ZZDONE23747');});
