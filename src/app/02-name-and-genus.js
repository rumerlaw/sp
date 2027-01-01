  /* ---------- name vs genus: the genus lives in the Genus column, not repeated in the name ----------
     "Cerus Forbesii monstros" -> name "Forbesii Monstrose", genus "Cereus".  "Opuntias" with genus Opuntia -> genus left blank. */
  function genusOfWord(w){
    var f=String(w||'').toLowerCase().replace(/[^a-z]/g,'');if(f.length<3)return '';
    if(GENSET[f])return capG(f);
    if(f.length>=5){var best=null;for(var k=0;k<GENERA.length;k++){var g=GENERA[k];if(g.length>=5&&Math.abs(g.length-f.length)<=1&&lev(f,g)<=1){if(best){best=null;break}best=g}}if(best)return capG(best)}
    return '';
  }
  function plantName(name,genus,cat){
    var n=String(name||'').trim().replace(/\s+/g,' '),g=String(genus||'').trim();
    /* Grey Ghost is Euphorbia lactea 'Grey Ghost' */
    if(/^gr[ae]y\s+ghost\b/i.test(n)&&(!g||/^euphorbia$/i.test(g)))return {name:'Lactea '+n.replace(/^gr[ae]y\s+ghost/i,function(m){return m.replace(/\b[a-z]/g,function(c){return c.toUpperCase()})}),genus:'Euphorbia'};
    if(!/\s/.test(n)&&n&&(!cat||catKey(cat)==='plant')){var nl=n.toLowerCase(),nv=[nl,nl.replace(/s$/,''),nl.replace(/es$/,'')];if(g&&nv.indexOf(norm(g))>=0)return {name:n,genus:g};if(!g){var nh=nv.filter(function(x){return GENSET[x]})[0];if(nh)return {name:n,genus:capG(nh)}}}
    if(cat&&(catKey(cat)==='pot'||/^\s*candles?\s*$/i.test(String(cat))))return {name:n,genus:''};
    if(cat&&catKey(cat)!=='plant')return {name:n,genus:g};
    n=expandShort(n).replace(/\bmonstros[ae]?\b/ig,'Monstrose');
    var desc=[];n=n.replace(DESC_RE,function(d){var t=descTitle(d);if(desc.indexOf(t)<0)desc.push(t);return ' '}).replace(/\s+/g,' ').trim();
    if(!n){if(/\s/.test(g)){n=g;g=''}else{n=desc.join(' ');desc=[]}}
    /* "Cerus" + "Forbesii monstros": the genus word ended up as the name; put it back together first */
    if(!/\s/.test(n)&&genusOfWord(n)&&/\s/.test(g)&&!genusOfWord(g.split(/\s+/)[0])){n=n+' '+g;g=''}
    /* name "Cyphostemma", genus "juttae": the genus was typed as the name and the species as the genus */
    else if(!/\s/.test(n)&&genusOfWord(n)&&/^[a-z][a-z-]{2,}$/i.test(g)&&!genusOfWord(g)){var g2=genusOfWord(n);n=g.charAt(0).toUpperCase()+g.slice(1);g=g2}
    /* "Jade Dwarf" + "Variegated striata": that second part is not a genus, it belongs to the name */
    if(/\s/.test(g)&&!genusOfWord(g.split(/\s+/)[0])){var whole=String(name||'')+' '+g;n=n+' '+g.replace(DESC_RE,function(d){var t=descTitle(d);if(desc.indexOf(t)<0)desc.push(t);return ' '}).replace(/\s+/g,' ').trim();n=n.trim().replace(/\b[a-z]/g,function(c){return c.toUpperCase()});g='';try{g=guessGenus(expandShort(whole))||''}catch(e){}}
    var w=n.split(' '),gw=g.split(/\s+/)[0]||'';
    /* a hybrid keeps the name exactly as typed ("Trichocereus Hybrid Cordova x Personi"); the genus is still filled in */
    var hyb=/\bhybrids?\b|\s[x×]\s/i.test(n);
    if(hyb&&!g){var hg=genusOfWord(w[0]);if(hg)g=hg}
    if(!hyb&&w.length>1&&!/[\/\\]/.test(w[0])&&!/^[x×]$/i.test(w[1])){
      var fg=genusOfWord(w[0]),match=null;
      if(fg&&(!gw||fg.toLowerCase()===gw.toLowerCase()||lev(fg.toLowerCase(),gw.toLowerCase())<=1||!genusOfWord(gw)))match=fg;
      else if(gw&&genusOfWord(gw)&&w[0].length>=4&&lev(w[0].toLowerCase(),gw.toLowerCase())<=1)match=genusOfWord(gw);
      if(match){var rest=w.slice(1).join(' ');n=rest.charAt(0).toUpperCase()+rest.slice(1);g=match}
      /* the genus typed at the end: "Semi Glabrata Tephrocactus" -> name "Semi Glabrata", genus Tephrocactus */
      else{var lw=w[w.length-1],lg=genusOfWord(lw);if(lg&&lw.length>=5&&(!gw||lg.toLowerCase()===gw.toLowerCase()||!genusOfWord(gw))){n=w.slice(0,-1).join(' ');g=lg}}
    }
    if(g&&!/\s/.test(g)){var gf=genusOfWord(g);if(gf)g=gf}
    var bare=n.toLowerCase().replace(/\d+(?:\.\d+)?\s*(?:inch(?:es)?|in\b|cm\b|"|”)?/g,' ').replace(/[^a-z ]/g,'').trim(),gl=g.toLowerCase();
    /* the name is just the genus ("Large Opuntias"): keep the genus filled in */
    if(g&&!/\s/.test(g)&&(bare===gl||bare===gl+'s'||bare===gl+'es')){if(desc.length){n=desc.join(' ')+' '+n;desc=[]}}
    /* sizes go first ("Large Obesum"), other words last ("Downsi Variegated") */
    var sz=desc.filter(function(d){return SIZE_W.test(d)}),ot=desc.filter(function(d){return !SIZE_W.test(d)});
    if(sz.length)n=sz.join(' ')+' '+n;
    if(ot.length)n=n+' '+ot.join(' ');
    return {name:n,genus:g};
  }
  function canonCat(c){
    c=String(c||'').trim();if(!c)return c;var k=catKey(c),hit=null;
    allItems.forEach(function(i){var ic=String(i.category||'').trim();if(ic&&catKey(ic)===k&&(!hit||(/^[a-z]/.test(hit)&&/^[A-Z]/.test(ic))))hit=ic});
    var out=hit||c;return /^[a-z]/.test(out)?out.charAt(0).toUpperCase()+out.slice(1):out;
  }
  function fixPlant(o){if(!o)return o;var r=plantName(o.name,o.genus,o.category);o.name=r.name;o.genus=r.genus;return o}
  /* the full name (genus + name) is still what you type and what search and matching use */
  function fullName(it){var n=String(it&&it.name||''),g=String(it&&it.genus||'').trim();if(!g||/\s/.test(g))return n;if(n.toLowerCase().indexOf(g.toLowerCase())===0)return n;var t=' '+n.toLowerCase()+' ';var sm=n.match(/^((?:(?:extra[\s-])?(?:small|medium|large|tiny|mini|jumbo|baby)\s+)+)(\S.*)$/i);if(sm&&sm[2].toLowerCase().indexOf(g.toLowerCase())!==0)return sm[1]+g+' '+sm[2];if(sm)return n;return g+' '+n}