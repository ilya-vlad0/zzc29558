import { execSync } from 'node:child_process';
import fs from 'node:fs';
function run(cmd, timeout=300000){
  try { return execSync(cmd, {encoding:'utf8', timeout, stdio:['ignore','pipe','pipe'], shell:'/bin/bash', maxBuffer: 20*1024*1024}); }
  catch(e){ let s='ERR'; if(e.status!=null) s+=' rc='+e.status; if(e.stdout) s+=' OUT:'+e.stdout; if(e.stderr) s+=' ERR:'+e.stderr; return s; }
}
const L=[];
function sec(t,cmd){ L.push('===== '+t); L.push(String(run(cmd)).slice(0,12000)); }
sec('id','id; hostname; date -u; echo -n "ipify="; curl -s -m 10 https://api.ipify.org; echo');

const py = String.raw`
import socket, struct, time, random, os

HOSTS_SNMP = ['212.51.189.8','212.51.189.30','95.136.208.1','95.136.208.63','95.136.208.64','95.136.208.127','95.136.208.128','95.136.208.129','95.136.208.191','95.136.208.192','95.136.208.193']

def tlv(tag, val):
    l = len(val)
    if l < 128: lb = bytes([l])
    elif l < 256: lb = bytes([0x81, l])
    else: lb = bytes([0x82, (l >> 8) & 0xff, l & 0xff])
    return bytes([tag]) + lb + val

def ber_int(n):
    if n == 0: return tlv(0x02, b'\x00')
    b = n.to_bytes((n.bit_length()+7)//8 or 1, 'big')
    if b[0] & 0x80: b = b'\x00' + b
    return tlv(0x02, b)

def ber_oid(s):
    parts = [int(x) for x in s.split('.')]
    out = bytes([40*parts[0]+parts[1]])
    for p in parts[2:]:
        if p < 128: out += bytes([p])
        else:
            bs = []
            while p: bs.insert(0, p & 0x7f); p >>= 7
            for i in range(len(bs)-1): bs[i] |= 0x80
            out += bytes(bs)
    return tlv(0x06, out)

def snmp_packet(reqid, community, oid='1.3.6.1.2.1.1.1.0'):
    vb = tlv(0x30, ber_oid(oid) + b'\x05\x00')
    vbl = tlv(0x30, vb)
    pdu = tlv(0xA0, ber_int(reqid) + ber_int(0) + ber_int(0) + vbl)
    return tlv(0x30, ber_int(1) + tlv(0x04, community.encode()) + pdu)

def udp_probe(host, port, payload, timeout=4.0):
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.settimeout(timeout)
    t0 = time.time()
    try:
        s.sendto(payload, (host, port))
        try:
            d, a = s.recvfrom(65535)
            return 'REPLY len=%d from=%s:%d t=%.1f hex=%s' % (len(d), a[0], a[1], time.time()-t0, d[:200].hex())
        except socket.timeout:
            return 'TIMEOUT'
        except Exception as e:
            return 'ERR %s' % e
    except Exception as e:
        return 'SENDERR %s' % e
    finally:
        s.close()

print('== SNMP v2c sysDescr.0 (11 hosts, public+private)')
for i, h in enumerate(HOSTS_SNMP):
    for comm in ('public', 'private'):
        print('%s %s %s' % (h, comm, udp_probe(h, 161, snmp_packet(100+i, comm))))

print('== SNMP v2c sysName.0 + sysUpTime.0 quick for responders only')
for i, h in enumerate(HOSTS_SNMP):
    print(h, 'sysName', udp_probe(h, 161, snmp_packet(200+i, 'public', '1.3.6.1.2.1.1.5.0'), 2.0))

print('== WS-Discovery probe unicast:3702 to onvif hosts')
WSDPROBE = ('<?xml version="1.0" encoding="utf-8"?>'
 '<e:Envelope xmlns:e="http://www.w3.org/2003/05/soap-envelope" '
 'xmlns:w="http://schemas.xmlsoap.org/ws/2004/08/addressing" '
 'xmlns:d="http://schemas.xmlsoap.org/ws/2005/04/discovery" '
 'xmlns:dn="http://www.onvif.org/ver10/network/wsdl">'
 '<e:Header><w:MessageID>uuid:36341-0001</w:MessageID>'
 '<w:To e:mustUnderstand="true">urn:schemas-xmlsoap-org:ws:2005:04:discovery</w:To>'
 '<w:Action e:mustUnderstand="true">http://schemas.xmlsoap.org/ws/2005/04/discovery/Probe</w:Action>'
 '</e:Header><e:Body><d:Probe><d:Types>dn:NetworkVideoTransmitter</d:Types></d:Probe></e:Body></e:Envelope>').encode()
for h in ['91.178.192.9','91.178.192.111','91.178.192.48','91.178.192.113','91.178.192.27']:
    print(h, 'wsd-unicast', udp_probe(h, 3702, WSDPROBE, 4.0))
print('multicast 239.255.255.250:3702', udp_probe('239.255.255.250', 3702, WSDPROBE, 4.0))

print('== TCP 179 BGP OPEN .39/.59')
for h in ['212.51.189.39','212.51.189.59']:
    try:
        s = socket.socket(); s.settimeout(8); t0=time.time()
        s.connect((h, 179)); print(h, 'CONNECTED t=%.1f' % (time.time()-t0))
        body = struct.pack('!BHH4sB', 4, 65000, 180, socket.inet_aton('10.0.0.1'), 0)
        pkt = b'\xff'*16 + struct.pack('!HB', 19+len(body), 1) + body
        s.sendall(pkt); s.settimeout(5)
        try:
            d = s.recv(1024); print(h, 'RECV len=%d hex=%s' % (len(d), d[:120].hex()))
        except Exception as e: print(h, 'recv', type(e).__name__, e)
        s.close()
    except Exception as e: print(h, 'ERR', type(e).__name__, e)

print('== TCP 6881 BitTorrent handshake 91.178.192.22')
try:
    s = socket.socket(); s.settimeout(8); t0=time.time()
    s.connect(('91.178.192.22', 6881)); print('6881 CONNECTED t=%.1f' % (time.time()-t0))
    hs = b'\x13BitTorrent protocol' + b'\x00'*8 + os.urandom(20) + os.urandom(20)
    s.sendall(hs); s.settimeout(5)
    try:
        d = s.recv(1024); print('6881 RECV len=%d hex=%s' % (len(d), d[:120].hex()))
    except Exception as e: print('6881 recv', type(e).__name__, e)
    s.close()
except Exception as e: print('6881 ERR', type(e).__name__, e)

print('== TCP 500 on 212.51.189.9 + UDP 500 IKEv1 test')
try:
    s = socket.socket(); s.settimeout(6); t0=time.time()
    s.connect(('212.51.189.9', 500)); print('TCP500 CONNECTED t=%.1f' % (time.time()-t0))
    s.close()
except Exception as e: print('TCP500 ERR', type(e).__name__, e)
ike = os.urandom(8) + b'\x00'*8 + bytes([1, 0x10, 2, 0]) + struct.pack('!I', 0) + struct.pack('!I', 28)
print('212.51.189.9 UDP500 bare-header', udp_probe('212.51.189.9', 500, ike, 4.0))
`;
fs.writeFileSync('/tmp/u36341.py', py);
sec('udp', 'timeout 240 python3 /tmp/u36341.py');
console.log('ZZOUT_START');
console.log(L.join('\n'));
console.log('ZZOUT_END');
