  /* ---------- categories ---------- */
  function catKey(c){return String(c||'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/(es|s)$/,'')}
  function knownCats(){var seen=Object.create(null),out=[];allItems.forEach(function(i){var c=String(i.category||'').trim();if(c&&!seen[catKey(c)]){seen[catKey(c)]=1;out.push(c)}});return out}
  var PRODUCT_CATS=[
    [/^(pots?|planters?|containers?|saucers?)$/,'Pots'],
    [/^candles?$/,'Candles'],
    [/^(candles?|tealights?|votives?|wax|melts?)$/,'Candles'],
    [/^(wines?|merlot|cabernet|chardonnay|pinot|riesling|rose|rosé|prosecco|champagne|moscato|malbec|sauvignon|zinfandel|sangria)$/,'Wine'],
    [/^(beers?|ales?|lagers?|ipas?|ciders?|stouts?|seltzers?)$/,'Beer'],
    [/^(liquor|whiskey|whisky|vodka|tequila|rum|gin|bourbon|mezcal)$/,'Liquor'],
    [/^(cups?|mugs?|tumblers?|glass|glasses|goblets?|flutes?)$/,'Cups'],
    [/^(soil|mix|potting|perlite|pumice|fertili[sz]ers?|gravel|rocks?|stones?|sand|mulch)$/,'Soil & Supplies'],
    [/^(soaps?|lotions?|balms?|scrubs?|bombs?|shampoos?)$/,'Bath & Body'],
    [/^(shirts?|t-shirts?|tees?|hoodies?|hats?|caps?|socks?|sweatshirts?|jackets?|aprons?)$/,'Clothing'],
    [/^(earrings?|necklaces?|rings?|bracelets?|pendants?|jewel(?:le)?ry|charms?)$/,'Jewelry'],
    [/^(stickers?|magnets?|pins?|patches?|keychains?)$/,'Stickers & Pins'],
    [/^(cards?|postcards?|prints?|posters?|paintings?|canvas|art)$/,'Art & Cards'],
    [/^(books?|journals?|notebooks?)$/,'Books'],
    [/^(coffee|tea|teas)$/,'Coffee & Tea'],
    [/^(candy|candies|chocolates?|snacks?|cookies?|jams?|honey|sauces?)$/,'Food'],
    [/^(toys?|plush|puzzles?|games?)$/,'Toys'],
    [/^(seeds?|bulbs?)$/,'Seeds']];
  /* everything sold here is a plant: new products go in Plants unless you name a category yourself */
  /* plants, unless the name says pot / planter / saucer (in the Pots section everything new is a pot) */
  function guessCategory(name,genus){var n=String(name||'');return /\bcandles?\b/i.test(n)?'Candles':/\b(?:pots?|planters?|saucers?)\b/i.test(n)?'Pots':'Plants'}
  function guessCategoryOld(name,genus){
    var t=String(name||'').toLowerCase(),words=t.replace(/[^a-z\- ]+/g,' ').trim().split(/\s+/).filter(Boolean);
    /* an existing category named in the product's name wins */
    var ks=knownCats();
    for(var i=words.length-1;i>=0;i--){var wk=catKey(words[i]);for(var j=0;j<ks.length;j++)if(catKey(ks[j])===wk)return ks[j]}
    /* the last product word decides: "wine glass" is a cup, "cactus mug" is a cup, "6 inch pots" are pots */
    for(var a=words.length-1;a>=0;a--)for(var b=0;b<PRODUCT_CATS.length;b++)if(PRODUCT_CATS[b][0].test(words[a]))return PRODUCT_CATS[b][1];
    if(genus||guessGenus(name)||/\b(cact|cacti|succulent|plant|seedling|cutting)/.test(t))return 'Plants';
    if(words.some(latinish))return 'Plants';
    var last=words[words.length-1]||'';
    if(!last||last.length<3)return 'Other';
    var pl=/s$/.test(last)?last:(/(x|ch|sh)$/.test(last)?last+'es':last+'s');
    return capG(pl);
  }
  var CATRE=/\b(?:in\s+(?:the\s+)?)?(?:category|categories|section)\s+(?:of\s+|is\s+|called\s+)?["“']?([A-Za-z][A-Za-z0-9 &'\-]*?)["”']?(?=\s+(?:at|for|from|cost|costs|sell|sells|selling|each|and|then|genus|price|vendor)\b|[,;.]|\s*$)/i;
  function pullCategory(t){var m=String(t).match(CATRE);if(!m)return {t:t,category:null};return {t:String(t).replace(m[0],' ').replace(/\s+/g,' ').trim(),category:title(m[1].trim())}}
  /* sizes like 6 inch, 4", 8 oz, 1 gallon stay part of a name instead of being read as how many or a price */
  var SZ_RE=/(\d+(?:\.\d+)?)\s*-?\s*(inch(?:es)?|in\b\.?|"|”|''|cm|mm|ft|foot|feet|gal(?:lon)?s?\b|oz|ounces?|qt|quarts?|lbs?|pounds?|liters?|litres?|l\b)/gi;
  function encSizes(t){return String(t).replace(SZ_RE,function(m,n,u){var d=n.replace(/\./g,'p').replace(/\d/g,function(x){return 'abcdefghij'.charAt(+x)});var uu=/^("|”|''|in\b\.?)$/i.test(u)?'inch':u.toLowerCase();return 'xsz'+d+' '+uu})}
  function decSizes(t){return t==null?t:String(t).replace(/xsz([a-jp]+)/gi,function(m,d){return d.toLowerCase().replace(/p/g,'.').replace(/[a-j]/g,function(x){return String('abcdefghij'.indexOf(x))})})}
  function freshId(name){var id=slug(name),n=2;while(allItems.some(function(i){return i.id===id}))id=slug(name)+'-'+(n++);return id}
  function lev(a,b){
    var d=[],i,j;
    for(i=0;i<=a.length;i++)d[i]=[i];
    for(j=0;j<=b.length;j++)d[0][j]=j;
    for(i=1;i<=a.length;i++)for(j=1;j<=b.length;j++){
      d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a.charAt(i-1)===b.charAt(j-1)?0:1));
      if(i>1&&j>1&&a.charAt(i-1)===b.charAt(j-2)&&a.charAt(i-2)===b.charAt(j-1))d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);
    }
    return d[a.length][b.length];
  }
  /* mistyped or misheard command words are put right before the sentence is read; plant names are left alone */
  var VOCAB='then sold sell selling sale add adding got bought purchased received called named genus species cost costs paid price dollars dollar bucks each apiece them going gonna restock picked have please just change update quantity count reminder reorder stock eleven twelve fifteen twenty thirty fifty three four five seven eight nine'.split(' ');
  var NV=NP({zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fourty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90});
  function normNums(t){
    t=String(t||'').replace(/\bhalf\s+(?:a\s+)?dozen\b/ig,'6').replace(/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+dozen\b/ig,function(m,n){var v=/^\d+$/.test(n)?parseInt(n,10):NV[n.toLowerCase()];return String(v*12)}).replace(/\b(?:a\s+)?dozen\b/ig,'12').replace(/\ba\s+hundred\b/ig,'100');
    var toks=t.split(/(\s+)/),out=[],i=0;
    function isNum(w){w=w.toLowerCase().replace(/[^a-z-]/g,'');return w==='hundred'||NV[w]!=null||(w.indexOf('-')>0&&w.split('-').every(function(p){return NV[p]!=null}))}
    while(i<toks.length){
      var w=toks[i];
      if(/^\s+$/.test(w)||!isNum(w)){out.push(w);i++;continue}
      var j=i,total=0,cur=0,last=i;
      while(j<toks.length){
        var tk=toks[j];
        if(/^\s+$/.test(tk)){j++;continue}
        var lw=tk.toLowerCase().replace(/[^a-z-]/g,'');
        if(lw==='and'&&j+2<toks.length&&isNum(toks[j+2])){j++;continue}
        if(!isNum(tk))break;
        if(lw==='hundred')cur=(cur||1)*100;
        else lw.split('-').forEach(function(p){cur+=NV[p]});
        last=j;j++;
      }
      var trail=toks[last].match(/[^A-Za-z-]+$/);
      out.push(String(total+cur)+(trail?trail[0]:''));
      i=last+1;
    }
    return out.join('');
  }
  var DONTFIX=' post most lost host best rest test past fast cast mist list just dust west east coast boat coat goat root roots pots pot plant plants cacti cactus large small color white black blue red pink green yellow orange purple golden barrel torch wine wines vine vines mine pine line fine dine cup cups mug mugs candle candles soil hat hats cap caps tea set sets bag bags box boxes card cards ';
  function fixTypos(text){
    text=String(text).replace(/\bsel\b/gi,'sell').replace(/\bsld\b/gi,'sold').replace(/\bselling\s+fo\b/gi,'selling for');
    var plant=Object.create(null);
    allItems.forEach(function(it){String(it.name+' '+it.genus).toLowerCase().split(/[^a-z0-9]+/).forEach(function(w){if(w)plant[w]=1})});
    var CMD=['sold','sell','add','got','set','new'],SAFE=' i we a an the to it so ok um uh oh and all was had buy get put are any not now out our one two ten six bit then than ';
    text=text.replace(/^(\s*)([A-Za-z]{2,5})\b/,function(m,sp,w){
      var l=w.toLowerCase();
      if(CMD.indexOf(l)>=0||SAFE.indexOf(' '+l+' ')>=0)return m;
      var best=null;CMD.forEach(function(c){if(!best&&lev(l,c)<=1)best=c});
      return best?sp+best:m;
    });
    return text.replace(/[A-Za-z]+/g,function(w,off,str){
      var l=w.toLowerCase();
      if(l.length<4||plant[l]||VOCAB.indexOf(l)>=0||DONTFIX.indexOf(' '+l+' ')>=0)return w;
      if(/(?:called|named)\s+$/i.test(str.slice(0,off)))return w;
      var max=l.length<=5?1:2,best=null,bd=99;
      VOCAB.forEach(function(v){
        if(Math.abs(v.length-l.length)>max)return;
        var dd=lev(l,v);if(dd<bd){bd=dd;best=v}
      });
      return best&&bd<=max?best:w;
    });
  }
  function find(name){
    /* look in the section you are in first (Plants or Pots), then everywhere */
    var h0=null,keepAll=allItems,pool=allItems.filter(onSide);
    if(pool.length&&pool.length<keepAll.length){allItems=pool;try{h0=find0(name)}finally{allItems=keepAll}}
    if(!h0)h0=find0(name);
    if(h0&&h0.qty<=0){var alt=allItems.filter(function(i){return i!==h0&&norm(fullName(i))===norm(fullName(h0))&&i.qty>0})[0];if(alt)return alt}
    return h0;
  }
  function lineLabel(it){
    if(sameLines(it).length<2)return fullName(it);
    var b=[];if(it.vendor)b.push(it.vendor);b.push('cost '+money(it.cost));if(!it.bundled)b.push('sells '+money(it.price));
    return fullName(it)+' ('+b.join(', ')+')';
  }
  /* which line of a plant does a sentence mean? "at 24", "for $24", "the 9 dollar ones", "from Joe's" */
  function lineHint(text,vendor){
    var t=String(text||''),num=null;
    /* "cost 5" / "paid 5" picks the line by what it cost */
    var cm0=t.match(/\b(?:cost|costs|paid)\s*\$?\s*(\d+(?:\.\d+)?)/i);if(cm0)return {num:parseFloat(cm0[1]),vendor:vendor||null,costFirst:true};
    var m=t.match(/(?:\bat|\bfor|@|\beach)\s*\$?\s*(\d+(?:\.\d+)?)/i)||t.match(/\$\s*(\d+(?:\.\d+)?)/)||t.match(/(\d+(?:\.\d+)?)\s*(?:dollars?|bucks|\$)/i);
    if(m)num=parseFloat(m[1]);
    return {num:num,vendor:vendor||null};
  }
  function chooseLines(lines,hint){
    var c=lines.slice();
    if(hint.vendor){var v=vnorm(hint.vendor);var f=c.filter(function(l){var lv=vnorm(l.vendor);return lv&&(lv.indexOf(v)===0||v.indexOf(lv)===0)});if(!f.length)return {none:'vendor'};c=f}
    if(hint.num!=null){
      var byP=function(){return c.filter(function(l){return !l.bundled&&Math.abs(l.price-hint.num)<0.005})},byC=function(){return c.filter(function(l){return Math.abs(l.cost-hint.num)<0.005})};
      var p=hint.costFirst?byC():byP();
      if(!p.length)p=hint.costFirst?byP():byC();
      if(!p.length)return {none:'num'};c=p;
    }
    return {lines:c};
  }
  function whichMsg(name,lines){
    return 'Which '+name+'? You have '+lines.map(function(l){return (l.vendor?l.vendor+', ':'')+'cost '+money(l.cost)+(l.bundled?'':', sells '+money(l.price))+' ('+l.qty+' left)'}).join('; ')+'. Say for example “sold 2 '+name.toLowerCase()+' at '+(lines[lines.length-1].bundled?lines[lines.length-1].cost:lines[lines.length-1].price)+'”'+(lines.some(function(l){return l.vendor})?' or “from '+(lines.filter(function(l){return l.vendor})[0].vendor)+'”':'')+'.';
  }
  function sameLines(it){return allItems.filter(function(i){return norm(fullName(i))===norm(fullName(it))})}
  function vnorm(v){return String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'')}
  var VEND=/\b(?:from|vendor|supplier|seller)\s+([A-Za-z][A-Za-z0-9'&.\- ]*?)(?=\s+(?:at|for|cost|costs|paid|sell|sells|selling|each|and|then|genus|price|priced)\b|[,;]|\s*$)/i;
  var VKEY=/\b(?:from|vendor|supplier|seller)\s+(?:(?:the|a|an)\s+)?(?:(?:vendor|supplier|seller)\s+)?(?:(?:name|named|called|is)\s+)?/i;
  function knownVendors(){var seen=Object.create(null),out=[];allItems.forEach(function(i){var v=String(i.vendor||'').trim();if(v&&!seen[vnorm(v)]){seen[vnorm(v)]=1;out.push(v)}});return out}
  function pullVendor(t){
    t=String(t);
    var k=t.match(VKEY);
    if(k){
      var start=k.index,rest=t.slice(k.index+k[0].length);
      /* 1. a name in quotes is taken exactly as typed */
      var q=rest.match(/^["“'‘]([^"”'’]+)["”'’]/);
      if(q&&q[1].trim())return {t:(t.slice(0,start)+' '+rest.slice(q[0].length)).replace(/\s+/g,' ').trim(),vendor:q[1].trim()};
      /* 2. a vendor already in the list, matched word by word (allows small typos), longest first */
      var words=rest.split(/(\s+)/),best=null;
      knownVendors().forEach(function(v){
        var vn=vnorm(v),acc='',len=0;
        for(var i=0;i<words.length;i++){
          acc+=words[i];len+=words[i].length;
          if(!/\S/.test(words[i]))continue;
          var an=vnorm(acc);
          if(an.length>vn.length+2)break;
          var ok=an===vn||(vn.length>=5&&an.length>=vn.length-2&&lev(an,vn)<=Math.max(1,Math.floor(vn.length*0.2)));
          if(ok&&(!best||vn.length>best.vn.length)){best={v:v,vn:vn,cut:len};}
        }
      });
      if(best)return {t:(t.slice(0,start)+' '+rest.slice(best.cut)).replace(/\s+/g,' ').trim(),vendor:best.v};
    }
    /* 3. otherwise read up to the next price or quantity word */
    var m=t.match(VEND);if(!m)return {t:t,vendor:null};
    var v=m[1].trim().replace(/[.\s]+$/,'').replace(/^(?:(?:the|a|an)\s+)?(?:(?:vendor|supplier|seller)\s+)?(?:(?:name|named|called|is)\s+)?/i,'').trim();
    if(!v)return {t:t,vendor:null};
    return {t:t.replace(m[0],' ').replace(/\s+/g,' ').trim(),vendor:/[A-Z]/.test(v)?v:title(v)};
  }
  function nums(s){return (String(s||'').match(/\d+(?:\.\d+)?/g)||[]).join(',')}
  function find0(name){
    var bare=String(name||'').replace(/(?:\bat|\bfor|@|\beach|\bfrom)\b.*$/i,'').replace(/\$\s*\d+(?:\.\d+)?/g,'').replace(/\d+(?:\.\d+)?\s*(?:dollars?|bucks)\b/gi,'');
    var n=norm(name),nn=nums(bare);if(n.length<2)return null;
    var pool=allItems.filter(function(it){return nums(it.name)===nn});
    var hit=null;
    pool.forEach(function(it){var m=norm(fullName(it));if(!hit&&m===n)hit=it});
    var wk=wordsKey(bare);if(!hit&&wk)pool.forEach(function(it){if(!hit&&(wordsKey(fullName(it))===wk||wordsKey(it.name)===wk))hit=it});
    /* "small opuntia" must not land on "medium opuntia": sizes and looks have to agree */
    var dW=(String(bare).match(DESC_RE)||[]).map(descTitle).sort().join(','),dOK=function(it){return (String(fullName(it)).match(DESC_RE)||[]).map(descTitle).sort().join(',')===dW};
    if(!hit)pool=pool.filter(dOK);
    pool.forEach(function(it){var m=norm(it.name);if(!hit&&m===n)hit=it});
    if(hit)return hit;
    var onlyGenus=!/\s/.test(String(bare).trim())&&!!genusOfWord(String(bare).trim());
    pool.forEach(function(it){var m=norm(fullName(it));if(!hit&&m.length>=3&&((!onlyGenus&&m.indexOf(n)>=0)||n.indexOf(m)>=0))hit=it});
    pool.forEach(function(it){var m=norm(it.name);if(!hit&&m.length>=4&&n.indexOf(m)>=0)hit=it});
    if(hit)return hit;
    var best=null,bd=1e9,next=1e9;
    pool.forEach(function(it){
      var m=norm(fullName(it));if(m.length<4)return;
      var dd=lev(n,m);
      if(dd<bd){next=bd;bd=dd;best=it}else if(dd<next)next=dd;
    });
    if(best&&bd<=Math.max(1,Math.floor(norm(fullName(best)).length*0.25))&&bd<next)return best;
    return null;
  }

  function say(text,err){try{growSay()}catch(e){}var m=$('msg');m.textContent=text||'';m.className='msg'+(err?' err':'');if(text&&typeof undoGroup!=='undefined'&&undoGroup&&!undoing&&!redoing&&!/^(Undone|Redone)/.test(text)){if(!err)undoGroup.label=String(text);undoGroup=null}if(typeof syncUndo==='function')syncUndo()}
  /* reorder reminders are switched off */
  function needsReorder(it){return false&&!isGone(it)&&it.qty<=it.reorderAt&&!(it.onOrder>0)&&it.snoozedQty!==it.qty}
  function qctl(it){
    var id=h(it.id),dis=canWrite?'':' disabled';
    return '<span class="qctl"><input class="qn" id="n-'+id+'" data-q="'+id+'" type="number" min="1" step="1" value="'+h(qtyDraft[it.id]||1)+'" aria-label="How many '+h(it.name)+'"'+dis+'>'+
      '<button class="btn small" data-act="sellN" data-id="'+id+'"'+(it.qty>0?dis:' disabled')+'>Sold</button>'+
      '<button class="btn small" data-act="addN" data-id="'+id+'"'+dis+'>Add</button></span>';
  }
  function getN(id){var el=$('n-'+id);var v=Math.round(Number(el?el.value:qtyDraft[id]||1));return v>0?v:NaN}
  function statusOf(it){return it.qty===0?'Sold out':it.qty<=it.reorderAt?'Low':'OK'}
  function sorted(){
    /* A to Z by the name you see on the card (the genus only breaks ties) */
    var byName=function(a,b){return collate.compare(fullName(a),fullName(b))||collate.compare(String(a.name||''),String(b.name||''))};
    return items.slice().sort(function(a,b){
      if(sortMode==='plants'||sortMode==='products'){
        var pa=catKey(a.category)==='plant'?0:1,pb=catKey(b.category)==='plant'?0:1;if(sortMode==='products'){pa=1-pa;pb=1-pb}
        return (pa-pb)||collate.compare(a.category||'',b.category||'')||byName(a,b);
      }
      if(sortMode==='category')return collate.compare(a.category||'',b.category||'')||byName(a,b);
      if(sortMode==='genus'){
        var ga=a.genus||'',gb=b.genus||'';
        if(!ga!==!gb)return ga?-1:1;
        return collate.compare(ga,gb)||byName(a,b);
      }
      if(sortMode==='low')return (a.qty-b.qty)||byName(a,b);
      if(sortMode==='most')return (b.qty-a.qty)||byName(a,b);
      return byName(a,b);
    });
  }
  function visible(list){
    var s=query.toLowerCase().trim();if(!s)return list;
    var ck=catKey(s),isCat=!!ck&&knownCats().some(function(c){return catKey(c)===ck});
    if(isCat&&cat!=='all'){var keep=items;items=allItems.filter(function(i){return !isGone(i)});list=sorted();items=keep}
    return list.filter(function(it){return (isCat&&catKey(it.category)===ck)||(it.name+' '+it.genus+' '+(it.vendor||'')+' '+(it.category||'')).toLowerCase().indexOf(s)>=0});
  }
