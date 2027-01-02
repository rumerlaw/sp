  /* ---------- rendering ---------- */
  var popupId=null;
  var promptIdx=0;
  function promptHtml(it,i,n){
    var nm=h(lineLabel(it)),head=it.qty===0?(nm+' is sold out'):(nm+' is down to '+it.qty);
    var nav=n>1?'<div class="pnav"><button type="button" class="btn small" data-pnav="-1" aria-label="Previous reminder">‹</button><span>Reminder '+(i+1)+' of '+n+'</span><button type="button" class="btn small" data-pnav="1" aria-label="Next reminder">›</button></div>':'';
    return '<section class="prompt">'+nav+'<h3>'+head+'</h3>'+
        '<p>You reorder when there are '+it.reorderAt+' or fewer. Do you want to reorder?</p>'+
        (rc&&rc.id===it.id?('<div class="confirm"><strong>'+h(rc.how==='inperson'?('I have it: add '+rc.n+' '+fullName(it)+'. Stock goes from '+it.qty+' to '+(it.qty+rc.n)+'.'):('I’ll get some: '+rc.n+' '+fullName(it)+' marked as on order.'))+'</strong><div class="row"><button class="btn primary" data-act="rcyes" data-id="'+h(it.id)+'">Yes, save it</button><button class="btn" data-act="rcno" data-id="'+h(it.id)+'">No, cancel</button></div></div>'):
        '<div class="row"><label class="f">How many<input type="number" min="1" id="rq-'+h(it.id)+'" value="'+it.reorderQty+'"></label>'+
        '<button class="btn bloom" data-act="reorder" data-how="order" data-id="'+h(it.id)+'"'+(canWrite?'':' disabled')+'>Yes, I’ll get some</button>'+
        '<button class="btn bloom" data-act="reorder" data-how="inperson" data-id="'+h(it.id)+'"'+(canWrite?'':' disabled')+'>I have it</button>'+
        '<button class="btn" data-act="snooze" data-id="'+h(it.id)+'"'+(canWrite?'':' disabled')+'>Not now</button></div>')+
        '<p class="fine">“Yes, I’ll get some” marks it as on order right away. When they come in, tap “Order arrived” on the card or in the spreadsheet. “I have it” adds them to your stock right away. Nothing is sent to a supplier.</p></section>';
  }
  /* Plants / Pots: each section shows only its own products */
  /* Plants / Pots / Candles: each section shows only its own products */
  var SIDES={plants:'Plants',pots:'Pots',candles:'Candles'};
  var side='plants';try{var sv=localStorage.getItem('sp-side');if(sv==='pots'||sv==='candles')side=sv}catch(e){}
  function sideOfCat(c){if(/^\s*candles?\s*$/i.test(String(c||'')))return 'candles';return catKey(c)==='pot'?'pots':'plants'}
  function sideCat(){return SIDES[side]}
  /* pots and candles: any name, no genus */
  function isPot(i){return sideOfCat(i&&i.category)!=='plants'}
  function onSide(i){return sideOfCat(i&&i.category)===side}
  function inCat(i){return onSide(i)&&(cat==='all'||catKey(i.category)===catKey(cat))}
  /* none left but has sales: off the stock list (it is on the "Sold out" sheet); its sales stay in Profit from sales.
     Buying more of it brings the same line back, with its sales history. */
  function isGone(it){return it.qty<=0&&(it.soldQty||0)>0&&!(it.onOrder>0)&&!it.example}
  function applyCat(){
    items=allItems.filter(function(i){return inCat(i)&&!isGone(i)});
  }
  function renderCats(){
    var cs=knownCats().filter(function(c){return sideOfCat(c)===side}).sort(function(a,b){return collate.compare(a,b)});
    if(cat!=='all'&&!cs.some(function(c){return catKey(c)===catKey(cat)}))cat='all';
    function n(c){var q=0;allItems.forEach(function(i){if(onSide(i)&&(c==='all'||catKey(i.category)===catKey(c)))q+=i.qty});return q}
    function low(c){return allItems.filter(function(i){return (c==='all'||catKey(i.category)===catKey(c))&&needsReorder(i)}).length}
    function b(c,label){var on=c==='all'?cat==='all':catKey(c)===catKey(cat),l=low(c);return '<button type="button" class="catb" data-cat="'+h(c)+'" aria-pressed="'+(on?'true':'false')+'"><span>'+h(label)+'</span><b'+(hideF.qty?' class="dots"':'')+'>'+(hideF.qty?'•••':n(c).toLocaleString())+'</b>'+(l?'<i title="Running low">'+l+'</i>':'')+'</button>'}
    var html=b('all','All')+cs.map(function(c){return b(c,c)}).join('');
    if($('cats').innerHTML!==html)$('cats').innerHTML=html;
  }
  function setSide(s){
    side=SIDES[s]?s:'plants';try{localStorage.setItem('sp-side',side)}catch(e){}
    cat='all';try{localStorage.setItem('cactus-cat','all')}catch(e){}
    [].forEach.call(document.querySelectorAll('[data-side]'),function(b){b.setAttribute('aria-pressed',b.getAttribute('data-side')===side?'true':'false')});
    genusBox();
    edit=null;delAsk=null;pending=null;rc=null;
    if(typeof syncMode==='function')syncMode();
    applyCat();render();
  }
  /* Add a product: the Genus box is for plants only; it goes away in Pots, or when the name says pot / planter / saucer */
  function genusBox(){var g=guessCategory($('a-name').value),pot=side!=='plants'||g!=='Plants';$('a-genus-box').hidden=pot;if(pot)$('a-genus').value='';
    /* candles: a Size (oz) box, added to the name ("Lavender 8 oz") */
    var cdl=side==='candles'||(side==='plants'&&g==='Candles');$('a-oz-box').hidden=!cdl;if(!cdl)$('a-oz').value=''}
  genusBox();$('a-name').addEventListener('input',genusBox);$('addform').addEventListener('reset',function(){setTimeout(genusBox,0)});
  $('sidebtns').addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-side]');if(b)setSide(b.getAttribute('data-side'))});
  [].forEach.call(document.querySelectorAll('[data-side]'),function(b){b.setAttribute('aria-pressed',b.getAttribute('data-side')===side?'true':'false')});
  function setCat(c){
    cat=c;try{localStorage.setItem('cactus-cat',c)}catch(e){}
    edit=null;delAsk=null;pending=null;rc=null;
    applyCat();render();
  }
  /* shade the name column once the spreadsheet is scrolled sideways */
  document.addEventListener('scroll',function(e){var t=e.target;if(t&&t.classList&&t.classList.contains('sheetwrap'))t.classList.toggle('sx',t.scrollLeft>2)},true);
  $('cats').addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-cat]');if(b)setCat(b.getAttribute('data-cat'))});
  /* categories are hidden (Plants / Pots does the job), so no saved category filter applies */
  cat='all';
  /* keep your place: after a sale, a delete or any update, the product you were looking at stays where it was */
  var searchAnchored=false;
  function placeMark(){
    var els=document.querySelectorAll('#list article[data-k], #list tr[data-row]');
    for(var i=0;i<els.length;i++){var r=els[i].getBoundingClientRect();if(r.bottom>0){
      var nx=[];for(var j=Math.max(0,i-1);j<Math.min(els.length,i+5);j++)nx.push({k:els[j].getAttribute('data-k')||els[j].getAttribute('data-row'),top:els[j].getBoundingClientRect().top});
      return nx}}
    return null;
  }
  function placeRestore(m){
    if(!m)return;
    for(var i=0;i<m.length;i++){
      var q=window.CSS&&CSS.escape?CSS.escape(m[i].k):m[i].k;
      var el=document.querySelector('#list article[data-k="'+q+'"], #list tr[data-row="'+q+'"]');
      if(el){var d=el.getBoundingClientRect().top-m[i].top;if(Math.abs(d)>1)window.scrollBy(0,d);return}
    }
  }
  function render(){
    /* while searching the search box is the anchor instead (see searchRender), so a card is not chased up the page */
    var mark=searchAnchored?null:placeMark();
    try{render0()}finally{placeRestore(mark)}
  }
  function render0(){
    applyCat();renderCats();
    var list=sorted();
    var q=0,vc=0,vs=0,low=0;
    list.forEach(function(it){q+=it.qty;vc+=it.qty*it.cost;vs+=it.qty*it.price;if(it.qty<=it.reorderAt)low++});
    var nLive=allItems.filter(function(i){return !isGone(i)}).length;$('sub').textContent=!loaded?'Loading…':allItems.length?(nLive+(nLive===1?' product':' products')+' in '+knownCats().length+(knownCats().length===1?' category':' categories')):'Nothing added yet';
    $('summary').innerHTML=
      stat('In stock'+(cat==='all'?'':' · '+cat),q.toLocaleString(),false)+
      stat('Value at cost',money(vc),false)+
      stat('Value at sale',money(vs),false);
    $('sold').innerHTML=soldCard(allItems.filter(inCat));
    $('allt').innerHTML=allItems.length?allCard():'';
    var due=allItems.filter(needsReorder).sort(function(a,b){return collate.compare(fullName(a),fullName(b))});
    if(popupId){var pi=due.map(function(x){return x.id}).indexOf(popupId);if(pi>=0)promptIdx=pi}
    if(promptIdx>=due.length)promptIdx=0;
    $('prompts').innerHTML=due.length?promptHtml(due[promptIdx],promptIdx,due.length):'';
    $('dl').hidden=!(dlApi&&items.length);
    $('showall').hidden=!anyHidden();
    var cl=$('catlist'),ch2=knownCats().sort(function(a,b){return collate.compare(a,b)}).map(function(v){return '<option value="'+h(v)+'">'}).join('');if(cl&&cl.innerHTML!==ch2)cl.innerHTML=ch2;
    var vl=$('vendlist'),vh=knownVendors().sort(function(a,b){return collate.compare(a,b)}).map(function(v){return '<option value="'+h(v)+'">'}).join('');if(vl&&vl.innerHTML!==vh)vl.innerHTML=vh;
    if(loaded&&!items.length&&!autoOpened){$('addbox').open=true;autoOpened=true}
    renderList(list);
  }
  function renderList(list){
    var box=$('list');
    if(!loaded){box.innerHTML='';$('count').textContent='';return}
    if(!list.length){
      $('count').textContent='';
      box.innerHTML='<div class="empty"><h3>'+(cat==='all'?'Nothing here yet':'Nothing in '+h(cat)+' yet')+'</h3><p>Use “Add a product” above, or type what you bought, for example “bought 6 golden barrel at 6 from Desert Greens sell for 15” or “bought 6 candles at 3 sell for 10”.</p>'+
        (cat==='all'&&!allItems.length?'<button class="btn" data-act="examples"'+(canWrite?'':' disabled')+'>Load 3 examples to try it</button>':'')+'</div>';
      return;
    }
    var vis=visible(list);
    $('count').textContent=vis.length===list.length?'':('Showing '+vis.length+' of '+list.length);
    if(!vis.length){box.innerHTML='<div class="empty"><p>No plants match “'+h(query)+'”.</p></div>';return}
    document.body.classList.toggle('sheetview',view==='sheet');
    if(view==='sheet'){
      var key=vis.map(function(i){return i.id}).join('|')+'#'+hideSig();
      var tb=box.querySelector('table.sheet');
      if(tb&&tb.getAttribute('data-key')===key)patchSheet(tb,vis);else box.innerHTML=sheetHtml(vis,key);
    }else{
      var groups=[],gi={};
      vis.forEach(function(it){var k=norm(fullName(it));if(gi[k]==null){gi[k]=groups.length;groups.push([])}groups[gi[k]].push(it)});
      box.innerHTML=groups.map(function(g){
        var k=norm(fullName(g[0])),full=list.filter(function(i){return norm(fullName(i))===k});if(!full.length)full=allItems.filter(function(i){return norm(fullName(i))===k});
        return itemHtml(pickLine(full,g),full);
      }).join('');
    }
  }
  var hideF={};try{hideF=JSON.parse(localStorage.getItem('cactus-hide')||'{}')||{}}catch(e){hideF={}}
  function anyHidden(){return Object.keys(hideF).some(function(k){return hideF[k]})}
  function hideSig(){return Object.keys(hideF).filter(function(k){return hideF[k]}).sort().join(',')}
  var DOTS='<b class="dots" aria-label="hidden">•••</b>';
  function hv(k,txt){return hideF[k]?DOTS:txt}
  function chip(k,label,val){return '<button type="button" class="hchip'+(hideF[k]?' off':'')+'" data-hide="'+k+'" title="Tap to '+(hideF[k]?'show':'hide')+' '+h(label)+'">'+h(label)+' '+(hideF[k]?DOTS:'<b>'+val+'</b>')+'</button>'}
  var lineSel={};
  function pickLine(full,matched){
    var ids=full.map(function(l){return l.id}),has=function(id){return id&&ids.indexOf(id)>=0};
    var want=(edit&&has(edit.id)&&edit.id)||(has(delAsk)&&delAsk)||(has(popupId)&&popupId)||(has(lineSel[norm(full[0].name)])&&lineSel[norm(full[0].name)]);
    if(want)return full.filter(function(l){return l.id===want})[0];
    if(query&&matched.length<full.length)return matched[0];
    return full.filter(function(l){return l.qty>0})[0]||full[0];
  }
  function stat(k,v,alert){var hk='s:'+k;return '<div class="stat'+(alert?' alert':'')+(hideF[hk]?' off':'')+'" data-hide="'+h(hk)+'" title="Tap to hide or show"><div class="k">'+k+'</div><div class="v">'+(hideF[hk]?'•••':h(v))+'</div></div>'}

  /* spreadsheet view: cells you can type in, with the sums worked out for you */
  function soldFields(it,n,price){var pr=(price!=null&&isFinite(price))?price:it.price;return {soldQty:(it.soldQty||0)+n,soldRev:(it.soldRev||0)+n*pr,soldCost:(it.soldCost||0)+n*it.cost}}
  var soldOpen=false;
  var soldEdit=false;
  document.addEventListener('click',function(e){if(e.target&&e.target.id==='soldfix'){soldEdit=!soldEdit;soldOpen=true;render()}});
  /* fixing a recorded sale: how many, bought at (each), sold at (each). Stock stays as it is. */
  document.addEventListener('change',async function(e){
    var inp=e.target,f=inp&&inp.getAttribute&&inp.getAttribute('data-sf');if(!f||!db||!canWrite)return;
    var id=inp.getAttribute('data-id'),it=allItems.filter(function(i){return i.id===id})[0];if(!it)return;
    var v=Number(inp.value);if(inp.value===''||!(v>=0)){say('Enter a number that is 0 or more.',true);render();return}
    var q=it.soldQty,c=q?it.soldCost/q:0,pr=q?it.soldRev/q:0;
    if(f==='q'){q=Math.round(v)}else if(f==='c'){c=v}else{pr=v}
    var want={soldQty:q,soldCost:Math.round(q*c*100)/100,soldRev:Math.round(q*pr*100)/100},patch={};
    /* desktop file: the values are set directly; shared online list: keep what other devices recorded and adjust ours */
    Object.keys(want).forEach(function(k){patch[k]=(typeof rawList!=='undefined')?want[k]:((Number((raw[id]||{})[k])||0)+(want[k]-it[k]))});
    if(await guard(function(){return ref(id).update(patch)}))say('Saved. '+fullName(it)+': '+q+' sold, paid for '+money(c)+', sold at '+money(pr)+' each, profit '+money(q*(pr-c))+'.');
  });
  function wrapSold(sum,body){return '<details class="soldcard" id="soldd"'+(soldOpen?' open':'')+'><summary><span class="st">Profit from sales'+(cat==='all'?'':' · '+h(cat))+'</span> <span class="ss">'+h(sum)+'</span></summary>'+body+'</details>'}
  document.addEventListener('toggle',function(e){if(e.target&&e.target.id==='soldd')soldOpen=e.target.open},true);
  var allOpen=false;
  document.addEventListener('toggle',function(e){if(e.target&&e.target.id==='alld')allOpen=e.target.open},true);
  function catTotals(){
    var by=Object.create(null),order=[];
    allItems.forEach(function(it){
      var k=catKey(it.category);if(!by[k]){by[k]={n:it.category||'Other',sq:0,sc:0,sr:0,pr:0};order.push(k)}
      var o=by[k];o.sq+=it.soldQty;o.sc+=it.soldCost;o.sr+=it.soldRev;o.pr+=it.soldRev-it.soldCost;
    });
    return order.map(function(k){return by[k]}).sort(function(a,b){return collate.compare(a.n,b.n)});
  }
  function allCard(){
    var rows=catTotals(),T={sq:0,sc:0,sr:0,pr:0};
    rows.forEach(function(o){T.sq+=o.sq;T.sc+=o.sc;T.sr+=o.sr;T.pr+=o.pr});
    function row(o,b){return '<tr'+(b?' class="tot"':'')+'><td>'+h(o.n)+'</td><td>'+o.sq.toLocaleString()+'</td><td>'+hv('cost',money(o.sc))+'</td><td>'+hv('price',money(o.sr))+'</td><td class="pos">'+hv('profit',money(o.pr))+'</td></tr>'}
    return '<details class="soldcard" id="alld"'+(allOpen?' open':'')+'><summary><span class="st">By category</span> <span class="ss">Profit '+(hideF.profit?'•••':money(T.pr))+'</span></summary>'+
      '<div class="grid">'+stat('Sold',T.sq.toLocaleString(),false)+stat('Paid for',money(T.sc),false)+stat('Sold at',money(T.sr),false)+stat('Profit',money(T.pr),false)+'</div>'+
      '<div class="tw"><table><tr><th>Category</th><th>Sold</th><th>Paid for</th><th>Sold at</th><th>Profit</th></tr>'+rows.map(function(o){return row(o)}).join('')+(rows.length>1?row({n:'All',sq:T.sq,sc:T.sc,sr:T.sr,pr:T.pr},true):'')+'</table></div>'+
      '<p class="fine" style="margin-top:8px">Paid for is what you paid for the ones you sold; Sold at is what they sold for.</p></details>';
  }
  function soldCard(list){
    var rows=list.filter(function(it){return it.soldQty>0});
    if(!rows.length)return wrapSold('Nothing sold yet','<p class="fine">Sales you record show up here with what you paid, what you sold for and the profit.</p>');
    var q=0,rev=0,cost=0;rows.forEach(function(it){q+=it.soldQty;rev+=it.soldRev;cost+=it.soldCost});
    rows.sort(function(a,b){return collate.compare(lineLabel(a),lineLabel(b))});
    var ed=soldEdit&&canWrite,r2=function(v){return Math.round(v*100)/100};
    return wrapSold('Profit '+(hideF.profit?'•••':money(rev-cost)),'<div class="grid">'+stat('Sold',q.toLocaleString(),false)+stat('Profit',money(rev-cost),false)+'</div>'+
      '<div class="tw"><table><tr><th>Product</th><th>Sold</th><th>Paid for</th><th>Sold at</th><th>Profit</th></tr>'+rows.map(function(it){
        var each=it.soldQty?it.soldRev/it.soldQty:0,paid=it.soldQty?it.soldCost/it.soldQty:0,id=h(it.id);
        if(ed)return '<tr><td>'+h(lineLabel(it))+'</td><td><input class="sfix" data-sf="q" data-id="'+id+'" type="number" min="0" step="1" value="'+it.soldQty+'" aria-label="How many sold"></td>'+
          '<td><input class="sfix" data-sf="c" data-id="'+id+'" type="number" min="0" step="any" value="'+r2(paid)+'" aria-label="Paid for, each"></td>'+
          '<td><input class="sfix" data-sf="p" data-id="'+id+'" type="number" min="0" step="any" value="'+r2(each)+'" aria-label="Sold at, each"></td><td class="pos">'+money(it.soldRev-it.soldCost)+'</td></tr>';
        return '<tr><td>'+h(lineLabel(it))+'</td><td>'+it.soldQty+'</td><td>'+hv('cost',money(paid))+'</td><td>'+hv('price',money(each))+'</td><td class="pos">'+hv('profit',money(it.soldRev-it.soldCost))+'</td></tr>'}).join('')+'</table></div>'+
      (canWrite?'<div class="row" style="margin-top:10px"><button class="btn small" type="button" id="soldfix">'+(ed?'Done fixing':'Fix a sale')+'</button>'+(ed?'<span class="fine">Change how many were sold, or the price each was paid for or sold at. Stock is not changed. Undo works too.</span>':'')+'</div>':''));
  }
  function calc(it){var vc=it.qty*it.cost,vs=it.qty*it.price;return {vc:vc,vs:vs,pf:vs-vc}}
  function th(k,label,cls){return '<th class="'+cls+' hth'+(hideF[k]?' off':'')+'" data-hide="'+k+'" title="Tap to hide or show this column">'+label+'</th>'}
  function sheetHtml(vis,key){
    var ro=canWrite?'':' readonly';
    var rows=vis.map(function(it){
      var c=calc(it),id=h(it.id);
      function inp(f,t){if(hideF[f])return '<span class="hidcell" data-hide="'+f+'" title="Tap to show">•••</span>';return '<input data-f="'+f+'" data-id="'+id+'" type="'+t+'"'+(t==='number'?' min="0" step="any"':'')+' value="'+h(it[f])+'" aria-label="'+f+' for '+h(it.name)+'"'+ro+'>'}
      return '<tr data-row="'+id+'"><td class="c2">'+inp('genus','text')+'</td><td class="c1">'+inp('name','text')+'</td>'+
        '<td>'+inp('cost','number')+'</td><td>'+inp('price','number')+'</td><td>'+inp('qty','number')+'</td>'+
        '<td class="n" data-calc="vc">'+hv('vc',money(c.vc))+'</td><td class="n" data-calc="vs">'+hv('vs',money(c.vs))+'</td><td class="n" data-calc="pf">'+hv('pf',money(c.pf))+'</td>'+
        '<td class="act">'+qctl(it)+'<span data-calc="ob">'+orderHtml(it)+'</span><span data-calc="dl">'+delHtml(it)+'</span></td></tr>';
    }).join('');
    var t=totals(vis);
    return '<div class="sheetwrap"><table class="sheet" data-key="'+h(key)+'"><thead><tr>'+
      th('genus','Genus / type','')+'<th class="c1">Name</th>'+th('cost','Cost ($)','n')+th('price','Sell price ($)','n')+th('qty','In stock','n')+
      th('vc','Value at cost','n')+th('vs','Value at sale','n')+th('pf','Profit if sold','n')+'<th>Sold / add</th></tr></thead>'+
      '<tbody>'+rows+'</tbody><tfoot><tr><td class="c1" colspan="2">Total shown</td><td colspan="2"></td><td class="n" data-total="qty">'+hv('qty',t.qty)+'</td>'+
      '<td class="n" data-total="vc">'+hv('vc',money(t.vc))+'</td><td class="n" data-total="vs">'+hv('vs',money(t.vs))+'</td><td class="n" data-total="pf">'+hv('pf',money(t.pf))+'</td><td></td></tr></tfoot></table></div>';
  }
  function delHtml(it){
    var id=h(it.id);
    if(!canWrite)return '';
    return delAsk===it.id?
      '<span class="delask"><span class="fine">Delete '+h(it.name)+' for good?</span><button class="btn bloom small" data-act="del" data-id="'+id+'">Yes, delete</button><button class="btn small" data-act="delno">Keep</button></span>':
      '<button class="btn small" data-act="delask" data-id="'+id+'" aria-label="Delete '+h(it.name)+'">Delete</button>';
  }
  function orderHtml(it){return it.onOrder>0?'<div class="fine" style="margin-top:4px">'+h(statusText(it))+' <button class="btn small" data-act="received" data-id="'+h(it.id)+'"'+(canWrite?'':' disabled')+'>'+(it.onOrderHow==='inperson'?'Picked up':'Order arrived')+'</button></div>':''}
  function statusHtml(it){return h(statusText(it))+(it.onOrder>0?' <button class="btn small" data-act="received" data-id="'+h(it.id)+'"'+(canWrite?'':' disabled')+'>'+(it.onOrderHow==='inperson'?'Picked up':'Order arrived')+'</button>':'')}
  function statusText(it){return it.onOrder>0?((it.onOrderHow==='inperson'?'In person ':'On order ')+it.onOrder):statusOf(it)}
  function totals(vis){var t={qty:0,vc:0,vs:0,pf:0};vis.forEach(function(it){var c=calc(it);t.qty+=it.qty;t.vc+=c.vc;t.vs+=c.vs;t.pf+=c.pf});return t}
  function patchSheet(tb,vis){
    var rows={};
    [].forEach.call(tb.tBodies[0].rows,function(r){rows[r.getAttribute('data-row')]=r});
    vis.forEach(function(it){
      var r=rows[it.id];if(!r)return;
      [].forEach.call(r.querySelectorAll('input[data-f]'),function(inp){
        if(document.activeElement===inp)return;
        var v=String(it[inp.getAttribute('data-f')]);
        if(inp.value!==v)inp.value=v;
      });
      var c=calc(it);
      r.querySelector('[data-calc="vc"]').innerHTML=hv('vc',money(c.vc));
      r.querySelector('[data-calc="vs"]').innerHTML=hv('vs',money(c.vs));
      r.querySelector('[data-calc="pf"]').innerHTML=hv('pf',money(c.pf));
      var ob=r.querySelector('[data-calc="ob"]');if(ob){var oh=orderHtml(it);if(ob.innerHTML!==oh)ob.innerHTML=oh}
      var dl=r.querySelector('[data-calc="dl"]');if(dl){var dh=delHtml(it);if(dl.innerHTML!==dh)dl.innerHTML=dh}
    });
    var t=totals(vis);
    tb.querySelector('[data-total="qty"]').innerHTML=hv('qty',String(t.qty));
    tb.querySelector('[data-total="vc"]').innerHTML=hv('vc',money(t.vc));
    tb.querySelector('[data-total="vs"]').innerHTML=hv('vs',money(t.vs));
    tb.querySelector('[data-total="pf"]').innerHTML=hv('pf',money(t.pf));
  }

  /* card view */
  function itemHtml(it,group){
    var id=h(it.id),low=false;
    var badges=(it.example?'<span class="eg">example</span>':'')+
      (it.qty===0?'<span class="badge low">Sold out</span>':low?'<span class="badge low">Low</span>':'')+
      (it.onOrder>0?'<span class="badge order">'+(it.onOrderHow==='inperson'?'Getting in person: ':'On order: ')+it.onOrder+'</span>':'');
    var dis=canWrite?'':' disabled';
    var acts=qctl(it)+
      (it.onOrder>0?'<button class="btn small" data-act="received" data-id="'+id+'"'+dis+'>'+(it.onOrderHow==='inperson'?'Picked up':'Order arrived')+'</button>':'')+
      '<button class="btn small" data-act="edit" data-id="'+id+'"'+dis+'>Edit</button>'+
      (photoReady()?'<button class="btn small" data-act="photo" data-id="'+id+'"'+dis+' title="Take or pick a photo for the website">📷 Photo</button><button class="btn small" data-act="spin" data-id="'+id+'"'+dis+' title="Film the plant turning, for a 360° view on the website">🎥 360</button>':'')+
      (edit&&edit.id===it.id?'':delHtml(it))+
      photoListHtml(it)+
      (photoNote[it.id]?'<p class="fine photonote'+(photoNote[it.id].bad?' err':'')+'" role="status">'+(photoNote[it.id].html||h(photoNote[it.id].t))+'</p>':'');
    var ed='';
    if(edit&&edit.id===it.id){
      var d=edit.draft;
      ed='<div class="edit">'+
        (isPot(d)?'':field('genus','Genus / type',d.genus,'text'))+field('name','Name',d.name,'text','wide')+
        field('cost','Cost each ($)',d.cost,'number')+field('price','Sell price ($)',d.price,'number')+
        field('qty','In stock',d.qty,'number')+
        '<div class="row wide"><button class="btn primary small" data-act="save" data-id="'+id+'">Save</button>'+
        '<button class="btn small" data-act="cancel">Cancel</button>'+
        (delAsk===it.id?'<span class="fine">Delete for good?</span><button class="btn bloom small" data-act="del" data-id="'+id+'">Yes, delete</button><button class="btn small" data-act="delno">Keep</button>':
         '<button class="btn small" data-act="delask" data-id="'+id+'">Delete plant</button>')+'</div></div>';
    }
    var lines='',tot='';
    if(group&&group.length>1){
      var gk=norm(fullName(it)),all=0;group.forEach(function(l){all+=l.qty});
      lines='<label class="linesel">Cost <select data-line="'+h(gk)+'" aria-label="Choose which '+h(it.name)+' line">'+group.map(function(l){
        return '<option value="'+h(l.id)+'"'+(l.id===it.id?' selected':'')+'>'+(hideF.cost?'•••':'cost '+money(l.cost))+(l.bundled||hideF.price?'':' · sells '+money(l.price))+(hideF.qty?'':' · '+l.qty+' in stock')+'</option>'}).join('')+'</select></label>';
      tot='<small class="tot">'+(hideF.qty?'':all+' across '+group.length+' lines')+'</small>';
    }
    return '<article class="item'+(low?' low':'')+'" data-k="'+h(norm(fullName(it)))+'"><div><div class="name">'+h(fullName(it))+badges+'</div>'+
      '</div>'+
      '<div class="qty'+(hideF.qty?' off':'')+'" data-hide="qty" title="Tap to hide or show">'+(hideF.qty?'•••':it.qty)+'<small>in stock</small>'+tot+'</div>'+lines+
      '<div class="money">'+chip('cost','Cost',money(it.cost))+
        (it.bundled?'<span class="chipt">Sold with plants</span>':chip('price','Sells',money(it.price))+chip('vs','Worth',money(it.qty*it.price))+chip('pf','Profit if sold',money(it.qty*(it.price-it.cost))))+'</div>'+
      '<div class="acts">'+acts+'</div>'+ed+'</article>';
  }
  function field(k,l,v,t,cls){
    return '<label class="f'+(cls?' '+cls:'')+'">'+l+'<input id="ed-'+k+'" data-k="'+k+'" type="'+t+'"'+(t==='number'?' min="0" step="any"':'')+(k==='vendor'?' list="vendlist" autocomplete="off"':'')+(k==='category'?' list="catlist" autocomplete="off"':'')+' value="'+h(v)+'"></label>';
  }
