  /* ---------- events ---------- */
  /* answering the reorder question by typing or speaking: "get it in person", "I have it", "reorder bunny ears" */
  function reorderAnswer(t){
    var need=allItems.filter(needsReorder);
    if(!need.length)return null;
    var inP=/in[- ]?person|pick(?:ing)? (?:it|them) up|(?:get|buy) (?:it|them) myself|\bhave it\b/i.test(t);
    var ord=/\b(?:re-?order|order (?:it|them|more))\b/i.test(t);
    if(!inP&&!ord)return null;
    var tn=norm(t),hit=need.filter(function(it){var m=norm(fullName(it)),m2=norm(it.name);return (m.length>=3&&tn.indexOf(m)>=0)||(m2.length>=4&&tn.indexOf(m2)>=0)});
    var it=hit.length===1?hit[0]:(!hit.length&&need.length===1?need[0]:null);
    var nm=t.match(/\b(\d+)\b/);
    return {how:inP?'inperson':'order',item:it,n:nm?parseInt(nm[1],10):null};
  }
  function nameOnly(t){
    if(/\d/.test(t)||t.split(/\s+/).length>14)return null;
    if(/^(?:please\s+)?(?:add|adding|new|i|we|got|bought|have|picked|purchased|sold|sell|set|change|update|make|restock|received)\b/i.test(t.trim()))return null;
    var sn=splitName(t);
    return {name:sn.name,sci:sn.sci};
  }
  var rc=null;
  async function showReorder(it,how,n){
    if(true){$('say').value='';$('confirm').innerHTML='';pending=null;await apply({kind:'reorder',item:it,how:how,n:n});return}
    var inP=how==='inperson';
    say('');
    pending={kind:'reorder',item:it,how:how,n:n,text:inP?('I have it: add '+n+' '+fullName(it)+'. Stock goes from '+it.qty+' to '+(it.qty+n)+'.'):('I’ll get some: '+n+' '+fullName(it)+' marked as on order.')};
    $('confirm').innerHTML='<div class="confirm"><strong>'+h(pending.text)+'</strong><div class="row"><button class="btn primary" data-act="yes">Yes, save it</button><button class="btn" data-act="no">No, cancel</button></div></div>';
  }
  /* "delete pots": a product (all its lines), or else a whole category - always asks first */
  function askDelete(what){
    var w=encSizes(what);w=decSizes(w).trim();
    var hit=find0(w),lines=hit?sameLines(hit):[],label='';
    if(lines.length){label=lines[0].name+(lines.length>1?' (all '+lines.length+' lines)':'')}
    else{
      lines=allItems.filter(function(i){return catKey(i.category)===catKey(w)});
      if(lines.length)label='everything in '+lines[0].category+' ('+lines.length+(lines.length===1?' product':' products')+')';
    }
    if(!lines.length){say('I could not find “'+what+'” to delete.',true);return}
    var q=lines.reduce(function(a,i){return a+i.qty},0);
    var inCatAll=hit?allItems.filter(function(i){return catKey(i.category)===catKey(w)}):[];
    pending={kind:'delmany',ids:lines.map(function(i){return i.id}),label:label};
    say('');
    if(inCatAll.length>lines.length){
      var cq=inCatAll.reduce(function(a,i){return a+i.qty},0),cl='everything in '+inCatAll[0].category+' ('+inCatAll.length+' products)';
      pending.alt={ids:inCatAll.map(function(i){return i.id}),label:cl};
      $('confirm').innerHTML='<div class="confirm"><strong>Delete which?</strong><div class="row"><button class="btn bloom" data-act="yes">Just '+h(label)+' ('+q+' in stock)</button><button class="btn bloom" data-act="delcat">Everything in '+h(inCatAll[0].category)+' ('+inCatAll.length+' products, '+cq+' in stock)</button><button class="btn" data-act="no">Keep it</button></div><p class="fine">You can undo this.</p></div>';
      return;
    }
    if(db&&canWrite)apply(pending);
  }
  /* A pasted list, one product per line, like
       Dioscorea elephantipes x 4   $5.00   will sell for $10
     "x 4" is how many you got; the prices are for EACH one. A " x " between names (a hybrid) is part of the name. */
  var WORDN=NP({one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,a:1,an:1});
  function shownLine(l){l=String(l);if(l.indexOf(POTKEY)===0){try{return JSON.parse(l.slice(POTKEY.length)).line}catch(e){}}return l}
  function listLine(line){
    if(side!=='plants'){
      var pl=String(line).replace(/[\u2018\u2019]/g,"'").replace(/[\u201C\u201D\u2033]/g,'"').match(/^\s*(.*?[a-z#"'].*?)\s+(\d{1,6})(?:\s+\$?(\d+(?:\.\d+)?))?(?:\s+\$?(\d+(?:\.\d+)?))?\s*$/i);
      if(pl&&!/^\s*[-+]\s*\d/.test(line)&&!/^(?:sold|sell|sale|bought|buy|got|add|added|set|change|update|make|delete|remove|lost|price|undo|show|search|find|how|what)\b/i.test(pl[1])&&!/\b(?:at|for|each|cost|costs|paid|price|priced|stock|sells?|selling|means|genus)\b/i.test(pl[1])){
        return [POTKEY+JSON.stringify({side:side,line:String(line).trim(),name:pl[1].trim(),qty:parseInt(pl[2],10),cost:pl[3]!=null?parseFloat(pl[3]):null,price:pl[4]!=null?parseFloat(pl[4]):null})];
      }
    }
    var nw=String(line).match(/^\s*(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+(.*\d.*)$/i);
    if(nw)return listLine(({one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12})[nw[1].toLowerCase()]+' '+nw[2]);
    var nf=expandShort(String(line)).replace(/[\u2018\u2019]/g,"'").replace(/[\u201C\u201D\u2033]/g,'"').match(/^\s*((?:\d+(?:\.\d+)?\s*(?:"|in\.?|inch(?:es)?|cm|gal(?:lons?)?)\s*)?[a-z][^\n]*?[a-z'".)])\s+(\d+)(?:\s+\$?(\d+(?:\.\d+)?))?(?:\s+\$?(\d+(?:\.\d+)?))?\s*$/i);
    if(nf&&!/^(?:sold|sell|sale|bought|buy|got|add|added|adding|set|change|update|make|delete|remove|lost|price|undo|redo|show|search|find|how|what|received|have)\b/i.test(nf[1])&&!/\b(?:at|for|each|cost|costs|paid|price|priced|stock|sell|sells|selling|to|means|remind|reorder|of them|is|are|was|genus)\b/i.test(nf[1])&&!/\s[x\u00D7]\s*$/i.test(nf[1])){
      if(nf[3])return listLine(nf[2]+' '+nf[1]+' '+nf[3]+(nf[4]?' '+nf[4]:''));
      return ['bought '+nf[2]+' '+nf[1]];
    }
    var mf=String(line).match(/^\s*[-\u2212\u2013]\s*(\d+)\s+(.*?[a-z].*?)(?:\s+(at\s+|for\s+|@\s*|cost\s+|paid\s+)?\$?(\d+(?:\.\d+)?))?\s*$/i);
    if(mf){var byCost=/^(cost|paid)/i.test(mf[3]||'');return ['sold '+mf[1]+' '+expandShort(mf[2]).trim()+(mf[4]?(byCost?' cost '+mf[4]:' for '+mf[4]):'')]}
    /* short form: "1 trich 5 20" = how many, name, paid (each), sell price (each) */
    var cf=expandShort(String(line)).replace(/[\u2018\u2019]/g,"'").replace(/[\u201C\u201D\u2033]/g,'"').match(/^\s*(\d+)\s+(.*?[a-z].*?)\s+\$?(\d+(?:\.\d+)?)(?:\s+\$?(\d+(?:\.\d+)?))?\s*$/i);
    if(cf&&!/^\s*\d+\s+(?:sold|bought|got|add|set|x)\b/i.test(line)){
      var cn=cf[2].replace(/[\s,;:-]+$/,'').trim();
      var cg=guessGenus(cn),cw=cn.split(/\s+/)[0];
      if(cg&&cw.toLowerCase()!==cg.toLowerCase()&&cw.slice(0,3).toLowerCase()===cg.slice(0,3).toLowerCase()&&cw.length>=5)cn=cg+cn.slice(cw.length);
      return ['bought '+cf[1]+' '+cn+' at '+cf[3]+' each'+(cf[4]?' sell for '+cf[4]+' each':'')];
    }
    /* "Dioscorea elephantides x 4 x 5 x $10" = name, how many, paid each, sell price each */
    var xf=expandShort(String(line)).match(/^\s*(?:[-\u2022*]\s*)?(.+?)\s+[x\u00D7]\s*(\d+)\s+[x\u00D7]\s*\$?\s*(\d+(?:\.\d+)?)(?:\s+[x\u00D7]\s*\$?\s*(\d+(?:\.\d+)?))?\s*\.?\s*$/i);
    if(xf&&/[a-z]/i.test(xf[1])){
      var xn=xf[1].replace(/[\s,;:-]+$/,'').trim(),xg=guessGenus(xn),xw=xn.split(/\s+/)[0];
      if(xg&&xw.toLowerCase()!==xg.toLowerCase()&&xw.slice(0,3).toLowerCase()===xg.slice(0,3).toLowerCase()&&xw.length>=5)xn=xg+xn.slice(xw.length);
      return ['bought '+xf[2]+' '+xn+' at '+xf[3]+' each'+(xf[4]?' sell for '+xf[4]+' each':'')];
    }
    var m=expandShort(String(line)).replace(/[\u2018\u2019]/g,"'").replace(/[\u201C\u201D\u2033]/g,'"').match(/^\s*(?:[-\u2022*]\s*)?(.+?)\s+[x\u00D7]\s*(\d+)\b\s*[,;-]?\s*(?:(?:i\s+)?(?:bought|paid|got|cost|costs|purchased)\s*(?:it|them|each)?\s*(?:for|at)?|@|at|for|-|,)?\s*\$?\s*(\d+(?:\.\d+)?)\s*\.?\s*(?:each|ea)?\s*[,;-]?\s*(?:(?:and|but)\s+)?(?:(?:i\s+)?(?:will|to|i'?ll|can|should)\s+)?(?:(?:sell|selling|sells|retail|price)\s*(?:it|them)?\s*(?:for|at)?\s*\$?\s*(\d+(?:\.\d+)?)\s*\.?\s*(?:each|ea)?)?\s*[.,;]?\s*(.*)$/i);
    if(!m)return null;
    var name=m[1].replace(/[\s,;:-]+$/,'').trim();if(!/[a-z]/i.test(name))return null;
    var g=guessGenus(name),fw=name.split(/\s+/)[0];
    if(g&&fw.toLowerCase()!==g.toLowerCase()&&fw.slice(0,3).toLowerCase()===g.slice(0,3).toLowerCase()&&fw.length>=5)name=g+name.slice(fw.length);
    var out=['bought '+m[2]+' '+name+' at '+m[3]+' each'+(m[4]?' sell for '+m[4]+' each':'')],rest=(m[5]||'').trim();
    var sm=rest.match(/\bsold\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten|a|an)\b/i)||rest.match(/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:sold|already sold)\b/i);
    if(sm){var k=/^\d+$/.test(sm[1])?Number(sm[1]):WORDN[sm[1].toLowerCase()];if(k>0)out.push('sold '+k+' '+name+(m[4]?' at '+m[4]:''))}
    else if(rest&&!/^(each|ea|please|thanks?|thank you)?\.?$/i.test(rest))return null;
    return out;
  }
  function listLines(t){
    var ls=String(t).split(/\r?\n|;/).map(function(x){return x.trim()}).filter(Boolean);if(!ls.length)return null;
    var all=[];for(var i=0;i<ls.length;i++){var c=listLine(ls[i]);if(!c)return null;all=all.concat(c)}
    return all;
  }
  var viaEnter=false;
  async function runCheck(fromPause){
    var enterSave=viaEnter;viaEnter=false;
    clearTimeout(pauseTimer);
    if($('go').disabled)return;
    var t=$('say').value.trim();
    if(!t){if(!fromPause)say('Say or type something first.',true);return}
    var scm=t.match(/^(?:add\s+(?:a\s+)?)?(?:(?:shortcut|abbreviation|abbrev|abbr)\s+)?["'“]?([a-z][a-z0-9]{0,7})\.?["'”]?\s+(?:means|=|stands for|is short for|is)\s+["'“]?([a-z][a-z' -]{1,40}?)["'”]?\.?$/i);
    if(scm&&(/^(?:add\s|shortcut|abbrev)/i.test(t)||/\s(?:means|=|stands for|is short for)\s/i.test(t))&&db&&canWrite){
      var sk=scm[1].toLowerCase(),sv=scm[2].trim().replace(/\b[a-z]/g,function(c){return c.toUpperCase()});
      if(await setShortcut(sk,sv)){$('say').value='';syncMode();say('Shortcut saved: '+sk.toUpperCase()+' means '+sv+'. Use it when you type or talk, for example “bought 2 '+sk+' ...”.')}
      return;
    }
    var scd=t.match(/^(?:delete|remove|forget)\s+(?:the\s+)?(?:shortcut|abbreviation)\s+["'“]?([a-z][a-z0-9]{0,7})["'”]?\.?$/i);
    if(scd&&db&&canWrite){var dk=scd[1].toLowerCase();if(!USERSHORT[dk]){say('There is no shortcut '+dk.toUpperCase()+' of yours to remove.',true);return}if(await setShortcut(dk,null)){$('say').value='';syncMode();say('Shortcut '+dk.toUpperCase()+' removed.')}return}
    if(/^(?:show|list|what are)?\s*(?:my\s+|the\s+)?(?:shortcuts|abbreviations)\??$/i.test(t)){
      var all1=Object.assign({},SHORT_BUILTIN,USERSHORT),ks1=Object.keys(all1).sort();
      say('Shortcuts: '+ks1.map(function(k){return k.toUpperCase()+' = '+all1[k]}).join(', ')+'. Add your own, for example “vrg means variegated”.');return;
    }
    var LL=listLines(t);
    if(LL&&db&&canWrite){
      $('go').disabled=true;$('go').textContent='Working…';say('');$('confirm').innerHTML='';pending=null;
      var done=[],bad=[];
      for(var li=0;li<LL.length;li++){
        try{var lr=await interpret(LL[li],false);if(lr.error||lr.kind==='needname'){bad.push(shownLine(LL[li])+' ('+(lr.error||lr.text)+')');continue}await apply(lr);done.push(String(lr.text||'').replace(/^Saved\.\s*/,''))}
        catch(e){bad.push(shownLine(LL[li]))}
      }
      $('go').disabled=false;$('go').textContent='Save';
      if(!bad.length)$('say').value='';
      say('Saved '+done.length+' of '+LL.length+'. '+done.join(' ')+(bad.length?' Could not do: '+bad.join('; ')+'.':''),!!bad.length);
      return;
    }
    var dm=t.match(/^(?:please\s+)?(?:delete|remove|get rid of|erase|take out)\s+(?:all\s+)?(?:of\s+)?(?:the\s+|my\s+)?(.+?)[.!]?$/i);
    if(dm&&db&&canWrite){askDelete(dm[1]);return}
    var ra=reorderAnswer(t);
    if(ra&&db&&canWrite){
      if(!ra.item){say('Which plant? Say its name, for example “get bunny ears in person”.',true);return}
      var rn=Math.max(1,ra.n||ra.item.reorderQty);
      showReorder(ra.item,ra.how,rn);
      return;
    }
    var no=/\bgenus\b|\s(?:is|are)\s+(?:an?\s+)?[a-z-]+\s*$/i.test(t)?null:nameOnly(t);
    if(no&&db&&canWrite){
      var known=find(splitName(no.name).name);
      say('');pending={kind:'quickadd',name:no.name,sci:no.sci};
      $('confirm').innerHTML='<div class="confirm"><strong>'+h(known?('Add stock to '+known.name):('New plant: '+title(no.name)+(no.sci?' ('+no.sci+')':'')))+'</strong>'+
        '<p class="fine">How many are you adding'+(known?'?':', and what are the prices? You can leave the prices blank and set them later.')+'</p>'+
        '<div class="row"><label class="f">How many<input id="qa-q" type="number" min="1" step="1" value="1"></label>'+
        (known?'':'<label class="f">Cost each ($)<input id="qa-c" type="number" min="0" step="any"></label><label class="f">Sell price ($)<input id="qa-p" type="number" min="0" step="any"></label>')+'</div>'+
        '<div class="row"><button class="btn primary" data-act="quickadd">Add it</button><button class="btn" data-act="no">No, cancel</button></div></div>';
      var qq=$('qa-q');qq.focus();qq.select();
      return;
    }
    if(!db||!canWrite){say('You can see this list but not change it.',true);return}
    $('go').disabled=true;$('go').textContent='Working…';say('');$('confirm').innerHTML='';pending=null;
    var r=await interpret(t,mode==='speak');
    $('go').disabled=false;$('go').textContent='Save';
    if(r.error){say(r.error,true);return}
    if(r.kind==='needname'){
      pending=r;
      $('confirm').innerHTML='<div class="confirm"><strong>'+h(r.text)+'</strong><label class="f">Plant name<input id="need-name" type="text" autocomplete="off" placeholder="Golden Barrel"></label><div class="row"><button class="btn primary" data-act="named">Add it</button><button class="btn" data-act="no">No, cancel</button></div></div>';
      $('need-name').focus();return;
    }
    say(r.text);await apply(r);return;
    pending=r;
    $('confirm').innerHTML='<div class="confirm"><strong>'+(r.lines?r.lines.map(h).join('<br>'):h(r.text))+'</strong><div class="row"><button class="btn primary" data-act="yes">'+(r.lines&&r.lines.length>1?'Yes, save all':'Yes, save it')+'</button><button class="btn" data-act="no">No, cancel</button></div></div>';
  }
  $('go').addEventListener('click',function(){runCheck(false)});
  $('say').addEventListener('input',function(){
    clearTimeout(pauseTimer);
    if(pending){pending=null;$('confirm').innerHTML=''}
    if(mode!=='speak'||!db||!canWrite||$('say').value.trim().length<8)return;
    pauseTimer=setTimeout(function(){runCheck(true)},2500);
  });
  $('undo').addEventListener('click',function(){undoLast()});
  $('redo').addEventListener('click',function(){redoLast()});
  document.addEventListener('keydown',function(e){
    if(!(e.ctrlKey||e.metaKey))return;var k=String(e.key).toLowerCase();if(k!=='z'&&k!=='y')return;
    var t=e.target,tag=t&&t.tagName;if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT')return;
    e.preventDefault();if(k==='y'||e.shiftKey)redoLast();else undoLast();
  });
  $('clear').addEventListener('click',function(){clearTimeout(pauseTimer);$('say').value='';$('confirm').innerHTML='';pending=null;say('')});

  /* searching: nothing on the page moves. The list keeps its height while you search (so the page can't shrink and
     throw you back to the top) and the search box stays exactly where it was on the screen, results right under it. */
  var searchLock=0;
  function searchRender(){
    var L=$('list'),qb=$('q'),before=qb.getBoundingClientRect().top;
    if(query){if(!searchLock){searchLock=Math.max(L.offsetHeight,Math.round(window.innerHeight*1.2));L.style.minHeight=searchLock+'px'}}
    searchAnchored=true;try{render()}finally{searchAnchored=false}
    if(!query){searchLock=0;L.style.minHeight=''}
    var d=qb.getBoundingClientRect().top-before;if(Math.abs(d)>2)window.scrollBy(0,d);
    /* if the box had scrolled off the screen, bring it back just below the top */
    var vv=window.visualViewport,vh=vv?vv.height:window.innerHeight,vt=vv?vv.offsetTop:0;
    var t=qb.getBoundingClientRect().top-vt;if(t<0||t>vh*0.5)window.scrollBy(0,t-12);
  }
  $('q').addEventListener('focus',function(){setTimeout(function(){var vv=window.visualViewport,vh=vv?vv.height:window.innerHeight,vt=vv?vv.offsetTop:0,t=$('q').getBoundingClientRect().top-vt;if(t<0||t>vh*0.5)window.scrollBy(0,t-12)},350)});
  $('q').addEventListener('input',function(){query=$('q').value;$('q').classList.toggle('has',!!query);searchRender()});
  [].forEach.call(document.querySelectorAll('[data-view]'),function(b){
    b.addEventListener('click',function(){
      view=b.getAttribute('data-view');
      try{localStorage.setItem('cactus-view',view)}catch(e){}
      syncView();render();
    });
  });
  function syncView(){
    [].forEach.call(document.querySelectorAll('[data-view]'),function(b){b.setAttribute('aria-pressed',b.getAttribute('data-view')===view?'true':'false')});
  }

  $('addform').addEventListener('submit',async function(e){
    e.preventDefault();
    if(!db||!canWrite){say('You can see this list but not change it.',true);return}
    var sp=side!=='plants'?{name:String($('a-name').value||'').replace(/\s+/g,' ').trim().slice(0,80),sci:''}:splitName($('a-name').value);
    var nm=title(sp.name);
    if(!nm){say('Type a name first.',true);$('a-name').focus();return}
    var vA=String($('a-vendor').value||'').trim();
    var pA=Number($('a-price').value)||0;
    if(allItems.some(function(i){var pn=plantName(nm,gA,$('a-cat').value||guessCategory(nm,gA));return norm(fullName(i))===norm(fullName(pn))&&Math.abs((i.cost||0)-(Number($('a-cost').value)||0))<0.005&&vnorm(i.vendor)===vnorm(vA)&&(!pA||!(i.price>0)||Math.abs(i.price-pA)<0.005)})){say('“'+nm+'” with that cost and price'+(vA?' from '+vA:'')+' is already in the list. Use Add on its card, or say “got 5 '+nm.toLowerCase()+'”. A different vendor, cost or sell price makes a separate line.',true);return}
    var N=function(v){return Math.max(0,Number(v)||0)};
    var ra=$('a-ra').value===''?1:Math.round(N($('a-ra').value));
    var gA=side!=='plants'?'':(genusText($('a-genus').value||sp.sci)||guessGenus(nm));
    var doc={name:nm,category:side!=='plants'?sideCat():(String($('a-cat').value||'').trim()||guessCategory(nm,gA)),genus:gA,vendor:vA,cost:N($('a-cost').value),price:N($('a-price').value),qty:Math.round(N($('a-qty').value)),reorderAt:ra,reorderQty:1,onOrder:0,snoozedQty:null};
    if(await guard(function(){return ref(freshId(nm)).set(doc)})){
      say('Saved. '+nm+' added with '+doc.qty+' in stock.');
      $('addform').reset();$('a-ra').value='1';$('a-name').focus();
    }
  });

  document.addEventListener('keydown',function(e){
    if(e.key==='Enter'&&e.target&&e.target.id==='need-name'){e.preventDefault();var nb=document.querySelector('[data-act="named"]');if(nb)nb.click()}
  });
  document.addEventListener('input',function(e){
    var k=e.target&&e.target.getAttribute&&e.target.getAttribute('data-k');
    if(k&&edit)edit.draft[k]=e.target.value;
    var qd=e.target&&e.target.getAttribute&&e.target.getAttribute('data-q');
    if(qd)qtyDraft[qd]=e.target.value;
  });
  /* typing into a spreadsheet cell saves when you leave the cell or press Enter */
  document.addEventListener('change',async function(e){
    var inp=e.target,f=inp.getAttribute&&inp.getAttribute('data-f');
    if(!f||!db)return;
    var id=inp.getAttribute('data-id'),it=allItems.filter(function(i){return i.id===id})[0];
    if(!it)return;
    var v=inp.value,patch={};
    if(f==='name'){v=v.trim();if(!v){say('A plant needs a name.',true);inp.value=it.name;return}patch.name=v}
    else if(f==='genus')patch.genus=v.trim();
    else if(f==='vendor')patch.vendor=v.trim();
    else if(f==='category'){patch.category=v.trim()||guessCategory(it.name,it.genus)}
    else{
      var n=Number(v);
      if(v===''||!(n>=0)){say('Enter a number that is 0 or more.',true);inp.value=String(it[f]);return}
      if(f==='qty'||f==='reorderAt'){n=Math.round(n);patch.snoozedQty=null}
      patch[f]=n;
    }
    if(it[f]===patch[f]||(f==='genus'&&it.genus===patch.genus)||(f==='vendor'&&(it.vendor||'')===patch.vendor)||(f==='category'&&it.category===patch.category))return;
    patch.example=false;
    if(await guard(function(){return ref(id).update(patch)}))say('Saved.');
    else inp.value=String(it[f]);
  });
  function saveHide(){try{localStorage.setItem('cactus-hide',JSON.stringify(hideF))}catch(e){}}
  document.addEventListener('click',function(e){
    if(e.target.closest&&e.target.closest('input,select,textarea,a,[data-act]'))return;
    var t=e.target.closest&&e.target.closest('[data-hide]');if(!t)return;
    var k=t.getAttribute('data-hide');hideF[k]=!hideF[k];if(!hideF[k])delete hideF[k];saveHide();render();
  });
  document.addEventListener('change',function(e){
    var s=e.target;if(!s.getAttribute||!s.getAttribute('data-line'))return;
    lineSel[s.getAttribute('data-line')]=s.value;edit=null;delAsk=null;render();
  });
  $('showall').addEventListener('click',function(){hideF={};saveHide();render()});
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-pnav]');if(!b)return;
    var n=allItems.filter(needsReorder).length;if(!n)return;
    promptIdx=(promptIdx+Number(b.getAttribute('data-pnav'))+n)%n;popupId=null;rc=null;render();
  });
  document.addEventListener('click',async function(e){
    var b=e.target.closest&&e.target.closest('[data-act]');if(!b||!db)return;
    var act=b.getAttribute('data-act'),id=b.getAttribute('data-id');
    var it=allItems.filter(function(i){return i.id===id})[0];
    if(act==='yes'){if(pending){b.disabled=true;await apply(pending)}return}
    if(act==='delcat'){if(pending&&pending.alt){b.disabled=true;await apply({kind:'delmany',ids:pending.alt.ids,label:pending.alt.label})}return}
    if(act==='quickadd'){
      if(!pending||pending.kind!=='quickadd')return;
      var qn=Math.round(Number(($('qa-q')||{}).value));
      if(!(qn>=1)){say('Type how many (1 or more).',true);return}
      var qc=$('qa-c')?Number($('qa-c').value)||0:null,qp=$('qa-p')?Number($('qa-p').value)||0:null;
      var res2=addResult({action:'add',qty:qn,name:pending.name,genus:pending.sci||null,cost:qc||null,price:qp||null},true);
      if(res2.error){say(res2.error,true);return}
      b.disabled=true;await apply(res2);return;
    }
    if(act==='named'){
      if(!pending||pending.kind!=='needname')return;
      var typed=($('need-name')||{}).value||'';
      if(!typed.trim()){say('Type the plant name first.',true);return}
      var res=addResult(Object.assign({},pending.draft,{name:typed.trim()}),true);
      if(res.error){say(res.error,true);return}
      b.disabled=true;await apply(res);return;
    }
    if(act==='no'){pending=null;$('confirm').innerHTML='';say('Cancelled.');return}
    if(act==='examples'){
      var ex=[['Golden Barrel','Echinocactus',6,15,5],['Old Man Cactus','Cephalocereus',4.5,12,15],['Bunny Ears','Opuntia',3,9,25]];
      for(var i=0;i<ex.length;i++){
        var x=ex[i];
        if(!await guard(function(){return ref(slug(x[0])).set({name:x[0],genus:x[1],cost:x[2],price:x[3],qty:x[4],reorderAt:1,reorderQty:1,onOrder:0,snoozedQty:null,category:'Plants',example:true})}))break;
      }
      say('Example plants added. Try saying “sold 3 golden barrel”.');return;
    }
    if(act==='cancel'){edit=null;delAsk=null;render();return}
    if(act==='delno'){delAsk=null;render();return}
    if(!it)return;
    if(act==='snooze'||act==='rcyes'||act==='rcno'||act==='received'||act==='addN'||(act==='reorder'&&b.getAttribute('data-how')==='inperson'))popupId=null;
    if(act==='sellN'||act==='addN'){
      var n=getN(id);
      if(isNaN(n)){say('Type how many first (1 or more).',true);return}
      if(act==='sellN'){
        if(n>it.qty){say('Only '+it.qty+' '+fullName(it)+' in stock, so '+n+' cannot be sold.',true);return}
        var left=it.qty-n;
        if(await guard(function(){return ref(id).update(Object.assign({qty:left,snoozedQty:null},soldFields(it,n)))})){
          delete qtyDraft[id];
          var warn=false;
          var pn2='';
          say('Sold '+n+' '+fullName(it)+'. '+left+' left.'+pn2+(warn?' See the reorder question above.':''));
          if(warn){popupId=id;render()}
        }
      }else{
        if(await guard(function(){return ref(id).update({qty:it.qty+n,snoozedQty:null,onOrder:Math.max(0,(it.onOrder||0)-n)})})){
          delete qtyDraft[id];say('Added '+n+' '+fullName(it)+'. Now '+(it.qty+n)+' in stock.');
        }
      }
    }
    else if(act==='snooze')await guard(function(){return ref(id).update({snoozedQty:it.qty})});
    else if(act==='reorder'){
      var inp=$('rq-'+id),n=Math.max(1,Math.round(Number(inp&&inp.value)||it.reorderQty));
      var hw=b.getAttribute('data-how')==='inperson'?'inperson':'order';
      b.disabled=true;await apply({kind:'reorder',item:it,how:hw,n:n})
    }
    else if(act==='rcno'){rc=null;render()}
    else if(act==='rcyes'&&rc){
      var r0=rc;rc=null;b.disabled=true;
      await apply({kind:'reorder',item:it,how:r0.how,n:r0.n});render();
    }
    else if(act==='received'){
      if(await guard(function(){return ref(id).update({qty:it.qty+it.onOrder,onOrder:0,snoozedQty:null})}))say(it.name+' restocked. Now '+(it.qty+it.onOrder)+' in stock.');
    }
    else if(act==='edit'){edit={id:id,draft:{name:it.name,category:it.category||'',genus:it.genus||'',vendor:it.vendor||'',cost:it.cost,price:it.price,qty:it.qty,reorderAt:it.reorderAt,reorderQty:it.reorderQty}};delAsk=null;render()}
    else if(act==='save'&&edit){
      var d=edit.draft,nm=String(d.name).trim();
      if(!nm){say('A plant needs a name.',true);return}
      var N=function(v){return Math.max(0,Number(v)||0)};
      var ok=await guard(function(){return ref(id).update({name:nm,category:String(d.category||'').trim()||guessCategory(nm,d.genus),genus:String(d.genus).trim(),vendor:String(d.vendor||'').trim(),cost:N(d.cost),price:N(d.price),qty:Math.round(N(d.qty)),reorderAt:Math.round(N(d.reorderAt)),reorderQty:Math.max(1,Math.round(N(d.reorderQty))),snoozedQty:null,example:false})});
      if(ok){edit=null;say('Saved.');render()}
    }
    else if(act==='delask'){var gone0=it?fullName(it):'';if(await guard(function(){return ref(id).delete()})){edit=null;delAsk=null;say('Deleted '+gone0+'. Press Undo to bring it back.');render()}}
    else if(act==='del'){var gone=it?it.name:'';if(await guard(function(){return ref(id).delete()})){edit=null;delAsk=null;say('Deleted '+gone+'.');render()}}
  });
