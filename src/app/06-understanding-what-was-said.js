  /* ---------- understanding what was said ---------- */
  function num(m){return m?parseFloat(m[1]):null}
  var FIELD_RE='(cost|(?:selling |sell |sale )?price|stock|quantity|count|reminder|reorder point)';
  var SETF=NP({cost:'cost',stock:'qty',quantity:'qty',count:'qty',reminder:'reorderAt','reorder point':'reorderAt'});
  var LABEL=NP({cost:'cost',price:'sell price',qty:'stock count',reorderAt:'reminder level'});
  function fieldKey(s){s=String(s).toLowerCase().trim();return /price$/.test(s)?'price':SETF[s]}
  function showVal(f,v){return (f==='cost'||f==='price')?money(v):String(v)}
  function localParse(text){
    var t=text.trim().replace(/[.!?]+$/,'');
    var m=t.match(new RegExp('^(?:set|change|update|make)\\s+(?:the\\s+)?'+FIELD_RE+'\\s+(?:of|for|on)\\s+(.+?)\\s+(?:to|at)\\s+\\$?(\\d+(?:\\.\\d+)?)$','i'));
    if(m)return {action:'set',field:fieldKey(m[1]),name:m[2].trim(),value:parseFloat(m[3])};
    m=t.match(new RegExp('^(?:set|change|update|make)\\s+(?:the\\s+)?(.+?)\\s+'+FIELD_RE+'\\s+(?:to|at)\\s+\\$?(\\d+(?:\\.\\d+)?)$','i'));
    if(m)return {action:'set',field:fieldKey(m[2]),name:m[1].trim(),value:parseFloat(m[3])};
    /* "set tephrocactus to 12" = the sell price */
    m=t.match(/^(?:set|change|update|make)\s+(?:the\s+)?(.+?)\s+(?:to|at|=)\s*\$?(\d+(?:\.\d+)?)\s*(?:dollars?|bucks?|each)?$/i);
    if(m&&!/\d/.test(m[1]))return {action:'set',field:'price',name:m[1].trim(),value:parseFloat(m[2])};
    /* "tephrocactus price 12", "tephrocactus cost 6", "tephrocactus price is 12" */
    m=t.match(new RegExp('^(?!sold\\b|sell\\b|bought\\b|got\\b|add\\b|delete\\b|remove\\b)([a-z][a-z\' .-]*?)\\s+'+FIELD_RE+'\\s*(?:to|at|=|is|of)?\\s*\\$?(\\d+(?:\\.\\d+)?)$','i'));
    if(m)return {action:'set',field:fieldKey(m[2]),name:m[1].trim(),value:parseFloat(m[3])};
    m=t.match(/^(?:i\s+)?(?:just\s+)?(?:sold|sell)\s+(\w+)\s+(?:of\s+)?(.+)$/i);
    if(m&&!isNaN(qtyOf(m[1])))return {action:'sell',qty:qtyOf(m[1]),name:m[2].replace(/\s+(?:that\s+|which\s+)?(?:cost|costs|paid)\s*\$?\s*\d+(?:\.\d+)?\s*(?:each)?\s*$/i,'').trim()};
    m=t.match(/^(?:add|adding|restock|received|got|new)\s+(\w+)\s+(.+)$/i);
    if(m&&!isNaN(qtyOf(m[1]))){
      var rest=m[2];
      var g=rest.match(/\b(?:genus|species)\s+([A-Za-z]+)/i);
      var c=rest.match(/\bcost(?:ing)?(?:\s+price)?\s+(?:is\s+|of\s+)?\$?(\d+(?:\.\d+)?)/i);
      var p=rest.match(/\b(?:sell(?:ing)?|sale|price)(?:\s+price)?\s+(?:is\s+|for\s+|at\s+)?\$?(\d+(?:\.\d+)?)/i);
      var name=rest;
      [g,c,p].forEach(function(x){if(x)name=name.replace(x[0],' ')});
      name=name.replace(/[,;]+/g,' ').replace(/\b(and|at|for|of)\s*$/i,'').replace(/\s+/g,' ').trim();
      if(name&&(name.split(' ').length<=4||(splitName(name).sci&&name.split(' ').length<=12))&&!/\d|\b(bought|called|named|them|dollars?|each|got|going)\b/i.test(name))
        return {action:'add',qty:qtyOf(m[1]),name:name,genus:g?g[1]:null,cost:num(c),price:num(p)};
    }
    return null;
  }
  /* full sentences, e.g. "i bought an for 20, i got 10 of them and ill sell them for 20 bucks each" */
  var MONEY='(?:dol\\w*|bucks?)';
  var NUMW='(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|fifty)';
  var STOP=/^(?:for|at|i|we|of|them|and|to|my|it|that|which|some|an?|the|each|cactus|cacti|plants?|pieces?)$/i;
  var NAME_END='(?=\\s+(?:for|at|i|we|and(?=\\s+(?:i|we|will|wanna|want|plan|sell|selling|sells|they|it|its|paid|cost|costs|then|each|for|at|\\d))|that|which|genus|species|cost|costs|paid|selling|sell|going|got|bought|have)\\b|[,;]|$)';
  function okName(n){
    n=String(n||'').trim();
    if(!n||/\d/.test(n))return null;
    var w=n.split(/\s+/);
    if(w.length>(splitName(n).sci?12:4)||STOP.test(w[0]))return null;
    return n;
  }
  function freeParse(text){
    var t=text.trim().replace(/[.!?]+$/,'');
    if(/\bsold\b/i.test(t)||/^(?:please\s+)?(?:set|change|update|make)\b/i.test(t))return null;
    if(!/^(?:please\s+)?(?:add|adding|new|i|we|got|bought|have|picked|purchased)\b/i.test(t))return null;
    var parts=t.split(/\b(?:going to sell|gonna sell|plan to sell|planning to sell|will sell|ill sell|i'll sell|selling|sell|sale)\b/i);
    var before=parts[0],after=parts.slice(1).join(' ');
    var qm=before.match(new RegExp('\\b(?:got|bought|have|received|purchased|picked up)\\s+'+NUMW+'\\b','i'));
    if(!qm)qm=before.match(new RegExp('\\b'+NUMW+'\\s+(?:of\\s+them|plants?|cacti|cactus(?:es)?|pieces?)\\b','i'));
    if(!qm)qm=before.match(new RegExp('\\b(?:add|adding)\\s+'+NUMW+'\\b','i'));
    var q=qm?qtyOf(qm[1]):NaN;
    if(isNaN(q)||!(q>0))return null;
    var name=null,nm=t.match(new RegExp('\\b(?:called|named)\\s+(.+?)'+NAME_END,'i'));
    if(nm)name=okName(nm[1]);
    if(!name){var n2=t.match(new RegExp('\\b(?:add|adding)\\s+'+NUMW+'\\s+(?:of\\s+)?([a-z][a-z\' -]*?)'+NAME_END,'i'));if(n2)name=okName(n2[2])}
    if(!name){var n3=t.match(new RegExp('\\b(?:bought|got|have|purchased|picked up)\\s+(?:an?|some|the)\\s+([a-z][a-z\' -]*?)'+NAME_END,'i'));if(n3)name=okName(n3[1])}
    if(!name){var n4=t.match(new RegExp('\\b(?:got|bought|have|received|purchased|picked up|add|adding)\\s+'+NUMW+'\\s+(?:more\\s+|new\\s+)?(?:of\\s+)?([a-z][a-z\' -]*?)'+NAME_END,'i'));if(n4&&!/^(?:more|extra|new|some|them|it|ones?|plants?|of them|other)$/i.test(n4[2].trim()))name=okName(n4[2].replace(/\\s+(?:plants?|cacti|cactus(?:es)?)$/i,''))}
    if(!name){var tn=norm(t);allItems.forEach(function(it){[norm(fullName(it)),norm(it.name)].forEach(function(m){if(!name&&m.length>=4&&tn.indexOf(m)>=0)name=fullName(it)})})}
    if(!name){
      var lo=t.split(/\b(?:going to sell|gonna sell|plan to sell|planning to sell|will sell|ill sell|i'll sell|selling|sell|sale)\b/i)[0];
      lo=lo.replace(/\b(?:genus|species)\s+[A-Za-z]+/ig,' ').replace(/\b(?:called|named)\b/ig,' ');
      lo=lo.replace(/\b(?:for|paid|at|cost(?:ing|s)?)\s+\$?\d+(?:\.\d+)?\s*(?:dollars?|bucks?|usd)?(?:\s+(?:each|apiece|a piece|per plant))?/ig,' ');
      lo=lo.replace(new RegExp('^\\s*(?:please\\s+)?(?:(?:i|we)\\s+)?(?:just\\s+)?(?:got|bought|have|received|purchased|picked up|add|adding|new)\\s+(?:'+NUMW+'\\s+)?(?:more\\s+|new\\s+)?(?:of\\s+)?','i'),' ');
      lo=lo.replace(/\$?\d+(?:\.\d+)?/g,' ').replace(/\b(?:dollars?|bucks?|each|apiece|them|and|then|i|we|to|a|an|the)\b/ig,' ').replace(/[,;]/g,' ').replace(/\s+/g,' ').trim();
      if(lo&&/^[a-z' ‘’-]+$/i.test(lo)&&lo.split(' ').length<=10&&!/^(?:more|extra|some|it|ones?|plants?|other)$/i.test(lo))name=lo;
    }
    var rest=before.replace(qm[0],' ');
    var cm=rest.match(new RegExp('(for|paid|at|cost(?:ing|s)?)\\s+\\$?(\\d+(?:\\.\\d+)?)(?:\\s*'+MONEY+')?(\\s+(?:each|apiece|a piece|per plant|per item|per one|ea))?','i'));
    var cost=null,total=null;
    var forAll=/\b(?:total|in total|for all|altogether|all together|for the lot|for (?:them )?all|for everything)\b/i.test(rest);
    var plantish=(function(){if(name){var ex=find(name);var c0=ex?ex.category:guessCategory(name,null);return catKey(c0)==='plant'}return /\b(?:plants?|cact\w*|succulents?)\b/i.test(t)})();
    if(cm){var v=parseFloat(cm[2]);if(cm[3]||/^cost/i.test(cm[1])||(plantish&&!forAll)){cost=v}else{total=v;cost=v/q}}
    else if(rest.match(/\$?(\d+(?:\.\d+)?)\s*(?:dollars?|bucks?)?\s*(?:each|apiece|a piece|ea)\b/i)){cost=parseFloat(rest.match(/\$?(\d+(?:\.\d+)?)\s*(?:dollars?|bucks?)?\s*(?:each|apiece|a piece|ea)\b/i)[1])}
    else{var bn=rest.match(/(?:^|[^\d.$])\$?(\d+(?:\.\d+)?)\s*(?:dollars?|bucks?)?\s*$/i);if(bn){if(plantish&&!forAll)cost=parseFloat(bn[1]);else{total=parseFloat(bn[1]);cost=total/q}}}
    var pm=after.match(/\$?(\d+(?:\.\d+)?)/);
    var gm=t.match(/\bgenus\s+([A-Za-z]+)/i);
    var price=pm?parseFloat(pm[1]):null;
    if(!name&&cost==null&&price==null)return null;
    return {action:'add',qty:q,name:name,genus:gm?gm[1]:null,cost:cost,price:price,costTotal:total};
  }
  function splitClauses(t){
    var re=/\b(?:i\s+)?(?:just\s+)?(sold|got|bought|added|add|received|restocked|restock|picked up)\b/gi,pos=[],m,sold=false;
    while((m=re.exec(t))){
      /* a new action starts where the verb is followed by how many ("bought 6 ..."); "bought from Bob" is not a new one */
      var after=t.slice(m.index+m[0].length);
      if(/sold/i.test(m[1])||/^\s+(?:another\s+|more\s+|in\s+)?\d/.test(after)||!pos.length){pos.push(m.index);if(/sold/i.test(m[1]))sold=true}
    }
    if(!sold&&pos.length<2)return [t];
    var out=[];
    for(var i=0;i<pos.length;i++){
      var seg=t.slice(i===0?0:pos[i],i+1<pos.length?pos[i+1]:t.length).replace(/[\s,;]*(?:and then|and also|then|and)?[\s,;]*$/i,'').trim();
      if(!seg)continue;
      /* "sold 1 opuntias at 20 and 1 at 24" -> two sales */
      var vm=seg.match(/^(?:i\s+)?(?:just\s+)?sold\b/i);
      if(vm){
        var parts=seg.split(/\s*(?:,|;|\band\b)\s+(?=\d+\s+(?!dollars?\b|bucks\b)[a-z])/i);
        var prevName='';
        parts.forEach(function(pt,k){
          var full=k===0?pt:'sold '+pt;
          /* "1 at 24" with no plant name means the same plant as just before */
          var bare=full.match(/^sold\s+(\d+)\s+((?:at|for|from|@|each)\b.*|\$.*)$/i);
          if(bare&&prevName)full='sold '+bare[1]+' '+prevName+' '+bare[2];
          var nm=full.match(/^(?:i\s+)?(?:just\s+)?sold\s+\d+\s+(?:of\s+(?:the\s+)?)?(.+?)(?=\s+(?:at|for|from|@|each)\b|\s*\$|$)/i);
          if(nm)prevName=nm[1];
          out.push(full);
        });
      }else out.push(seg);
    }
    return out.length>1?out:[t];
  }
  function parseClause(c){var pc=pullCategory(c);c=pc.t;var pv=pullVendor(c);var f=fixTypos(pv.t);var r=localParse(f)||freeParse(f);if(r&&pv.vendor&&(r.action==='add'||r.action==='sell'))r.vendor=pv.vendor;if(r&&pc.category&&r.action==='add')r.category=pc.category;if(r){r.hintText=f;if(r.name)r.name=decSizes(r.name)}return r}
  function multiSteps(clauses){
    var steps=[],lines=[],run={},last=null,touched=[],newNames=[];
    for(var i=0;i<clauses.length;i++){
      var r=parseClause(clauses[i]);
      if(!r||(r.action!=='sell'&&r.action!=='add'))return {error:'I could not read “'+clauses[i]+'”. Try saying one thing at a time.'};
      var it=r.name?find(r.name):last;
      if(!it&&r.name&&r.action!=='sell')it=allItems.filter(function(i){return plMatch(i.name,r.name)||plMatch(fullName(i),r.name)})[0]||null;
      if(r.action==='sell'){
        if(!it)return {error:'I could not find '+(r.name?'a plant called “'+r.name+'”.':'which plant you sold. Say its name.')};
        var ls=sameLines(it);
        if(ls.length>1){var hn=lineHint(r.hintText,r.vendor),cl=chooseLines(ls,hn);if(cl.none)return {error:'I could not find that '+fullName(it)+' line. '+whichMsg(it.name,ls)};
          if(hn.num!=null||hn.vendor){var inS=cl.lines.filter(function(l){return (run[l.id]!=null?run[l.id]:l.qty)>0});it=inS[0]||cl.lines[0]}}
        var have=run[it.id]!=null?run[it.id]:it.qty;
        if(r.qty>have)return {error:'Only '+have+' '+fullName(it)+' in stock, so '+r.qty+' cannot be sold.'};
        run[it.id]=have-r.qty;last=it;if(touched.indexOf(it)<0)touched.push(it);
        steps.push({kind:'sell',item:it,qty:r.qty,after:have-r.qty});
        lines.push('Sold '+r.qty+' '+lineLabel(it)+'. Stock goes from '+have+' to '+(have-r.qty)+'.');
      }else if(it&&(r.name||(r.name=it.name))&&addResult(r,false).kind==='restock'){
        it=addResult(r,false).item;
        var have2=run[it.id]!=null?run[it.id]:it.qty;
        var gnew=r.genus?genusText(r.genus):null,extra=[];
        if(r.cost!=null)extra.push('cost '+money(r.cost));
        if(r.price!=null)extra.push('sell price '+money(r.price));
        if(gnew&&gnew!==it.genus)extra.push('genus '+gnew);
        run[it.id]=have2+r.qty;last=it;if(touched.indexOf(it)<0)touched.push(it);
        steps.push({kind:'restock',item:it,qty:r.qty,after:have2+r.qty,cost:r.cost,price:r.price,genus:gnew,vendor:r.vendor||null});
        lines.push('Add '+r.qty+' '+fullName(it)+'. Stock goes from '+have2+' to '+(have2+r.qty)+'.'+(extra.length?' New '+extra.join(' and ')+'.':''));
      }else{
        if(!r.name)return {error:'Which plant did you get? Say its name.'};
        var res=addResult(r,false);
        if(res.error)return {error:res.error};
        steps.push({kind:'new',pend:res});lines.push(res.text);newNames.push(res.name+(res.vendor?' from '+res.vendor:'')+' added with '+res.qty);
      }
    }
    var fin=touched.map(function(x){return lineLabel(x)+' has '+run[x.id]+' in stock'}).concat(newNames).join(', ');
    return {kind:'multi',steps:steps,lines:lines,touched:touched,run:run,summary:fin,text:lines.join(' ')};
  }
  var BUNDLE=/[,;.]?\s*(?:and\s+)?(?:(?:it|they)\s*(?:'?re|'?s|are|is)?\s+)?(?:sold|sell|selling|included|go|goes|come|comes|given|give)\s+(?:together\s+)?(?:with|in|along with)\s+(?:the\s+|my\s+|each\s+|every\s+)?(?:plants?|cacti|cactus(?:es)?)\b/i;
  /* marks a pot line from the Pots box; random each time the app opens, so typed text can never pretend to be one */
  var POTKEY='\u0001pot'+Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(12)),function(b){return (b+256).toString(16).slice(1)}).join('')+':';
  /* "8 Oz" / "8oz" / "8 ounce" → "8 oz" */
  function ozName(n){return String(n).replace(/(\d)\s*(?:oz|ounces?)\b\.?/gi,'$1 oz')}
  function potResult(r,typedOnPurpose){
    var nm=String(r.name||'').replace(/\s+/g,' ').trim();if(!nm)return {error:'Which pot? Type its name first, for example “terracotta 6 inch 10 2 6”.'};
    if(nm.length>80)return {error:'That pot name is too long (80 letters at most).'};
    nm=ozName(title(nm));
    var cat=SIDES[sideOfCat(r.category)]||'Pots',one=cat==='Candles'?'candle':'pot';
    var pots=allItems.filter(function(i){return sideOfCat(i.category)===sideOfCat(cat)}),ex=pots.filter(function(i){return plMatch(i.name,nm)})[0]||null;
    if(ex){var mt=sameLines(ex).filter(function(l){return sideOfCat(l.category)===sideOfCat(cat)&&(r.cost==null||Math.abs((l.cost||0)-r.cost)<0.005)&&(r.price==null||!(l.price>0)||Math.abs(l.price-r.price)<0.005)});
      if(mt.length){var it=mt.filter(function(l){return l.qty>0})[0]||mt[0];return {kind:'restock',item:it,qty:r.qty,cost:r.cost,price:r.price,genus:null,vendor:null,text:'Add '+r.qty+' '+it.name+' ('+one+'). Stock goes from '+it.qty+' to '+(it.qty+r.qty)+'.'}}
      nm=ex.name}
    var note=(r.cost==null||r.price==null)?' No price heard for one or both, so they start at $0.00. You can set them in the spreadsheet or with Edit.':'';
    return {kind:'new',costTotal:r.costTotal!=null?r.costTotal:null,name:nm,genus:'',category:cat,vendor:'',qty:r.qty,cost:r.cost||0,price:r.price||0,
      text:(ex?'New separate line: ':'New '+one+': ')+nm+', '+r.qty+' in stock, cost '+money(r.cost||0)+' each'+(r.costTotal!=null?' ('+money(r.costTotal)+' for all '+r.qty+')':'')+', sells '+money(r.price||0)+' each.'+note};
  }
  async function interpret(text,spoken){
    /* a pot typed in the Pots section: the name exactly as typed */
    if(String(text).indexOf(POTKEY)===0){var pd;try{pd=JSON.parse(String(text).slice(POTKEY.length))}catch(e){return {error:'I could not read that line.'}}
      if(!pd||typeof pd.name!=='string'||!(pd.qty>0)||pd.qty>100000)return {error:'Use a number above 0 for how many.'};
      return potResult({name:pd.name,qty:pd.qty,cost:pd.cost,price:pd.price,category:SIDES[pd.side]||'Pots'},true)}
    /* teach a genus: "black mamba genus sansevieria", "set black mamba genus to sansevieria", "black mamba is a sansevieria".
       Every line with that plant (any size) gets it, and plants typed later with that name pick it up from the list. */
    var gm=String(text).trim().match(/^(?:set\s+|change\s+)?(?:the\s+)?(.+?)(?:'s)?\s+(?:genus\s+(?:to\s+|is\s+|as\s+|=\s*)?|is\s+(?:an?\s+)?)([a-z][a-z-]{2,})\s*$/i);
    if(gm&&(/\bgenus\b/i.test(text)||GENSET[gm[2].toLowerCase()])){
      var gName=gm[1].trim(),gG=capG(gm[2]);if(GENSET[gm[2].toLowerCase()])gG=capG(gm[2].toLowerCase());
      var coreOf=function(x){return String(x||'').toLowerCase().replace(/[’'`]/g,'').replace(/[^a-z0-9 ]+/g,' ').trim().split(/\s+/).filter(function(w){return w&&!SIZE_OR_LOOK.test(w)}).join(' ')};
      var want=coreOf(expandShort(gName)),hits=allItems.filter(function(i){return coreOf(i.name)===want||plMatch(i.name,gName)||plMatch(fullName(i),gName)});
      if(!hits.length){var f1=find(expandShort(gName));if(f1)hits=[f1]}
      if(!hits.length)return {error:'I could not find a plant called “'+gName+'”.'};
      return {kind:'genusAll',items:hits,genus:gG,text:'Set the genus of '+hits.map(function(i){return i.name}).join(', ')+' to '+gG+'.'}}
    text=expandShort(normNums(text)).replace(/[,.;]?\s*\bfor\s+(?:the\s+|my\s+)?pots?\s*[.!]?\s*$/i,'');
    var r=await interpret0(text,spoken);
    return r;
  }
  async function interpret0(text,spoken){
    text=encSizes(text);
    var r0=await interpret1(text,spoken);
    if(r0&&r0.text)r0.text=decSizes(r0.text);if(r0&&r0.lines)r0.lines=r0.lines.map(decSizes);if(r0&&r0.summary)r0.summary=decSizes(r0.summary);if(r0&&r0.error)r0.error=decSizes(r0.error);
    return r0;
  }
  async function interpret1(text,spoken){
    var cl0=splitClauses(fixTypos(text));
    if(cl0.length>1)return multiSteps(cl0);
    var pc0=pullCategory(text);if(pc0.category)text=pc0.t;
    var pv0=pullVendor(text);
    if(pv0.vendor)text=pv0.t;
    var fixed=fixTypos(text);
    var cl=splitClauses(fixed);
    if(cl.length>1)return multiSteps(cl);
    var r=localParse(fixed)||freeParse(fixed);
    if(r&&pv0.vendor&&(r.action==='add'||r.action==='sell'))r.vendor=pv0.vendor;
    if(r&&pc0.category&&r.action==='add')r.category=pc0.category;
    if(r&&r.name)r.name=decSizes(r.name);
    if(r)r.hintText=fixed;
    if(r&&!r.name&&/\bpots?\b/i.test(text))r.name='Pots';
    if(r&&r.action==='add'&&(r.cost==null||r.price==null)&&sampleFn&&(text.match(/\d+(?:\.\d+)?/g)||[]).length>=2){
      try{
        var xf=await sampleFn.json('A seller typed or said (it may have typos, bad grammar or speech-to-text mistakes): '+JSON.stringify(text)+'\nThey are adding stock. Reply with only JSON: {"qty": number, "cost_each": number|null, "cost_total": number|null, "price_each": number|null}. cost is what they PAID, price is what they will SELL for. Use null for anything not said. If they give a total for all of them use cost_total, if per piece use cost_each.',{modelTier:'quick'});
        if(xf){
          var cE=xf.cost_each!=null?Number(xf.cost_each):null,cT=xf.cost_total!=null?Number(xf.cost_total):null,pE=xf.price_each!=null?Number(xf.price_each):null;
          if(r.cost==null){if(cE>=0&&cE!=null&&isFinite(cE))r.cost=cE;else if(cT!=null&&isFinite(cT)&&cT>=0){r.cost=cT/r.qty;r.costTotal=cT}}
          if(r.price==null&&pE!=null&&isFinite(pE)&&pE>=0)r.price=pE;
        }
      }catch(e){if(e&&(e.code==='not_granted'||e.code==='sampling_disabled'))sampleFn=null}
    }
    if(!r&&sampleFn){
      var names=items.map(function(i){return i.name}).join(', ')||'none yet';
      var prompt='You turn one sentence from a cactus seller into JSON.\n'+
        (spoken?'This text came from speech-to-text, so expect mishearings, filler words like "um" and "so", numbers written as words, "dollars" spelled loosely, and no punctuation. Work out what the person most likely said.\n':'This text was typed and may contain typos, so read it charitably.\n')+
        'Plants already in the list: '+names+'.\n'+
        'Reply with only JSON in this shape: {"action":"sell"|"add"|"set"|"unknown","name":string|null,"genus":string|null,"qty":number|null,"cost":number|null,"price":number|null,"field":"cost"|"price"|"qty"|"reorderAt"|null,"value":number|null}\n'+
        'Mistyped or misspelled words (including plant names) should be read as what the person meant. Plant names are short (like "Bg" or "Golden Barrel"), never a whole sentence. If the person did not say what the plant is called, use null for name. "cost" and "price" are always per single plant: if the person gives a total for several plants, divide by the number of plants. '+
        '"sell" means some were sold. "add" means new stock arrived or a new plant should be listed. "set" means one value of an existing plant changes: put which one in "field" (cost, price = sell price, qty = how many in stock, reorderAt = the low-stock reminder level) and the new number in "value". If the sentence clearly means a plant already in the list, use that exact name. Use null for anything not said.\n'+
        'Sentence: '+JSON.stringify(text);
      try{r=await sampleFn.json(prompt,{modelTier:'quick'})}catch(e){
        if(e&&(e.code==='not_granted'||e.code==='sampling_disabled'))sampleFn=null;
        r=null;
      }
      if(r&&r.action==='set'){
        r.value=Number(r.value);
        if(['cost','price','qty','reorderAt'].indexOf(r.field)<0||!isFinite(r.value)||r.value<0)r=null;
      }else if(r&&(r.action==='sell'||r.action==='add')){
        r.qty=Number(r.qty);r.cost=r.cost==null?null:Number(r.cost);r.price=r.price==null?null:Number(r.price);
        if(!(r.qty>0))r=null;
      }else r=null;
    }
    if(!r||(r.action!=='add'&&!r.name))return {error:'I did not catch that. Try “sold 3 golden barrel”, “set bunny ears price to 10”, or “add 20 bunny ears, cost 3, sell 9”.'};
    if(r.action==='add'&&!r.name&&sampleFn){
      try{
        var xn=await sampleFn.json('A cactus seller typed or said: '+JSON.stringify(text)+'\nFind the plant (or pot) being added. Reply with only JSON: {"name": the common name as the seller wrote it, "genus": the scientific name (genus and species) if one is given or clearly meant, else null}. If no plant name is in the sentence use null for name.',{modelTier:'quick'});
        if(xn&&xn.name&&String(xn.name).split(/\s+/).length<=10){r.name=String(xn.name).trim();if(xn.genus&&!r.genus)r.genus=String(xn.genus).trim()}
      }catch(e){if(e&&(e.code==='not_granted'||e.code==='sampling_disabled'))sampleFn=null}
    }
    if(r.action==='add'&&!r.name){
      var bits=[r.qty+' in stock'];
      if(r.cost!=null)bits.push('cost '+money(r.cost)+' each'+(r.costTotal!=null?' ('+money(r.costTotal)+' for all '+r.qty+')':''));
      if(r.price!=null)bits.push('selling for '+money(r.price)+' each');
      return {kind:'needname',draft:r,text:'I heard: '+bits.join(', ')+'. What is it called?'};
    }
    var it=find(r.name);
    if(r.action==='set'){
      if(!it)return {error:'I could not find a plant called “'+r.name+'”.'};
      var v=(r.field==='qty'||r.field==='reorderAt')?Math.round(r.value):r.value;
      return {kind:'set',item:it,field:r.field,value:v,text:'Change '+fullName(it)+'’s '+LABEL[r.field]+' from '+showVal(r.field,it[r.field])+' to '+showVal(r.field,v)+'.'};
    }
    if(r.action==='sell'){
      if(!it)return {error:'I could not find a plant called “'+r.name+'”. Add it first, for example “add 10 '+r.name+'”.'};
      var all0=sameLines(it),sl=all0.filter(function(i){return i.qty>0});
      var hint=lineHint(r.hintText,r.vendor),salePrice=(!hint.costFirst&&hint.num!=null)?hint.num:null;
      if(all0.length>1){
        if(hint.costFirst||hint.vendor){
          var ch=chooseLines(all0,{num:hint.costFirst?hint.num:null,vendor:hint.vendor,costFirst:hint.costFirst});
          if(ch.none)return {error:'I could not find that '+fullName(it)+' line. '+whichMsg(it.name,all0)};
          sl=ch.lines.filter(function(i){return i.qty>0});if(!sl.length)return {error:lineLabel(ch.lines[0])+' is sold out.'};it=sl[0];
        }else if(salePrice!=null){
          var pl=all0.filter(function(l){return !l.bundled&&Math.abs(l.price-salePrice)<0.005&&l.qty>0});
          if(pl.length){sl=pl;it=pl[0]}else if(sl.length){it=sl[0]}
        }
      }
      if(salePrice!=null&&Math.abs(salePrice-it.price)<0.005)salePrice=null;
      var atTxt=salePrice!=null?' at '+money(salePrice)+' each':'';
      var tot=sl.reduce(function(a,i){return a+i.qty},0);
      if(r.qty>it.qty&&sl.length>1&&r.qty<=tot){
        var left0=r.qty,stp=[],ln=[],run={};
        sl.sort(function(a,b){return a===it?-1:b===it?1:0});
        sl.forEach(function(l){if(left0<=0)return;var u=Math.min(left0,l.qty);left0-=u;run[l.id]=l.qty-u;stp.push({kind:'sell',item:l,qty:u,after:l.qty-u,salePrice:salePrice});ln.push('Sold '+u+' '+lineLabel(l)+atTxt+'. Stock goes from '+l.qty+' to '+(l.qty-u)+'.'+(l.qty-u<=0&&!(l.onOrder>0)?' That was the last one, so it comes off the stock list. The sale stays in Profit from sales.':''))});
        return {kind:'multi',steps:stp,lines:ln,touched:stp.map(function(x){return x.item}),run:run,summary:stp.map(function(x){return lineLabel(x.item)+' has '+x.after+' in stock'}).join(', '),text:ln.join(' ')};
      }
      if(r.qty>it.qty)return {error:'Only '+(sl.length>1?tot:it.qty)+' '+lineLabel(it)+' in stock, so '+r.qty+' cannot be sold.'};
      return {kind:'sell',item:it,qty:r.qty,salePrice:salePrice,text:'Sold '+r.qty+' '+lineLabel(it)+atTxt+'. Stock goes from '+it.qty+' to '+(it.qty-r.qty)+'.'+(it.qty-r.qty<=0&&!(it.onOrder>0)?' That was the last one, so it comes off the stock list. The sale stays in Profit from sales.':'')};
    }
    return addResult(r);
  }
  /* is what was typed the same plant as this line? exact name (with or without its genus), the same words, a plural, or a 1-letter slip;
     a different genus typed means a different plant ("Melocactus azureus" is not "Pilosocereus azureus") */
  /* the same name, allowing one of them to be plural (aloe / aloes, cactus / cactuses) */
  function plMatch(a,b){var v=function(x){x=norm(x);return [x,x.replace(/s$/,''),x.replace(/es$/,'')]},A=v(a),B=v(b);return A.some(function(x){return x.length>=3&&B.indexOf(x)>=0})}
  function samePlant(typed,r,it){
    var t=String(typed||''),tn=norm(t),fn=norm(fullName(it)),nn=norm(it.name);
    var tg=r&&r.genus?genusText(r.genus):'';if(!tg){var w0=t.trim().split(/\s+/)[0];if(/\s/.test(t.trim())&&GENSET[w0.toLowerCase()])tg=capG(w0.toLowerCase())}
    if(tg&&it.genus&&norm(tg)!==norm(it.genus)&&!/\s/.test(String(it.genus).trim()))return false;
    if(plMatch(t,fullName(it))||plMatch(t,it.name))return true;
    if(tg&&plMatch(tg+' '+t,fullName(it)))return true;
    var wk=wordsKey(t);if(wk&&(wk===wordsKey(fullName(it))||wk===wordsKey(it.name)))return true;
    if(fn.length>=6&&lev(tn,fn)<=1)return true;if(nn.length>=6&&lev(tn,nn)<=1)return true;
    return false;
  }
  function addResult(r,typedOnPurpose){
    /* pots: any name is fine, the category is Pots, no genus */
    if(r&&!r.category&&side!=='plants')r.category=sideCat();
    if(r&&!r.category&&guessCategory(r.name)!=='Plants')r.category=guessCategory(r.name);
    if(r&&sideOfCat(r.category)!=='plants')return potResult(r,typedOnPurpose);
    if(r.name&&/^gr[ae]y\s+ghost\b/i.test(String(r.name).trim()))r=Object.assign({},r,{name:'Lactea '+String(r.name).trim()});
    var orig=r.name,sn=splitName(r.name);
    r=Object.assign({},r,{name:sn.name,genus:r.genus||sn.sci||guessGenus(sn.name)||null});
    var it=find(orig)||find(r.name);
    if(it&&!samePlant(orig,r,it))it=null;
    if(!it){var st0=norm(orig);if(st0.length>=3)it=allItems.filter(function(i){return plMatch(i.name,orig)||plMatch(fullName(i),orig)})[0]||null}
    /* just a genus ("Lithops", "Sansevieria"): that is the genus too */
    if(!r.genus){var gw0=String(r.name||'').trim();if(gw0&&!/\s/.test(gw0)){var gl=gw0.toLowerCase(),gh=[gl,gl.replace(/s$/,''),gl.replace(/es$/,'')].filter(function(x){return GENSET[x]})[0];if(gh)r.genus=capG(gh)}}
    var sepLine=false;
    if(it){
      var vn=vnorm(r.vendor);
      var mt=sameLines(it).filter(function(l){
        var lv=vnorm(l.vendor);
        if(r.vendor&&lv&&lv!==vn)return false;
        if(r.cost!=null&&Math.abs((l.cost||0)-r.cost)>0.005)return false;
        if(r.price!=null&&l.price>0&&!l.bundled&&Math.abs(l.price-r.price)>0.005)return false;
        return true;
      });
      if(mt.length){it=mt.filter(function(l){return l.qty>0})[0]||mt[0]}else{sepLine=true;r=Object.assign({},r,{name:it.name});if(!r.genus&&it.genus)r.genus=it.genus;if(r.price==null&&it.price>0)r.price=it.price;it=null}
    }
    if(it){
      var extra=[];
      if(r.cost!=null)extra.push('cost '+money(r.cost));
      if(r.price!=null)extra.push('sell price '+money(r.price));
      var gnew=r.genus?genusText(r.genus):null;
      if(gnew&&gnew!==it.genus)extra.push('genus '+gnew);
      return {kind:'restock',item:it,qty:r.qty,cost:r.cost,price:r.price,genus:gnew,vendor:r.vendor||null,text:'Add '+r.qty+' '+fullName(it)+'. Stock goes from '+it.qty+' to '+(it.qty+r.qty)+'.'+(extra.length?' New '+extra.join(' and ')+'.':'')};
    }
    if(typedOnPurpose?r.name.split(/\s+/).length>20:(r.name.split(/\s+/).length>6||/\d/.test(r.name.replace(SZ_RE,''))))return {error:'I could not tell the name. Try “bought 6 golden barrel at 5 sell for 12”.'};
    var nm=title(r.name);
    var note=(r.cost==null||r.price==null)?' No price heard for one or both, so they start at $0.00. You can set them in the spreadsheet or with Edit.':'';
    var gN=r.genus?genusText(r.genus):(guessGenus(nm)||'');
    return {kind:'new',costTotal:r.costTotal!=null?r.costTotal:null,name:nm,genus:gN,category:r.category||guessCategory(nm,gN),vendor:r.vendor||'',qty:r.qty,cost:r.cost||0,price:r.price||0,
      text:(sepLine?'New separate line: ':'New: ')+(function(){var pn=plantName(nm,gN,r.category||guessCategory(nm,gN));return fullName(pn)+(pn.genus?' ('+pn.genus+')':'')})()+(r.vendor?' from '+r.vendor:'')+', '+r.qty+' in stock, cost '+money(r.cost||0)+' each'+(r.costTotal!=null?' ('+money(r.costTotal)+' for all '+r.qty+')':'')+', sells '+money(r.price||0)+' each.'+note};
  }
