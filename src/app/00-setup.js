
(function(){
  var $=function(id){return document.getElementById(id)};
  var fmt=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
  var money=function(n){return fmt.format(Number(n)||0)};
  var h=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var db=null,sampleFn=null,dlApi=null,canWrite=true,loaded=false,items=[],allItems=[],cat='all',pending=null,edit=null,delAsk=null,view='cards',query='',autoOpened=false,qtyDraft={},pauseTimer=null,sortMode='plants',collate=new Intl.Collator(undefined,{sensitivity:'base',numeric:true});

  var WORDS=NP({a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,fifteen:15,twenty:20,thirty:30,fifty:50});
  function qtyOf(w){w=String(w||'').toLowerCase();if(/^\d+$/.test(w))return parseInt(w,10);return WORDS[w]||NaN}
  function norm(s){return String(s||'').toLowerCase().replace(/\b(cactus|cacti|plants?|the)\b/g,'').replace(/[^a-z0-9]/g,'')}
  function slug(s){return String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||('plant-'+Date.now())}
  function title(s){return String(s).trim().replace(/\s+/g,' ').replace(/(^|[^A-Za-z'\u2019])([a-z])/g,function(m,a,b){return a+b.toUpperCase()}).replace(/ (And|Of|The|De|Del|Von|Van|Du|La|Le) /g,function(m){return m.toLowerCase()}).replace(/ X (?=[A-Za-z])/g,' x ')}
  function genusText(v){v=String(v||'').trim();return (!/\s/.test(v)&&new RegExp('^(?:'+GEN+')$','i').test(v))?capSci(v):v}
  /* "Common Name - Genus species" or "Common Name Genus species": the Latin part goes in the Genus column */
  var GEN='stenocactus|echinocereus|echinocactus|echinopsis|opuntia|cylindropuntia|tephrocactus|mammillaria|mammillopsis|coryphantha|ferocactus|thelocactus|gymnocalycium|astrophytum|cephalocereus|pilosocereus|oreocereus|cleistocactus|espostoa|myrtillocactus|pachycereus|carnegiea|cereus|trichocereus|rebutia|sulcorebutia|aylostera|lobivia|notocactus|parodia|lophophora|ariocarpus|turbinicarpus|copiapoa|eriosyce|neoporteria|melocactus|schlumbergera|hatiora|rhipsalis|epiphyllum|disocactus|selenicereus|hylocereus|acanthocereus|stetsonia|discocactus|frailea|escobaria|neolloydia|obregonia|leuchtenbergia|strombocactus|pelecyphora|echinomastus|sclerocactus|hamatocactus|matucana|haageocereus';
  var EPI="[a-z]{3,}(?:\\s+(?:subsp\\.|ssp\\.|var\\.|f\\.)\\s*[a-z]+)?(?:\\s+'[^']+')?";
  function capSci(x){return x.charAt(0).toUpperCase()+x.slice(1)}
  function splitName(v){
    v=String(v||'').trim();
    var m=v.match(/^(.+?)\s+['‘’]([a-z]{4,}(?:\s+[a-z]{3,}){1,2})['‘’]$/i);
    if(m)return {name:m[1].trim(),sci:capSci(m[2].trim().toLowerCase())};
    m=v.match(/^(.+?)\s+[-–—]\s+([A-Za-z][a-z]+\b.*)$/);
    if(m)return {name:m[1].trim(),sci:capSci(m[2].trim())};
    m=v.match(new RegExp('^(.+?)\\s+((?:'+GEN+')\\s+'+EPI+')$','i'));
    if(m)return {name:m[1].trim(),sci:capSci(m[2].trim())};
    m=v.match(new RegExp('^(.+?)\\s+([A-Z][a-z]{3,}\\s+'+EPI+')$'));
    if(m)return {name:m[1].trim(),sci:m[2].trim()};
    if(new RegExp('^(?:'+GEN+')\\s+'+EPI+'$','i').test(v)){return {name:v,sci:capSci(v.split(/\s+/)[0].toLowerCase())}}
    var w3=v.split(/\s+/);
    if(w3.length>=3){
      var g1=w3[w3.length-2],sp1=w3[w3.length-1];
      if(/^[a-z]{5,}(?:cereus|cactus|opuntia|ia|us|um|ium|ella|aria|ops|is)$/i.test(g1)&&/^[a-z]{4,}(?:us|a|um|ii|is|ensis|iana|ianus|ata|atus|osa|osus|ifera|ifer|ale|i)$/i.test(sp1)&&!/^(?:cactus|cacti|plant|plants)$/i.test(g1))
        return {name:w3.slice(0,-2).join(' '),sci:capSci(g1.toLowerCase())+' '+sp1.toLowerCase()};
    }
    return {name:v,sci:''};
  }