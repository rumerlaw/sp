  /* ---------- shortcuts: VRG = Variegated, H = Haworthia, SM / MED / LG = Small / Medium / Large, CRE = Crested ...
     You can add your own: "vrg means variegated". They are kept with the spreadsheet so everyone shares them. */
  var SHORT_BUILTIN=NP({vrg:'Variegated',vrgt:'Variegated',varieg:'Variegated',vari:'Variegated',cre:'Crested',crst:'Crested',crest:'Crested',
    mon:'Monstrose',monst:'Monstrose',sm:'Small',sml:'Small',smll:'Small',med:'Medium',md:'Medium',mdm:'Medium',lg:'Large',lrg:'Large',lge:'Large',
    xl:'Extra Large',xs:'Extra Small',h:'Haworthia',trich:'Trichocereus',tricho:'Trichocereus'});
  var USERSHORT=Object.create(null);
  try{USERSHORT=NP(JSON.parse(localStorage.getItem('sp-shortcuts')||'{}'))}catch(e){USERSHORT=Object.create(null)}
  var setShortcut=function(k,v){if(v)USERSHORT[k]=v;else delete USERSHORT[k];try{localStorage.setItem('sp-shortcuts',JSON.stringify(USERSHORT))}catch(e){}return Promise.resolve(true)};
  function shortFor(w){var k=String(w).toLowerCase().replace(/\.$/,'');return Object.prototype.hasOwnProperty.call(USERSHORT,k)?USERSHORT[k]:(Object.prototype.hasOwnProperty.call(SHORT_BUILTIN,k)?SHORT_BUILTIN[k]:null)}
  function expandShort(t){
    return String(t||'').replace(/(^|[\s,;(])([A-Za-z][A-Za-z0-9]{0,7})\.?(?=$|[\s,;)])/g,function(m,pre,w,off,all){
      var v=shortFor(w);if(!v)return m;
      /* a lone "h" only counts before another word (h cooperi), and "x" never (hybrids) */
      if(w.length===1){var after=all.slice(off+m.length);if(!/^\s+[A-Za-z]{3,}/.test(after))return m}
      return pre+v;
    });
  }
  /* words that describe the plant rather than name it; they go after the name: "Cooperi Variegated", "Small Opuntia" */
  var SIZE_W=/^(extra[\s-]large|extra[\s-]small|small|medium|large|tiny|mini|jumbo|baby)$/i;
  /* an older name with the size at the end or middle: "Obesum Large" -> "Large Obesum" */
  function sizeFirst(n){n=String(n||'');var sz=[];var r=n.replace(/\b(extra[\s-]large|extra[\s-]small|small|medium|large|tiny|mini|jumbo|baby)\b/ig,function(d){sz.push(descTitle(d));return ' '}).replace(/\s+/g,' ').trim();if(!sz.length||!r)return n;var out=sz.join(' ')+' '+r;return out}
  var DESC_RE=/\b(extra[\s-]large|extra[\s-]small|small|medium|large|tiny|mini|jumbo|baby|variegated|crested|monstrose)\b/ig;
  function descTitle(d){return d.toLowerCase().replace(/[\s-]+/g,' ').replace(/\b[a-z]/g,function(c){return c.toUpperCase()})}
  function wordsKey(s){return String(s||'').toLowerCase().replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter(function(w){return w&&!/^(cactus|cacti|plants?|the)$/.test(w)}).map(function(w){return w.replace(/(es|s)$/,'')}).sort().join(' ')}