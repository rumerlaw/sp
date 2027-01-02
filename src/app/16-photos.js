  /* ---- plant photos for the website ----
     Tap "📷 Photo" on a card, take or pick a photo. It is shrunk and re-drawn (which drops all hidden
     data such as GPS location), numbered 000001, 000002, ... (every photo its own number, never reused)
     and saved as "<number>.jpg" in the Dropbox folder "SP plant photos", which the website picks up.
     The number is added to the plant's "Photos" column so the website knows which plant it belongs to.
     Nothing is kept in the app. An existing photo file is never overwritten. */
  var PHOTO_DIR='/SP plant photos';
  var photoBusy=false;
  /* what happened to the last photo, shown right on that plant's card so you see it where you tapped */
  var photoNote=Object.create(null);
  function photoSay(id,text,bad){photoNote[id]={t:text,bad:!!bad};say(text,!!bad);try{render()}catch(e){}}
  function photoReady(){return !!(canWrite&&((typeof IS_DBX!=='undefined'&&IS_DBX&&typeof dbxLinked==='function'&&dbxLinked())||(window.cactusNative&&window.cactusNative.photoSave)))}
  var photoIn=document.createElement('input');photoIn.type='file';photoIn.accept='image/*';photoIn.hidden=true;
  /* on a phone this opens the camera straight away (back camera); a computer shows its normal file picker */
  if(!window.cactusNative)photoIn.setAttribute('capture','environment');document.body.appendChild(photoIn);
  var photoFor=null;
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-act="photo"]');if(!b)return;
    e.preventDefault();e.stopPropagation();
    if(photoBusy){photoSay(b.getAttribute('data-id'),'Still sending the last photo…',true);return}
    if(!photoReady()){say('Photos need the spreadsheet open from Dropbox.',true);return}
    photoFor=b.getAttribute('data-id');photoIn.value='';photoIn.click();
  },true);
  /* shrink to 2000px and re-draw as a plain JPEG: no GPS, no camera details, upright */
  async function photoJpeg(file){
    if(!file||!/^image\//i.test(file.type||'image/'))throw new Error('That is not a photo.');
    if(file.size>60*1024*1024)throw new Error('That photo is too big.');
    var bmp=null;try{bmp=await createImageBitmap(file,{imageOrientation:'from-image'})}catch(e){try{bmp=await createImageBitmap(file)}catch(e2){bmp=null}}
    if(!bmp){bmp=await new Promise(function(res,rej){var u=URL.createObjectURL(file),im=new Image();im.onload=function(){res(im)};im.onerror=function(){URL.revokeObjectURL(u);rej(new Error('This photo type can’t be read here. Try taking it again.'))};im.src=u});bmp.close=function(){URL.revokeObjectURL(bmp.src)}}
    if(!bmp.width&&bmp.naturalWidth){Object.defineProperty(bmp,'width',{value:bmp.naturalWidth});Object.defineProperty(bmp,'height',{value:bmp.naturalHeight})}
    var w=bmp.width,hh=bmp.height,s=Math.min(1,2000/Math.max(w,hh));if(!(w>0&&hh>0))throw new Error('That photo is empty.');
    var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*s));c.height=Math.max(1,Math.round(hh*s));
    var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bmp,0,0,c.width,c.height);if(bmp.close)bmp.close();
    var blob=await new Promise(function(res){c.toBlob(res,'image/jpeg',0.86)});if(!blob)throw new Error('Could not make the photo.');
    var b=new Uint8Array(await blob.arrayBuffer());if(b[0]!==0xFF||b[1]!==0xD8)throw new Error('Could not make the photo.');return b;
  }
  /* numbers already used: in the spreadsheet and in the photo folder */
  async function photoUsed(){
    var max=0;allItems.forEach(function(i){String(i.photos||'').replace(/\d{6}/g,function(n){max=Math.max(max,+n);return n})});
    var names=[];
    if(window.cactusNative&&window.cactusNative.photoList)names=await window.cactusNative.photoList();
    else{try{var r=await dbxCall('api','files/list_folder',{path:PHOTO_DIR,limit:2000});var j=await r.json();names=(j.entries||[]).map(function(e){return e.name});
      while(j.has_more){r=await dbxCall('api','files/list_folder/continue',{cursor:j.cursor});j=await r.json();names=names.concat((j.entries||[]).map(function(e){return e.name}))}}
      catch(e){if(e&&e.code!=='notfound'&&!/not_found|not in Dropbox/i.test(String(e.message)))throw e}}
    (names||[]).forEach(function(n){var m=String(n).match(/^(\d{6})\b/);if(m)max=Math.max(max,+m[1])});
    return max;
  }
  async function photoPut(num,bytes){return photoPutNamed(num+'.jpg',bytes)}
  async function photoPutNamed(name,bytes){
    if(window.cactusNative&&window.cactusNative.photoSave)return await window.cactusNative.photoSave(name,bytes);
    var r;try{r=await dbxCall('content','files/upload',{path:PHOTO_DIR+'/'+name,mode:{'.tag':'add'},autorename:false,mute:true},bytes,true)}
    catch(e){if(e&&e.code==='conflict')return 'taken';throw e}
    try{var m=await r.json();return 'Dropbox'+(m.path_display||PHOTO_DIR+'/'+name)}catch(e){return 'Dropbox'+PHOTO_DIR+'/'+name}
  }
  photoIn.addEventListener('change',async function(){
    var f=photoIn.files&&photoIn.files[0],id=photoFor;photoFor=null;if(!f||!id)return;
    var it=allItems.filter(function(i){return i.id===id})[0];if(!it){say('That plant is not in the list any more.',true);return}
    photoBusy=true;photoSay(id,'Sending the photo…');
    try{
      var bytes=await photoJpeg(f),n=await photoUsed(),num=null,where='';
      for(var t=0;t<30;t++){n++;if(n>999999)throw new Error('All photo numbers are used up.');var cand=String(n).padStart(6,'0');var r=await photoPut(cand,bytes);if(r!=='taken'){num=cand;where=r;break}}
      if(!num)throw new Error('Could not find a free photo number. Try again.');
      it=allItems.filter(function(i){return i.id===id})[0]||it;
      var list=photoNums(num+', '+String(it.photos||''));
      await guard(function(){return ref(id).update({photos:list})});
      photoSay(id,'✓ Photo '+num+' saved'+(where&&where!=='ok'?' in '+where.replace(/\//g,' › '):'')+'. It shows on the website within about 30 minutes.');
    }catch(e){photoSay(id,'The photo was not sent: '+((e&&e.message)||String(e)||'something went wrong'),true)}
    finally{photoBusy=false;photoIn.value=''}
  });
  /* the photo numbers on a card, each with a button to take it off the website (the file stays in Dropbox) */
  function photoListHtml(it){
    var ts=String(it.photos||'').match(/(?:360:)?\b\d{6}\b/g);if(!ts||!photoReady())return '';
    var firstPhoto=ts.filter(function(t){return t.indexOf('360:')<0})[0];
    return '<p class="fine photolist">On the website: '+ts.map(function(t){var n=t.slice(-6),sp=t.indexOf('360:')===0;return '<span class="pnum">'+(sp?'360° ':'')+h(n)+(!sp&&t===firstPhoto&&ts.length>1?' (main)':'')+' <button class="btn small" type="button" data-photo-off="'+h(n)+'" data-id="'+h(it.id)+'" aria-label="Take photo '+h(n)+' off the website">✕</button></span>'}).join(' ')+'</p>';
  }
  document.addEventListener('click',async function(e){
    var b=e.target.closest&&e.target.closest('[data-photo-off]');if(!b)return;
    e.preventDefault();e.stopPropagation();
    var id=b.getAttribute('data-id'),n=b.getAttribute('data-photo-off'),it=allItems.filter(function(i){return i.id===id})[0];if(!it||!/^\d{6}$/.test(n))return;
    var left=String(it.photos||'').match(/(?:360:)?\b\d{6}\b/g)||[];left=left.filter(function(x){return x.slice(-6)!==n});
    if(await guard(function(){return ref(id).update({photos:left.join(', ')})}))photoSay(id,'Photo '+n+' will come off the website at the next update. (It stays in your Dropbox.)');
  },true);

  /* ---- 360° view: film the plant turning (a turntable is easiest), the app takes 24 still frames from the
     video (48 for two turns: level, then a little higher, which lets customers tilt it), puts them together
     into one picture and sends only that to Dropbox as "<number> spin 24x1.jpg". The video itself is never sent
     or kept. The website cuts the plant out of every frame and lets customers drag to turn it. */
  var SPIN_N=24,spinFor=null,spinRings=1;
  var spinIn=document.createElement('input');spinIn.type='file';spinIn.accept='video/*';spinIn.hidden=true;
  if(!window.cactusNative)spinIn.setAttribute('capture','environment');document.body.appendChild(spinIn);
  var spinAsk=Object.create(null);
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-act="spin"],[data-spin-go]');if(!b)return;
    e.preventDefault();e.stopPropagation();
    var id=b.getAttribute('data-id');
    if(photoBusy){photoSay(id,'Still sending the last photo…',true);return}
    if(!photoReady()){photoSay(id,'360° needs the spreadsheet open from Dropbox.',true);return}
    if(b.hasAttribute('data-spin-go')){spinRings=b.getAttribute('data-spin-go')==='2'?2:1;delete spinAsk[id];spinFor=id;spinIn.value='';spinIn.click();try{render()}catch(x){}return}
    spinAsk[id]=1;photoNote[id]={t:'',bad:false,html:'<span class="spinask">Film the plant turning one full time, hands out of the picture (a turntable is easiest). '+
      '<button class="btn small" type="button" data-spin-go="1" data-id="'+h(id)+'">One turn</button> '+
      '<button class="btn small" type="button" data-spin-go="2" data-id="'+h(id)+'">Two turns: level, then a bit higher (lets customers tilt it)</button></span>'};
    try{render()}catch(x){}
  },true);
  function spinFrames(file,rings){
    return new Promise(function(res,rej){
      var v=document.createElement('video'),u=URL.createObjectURL(file),done=false;
      v.muted=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';
      var fail=function(m){if(done)return;done=true;URL.revokeObjectURL(u);rej(new Error(m))};
      v.onerror=function(){fail('This video can’t be read here. Try filming it again.')};
      v.onloadeddata=async function(){
        try{
          var d=v.duration;if(!(d>1.5))return fail('The video is too short. Film one slow, full turn (about 10 seconds).');
          if(d>120)return fail('The video is too long. Film one slow turn (about 10 seconds).');
          var W0=v.videoWidth,H0=v.videoHeight;if(!W0||!H0)return fail('This video can’t be read here.');
          var sc=Math.min(1,640/Math.max(W0,H0)),fw=Math.round(W0*sc),fh=Math.round(H0*sc),total=SPIN_N*rings;
          var c=document.createElement('canvas');c.width=fw*6;c.height=fh*Math.ceil(total/6);var x=c.getContext('2d');
          for(var i=0;i<total;i++){
            var ring=Math.floor(i/SPIN_N),k=i%SPIN_N,seg=d/rings,t=Math.min(d-0.05,ring*seg+seg*(k/SPIN_N)+0.02);
            await new Promise(function(ok,no){var to=setTimeout(function(){no(new Error('The video stopped loading. Try again.'))},8000);v.onseeked=function(){clearTimeout(to);ok()};v.currentTime=t});
            x.drawImage(v,(i%6)*fw,Math.floor(i/6)*fh,fw,fh);
          }
          var blob=await new Promise(function(ok){c.toBlob(ok,'image/jpeg',0.85)});
          done=true;URL.revokeObjectURL(u);
          if(!blob)return rej(new Error('Could not make the 360° picture.'));
          var b=new Uint8Array(await blob.arrayBuffer());if(b[0]!==0xFF||b[1]!==0xD8)return rej(new Error('Could not make the 360° picture.'));
          res(b);
        }catch(e){fail((e&&e.message)||'Could not read the video.')}
      };
      v.src=u;try{v.load()}catch(e){}
    });
  }
  spinIn.addEventListener('change',async function(){
    var f=spinIn.files&&spinIn.files[0],id=spinFor,rings=spinRings;spinFor=null;if(!f||!id)return;
    var it=allItems.filter(function(i){return i.id===id})[0];if(!it){say('That plant is not in the list any more.',true);return}
    if(f.size>1024*1024*1024){photoSay(id,'That video is too big. Film one slow turn of about 10 seconds.',true);return}
    photoBusy=true;photoSay(id,'Making the 360° view from your video…');
    try{
      var bytes=await spinFrames(f,rings),n=await photoUsed(),num=null,where='';
      photoSay(id,'Sending the 360° view…');
      for(var t=0;t<30;t++){n++;if(n>999999)throw new Error('All numbers are used up.');var cand=String(n).padStart(6,'0');var r=await photoPutNamed(cand+' spin '+SPIN_N+'x'+rings+'.jpg',bytes);if(r!=='taken'){num=cand;where=r;break}}
      if(!num)throw new Error('Could not find a free number. Try again.');
      it=allItems.filter(function(i){return i.id===id})[0]||it;
      var list=photoNums('360:'+num+', '+String(it.photos||'').split(/,\s*/).filter(function(t){return t.indexOf('360:')<0}).join(', '));
      await guard(function(){return ref(id).update({photos:list})});
      photoSay(id,'✓ 360° view '+num+' saved. It shows on the website within about an hour.');
    }catch(e){photoSay(id,'The 360° view was not sent: '+((e&&e.message)||String(e)),true)}
    finally{photoBusy=false;spinIn.value=''}
  });
