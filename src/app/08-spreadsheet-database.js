  /* ---------- saving: the shared Excel spreadsheet is the database ----------
     Every change: open the spreadsheet file fresh, apply the change on top of what is in it now,
     save, and let go of it. Stock changes are applied as +/- amounts, so two people selling the
     same plant add together. */
  var F=null,QTY_KEYS=['qty','soldQty','soldRev','soldCost'],queue=Promise.resolve(),busy=0,lastMtime=0,lastSaved=null,errMsg='';
  /* the desktop app asks this before closing, and waits until every change is saved */
  window.__spBusy=function(){return busy>0};
  setShortcut=function(k,v){if(!F)return Promise.resolve(false);var op={t:'sc',k:k,v:v||null};return commit(opFn(op),op).then(function(){return !errMsg})};
  function showSync(){
    var el=$('sync');
    if(errMsg){el.hidden=false;el.className='syncbar';el.textContent=errMsg;return}
    if(OUTBOX.length){el.hidden=false;el.className='syncbar wait';el.textContent=(F&&F.offline?'No signal. ':'Sending to Dropbox… ')+OUTBOX.length+(OUTBOX.length===1?' change is':' changes are')+' saved on this phone and will be sent to Dropbox as soon as you have signal.';return}
    if(busy){el.hidden=false;el.className='syncbar ok';el.textContent='Saving to the spreadsheet…';return}
    el.hidden=true;
  }
  function mapItem(id,x){
    return fixPlant({id:id,name:String(x.name||id),genus:x.genus||guessGenus(x.name)||'',vendor:x.vendor||'',cost:Number(x.cost)||0,price:Number(x.price)||0,
      qty:Math.max(0,Math.round(Number(x.qty)||0)),reorderAt:x.reorderAt==null?1:Number(x.reorderAt)||0,
      reorderQty:Number(x.reorderQty)||1,onOrder:Number(x.onOrder)||0,onOrderHow:x.onOrderHow==='inperson'?'inperson':'order',
      snoozedQty:x.snoozedQty==null?null:Number(x.snoozedQty),example:!!x.example,kind:'item',bundled:false,
      category:String(x.category||'').trim()||(x.kind==='pot'?'Pots':(x.kind==='cactus'?'Plants':''))||guessCategory(x.name,x.genus),
      soldQty:Number(x.soldQty)||0,soldRev:Number(x.soldRev)||0,soldCost:Number(x.soldCost)||0,photos:photoNums(x.photos)});
  }
  function recompute(){
    items=allItems.filter(inCat);
    if(edit&&!items.some(function(i){return i.id===edit.id}))edit=null;
    render();showSync();
  }
  function fail(e){
    if(e&&e.code==='locked'){askUnlock();return}
    if(e&&e.code==='foreign'){askConvert();return}
    try{console.error('save error:',e&&e.message)}catch(x){}
    var m=(e&&e.message)||'';
    errMsg=/NotAllowed|permission/i.test(m)?'The spreadsheet needs permission again. Tap File, then Reconnect.':
      'The spreadsheet could not be saved. If it is open in Excel, close it there. Then try again. Your last change may not be in the file.';
    showSync();say(errMsg,true);
  }