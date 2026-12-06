  /* ---------- password encryption: the same "Encrypt with Password" Excel uses (Agile, AES-256, SHA-512) ---------- */
  var SHA512=(function(){
    function isqrt(n){var x=n,y=(x+1n)/2n;while(y<x){x=y;y=(x+n/x)/2n}return x}
    function icbrt(n){var x=1n<<(BigInt(n.toString(2).length)/3n+2n),y=(2n*x+n/(x*x))/3n;while(y<x){x=y;y=(2n*x+n/(x*x))/3n}return x}
    var M64=(1n<<64n)-1n,primes=[],c=2;
    while(primes.length<80){var ok=true;for(var q=0;q<primes.length&&primes[q]*primes[q]<=c;q++)if(c%primes[q]===0){ok=false;break}if(ok)primes.push(c);c++}
    var KH=new Uint32Array(80),KL=new Uint32Array(80),IH=new Uint32Array(8),IL=new Uint32Array(8);
    primes.forEach(function(p,i){var v=icbrt(BigInt(p)<<192n)&M64;KH[i]=Number(v>>32n);KL[i]=Number(v&0xffffffffn)});
    primes.slice(0,8).forEach(function(p,i){var v=isqrt(BigInt(p)<<128n)&M64;IH[i]=Number(v>>32n);IL[i]=Number(v&0xffffffffn)});
    var WH=new Uint32Array(80),WL=new Uint32Array(80);
    function block(H,L,d,o){
      var i;
      for(i=0;i<16;i++){WH[i]=((d[o+i*8]<<24)|(d[o+i*8+1]<<16)|(d[o+i*8+2]<<8)|d[o+i*8+3])>>>0;WL[i]=((d[o+i*8+4]<<24)|(d[o+i*8+5]<<16)|(d[o+i*8+6]<<8)|d[o+i*8+7])>>>0}
      for(i=16;i<80;i++){
        var h15=WH[i-15],l15=WL[i-15],h2=WH[i-2],l2=WL[i-2];
        var s0h=((h15>>>1)|(l15<<31))^((h15>>>8)|(l15<<24))^(h15>>>7), s0l=((l15>>>1)|(h15<<31))^((l15>>>8)|(h15<<24))^((l15>>>7)|(h15<<25));
        var s1h=((h2>>>19)|(l2<<13))^((l2>>>29)|(h2<<3))^(h2>>>6), s1l=((l2>>>19)|(h2<<13))^((h2>>>29)|(l2<<3))^((l2>>>6)|(h2<<26));
        var lo=(WL[i-16]>>>0)+(s0l>>>0)+(WL[i-7]>>>0)+(s1l>>>0);
        var hi=(WH[i-16]>>>0)+(s0h>>>0)+(WH[i-7]>>>0)+(s1h>>>0)+Math.floor(lo/4294967296);
        WL[i]=lo>>>0;WH[i]=hi>>>0;
      }
      var ah=H[0],al=L[0],bh=H[1],bl=L[1],ch=H[2],cl=L[2],dh=H[3],dl=L[3],eh=H[4],el=L[4],fh=H[5],fl=L[5],gh=H[6],gl=L[6],hh=H[7],hl=L[7];
      for(i=0;i<80;i++){
        var S1h=((eh>>>14)|(el<<18))^((eh>>>18)|(el<<14))^((el>>>9)|(eh<<23)), S1l=((el>>>14)|(eh<<18))^((el>>>18)|(eh<<14))^((eh>>>9)|(el<<23));
        var chh=(eh&fh)^(~eh&gh), chl=(el&fl)^(~el&gl);
        var t1l=(hl>>>0)+(S1l>>>0)+(chl>>>0)+KL[i]+WL[i];
        var t1h=(hh>>>0)+(S1h>>>0)+(chh>>>0)+KH[i]+WH[i]+Math.floor(t1l/4294967296);t1l=t1l>>>0;t1h=t1h>>>0;
        var S0h=((ah>>>28)|(al<<4))^((al>>>2)|(ah<<30))^((al>>>7)|(ah<<25)), S0l=((al>>>28)|(ah<<4))^((ah>>>2)|(al<<30))^((ah>>>7)|(al<<25));
        var mjh=(ah&bh)^(ah&ch)^(bh&ch), mjl=(al&bl)^(al&cl)^(bl&cl);
        var t2l=(S0l>>>0)+(mjl>>>0), t2h=(S0h>>>0)+(mjh>>>0)+Math.floor(t2l/4294967296);t2l=t2l>>>0;t2h=t2h>>>0;
        hh=gh;hl=gl;gh=fh;gl=fl;fh=eh;fl=el;
        var nl=(dl>>>0)+t1l;eh=((dh>>>0)+t1h+Math.floor(nl/4294967296))>>>0;el=nl>>>0;
        dh=ch;dl=cl;ch=bh;cl=bl;bh=ah;bl=al;
        var ml=t1l+t2l;ah=(t1h+t2h+Math.floor(ml/4294967296))>>>0;al=ml>>>0;
      }
      var vh=[ah,bh,ch,dh,eh,fh,gh,hh],vl=[al,bl,cl,dl,el,fl,gl,hl];
      for(i=0;i<8;i++){var l=(L[i]>>>0)+(vl[i]>>>0);H[i]=((H[i]>>>0)+(vh[i]>>>0)+Math.floor(l/4294967296))>>>0;L[i]=l>>>0}
    }
    return function(data){
      var H=new Uint32Array(IH),L=new Uint32Array(IL),n=data.length,full=n-(n%128),i;
      for(i=0;i<full;i+=128)block(H,L,data,i);
      var rest=n-full,tail=new Uint8Array(rest<112?128:256);
      tail.set(data.subarray(full));tail[rest]=0x80;
      var bits=n*8,tl=tail.length;
      tail[tl-4]=(bits>>>24)&255;tail[tl-3]=(bits>>>16)&255;tail[tl-2]=(bits>>>8)&255;tail[tl-1]=bits&255;
      tail[tl-8]=Math.floor(n/536870912)&255;
      for(i=0;i<tl;i+=128)block(H,L,tail,i);
      var out=new Uint8Array(64);
      for(i=0;i<8;i++){out[i*8]=H[i]>>>24;out[i*8+1]=(H[i]>>>16)&255;out[i*8+2]=(H[i]>>>8)&255;out[i*8+3]=H[i]&255;out[i*8+4]=L[i]>>>24;out[i*8+5]=(L[i]>>>16)&255;out[i*8+6]=(L[i]>>>8)&255;out[i*8+7]=L[i]&255}
      return out;
    };
  })();
  function bcat(){var n=0,i;for(i=0;i<arguments.length;i++)n+=arguments[i].length;var o=new Uint8Array(n),p=0;for(i=0;i<arguments.length;i++){o.set(arguments[i],p);p+=arguments[i].length}return o}
  function le32(n){return new Uint8Array([n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255])}
  function rd32(b,o){return (b[o]|(b[o+1]<<8)|(b[o+2]<<16)|(b[o+3]<<24))>>>0}
  function utf16(s){var b=new Uint8Array(s.length*2);for(var i=0;i<s.length;i++){var c=s.charCodeAt(i);b[i*2]=c&255;b[i*2+1]=c>>8}return b}
  function toB64(a){var s='';for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s)}
  function fromB64(t){var s=atob(t),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a}
  function rnd(n){return crypto.getRandomValues(new Uint8Array(n))}
  var SUBTLE=crypto.subtle;
  async function aes(key,iv,data,dec){
    if(!data.length)return new Uint8Array(0);
    var k=await SUBTLE.importKey('raw',key,'AES-CBC',false,['encrypt','decrypt']);
    if(!dec)return new Uint8Array(await SUBTLE.encrypt({name:'AES-CBC',iv:iv},k,data)).slice(0,data.length);
    var padBlk=new Uint8Array(await SUBTLE.encrypt({name:'AES-CBC',iv:data.slice(data.length-16)},k,new Uint8Array(16).fill(16))).slice(0,16);
    return new Uint8Array(await SUBTLE.decrypt({name:'AES-CBC',iv:iv},k,bcat(data,padBlk)));
  }
  var BK={vin:[0xfe,0xa7,0xd2,0x76,0x3b,0x4b,0x9e,0x79],vval:[0xd7,0xaa,0x0f,0x6d,0x30,0x61,0x34,0x4e],key:[0x14,0x6e,0x0b,0xe7,0xab,0xac,0xd0,0xd6],hk:[0x5f,0xb2,0xad,0x01,0x0c,0xb9,0xe1,0xf6],hv:[0xa0,0x67,0x7f,0x02,0xb2,0x2c,0x84,0x33]};
  var encCache={pw:null,salt:'',spin:0,H:null};
  function pwHash(pw,salt,spin){
    var sb=toB64(salt);
    if(encCache.pw===pw&&encCache.salt===sb&&encCache.spin===spin)return encCache.H;
    var h=SHA512(bcat(salt,utf16(pw))),buf=new Uint8Array(68);
    for(var i=0;i<spin;i++){buf[0]=i&255;buf[1]=(i>>>8)&255;buf[2]=(i>>>16)&255;buf[3]=(i>>>24)&255;buf.set(h,4);h=SHA512(buf)}
    encCache={pw:pw,salt:sb,spin:spin,H:h};return h;
  }
  function bkey(H,blk,len){return SHA512(bcat(H,new Uint8Array(blk))).slice(0,len)}
  function segIv(salt,i){return SHA512(bcat(salt,le32(i))).slice(0,16)}
  async function encryptPackage(plain,pw){
    var spin=100000,pwSalt=(encCache.pw===pw&&encCache.salt)?fromB64(encCache.salt):rnd(16);
    var H=pwHash(pw,pwSalt,spin),keySalt=rnd(16),skey=rnd(32),vin=rnd(16);
    var eVin=await aes(bkey(H,BK.vin,32),pwSalt,vin),eVval=await aes(bkey(H,BK.vval,32),pwSalt,SHA512(vin)),eKey=await aes(bkey(H,BK.key,32),pwSalt,skey);
    var segs=[],size=plain.length;
    for(var i=0,o=0;o<size;i++,o+=4096){
      var ch=plain.subarray(o,Math.min(o+4096,size)),pad=new Uint8Array(Math.ceil(ch.length/16)*16);pad.set(ch);
      segs.push(await aes(skey,segIv(keySalt,i),pad));
    }
    var sizeHdr=bcat(le32(size),le32(Math.floor(size/4294967296))),pkg=bcat.apply(null,[sizeHdr].concat(segs));
    var hmacKey=rnd(64),hk=await SUBTLE.importKey('raw',hmacKey,{name:'HMAC',hash:'SHA-512'},false,['sign']);
    var hmac=new Uint8Array(await SUBTLE.sign('HMAC',hk,pkg));
    var eHk=await aes(skey,SHA512(bcat(keySalt,new Uint8Array(BK.hk))).slice(0,16),hmacKey),eHv=await aes(skey,SHA512(bcat(keySalt,new Uint8Array(BK.hv))).slice(0,16),hmac);
    var xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r\n<encryption xmlns="http://schemas.microsoft.com/office/2006/encryption" xmlns:p="http://schemas.microsoft.com/office/2006/keyEncryptor/password" xmlns:c="http://schemas.microsoft.com/office/2006/keyEncryptor/certificate"><keyData saltSize="16" blockSize="16" keyBits="256" hashSize="64" cipherAlgorithm="AES" cipherChaining="ChainingModeCBC" hashAlgorithm="SHA512" saltValue="'+toB64(keySalt)+'"/><dataIntegrity encryptedHmacKey="'+toB64(eHk)+'" encryptedHmacValue="'+toB64(eHv)+'"/><keyEncryptors><keyEncryptor uri="http://schemas.microsoft.com/office/2006/keyEncryptor/password"><p:encryptedKey spinCount="'+spin+'" saltSize="16" blockSize="16" keyBits="256" hashSize="64" cipherAlgorithm="AES" cipherChaining="ChainingModeCBC" hashAlgorithm="SHA512" saltValue="'+toB64(pwSalt)+'" encryptedVerifierHashInput="'+toB64(eVin)+'" encryptedVerifierHashValue="'+toB64(eVval)+'" encryptedKeyValue="'+toB64(eKey)+'"/></keyEncryptor></keyEncryptors></encryption>';
    var info=bcat(new Uint8Array([4,0,4,0,0x40,0,0,0]),new TextEncoder().encode(xml));
    return cfbBuild([{p:['EncryptionInfo'],d:info},{p:['EncryptedPackage'],d:pkg}].concat(dataSpaces()));
  }
  async function decryptPackage(file,pw){
    var cf=cfbRead(file),info=cf['EncryptionInfo'],pkg=cf['EncryptedPackage'];
    if(!info||!pkg){var e0=new Error('This file is protected in a way this app cannot open.');e0.code='unsupported';throw e0}
    if(!(info[0]===4&&info[2]===4)){var e1=new Error('This file uses an older kind of Excel password that this app cannot open.');e1.code='unsupported';throw e1}
    var doc=new DOMParser().parseFromString(new TextDecoder().decode(info.subarray(8)),'application/xml');
    var kd=doc.getElementsByTagName('keyData')[0],ek=doc.getElementsByTagNameNS('http://schemas.microsoft.com/office/2006/keyEncryptor/password','encryptedKey')[0];
    var di=doc.getElementsByTagName('dataIntegrity')[0];
    if(!kd||!ek||ek.getAttribute('hashAlgorithm')!=='SHA512'||ek.getAttribute('cipherAlgorithm')!=='AES'){var e2=new Error('This file uses a kind of Excel password that this app cannot open.');e2.code='unsupported';throw e2}
    var keyLen=Number(ek.getAttribute('keyBits'))/8,pwSalt=fromB64(ek.getAttribute('saltValue')),keySalt=fromB64(kd.getAttribute('saltValue'));
    var H=pwHash(pw,pwSalt,Number(ek.getAttribute('spinCount')));
    var vin=await aes(bkey(H,BK.vin,keyLen),pwSalt,fromB64(ek.getAttribute('encryptedVerifierHashInput')),true);
    var vval=await aes(bkey(H,BK.vval,keyLen),pwSalt,fromB64(ek.getAttribute('encryptedVerifierHashValue')),true);
    var chk=SHA512(vin.slice(0,16)),good=vval.length>=64;
    for(var i=0;good&&i<64;i++)if(vval[i]!==chk[i])good=false;
    if(!good){var e3=new Error('That password is not right.');e3.code='badpw';throw e3}
    var skey=(await aes(bkey(H,BK.key,keyLen),pwSalt,fromB64(ek.getAttribute('encryptedKeyValue')),true)).slice(0,keyLen);
    if(di){
      var hmacKey=await aes(skey,SHA512(bcat(keySalt,new Uint8Array(BK.hk))).slice(0,16),fromB64(di.getAttribute('encryptedHmacKey')),true);
      var hv=await aes(skey,SHA512(bcat(keySalt,new Uint8Array(BK.hv))).slice(0,16),fromB64(di.getAttribute('encryptedHmacValue')),true);
      var hk=await SUBTLE.importKey('raw',hmacKey,{name:'HMAC',hash:'SHA-512'},false,['sign']);
      var calc=new Uint8Array(await SUBTLE.sign('HMAC',hk,pkg)),same=true;
      for(var j=0;j<64;j++)if(calc[j]!==hv[j])same=false;
      if(!same){var e4=new Error('The spreadsheet looks damaged or was changed outside Excel.');e4.code='damaged';throw e4}
    }
    var size=rd32(pkg,0),out=[];
    for(var s=0,o=8;o<pkg.length;s++,o+=4096){
      out.push(await aes(skey,segIv(keySalt,s),pkg.subarray(o,Math.min(o+4096,pkg.length)),true));
    }
    return bcat.apply(null,out).slice(0,size);
  }
  function isCfb(b){return b.length>8&&b[0]===0xD0&&b[1]===0xCF&&b[2]===0x11&&b[3]===0xE0&&b[4]===0xA1&&b[5]===0xB1&&b[6]===0x1A&&b[7]===0xE1}
  /* the small "data space" streams Excel expects next to an encrypted workbook */
  function lp(s){var u=utf16(s),pad=(4-(u.length%4))%4;return bcat(le32(u.length),u,new Uint8Array(pad))}
  function dataSpaces(){
    var ver=bcat(lp('Microsoft.Container.DataSpaces'),new Uint8Array([1,0,0,0,1,0,0,0,1,0,0,0]));
    var ref=bcat(le32(0),lp('EncryptedPackage'),lp('StrongEncryptionDataSpace')),ent=bcat(le32(4+4+ref.length),le32(1),ref);
    var map=bcat(le32(8),le32(1),ent);
    var def=bcat(le32(8),le32(1),lp('StrongEncryptionTransform'));
    var tid=lp('{FF9A3F03-56EF-4613-BDD5-5A41C1D07246}');
    var prim=bcat(le32(8+tid.length),le32(1),tid,lp('Microsoft.Container.EncryptionTransform'),new Uint8Array([1,0,0,0,1,0,0,0,1,0,0,0]),le32(0),le32(0),le32(0),le32(4));
    return [{p:['\u0006DataSpaces','Version'],d:ver},{p:['\u0006DataSpaces','DataSpaceMap'],d:map},{p:['\u0006DataSpaces','DataSpaceInfo','StrongEncryptionDataSpace'],d:def},{p:['\u0006DataSpaces','TransformInfo','StrongEncryptionTransform','\u0006Primary'],d:prim}];
  }
  /* minimal Microsoft compound file (the container Excel puts around encrypted workbooks) */
  function cfbBuild(files){
    var SS=512,MS=64,END=0xFFFFFFFE,FREE=0xFFFFFFFF,FATSECT=0xFFFFFFFD;
    var ents=[{name:'Root Entry',type:5,kids:[],id:0}];
    function dir(path){var cur=ents[0];for(var i=0;i<path.length;i++){var nm=path[i],nx=cur.kids.filter(function(k){return k.name===nm})[0];if(!nx){nx={name:nm,type:1,kids:[],id:ents.length};ents.push(nx);cur.kids.push(nx)}cur=nx}return cur}
    files.forEach(function(f){var par=dir(f.p.slice(0,-1)),e={name:f.p[f.p.length-1],type:2,data:f.d,kids:[],id:ents.length};ents.push(e);par.kids.push(e)});
    var mini=[],miniFat=[],bigs=[];
    ents.forEach(function(e){
      if(e.type!==2)return;
      if(e.data.length<4096){
        e.start=miniFat.length;var n=Math.max(1,Math.ceil(e.data.length/MS));
        for(var i=0;i<n;i++)miniFat.push(i===n-1?END:miniFat.length+1);
        var pad=new Uint8Array(n*MS);pad.set(e.data);mini.push(pad);e.mini=true;
      }else bigs.push(e);
    });
    var miniStream=bcat.apply(null,mini.concat([new Uint8Array(0)])),nMiniSec=Math.ceil(miniStream.length/SS);
    var nMiniFat=Math.ceil(miniFat.length/128),nDir=Math.ceil(ents.length/4);
    var bigSecs=bigs.map(function(e){return Math.ceil(e.data.length/SS)});
    var other=nMiniFat+nDir+nMiniSec+bigSecs.reduce(function(a,b){return a+b},0),nFat=1;
    while(nFat*128<other+nFat)nFat++;
    if(nFat>109)throw new Error('The spreadsheet is too big to protect with a password.');
    var fat=new Array(nFat*128).fill(FREE),next=0,i;
    for(i=0;i<nFat;i++)fat[next++]=FATSECT;
    function chain(count){var s=next;for(var k=0;k<count;k++){fat[next]=(k===count-1)?END:next+1;next++}return s}
    var miniFatStart=nMiniFat?chain(nMiniFat):END,dirStart=chain(nDir),msStart=nMiniSec?chain(nMiniSec):END;
    bigs.forEach(function(e,k){e.start=chain(bigSecs[k])});
    var total=next,out=new Uint8Array(SS*(1+total)),dv=new DataView(out.buffer);
    out.set([0xD0,0xCF,0x11,0xE0,0xA1,0xB1,0x1A,0xE1],0);
    dv.setUint16(24,0x3E,true);dv.setUint16(26,3,true);dv.setUint16(28,0xFFFE,true);dv.setUint16(30,9,true);dv.setUint16(32,6,true);
    dv.setUint32(44,nFat,true);dv.setUint32(48,dirStart,true);dv.setUint32(56,4096,true);dv.setUint32(60,miniFatStart,true);dv.setUint32(64,nMiniFat,true);dv.setUint32(68,END,true);dv.setUint32(72,0,true);
    for(i=0;i<109;i++)dv.setUint32(76+i*4,i<nFat?i:FREE,true);
    function secOff(s){return SS*(1+s)}
    for(i=0;i<nFat;i++)for(var j=0;j<128;j++)dv.setUint32(secOff(i)+j*4,fat[i*128+j],true);
    var mfBytes=new Uint8Array(nMiniFat*SS).fill(0xFF),mdv=new DataView(mfBytes.buffer);
    miniFat.forEach(function(v,k){mdv.setUint32(k*4,v,true)});
    if(nMiniFat)out.set(mfBytes,secOff(miniFatStart));
    if(nMiniSec)out.set(miniStream,secOff(msStart));
    bigs.forEach(function(e){out.set(e.data,secOff(e.start))});
    /* directory: children of each storage form a balanced search tree ordered by name length, then letters */
    function cmp(a,b){if(a.name.length!==b.name.length)return a.name.length-b.name.length;var x=a.name.toUpperCase(),y=b.name.toUpperCase();return x<y?-1:x>y?1:0}
    ents.forEach(function(e){e.l=FREE;e.r=FREE;e.c=FREE});
    function tree(list){if(!list.length)return FREE;var m=list.length>>1,n=list[m];n.l=tree(list.slice(0,m));n.r=tree(list.slice(m+1));return n.id}
    ents.forEach(function(e){if(e.type!==2&&e.kids.length){e.kids.sort(cmp);e.c=tree(e.kids)}});
    var dirBytes=new Uint8Array(nDir*SS),ddv=new DataView(dirBytes.buffer);
    for(i=0;i<nDir*4;i++){var o=i*128,e=ents[i];
      if(!e){ddv.setUint32(o+68,FREE,true);ddv.setUint32(o+72,FREE,true);ddv.setUint32(o+76,FREE,true);continue}
      for(var c=0;c<e.name.length;c++)ddv.setUint16(o+c*2,e.name.charCodeAt(c),true);
      ddv.setUint16(o+64,(e.name.length+1)*2,true);dirBytes[o+66]=e.type;dirBytes[o+67]=1;
      ddv.setUint32(o+68,e.l,true);ddv.setUint32(o+72,e.r,true);ddv.setUint32(o+76,e.c,true);
      var st=e.type===5?(nMiniSec?msStart:END):(e.type===2?e.start:0),sz=e.type===5?miniStream.length:(e.type===2?e.data.length:0);
      ddv.setUint32(o+116,e.type===1?0:st,true);ddv.setUint32(o+120,sz,true);
    }
    out.set(dirBytes,secOff(dirStart));
    return out;
  }
  function cfbRead(b){
    var dv=new DataView(b.buffer,b.byteOffset,b.byteLength),SS=1<<dv.getUint16(30,true),MS=1<<dv.getUint16(32,true),cut=dv.getUint32(56,true),END=0xFFFFFFFE;
    function sec(s){return b.subarray(SS*(1+s),SS*(2+s))}
    var difat=[],i;
    for(i=0;i<109;i++){var v=dv.getUint32(76+i*4,true);if(v<0xFFFFFFFA)difat.push(v)}
    var dn=dv.getUint32(72,true),ds=dv.getUint32(68,true);
    while(dn>0&&ds<0xFFFFFFFA){var d=new DataView(b.buffer,b.byteOffset+SS*(1+ds),SS);for(i=0;i<SS/4-1;i++){var w=d.getUint32(i*4,true);if(w<0xFFFFFFFA)difat.push(w)}ds=d.getUint32(SS-4,true);dn--}
    var fat=[];difat.forEach(function(s){var d=new DataView(b.buffer,b.byteOffset+SS*(1+s),SS);for(var k=0;k<SS/4;k++)fat.push(d.getUint32(k*4,true))});
    function readChain(start,table,size,secSize,get){var parts=[],s=start,guard=0;while(s<0xFFFFFFFA&&guard++<1e6){parts.push(get(s));s=table[s]}return bcat.apply(null,parts.concat([new Uint8Array(0)])).slice(0,size)}
    var dirData=readChain(dv.getUint32(48,true),fat,1e9,SS,sec),ents=[];
    for(i=0;i+128<=dirData.length;i+=128){
      var q=new DataView(dirData.buffer,dirData.byteOffset+i,128),nl=Math.max(0,q.getUint16(64,true)/2-1),nm='';
      for(var c=0;c<nl;c++)nm+=String.fromCharCode(q.getUint16(c*2,true));
      ents.push({name:nm,type:dirData[i+66],start:q.getUint32(116,true),size:q.getUint32(120,true)});
    }
    var root=ents[0],miniStream=null,miniFat=[];
    function miniSec(s){if(!miniStream){miniStream=readChain(root.start,fat,root.size,SS,sec);var mf=readChain(dv.getUint32(60,true),fat,1e9,SS,sec);var m=new DataView(mf.buffer,mf.byteOffset,mf.byteLength);for(var k=0;k<mf.length/4;k++)miniFat.push(m.getUint32(k*4,true))}return miniStream.subarray(s*MS,(s+1)*MS)}
    var res={};
    ents.forEach(function(e){
      if(e.type!==2||e.name.charAt(0)==='\u0006')return;
      if(e.size<cut){miniSec(0);res[e.name]=readChain(e.start,miniFat,e.size,MS,miniSec)}
      else res[e.name]=readChain(e.start,fat,e.size,SS,sec);
    });
    return res;
  }

  async function loadFresh(){
    var f=await F.read(),bytes=f.bytes;
    wasEnc=isCfb(bytes);plainBytes=null;
    if(wasEnc){
      if(encPw===null){var le=new Error('locked');le.code='locked';throw le}
      bytes=await decryptPackage(bytes,encPw);plainBytes=bytes;
    }
    var by=await readXlsx(bytes);
    USERSHORT=NP(by.shortcuts);
    fileFmt={isApp:by.isApp,hasContent:by.hasContent,n:by.cactus.length+by.pot.length,by:by};
    lastMtime=f.mtime;rawList=flat(by);
    /* "Sold so far" changed straight in the spreadsheet (say, at the market): take them off "In stock"
       (unless that was already done there too) and add the sale and its profit, at that line's prices */
    sheetEdits=[];
    rawList.forEach(function(x){
      if(x.snapSold==null||x.snapQty==null)return;
      var d=Math.round((Number(x.soldQty)||0)-x.snapSold);if(!d)return;
      var qc=Math.round((Number(x.qty)||0)-x.snapQty);
      if(qc===0)x.qty=Math.max(0,(Number(x.qty)||0)-d);
      x.soldRev=Math.max(0,(Number(x.soldRev)||0)+d*(Number(x.price)||0));
      x.soldCost=Math.max(0,(Number(x.soldCost)||0)+d*(Number(x.cost)||0));
      sheetEdits.push((d>0?'sold '+d:'un-sold '+(-d))+' '+x.name+', now '+x.qty+' in stock');
    });
    rawList.forEach(function(x){delete x.snapSold;delete x.snapQty});
    if(OUTBOX.length)OUTBOX.forEach(function(op){try{opFn(op)()}catch(e){}});
    /* names that repeat the genus are tidied here and written back with the next change */
    var bestCat={};rawList.forEach(function(x){var c=String(x.category||'').trim();if(!c)return;var k=catKey(c),b=bestCat[k];if(!b||(/^[a-z]/.test(b)&&/^[A-Z]/.test(c)))bestCat[k]=c});
    Object.keys(bestCat).forEach(function(k){var c=bestCat[k];if(/^[a-z]/.test(c))bestCat[k]=c.charAt(0).toUpperCase()+c.slice(1)});
    rawList.forEach(function(x){var c=String(x.category||'').trim();if(c&&bestCat[catKey(c)]&&bestCat[catKey(c)]!==c)x.category=bestCat[catKey(c)]});
    rawList.forEach(function(x){var g0=x.genus||guessGenus(x.name),c0=String(x.category||'').trim()||guessCategory(x.name,g0),pn=plantName(x.name,g0,c0);if(pn.name&&(pn.name!==x.name||(pn.genus||'')!==(x.genus||''))){x.name=pn.name;x.genus=pn.genus}});
    return rawList;
  }
  async function saveRaw(){
    var bytes=await buildXlsx(rawToBy(rawList)),tries=0;
    for(;;){try{await F.write(bytes);break}catch(e){if((e&&e.code==='conflict')||++tries>=3)throw e;await new Promise(function(r){setTimeout(r,700)})}}
    lastMtime=await F.stat();lastSaved=new Date();
  }
  /* Before the first change of a session, copy the spreadsheet to a "Backups" folder next to it,
     in Backups/<year-month>/, named "<Mon> <day> <time> backup.xlsx". Nothing changed = no backup. */
  var backedUpFor=null,sessionNew=true;
  async function backupOnce(){
    if(!(IS_NATIVE||(F&&F.backup))||!F||!F.path||backedUpFor===F.path||!fileFmt.hasContent)return;
    /* a file that still has the old password is backed up without it, so the backup always opens */
    try{lastBackup=F.backup?await F.backup(wasEnc&&plainBytes?plainBytes:undefined):await window.cactusNative.backup(F.path,wasEnc&&plainBytes?plainBytes:undefined);backedUpFor=F.path;backupErr='';showBackupInfo()}
    catch(e){if(e&&e.code==='offline')return;backupErr=String(e&&e.message||e).replace(/^Error invoking remote method '[^']*': (Error: )?/,'');showBackupInfo();
      setTimeout(function(){say('Your change was saved, but the backup copy could not be made: '+backupErr,true)},50)}
  }
  function publish(){allItems=rawList.map(function(x){return mapItem(x.id,x)});loaded=true;recompute()}
  /* one change at a time: read the file, apply, save, release */
  function commit(fn,op){
    busy++;showSync();
    queue=queue.then(async function(){
      for(var att=0;;att++){
        await loadFresh();
        if(foreign()){var fe=new Error('foreign');fe.code='foreign';throw fe}
        var rv=fn();
        if(rv===false&&!OUTBOX.length){publish();return}
        if(F&&F.offline){queueOp(op);errMsg='';publish();return}
        await backupOnce();
        try{await saveRaw();break}
        catch(se){
          if(se&&se.code==='conflict'&&att<3)continue;
          if(se&&se.code==='offline'){queueOp(op);errMsg='';publish();return}
          throw se;
        }
      }
      if(OUTBOX.length){OUTBOX=[];saveOutbox()}
      errMsg='';publish();
    }).catch(function(e){fail(e);return e&&e.code==='locked'?null:loadFresh().then(publish).catch(function(){})}).then(function(){busy--;showSync()});
    return queue;
  }
  /* changes waiting on this phone while there is no signal (phone version only) */
  var OUTBOX=[];
  function outKey(){return 'sp-outbox:'+(F&&F.path||'')}
  function loadOutbox(){try{OUTBOX=JSON.parse(localStorage.getItem(outKey())||'[]')||[]}catch(e){OUTBOX=[]}}
  function saveOutbox(){try{if(OUTBOX.length)localStorage.setItem(outKey(),JSON.stringify(OUTBOX));else localStorage.removeItem(outKey())}catch(e){}}
  function queueOp(op){if(!op)return;OUTBOX.push(op);saveOutbox();showSync()}
  function opFn(op){
    return function(){
      if(op.t==='u'){var x=rawList.filter(function(r){return r.id===op.id})[0];if(!x)return false;
        Object.keys(op.send).forEach(function(k){var sv=op.send[k];if(sv.d!==undefined)x[k]=Math.max(0,(Number(x[k])||0)+sv.d);else x[k]=sv.v})}
      else if(op.t==='s'){var d=JSON.parse(JSON.stringify(op.d)),use=op.id,k=2;while(rawList.some(function(r){return r.id===use}))use=op.id+'-'+(k++);d.id=use;rawList.push(d)}
      else if(op.t==='d'){rawList=rawList.filter(function(r){return r.id!==op.id})}
      else if(op.t==='sc'){if(op.v)USERSHORT[op.k]=op.v;else delete USERSHORT[op.k]}
    };
  }
  function localUpdate(id,patch){
    var cur=allItems.filter(function(i){return i.id===id})[0];
    if(!cur||!F)return;
    var send={};
    Object.keys(patch).forEach(function(k){
      var v=patch[k];
      if(QTY_KEYS.indexOf(k)>=0){var d=(Number(v)||0)-cur[k];if(d!==0)send[k]={d:d};cur[k]=Number(v)||0}
      else{send[k]={v:v===undefined?null:v};cur[k]=v}
    });
    recompute();
    if(!Object.keys(send).length)return;
    var op={t:'u',id:id,send:send};commit(opFn(op),op);
  }
  var ref=function(id){return {
    update:function(patch){localUpdate(id,patch);return Promise.resolve()},
    set:function(data){
      if(!F)return Promise.resolve();
      var d=JSON.parse(JSON.stringify(data));d.id=id;
      allItems=allItems.filter(function(i){return i.id!==id});allItems.push(mapItem(id,d));recompute();
      var op={t:'s',id:id,d:d};commit(opFn(op),op);
      return Promise.resolve();
    },
    delete:function(){
      if(!F)return Promise.resolve();
      allItems=allItems.filter(function(i){return i.id!==id});recompute();
      var op={t:'d',id:id};commit(opFn(op),op);
      return Promise.resolve();
    }
  }};
  function potPick(acc){
    var all=allItems.filter(function(i){return i.kind==='pot'&&i.bundled}).map(function(i){return acc&&acc[i.id]||i});
    var have=all.filter(function(i){return i.qty>0}).sort(function(a,b){return collate.compare(a.name,b.name)});
    return {any:all.length>0,pot:have[0]||null};
  }
  async function usePots(n,acc){
    var pk=potPick(acc);
    if(!pk.any)return '';
    if(!pk.pot)return ' No pots left to use.';
    var pot=pk.pot,used=Math.min(n,pot.qty),left=pot.qty-used,sf=soldFields(pot,used),snap=Object.assign({},pot);
    var ok=await guard(function(){return ref(pot.id).update(Object.assign({qty:left,snoozedQty:null},sf))});
    if(!ok)return '';
    if(acc)acc[pot.id]=Object.assign({},snap,{qty:left},sf);
    return ' Used '+used+' '+pot.name+' ('+left+' left)'+(used<n?', '+(n-used)+' short':'')+'.';
  }
  function potNote(n){
    var pk=potPick();
    if(!pk.any)return '';
    return pk.pot?(' Also uses '+Math.min(n,pk.pot.qty)+' '+pk.pot.name+'.'):' There are no pots left to use.';
  }