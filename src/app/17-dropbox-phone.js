  /* ---------- phone / web version: the spreadsheet is opened and saved straight in Dropbox ---------- */
  var DBXC=window.SP_DROPBOX||null,IS_DBX=!!DBXC&&!IS_NATIVE,dbxTok=null,dbxExp=0;
  function b64u(buf){var s='',b=new Uint8Array(buf);for(var i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
  function rnd(n){var a=new Uint8Array(n);crypto.getRandomValues(a);return b64u(a)}
  function argJson(o){return JSON.stringify(o).replace(/[\u007f-￿]/g,function(c){return '\\u'+('000'+c.charCodeAt(0).toString(16)).slice(-4)})}
  async function dbxLogin(){
    var ver=rnd(48),ch=b64u(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ver))),st=rnd(16);
    try{sessionStorage.setItem('sp-dbx-ver',ver);sessionStorage.setItem('sp-dbx-state',st)}catch(e){}
    /* force_reauthentication: Dropbox always shows its sign-in page, so you can choose which Dropbox account (a new phone may have another one saved) */
    location.href='https://www.dropbox.com/oauth2/authorize?client_id='+encodeURIComponent(DBXC.key)+'&response_type=code&code_challenge='+ch+'&code_challenge_method=S256&token_access_type=offline&scope='+encodeURIComponent('files.metadata.read files.content.read files.content.write')+'&redirect_uri='+encodeURIComponent(DBXC.redirect)+'&state='+st+'&force_reauthentication=true';
  }
  async function dbxTokenCall(body){
    var r;try{r=await fetch('https://api.dropboxapi.com/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(body).toString()})}catch(ne){var oe=new Error('No signal.');oe.code='offline';throw oe}
    /* the sign-in was cancelled at Dropbox (signed out, or unlinked in the Dropbox app settings): forget it, so Connect Dropbox shows again */
    if(!r.ok){if(body.grant_type==='refresh_token'&&(r.status===400||r.status===401)){try{localStorage.removeItem('sp-dbx-rt')}catch(e){}dbxTok=null}throw new Error('Dropbox sign-in did not work. Tap “Connect Dropbox” again.')}
    return r.json();
  }
  async function dbxFinishLogin(){
    var q=new URLSearchParams(location.search),code=q.get('code');if(!code)return false;
    var ver=null,st=null;try{ver=sessionStorage.getItem('sp-dbx-ver');st=sessionStorage.getItem('sp-dbx-state')}catch(e){}
    history.replaceState(null,'',location.pathname);
    if(!ver||q.get('state')!==st)throw new Error('Dropbox sign-in did not finish. Tap “Connect Dropbox” again.');
    var j=await dbxTokenCall({code:code,grant_type:'authorization_code',code_verifier:ver,client_id:DBXC.key,redirect_uri:DBXC.redirect});
    if(j.refresh_token){try{localStorage.setItem('sp-dbx-rt',j.refresh_token)}catch(e){}}
    dbxTok=j.access_token;dbxExp=Date.now()+((j.expires_in||14400)-120)*1000;return true;
  }
  function dbxLinked(){try{return !!localStorage.getItem('sp-dbx-rt')}catch(e){return false}}
  async function dbxToken(force){
    if(dbxTok&&!force&&Date.now()<dbxExp)return dbxTok;
    var rt=null;try{rt=localStorage.getItem('sp-dbx-rt')}catch(e){}
    if(!rt){var ne=new Error('Connect Dropbox first.');ne.code='nologin';throw ne}
    var j=await dbxTokenCall({grant_type:'refresh_token',refresh_token:rt,client_id:DBXC.key});
    dbxTok=j.access_token;dbxExp=Date.now()+((j.expires_in||14400)-120)*1000;return dbxTok;
  }
  async function dbxCall(host,endpoint,arg,body,isContent){
    for(var tries=0;tries<2;tries++){
      var tok=await dbxToken(tries>0),h={Authorization:'Bearer '+tok};
      var opt={method:'POST',headers:h};
      if(isContent){h['Dropbox-API-Arg']=argJson(arg);if(body!==undefined){h['Content-Type']='application/octet-stream';opt.body=body}}
      else{h['Content-Type']='application/json';opt.body=JSON.stringify(arg)}
      var r;try{r=await fetch('https://'+host+'.dropboxapi.com/2/'+endpoint,opt)}catch(ne){var oe=new Error('No signal.');oe.code='offline';throw oe}
      if(r.status===401&&tries===0)continue;
      if(!r.ok){var t='';try{t=await r.text()}catch(e){}
        var scope=(t.match(/required scope '([a-z.]+)'/)||t.match(/missing_scope[^a-z]*([a-z.]+\.[a-z.]+)/)||[])[1];
        if(scope||/missing_scope|required scope/.test(t)){try{localStorage.removeItem('sp-dbx-rt')}catch(x){}dbxTok=null;
          var se=new Error('Your Dropbox app is missing a permission'+(scope?' ('+scope+')':'')+'. In the Dropbox App Console, open your app’s Permissions tab, tick files.metadata.read, files.content.read and files.content.write, click Submit, then tap Connect Dropbox here again.');se.code='scope';throw se}
        if(/disabled|not.*enabled|additional users|development/i.test(t)&&r.status<500){var de=new Error('Dropbox says this app is not allowed for this account yet. In the Dropbox App Console, open your app’s Settings and click “Enable additional users”, then try again. ('+String(t).slice(0,140)+')');throw de}
        var er=new Error(/conflict/.test(t)?'conflict':(/not_found/.test(t)?'That file is not in Dropbox any more.':'Dropbox said no ('+r.status+'): '+String(t).replace(/\s+/g,' ').slice(0,180)));if(/conflict/.test(t))er.code='conflict';if(/not_found/.test(t))er.code='notfound';throw er}
      return r;
    }
  }
  /* the last copy of the spreadsheet is kept on the phone so the app opens with no signal */
  function cachePut(path,b){try{var s='',i;for(i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));localStorage.setItem('sp-dbx-cache:'+path.toLowerCase(),btoa(s))}catch(e){}}
  function cacheGet(path){try{var v=localStorage.getItem('sp-dbx-cache:'+path.toLowerCase());if(!v)return null;var s=atob(v),b=new Uint8Array(s.length);for(var i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b}catch(e){return null}}
  /* when signal comes back, send what was waiting */
  function flushOutbox(){if(IS_DBX&&F&&OUTBOX.length&&!busy)commit(function(){})}
  if(IS_DBX){window.addEventListener('online',function(){setTimeout(flushOutbox,800)});setInterval(flushOutbox,20000)}
  function dbxFile(path,name){
    var rev=null,f={name:name||path.split('/').pop(),path:'Dropbox'+path,dbxPath:path,
      read:async function(){
        var r;try{r=await dbxCall('content','files/download',{path:path},undefined,true)}
        catch(e){if(e&&e.code==='offline'){var c=cacheGet(path);if(c){f.offline=true;return {bytes:c,mtime:'offline'}}var ne2=new Error('No signal, and this phone has no copy of the spreadsheet yet. Open it once with signal.');ne2.code='offline';throw ne2}throw e}
        f.offline=false;var meta={};try{meta=JSON.parse(r.headers.get('Dropbox-API-Result')||'{}')}catch(e){}
        var b=new Uint8Array(await r.arrayBuffer());if(b.length>50*1024*1024)throw new Error('That file is too big to be a stock list.');rev=meta.rev||null;if(!rev)rev=await f.stat();cachePut(path,b);return {bytes:b,mtime:rev}},
      stat:async function(){var r=await dbxCall('api','files/get_metadata',{path:path});var m=await r.json();return m.rev},
      write:async function(b){if(f.offline){var oe=new Error('No signal.');oe.code='offline';throw oe}var r=await dbxCall('content','files/upload',{path:path,mode:rev?{'.tag':'update',update:rev}:{'.tag':'add'},autorename:false,mute:true},b,true);var m=await r.json();rev=m.rev;cachePut(path,b)},
      backup:async function(bytes){if(f.offline){var oe=new Error('No signal.');oe.code='offline';throw oe}
        var d=new Date(),p2=function(n){return String(n).padStart(2,'0')},hh=d.getHours(),ap=hh>=12?'PM':'AM';hh=hh%12||12;
        var MO=['January','February','March','April','May','June','July','August','September','October','November','December'];
        var parts=path.split('/'),root=null;for(var i=parts.length-2;i>=1;i--){if(parts[i].toLowerCase()==='backups'){root=parts.slice(0,i+1).join('/');break}}
        if(!root)root=parts.slice(0,-1).join('/')+'/Backups';
        var month=d.getFullYear()+'-'+p2(d.getMonth()+1)+' '+MO[d.getMonth()],nm=MO[d.getMonth()].slice(0,3)+' '+p2(d.getDate())+' '+hh+'-'+p2(d.getMinutes())+' '+ap+' backup.xlsx',to=root+'/'+month+'/'+nm;
        var r=bytes?await dbxCall('content','files/upload',{path:to,mode:{'.tag':'add'},autorename:true,mute:true},bytes,true):await dbxCall('api','files/copy_v2',{from_path:path,to_path:to,autorename:true});
        var j=await r.json();var md=j.metadata||j;return month+'/'+(md.name||nm);
      }};
    return f;
  }
  /* a small Dropbox file browser for picking the spreadsheet */
  var dbxDir='';
  async function dbxBrowse(dir){
    dbxDir=dir;var box=$('dbxpick');box.hidden=false;box.innerHTML='<p class="fine">Loading your Dropbox…</p>';
    try{
      var r=await dbxCall('api','files/list_folder',{path:dir,limit:2000});var j=await r.json(),ents=j.entries||[];
      while(j.has_more){r=await dbxCall('api','files/list_folder/continue',{cursor:j.cursor});j=await r.json();ents=ents.concat(j.entries||[])}
      ents.sort(function(a,b){return (a['.tag']===b['.tag']?0:(a['.tag']==='folder'?-1:1))||a.name.localeCompare(b.name)});
      var up=dir?'<button class="btn small" type="button" data-dbx-dir="'+h(dir.split('/').slice(0,-1).join('/'))+'">‹ Back</button>':'';
      var rows=ents.filter(function(e){return e['.tag']==='folder'||/\.xlsx$/i.test(e.name)}).map(function(e){
        return e['.tag']==='folder'?'<button class="btn dbxrow" type="button" data-dbx-dir="'+h(e.path_lower)+'">📁 '+h(e.name)+'</button>':'<button class="btn dbxrow primary" type="button" data-dbx-file="'+h(e.path_display||e.path_lower)+'">📄 '+h(e.name)+'</button>'}).join('');
      box.innerHTML='<p><strong>'+h(dir?('Dropbox'+dir):'Dropbox')+'</strong></p><div class="dbxlist">'+up+(rows||'<p class="fine">No folders or spreadsheets here.</p>')+'</div>'+
        '<div class="row" style="margin-top:10px"><button class="btn" type="button" id="dbx-new">Make a new spreadsheet here</button></div>';
    }catch(e){box.innerHTML='<p class="msg err">'+h(e.message||'Could not read your Dropbox.')+'</p>';if(!dbxLinked()){$('dbx-connect').hidden=false;$('dbx-out').hidden=true}}
  }
  document.addEventListener('click',async function(e){
    var t=e.target.closest&&e.target.closest('[data-dbx-dir],[data-dbx-file],#dbx-new,#dbx-connect,#dbx-out');if(!t)return;
    if(t.id==='dbx-connect'){dbxLogin();return}
    if(t.id==='dbx-out'){t.disabled=true;(async function(){
      var waiting=false;try{for(var oi=0;oi<localStorage.length;oi++){var ok=localStorage.key(oi);if(/^sp-outbox:/.test(ok)){var ov=localStorage.getItem(ok);if(ov&&ov!=='[]')waiting=true}}}catch(x){}
      try{if(dbxLinked()){var tk=await Promise.race([dbxToken(),new Promise(function(r,j){setTimeout(function(){j(new Error('slow'))},5000)})]);
        await Promise.race([fetch('https://api.dropboxapi.com/2/auth/token/revoke',{method:'POST',headers:{Authorization:'Bearer '+tk}}),new Promise(function(r){setTimeout(r,5000)})])}}catch(x){}
      try{localStorage.removeItem('sp-dbx-rt');localStorage.removeItem('sp-dbx-path');
        if(!waiting){var ck=[];for(var ci=0;ci<localStorage.length;ci++){var kk=localStorage.key(ci);if(/^sp-dbx-cache:/.test(kk))ck.push(kk)}ck.forEach(function(k){localStorage.removeItem(k)})}}catch(x){}
      dbxTok=null;location.reload()})();return}
    if(t.hasAttribute('data-dbx-dir')){dbxBrowse(t.getAttribute('data-dbx-dir'));return}
    if(t.hasAttribute('data-dbx-file')){var fp=t.getAttribute('data-dbx-file');$('dbxpick').hidden=true;await startWith(dbxFile(fp));return}
    if(t.id==='dbx-new'){var nm=prompt('Name for the new spreadsheet','SP Inventory');if(!nm)return;nm=nm.replace(/[\\\/:*?"<>|]/g,'').trim();if(!nm)return;if(!/\.xlsx$/i.test(nm))nm+='.xlsx';
      var nf=dbxFile(dbxDir+'/'+nm);F=nf;rawList=[];try{await saveRaw();$('dbxpick').hidden=true;await startWith(nf)}catch(x){alert(x.message)}}
  });
  function showSetup(msg,reconnectName){
    $('setup').hidden=false;$('app').hidden=true;$('convert').hidden=true;
    $('setup-msg').textContent=msg||'';
    $('f-reconnect').hidden=!reconnectName;
    if(reconnectName)$('f-reconnect').textContent='Reconnect to “'+reconnectName+'”';
    if(IS_DBX){
      $('f-open').hidden=true;$('f-new').hidden=true;$('f-reconnect').hidden=true;$('setup-first').hidden=true;
      if(!DBXC.key||DBXC.key==='APP_KEY_NEEDED'){$('dbx-connect').hidden=true;$('dbx-out').hidden=true;$('setup-intro').textContent='The phone version is almost ready. It just needs its Dropbox key, which is being set up.';return}
      $('dbx-connect').hidden=dbxLinked();$('dbx-out').hidden=!dbxLinked();
      $('setup-intro').textContent=dbxLinked()?'Pick your SP Inventory spreadsheet in your Dropbox. Everyone who uses the app uses the same file.':'Connect your Dropbox, then pick your SP Inventory spreadsheet.';
      if(dbxLinked())dbxBrowse(dbxDir);
      return;
    }
    var ok=IS_NATIVE||typeof window.showOpenFilePicker==='function';
    $('f-open').disabled=!ok;$('f-new').disabled=!ok;
    if(!ok)$('setup-msg').textContent='This browser cannot save into a spreadsheet file. Open this page in Chrome or Edge on a computer, or use the downloaded desktop app.';
  }
  var XLTYPES=[{description:'Excel workbook',accept:{'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':['.xlsx']}}];
  async function pickOpen(){
    if(IS_NATIVE){var p=await window.cactusNative.open();return p?nativeFile(p):null}
    var hs=await window.showOpenFilePicker({types:XLTYPES,multiple:false});return hs&&hs[0]?fsaFile(hs[0]):null;
  }
  async function pickNew(){
    var file;
    if(IS_NATIVE){var p=await window.cactusNative.create();if(!p)return null;file=nativeFile(p)}
    else{var h=await window.showSaveFilePicker({suggestedName:'SP Inventory.xlsx',types:XLTYPES});file=fsaFile(h)}
    F=file;rawList=[];await saveRaw();return file;
  }
  async function startWith(file){
    F=file;loadOutbox();
    try{await loadFresh()}catch(e){if(e&&e.code==='locked'){askUnlock();return}F=null;showSetup('That file could not be read: '+((e&&e.message)||'')+' Pick a different one, or make a new spreadsheet.');return}
    if(IS_NATIVE){try{localStorage.setItem('cactus-xl-path',file.path)}catch(e){}}else if(IS_DBX){try{localStorage.setItem('sp-dbx-path',file.dbxPath)}catch(e){}}else{await rememberFile(file.handle)}
    if(foreign()){askConvert();return}
    db=file;$('setup').hidden=true;$('app').hidden=false;
    $('sharebtn').hidden=false;$('fname').textContent=shortPath(file);$('sharebtn').title=(file.path||file.name)+' (click for file options)';showWhere();
    if(F.path!==backedUpFor&&F.name!==backedUpFor)sessionNew=true;
    publish();startWatch();finishSheetEdits();
    try{
      var k1='sp-all-1:'+(F.path||F.name);
      if(IS_NATIVE&&canWrite&&!localStorage.getItem(k1)&&rawList.some(function(x){return Number(x.reorderAt)!==1||Number(x.reorderQty)!==1})){
        localStorage.setItem(k1,'1');
        await commit(function(){rawList.forEach(function(x){x.reorderAt=1;x.reorderQty=1;x.snoozedQty=null})});
        say('Every product is now set to Remind at 1 and Usual reorder 1.');
      }else localStorage.setItem(k1,'1');
    }catch(e){}
    /* one time: the size goes first in names ("Obesum Large" -> "Large Obesum") */
    try{
      var k3='sp-size-1:'+(F.path||F.name||F.dbxPath||'');
      if(canWrite&&!localStorage.getItem(k3)&&rawList.some(function(x){return sizeFirst(x.name)!==String(x.name||'')})){
        localStorage.setItem(k3,'1');
        await commit(function(){rawList.forEach(function(x){x.name=sizeFirst(x.name)})});
      }else localStorage.setItem(k3,'1');
    }catch(e){}
    /* fill in the genus for plants that have none, whenever the name tells it (Golden Barrel -> Echinocactus,
       Sansevieria Moonshine -> Sansevieria, Grey Ghost -> Euphorbia Lactea Grey Ghost). Ones it cannot tell stay empty. */
    try{
      var gFor=function(x){if(String(x.genus||'').trim()||catKey(x.category||'Plants')!=='plant')return null;var nm0=String(x.name||'').trim();
        if(/^gr[ae]y\s+ghost\b/i.test(nm0))return plantName(nm0,'','Plants');
        var g0='';try{g0=guessGenus(nm0)||''}catch(e){}if(!g0){var w0=nm0.split(/\s+/)[0].toLowerCase(),wh=[w0,w0.replace(/s$/,''),w0.replace(/es$/,'')].filter(function(x){return GENSET[x]})[0];if(wh)g0=capG(wh)}
        return g0?{name:nm0,genus:g0}:null};
      if(canWrite&&rawList.some(function(x){return !!gFor(x)})){
        await commit(function(){rawList.forEach(function(x){var f1=gFor(x);if(f1){x.genus=f1.genus;x.name=f1.name}})});
      }
    }catch(e){}
    /* one time: every product goes in Plants (made-up categories like "Celerys" or "Changes" are fixed) */
    try{
      var k2='sp-plants-1:'+(F.path||F.name||F.dbxPath||'');
      if(false&&canWrite&&!localStorage.getItem(k2)&&rawList.some(function(x){return String(x.category||'')!=='Plants'})){
        localStorage.setItem(k2,'1');
        var nFix=rawList.filter(function(x){return String(x.category||'')!=='Plants'}).length;
        await commit(function(){rawList.forEach(function(x){x.category='Plants'})});
        say('Every product is now in Plants ('+nFix+' fixed).');
      }else localStorage.setItem(k2,'1');
    }catch(e){}
  }
  var watching=false;
  function askUnlock(){
    $('app').hidden=true;$('setup').hidden=true;$('convert').hidden=true;$('unlock').hidden=false;$('u-pw').value='';$('u-msg').textContent='';
    setTimeout(function(){try{$('u-pw').focus()}catch(e){}},50);
  }
  async function tryUnlock(){
    var pw=$('u-pw').value;if(!pw||!F)return;
    $('u-go').disabled=true;$('u-msg').textContent='Checking…';
    encPw=pw;
    try{await loadFresh();$('unlock').hidden=true;$('u-pw').value='';await startWith(F);
      if(wasEnc&&!foreign()){await commit(function(){});say('Unlocked. The password is now removed from the spreadsheet, and a backup without a password was saved.')}}
    catch(e){
      encPw=null;
      if(e&&e.code==='badpw'){await new Promise(function(r){setTimeout(r,1000)});$('u-msg').textContent='That password is not right.';$('u-pw').select()}
      else $('u-msg').textContent=(e&&e.message)||'Could not open the file.';
    }
    $('u-go').disabled=false;
  }
  $('u-go').addEventListener('click',tryUnlock);
  $('u-pw').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();tryUnlock()}});
  function askConvert(){
    $('app').hidden=true;$('setup').hidden=true;$('unlock').hidden=true;$('convert').hidden=false;
    var by=fileFmt.by||{cactus:[],pot:[]},n=by.cactus.length+by.pot.length;
    $('cv-name').textContent=F?F.name:'';
    $('cv-found').textContent=n?('I found '+n+(n===1?' product':' products')+' in it:'):'I could not find any plants in it. Its column headings may be different from what I look for (Name, Genus, Vendor, Cost, Sell price, Quantity).';
    $('cv-list').innerHTML=by.cactus.concat(by.pot).slice(0,12).map(function(x){return '<li>'+h(x.name)+' · '+x.qty+' in stock · cost '+money(x.cost)+(x.price?' · sells '+money(x.price):'')+'</li>'}).join('')+(n>12?'<li>…and '+(n-12)+' more</li>':'');
    $('cv-go').disabled=!n;
    $('cv-go').textContent=IS_NATIVE?'Make a backup copy, then convert':'Convert it';
    $('cv-msg').textContent='';
  }
  $('cv-cancel').addEventListener('click',function(){$('convert').hidden=true;F=null;db=null;convertOk=false;try{localStorage.removeItem('cactus-xl-path')}catch(e){}showSetup('Nothing was changed in that file. Choose another spreadsheet, or make a new one and use Import to bring the old rows in.')});
  $('cv-go').addEventListener('click',async function(){
    $('cv-go').disabled=true;
    try{
      var note='';
      if(IS_NATIVE){var bk=await window.cactusNative.backup(F.path);backedUpFor=F.path;note=' A copy of the original was saved in the Backups folder next to it, as “'+bk+'”.'}
      else if(!confirm('This browser cannot make a backup copy. Make sure you have a copy of the spreadsheet first. Convert it now?')){$('cv-go').disabled=false;return}
      convertOk=true;
      await commit(function(){});
      await loadFresh();
      if(!fileFmt.isApp){convertOk=false;throw new Error('The converted file could not be checked.')}
      convertOk=false;$('convert').hidden=true;
      await startWith(F);say('Converted. Your list is now in SP Inventory’s layout.'+note);
    }catch(e){convertOk=false;$('cv-msg').textContent='Could not convert: '+((e&&e.message)||'')+' Nothing was lost.';$('cv-go').disabled=false}
  });
  function fmtTime(d){return d?d.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}):'—'}
  var watching=false;
  function finishSheetEdits(){
    if(!sheetEdits.length||!canWrite||foreign())return;
    var msg='From the spreadsheet: '+sheetEdits.join('; ')+'. Profit updated.';
    commit(function(){}).then(function(){if(!errMsg)say(msg)});
  }
  function startWatch(){
    if(watching)return;watching=true;
    async function check(){
      if(!F||busy||!$('unlock').hidden)return;
      var a=document.activeElement;if(a&&a.getAttribute&&a.getAttribute('data-f'))return;
      if(edit)return;
      try{var m=await F.stat();if(F.offline&&IS_DBX){F.offline=false;flushOutbox();return}if(m!==lastMtime){await loadFresh();publish();errMsg='';showSync();finishSheetEdits()}}catch(e){if(e&&e.code==='locked')askUnlock()}
    }
    setInterval(check,4000);window.addEventListener('focus',check);document.addEventListener('visibilitychange',function(){if(!document.hidden)check()});
    window.__cactusCheck=check;
  }
  $('f-open').addEventListener('click',async function(){try{var f=await pickOpen();if(f)await startWith(f)}catch(e){if(!e||e.name!=='AbortError')showSetup('Could not open that file. '+((e&&e.message)||''))}});
  $('f-new').addEventListener('click',async function(){try{var f=await pickNew();if(f)await startWith(f)}catch(e){if(!e||e.name!=='AbortError')showSetup('Could not make that file. '+((e&&e.message)||''))}});
  $('f-reconnect').addEventListener('click',async function(){
    try{
      var h=await recallFile();
      if(h&&await h.requestPermission({mode:'readwrite'})==='granted'){await startWith(fsaFile(h))}
      else showSetup('Permission was not given. Choose the spreadsheet again.');
    }catch(e){showSetup('Could not reconnect. Choose the spreadsheet again.')}
  });
  $('sharebtn').addEventListener('click',function(){
    $('sharebox').hidden=!$('sharebox').hidden;
    $('s-file').textContent=F?F.name:'';
    $('s-saved').textContent=lastSaved?('Last saved by this device at '+fmtTime(lastSaved)+'.'):'';
    showBackupInfo();showWhere();
  });
  function shortPath(file){
    var p=String(file&&file.path||'');if(!p)return file?file.name:'';
    var parts=p.split(/[\\\/]+/).filter(Boolean),k=-1;
    for(var i=0;i<parts.length;i++)if(/dropbox|onedrive|google ?drive|icloud/i.test(parts[i]))k=i;
    var keep=k>=0?parts.slice(k):parts.slice(-3);
    return (k>=0||parts.length<=3?'':'… / ')+keep.join(' / ');
  }
  function inCloud(p){return /dropbox|onedrive|google ?drive|icloud|CloudStorage|Mobile Documents|box sync/i.test(String(p||''))}
  function showWhere(){
    var w=$('s-where'),warn=IS_NATIVE&&F&&F.path&&!inCloud(F.path);
    if(w){w.textContent=F&&F.path?('Where it is: '+F.path):'';}
    var wb=$('s-warn');if(wb)wb.hidden=!warn;
    var lw=$('localwarn');if(lw)lw.hidden=!warn;
  }
  function showBackupInfo(){
    var el=$('s-backup');if(!el)return;
    el.textContent=backupErr?('The backup copy could not be made this time: '+backupErr):
      lastBackup?('Backup made this session: Backups › '+String(lastBackup).split('/').join(' › ')):'No backup yet this session. One is made just before your first change.';
    $('s-showbk').hidden=!IS_NATIVE;
  }
  $('s-showbk').addEventListener('click',async function(){
    if(!F||!F.path)return;
    try{var r=await window.cactusNative.showBackups(F.path);if(r)say(r,true)}catch(e){say('Could not open the Backups folder.',true)}
  });
  $('s-refresh').addEventListener('click',async function(){try{await loadFresh();publish();say('Reloaded from the spreadsheet.')}catch(e){fail(e)}});
  $('s-switch').addEventListener('click',function(){F=null;db=null;convertOk=false;backedUpFor=null;lastBackup='';backupErr='';encPw=null;try{localStorage.removeItem('cactus-xl-path')}catch(e){}showSetup('Choose the spreadsheet to use.')});
  /* "Download spreadsheet" saves a real Excel copy (.xlsx) of the current stock, never a text file. */
  dlApi={save:async function(o){
    var data=await buildXlsx(rawToBy(rawList)),name=String(o.filename||'stock.xlsx').replace(/^stock-/,'SP Inventory copy ').replace(/\.csv$/i,'')+'.xlsx';
    var b=new Blob([data],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),a=document.createElement('a');
    a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500);return {status:'saved'};
  }};
  (async function(){
    if(IS_DBX){
      try{await dbxFinishLogin()}catch(e){showSetup(e.message);return}
      var dp=null;try{dp=localStorage.getItem('sp-dbx-path')}catch(e){}
      if(dbxLinked()&&dp){try{await startWith(dbxFile(dp));return}catch(e){}}
      showSetup('');return;
    }
    if(IS_NATIVE){
      var p=null;try{p=localStorage.getItem('cactus-xl-path')}catch(e){}
      if(p){var ex=await window.cactusNative.exists(p);if(ex){await startWith(nativeFile(p));return}}
      showSetup('');return;
    }
    var h=await recallFile();
    if(h&&h.queryPermission){
      try{if(await h.queryPermission({mode:'readwrite'})==='granted'){await startWith(fsaFile(h));return}}catch(e){}
      showSetup('',h.name);return;
    }
    showSetup('');
  })();
  render();
})();
