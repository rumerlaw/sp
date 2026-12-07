  /* ---------- undo ----------
     Every change is recorded with what it replaced. One entry (for example "sold 2 at 16, 1 at 24")
     can make several changes; they are undone together. Stock counts are put back as +/- amounts,
     so someone else's sale in the meantime is not lost. */
  var baseRef=ref,undoStack=[],redoStack=[],undoGroup=null,undoing=false,redoing=false,undoTimer=null;
  function snapshot(it){var o={};['name','category','genus','vendor','cost','price','qty','reorderAt','reorderQty','onOrder','onOrderHow','snoozedQty','example','soldQty','soldRev','soldCost'].forEach(function(k){o[k]=it[k]===undefined?null:it[k]});return o}
  function itemById(id){return allItems.filter(function(i){return i.id===id})[0]}
  function undoRec(fn,id){
    if(undoing)return;
    if(!redoing)redoStack=[];
    if(!undoGroup){undoGroup={steps:[],ids:[],label:''};undoStack.push(undoGroup);if(undoStack.length>30)undoStack.shift()}
    undoGroup.steps.push(fn);if(undoGroup.ids.indexOf(id)<0)undoGroup.ids.push(id);
    clearTimeout(undoTimer);undoTimer=setTimeout(function(){undoGroup=null},4000);
    syncUndo();
  }
  ref=function(id){
    var r=baseRef(id);
    return {
      update:function(patch){var it=itemById(id);
        if(patch&&patch.category)patch=Object.assign({},patch,{category:canonCat(patch.category)});
        if(patch&&('name' in patch||'genus' in patch)){var pn=plantName('name' in patch?patch.name:(it?it.name:''),'genus' in patch?patch.genus:(it?it.genus:''),'category' in patch?patch.category:(it?it.category:''));patch=Object.assign({},patch,{name:pn.name,genus:pn.genus})}
        if(it){var before={};Object.keys(patch).forEach(function(k){before[k]=it[k]===undefined?null:it[k]});undoRec(function(){return baseRef(id).update(before)},id)}return r.update(patch)},
      set:function(data){if(data&&data.category)data=Object.assign({},data,{category:canonCat(data.category)});if(data&&data.name){var g0=data.genus||guessGenus(data.name),c0=data.category||guessCategory(data.name,g0),pn=plantName(data.name,g0,c0);data=Object.assign({},data,{name:pn.name,genus:pn.genus})}var it=itemById(id),snap=it?snapshot(it):null;undoRec(snap?function(){return baseRef(id).set(snap)}:function(){return baseRef(id).delete()},id);return r.set(data)},
      delete:function(){var it=itemById(id),snap=it?snapshot(it):null;if(snap)undoRec(function(){return baseRef(id).set(snap)},id);return r.delete()}
    };
  };
  function syncUndo(){
    var b=$('undo'),f=$('redo');if(!b)return;
    var g=undoStack[undoStack.length-1],rg=redoStack[redoStack.length-1];
    b.disabled=!g||!canWrite;
    b.title=g&&g.label?('Undo: '+g.label):'Undo the last change';
    if(f){f.disabled=!rg||!canWrite;f.title=rg&&rg.label?('Redo: '+rg.label):'Redo what you just undid'}
  }
  async function undoLast(){
    var g=undoStack.pop();clearTimeout(undoTimer);undoGroup=null;
    if(!g){say('Nothing to undo.');syncUndo();return}
    var before={};g.ids.forEach(function(id){var it=itemById(id);before[id]=it?snapshot(it):null});
    undoing=true;
    try{for(var i=g.steps.length-1;i>=0;i--)await g.steps[i]()}catch(e){}
    undoing=false;edit=null;delAsk=null;popupId=null;
    redoStack.push({ids:g.ids,before:before,label:g.label});
    say('Undone'+(g.label?': '+g.label.replace(/^Saved\.\s*/,'').replace(/\s*See the reorder question above\.?/,''):'.'));
    syncUndo();render();
  }
  /* redo puts back what an undo took away; it becomes undoable again */
  async function redoLast(){
    var r=redoStack.pop();
    if(!r){say('Nothing to redo.');syncUndo();return}
    clearTimeout(undoTimer);undoGroup=null;redoing=true;
    try{
      for(var i=0;i<r.ids.length;i++){
        var id=r.ids[i],want=r.before[id],now=itemById(id);
        if(!want){if(now)await ref(id).delete()}
        else if(now)await ref(id).update(want);
        else await ref(id).set(want);
      }
    }catch(e){}
    redoing=false;
    if(undoGroup){undoGroup.label=r.label;undoGroup=null}
    edit=null;delAsk=null;popupId=null;
    say('Redone'+(r.label?': '+r.label.replace(/^Saved\.\s*/,'').replace(/\s*See the reorder question above\.?/,''):'.'));
    syncUndo();render();
  }
  async function apply(p){
    if(p.kind==='delmany'){
      for(var di=0;di<p.ids.length;di++){var did=p.ids[di];await guard(function(){return ref(did).delete()})}
      pending=null;$('confirm').innerHTML='';$('say').value='';edit=null;delAsk=null;
      say('Deleted '+p.label+'. Press Undo to bring it back.');render();return;
    }
    if(p.kind==='reorder'){
      var rn0=p.n,inp0=p.how==='inperson';
      var pt=inp0?{qty:p.item.qty+rn0,onOrder:0,snoozedQty:null,reorderQty:rn0}:{onOrder:rn0,onOrderHow:'order',snoozedQty:null,reorderQty:rn0};
      if(await guard(function(){return ref(p.item.id).update(pt)}))say(inp0?('Saved. Added '+rn0+' '+fullName(p.item)+'. Now '+(p.item.qty+rn0)+' in stock.'):('Saved. '+fullName(p.item)+' is marked as on order ('+rn0+'). Tap “Order arrived” when it comes in.'));
    }else if(p.kind==='sell'){
      var left=p.item.qty-p.qty;
      var ok=await guard(function(){return ref(p.item.id).update(Object.assign({qty:left,snoozedQty:null},soldFields(p.item,p.qty,p.salePrice)))});
      if(ok){
        var warn=false;
        var pn1='';
        say('Saved. '+lineLabel(p.item)+(p.salePrice!=null?' sold at '+money(p.salePrice)+' each':'')+', down to '+left+'.'+pn1+(left<=0&&!(p.item.onOrder>0)?' That was the last one, so it is off the stock list. The sale stays in Profit from sales.':(warn?' See the reorder question above.':'')));
        if(warn){popupId=p.item.id;render()}
      }
    }else if(p.kind==='restock'){
      var patch={qty:p.item.qty+p.qty,snoozedQty:null,onOrder:Math.max(0,(p.item.onOrder||0)-p.qty)};
      if(p.cost!=null)patch.cost=p.cost;if(p.price!=null)patch.price=p.price;if(p.genus&&p.genus!==p.item.genus&&genusOfWord(String(p.genus).split(/\s+/)[0]))patch.genus=p.genus;if(p.vendor&&!p.item.vendor)patch.vendor=p.vendor;
      if(await guard(function(){return ref(p.item.id).update(patch)}))say('Saved. '+fullName(p.item)+' now has '+patch.qty+'.');
    }else if(p.kind==='multi'){
      var okAll=true,acc={},potNotes='';
      for(var si=0;si<p.steps.length&&okAll;si++){
        var st=p.steps[si],doc2;
        if(st.kind==='sell'){var base=acc[st.item.id]||st.item;var sf=soldFields(base,st.qty,st.salePrice);acc[st.item.id]=Object.assign({},base,sf);okAll=await guard(function(){return ref(st.item.id).update(Object.assign({qty:st.after,snoozedQty:null},sf))});}
        else if(st.kind==='restock'){
          doc2={qty:st.after,snoozedQty:null,onOrder:Math.max(0,(st.item.onOrder||0)-st.qty)};
          if(st.cost!=null)doc2.cost=st.cost;if(st.price!=null)doc2.price=st.price;if(st.genus&&st.genus!==st.item.genus&&genusOfWord(String(st.genus).split(/\s+/)[0]))doc2.genus=st.genus;if(st.vendor&&!st.item.vendor)doc2.vendor=st.vendor;
          okAll=await guard(function(){return ref(st.item.id).update(doc2)});
        }else{
          doc2={name:st.pend.name,category:st.pend.category,genus:st.pend.genus,vendor:st.pend.vendor||'',cost:st.pend.cost,price:st.pend.price,qty:st.pend.qty,reorderAt:1,reorderQty:1,onOrder:0,snoozedQty:null};
          okAll=await guard(function(){return ref(freshId(st.pend.name)).set(doc2)});
        }
      }
      if(okAll){
        var lowAfter=false&&p.touched.some(function(x){return p.run[x.id]<=x.reorderAt&&!(x.onOrder>0)});
        say('Saved. '+p.summary+'.'+potNotes+(lowAfter?' See the reorder question above.':''));
        if(lowAfter){var lw=p.touched.filter(function(x){return p.run[x.id]<=x.reorderAt&&!(x.onOrder>0)})[0];if(lw){popupId=lw.id;render()}}
      }
    }else if(p.kind==='genusAll'){
      var okG=true;for(var gi=0;gi<p.items.length;gi++){var gid=p.items[gi].id;if(!(await guard(function(){return ref(gid).update({genus:p.genus})}))){okG=false;break}}
      if(okG)say('Saved. '+p.items.map(function(i){return i.name}).join(', ')+' now '+(p.items.length===1?'has':'have')+' the genus '+p.genus+'.');
    }else if(p.kind==='set'){
      var sp={};sp[p.field]=p.value;if(p.field==='qty'||p.field==='reorderAt')sp.snoozedQty=null;
      if(await guard(function(){return ref(p.item.id).update(sp)}))say('Saved. '+fullName(p.item)+' '+LABEL[p.field]+' is now '+showVal(p.field,p.value)+'.');
    }else{
      var id=freshId(p.name);
      var doc={name:p.name,category:p.category,genus:p.genus,vendor:p.vendor||'',cost:p.cost,price:p.price,qty:p.qty,reorderAt:1,reorderQty:1,onOrder:0,snoozedQty:null};
      if(await guard(function(){return ref(id).set(doc)}))say('Saved. '+fullName(plantName(p.name,p.genus,p.category))+' added with '+p.qty+' in stock'+(p.cost?', '+money(p.cost)+' each'+(p.costTotal!=null?' ('+money(p.costTotal)+' for all '+p.qty+')':''):'')+'.'+((p.price)?'':' No sell price yet, so profit will show negative. Say “set '+p.name.toLowerCase()+' price to 8”.'));
    }
    pending=null;$('confirm').innerHTML='';$('say').value='';
  }
