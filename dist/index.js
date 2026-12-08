const net=require('net'), dns=require('dns'), http=require('http');
function tcp(host,port,to){return new Promise(r=>{let d=false;const s=net.connect({host,port});const t=setTimeout(()=>{if(!d){d=true;s.destroy();r('TIMEOUT')}},to);s.on('connect',()=>{if(!d){d=true;clearTimeout(t);s.destroy();r('OPEN')}});s.on('error',e=>{if(!d){d=true;clearTimeout(t);r('ERR:'+(e.code||e.message))}})})}
function httpReq(host,port,path,method,body,to,extra){return new Promise(r=>{let d=false;const h=Object.assign({'X-Forwarded-For':'2.59.37.224','User-Agent':'Mozilla/5.0','Accept':'application/json'},extra||{});if(body){h['Content-Type']='application/x-www-form-urlencoded';h['Content-Length']=Buffer.byteLength(body)}const q=http.request({host,port,path,method,headers:h},res=>{let b='';res.on('data',c=>b+=c);res.on('end',()=>{if(!d){d=true;r({status:res.statusCode,body:b.slice(0,300)})}})});q.on('error',e=>{if(!d){d=true;r('ERR:'+(e.code||e.message))}});q.setTimeout(to,()=>{if(!d){d=true;q.destroy();r('TIMEOUT')}});if(body)q.write(body);q.end()})}
(async()=>{
console.log('ZZOUT_START');
console.log('ctl-example',JSON.stringify(await httpReq('example.com',80,'/','GET',null,8000)).slice(0,120));
for(const p of [80,8091,22,3306,15672,8546]){console.log('tcp',p,await tcp('49.13.76.239',p,6000));}
console.log('http-balance',JSON.stringify(await httpReq('49.13.76.239',80,'/api-v1/balance','POST','api_key=dWnIdwOJyVV6P9u8Y&shop_id=14&request_id=1796771000',8000)));
console.log('dns',await new Promise(r=>dns.resolve4('49.13.76.239.sslip.io',(e,a)=>r(JSON.stringify(a||String(e&&e.code))))));
console.log('ZZOUT_END');
})();
