  /* ---- spreadsheet file <-> list of items ---- */
  /* a plant's photo numbers: only six-digit numbers are kept, anything else in that cell is dropped */
  function photoNums(v){var seen=Object.create(null),out=[];(String(v==null?'':v).match(/(?:360:)?\b\d{6}\b/g)||[]).forEach(function(n){var k=n.slice(-6);if(!seen[k]){seen[k]=1;out.push(n)}});return out.slice(0,50).join(', ')}
  var COLS=[['genus','Genus / type'],['name','Name'],['category','Category'],['cost','Cost each'],['price','Sell price'],['qty','In stock'],['reorderAt','Remind at'],['reorderQty','Usual reorder'],['soldQty','Sold so far'],['_pm','Profit from sold'],['_vc','Value at cost'],['_vs','Value at sale'],['_pf','Profit if sold'],['vendor','Vendor'],['soldRev','Sales total (do not edit)'],['soldCost','Cost of sold (do not edit)'],['onOrder','On order'],['id','ID (do not edit)'],['onOrderHow','Order how'],['snoozedQty','Snoozed at'],['example','Example'],['snapSold','Sold (app, do not edit)'],['snapQty','In stock (app, do not edit)'],['photos','Photos']];
  var NVIS=13;function CL(k){for(var i=0;i<COLS.length;i++)if(COLS[i][0]===k)return colL(i);return 'A'}
  function colL(i){var s='';i++;while(i>0){var m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s}
  function colN(ref){var m=String(ref).match(/^([A-Z]+)/);if(!m)return -1;var n=0;for(var i=0;i<m[1].length;i++)n=n*26+(m[1].charCodeAt(i)-64);return n-1}
  function xe(v){return String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'')}
  var SST=null;
  function cStr(r,c,v,st){
    if(!SST)return '<c r="'+colL(c)+r+'"'+(st?' s="'+st+'"':'')+' t="inlineStr"><is><t xml:space="preserve">'+xe(v)+'</t></is></c>';
    v=String(v);SST.count++;var i=SST.idx[v];if(i==null){i=SST.list.length;SST.idx[v]=i;SST.list.push(v)}
    return '<c r="'+colL(c)+r+'"'+(st?' s="'+st+'"':'')+' t="s"><v>'+i+'</v></c>'}
  function sstXml(){return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="'+SST.count+'" uniqueCount="'+SST.list.length+'">'+SST.list.map(function(v){return '<si><t xml:space="preserve">'+xe(v)+'</t></si>'}).join('')+'</sst>'}
  function cNum(r,c,v,st){return '<c r="'+colL(c)+r+'"'+(st?' s="'+st+'"':'')+'><v>'+(isFinite(v)?v:0)+'</v></c>'}
  function cFor(r,c,f,v,st){return '<c r="'+colL(c)+r+'"'+(st?' s="'+st+'"':'')+'><f>'+xe(f)+'</f><v>'+(isFinite(v)?v:0)+'</v></c>'}
  /* none left but has sales: off the stock list, onto the "Sold out" sheet, so the sales stay counted */
  function soldOutRow(it){return it.qty<=0&&(it.soldQty||0)>0&&!(it.onOrder>0)&&!it.example}
  function sheetXml(list){
    /* rows A to Z by name in the spreadsheet too */
    var azc=new Intl.Collator(undefined,{sensitivity:'base',numeric:true});
    list=list.slice().sort(function(a,b){return azc.compare(fullName(a),fullName(b))||azc.compare(String(a.name||''),String(b.name||''))});
    var C=function(k){for(var i=0;i<COLS.length;i++)if(COLS[i][0]===k)return i;return 0};
    var rows='<row r="1" ht="30" customHeight="1">';
    COLS.forEach(function(c,i){rows+=cStr(1,i,c[1],1)});
    rows+='</row>';
    list.forEach(function(it,n){
      var r=n+2,vc=it.qty*it.cost,vs=it.qty*it.price,pm=it.soldRev-it.soldCost,L=function(k){return CL(k)+r};
      var cells=[cStr(r,C('name'),it.name,0),cStr(r,C('category'),it.category||'',0),cStr(r,C('genus'),it.genus||'',0),cStr(r,C('vendor'),it.vendor||'',0),
        cNum(r,C('cost'),it.cost,2),cNum(r,C('price'),it.price,2),cFor(r,C('qty'),'MAX(0,'+L('snapQty')+'-('+L('soldQty')+'-'+L('snapSold')+'))',it.qty,3),cNum(r,C('reorderAt'),it.reorderAt,3),cNum(r,C('reorderQty'),it.reorderQty,3),cNum(r,C('soldQty'),it.soldQty,3),
        cFor(r,C('_pm'),L('soldRev')+'-'+L('soldCost')+'+('+L('soldQty')+'-'+L('snapSold')+')*('+L('price')+'-'+L('cost')+')',pm,2),cFor(r,C('_vc'),L('cost')+'*'+L('qty'),vc,2),cFor(r,C('_vs'),L('price')+'*'+L('qty'),vs,2),cFor(r,C('_pf'),L('_vs')+'-'+L('_vc'),vs-vc,2),
        cNum(r,C('soldRev'),it.soldRev,2),cNum(r,C('soldCost'),it.soldCost,2),cNum(r,C('onOrder'),it.onOrder,3),cStr(r,C('id'),it.id,0),cStr(r,C('onOrderHow'),it.onOrderHow||'',0),
        (it.snoozedQty==null?'':cNum(r,C('snoozedQty'),it.snoozedQty,3)),cStr(r,C('example'),it.example?'yes':'',0),
        /* what the app last saved, so a change typed straight into the spreadsheet can be spotted and finished off */
        cNum(r,C('snapSold'),it.soldQty,3),cNum(r,C('snapQty'),it.qty,3),cStr(r,C('photos'),photoNums(it.photos),0)];
      rows+='<row r="'+r+'">'+cells.join('')+'</row>';
    });
    /* totals at the bottom (the app skips this row when it reads the file) */
    var last=Math.max(2,list.length+1),tr=last+1,T={qty:0,soldQty:0,_pm:0,_vc:0,_vs:0,_pf:0};
    list.forEach(function(it){T.qty+=it.qty;T.soldQty+=it.soldQty;T._pm+=it.soldRev-it.soldCost;T._vc+=it.qty*it.cost;T._vs+=it.qty*it.price;T._pf+=it.qty*(it.price-it.cost)});
    var tot='<row r="'+tr+'" ht="22" customHeight="1">'+cStr(tr,C('name'),'Total',8);
    for(var ci=1;ci<NVIS;ci++){var k=COLS[ci][0];
      if(k in T)tot+=cFor(tr,ci,'SUM('+colL(ci)+'2:'+colL(ci)+last+')',T[k],(k==='qty'||k==='soldQty')?7:6);
      else tot+='<c r="'+colL(ci)+tr+'" s="8"/>';}
    rows+=tot+'</row>';
    var widths=[28,14,20,22,11,11,10,10,12,11,14,13,13,13,12,12,10,18,10,10,9,10,10,18];
    var cols='<cols>'+widths.map(function(w,i){return '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"'+(i>=NVIS||COLS[i][0]==='reorderAt'||COLS[i][0]==='reorderQty'?' hidden="1"':'')+'/>'}).join('')+'</cols>';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>'+cols+'<sheetData>'+rows+'</sheetData><autoFilter ref="A1:'+colL(NVIS-1)+last+'"/></worksheet>';
  }
  function shortXml(){
    var rows='<row r="1">'+cStr(1,0,'Shortcut',1)+cStr(1,1,'Means',1)+'</row>',r=2;
    Object.keys(USERSHORT).sort().forEach(function(k){rows+='<row r="'+r+'">'+cStr(r,0,k.toUpperCase(),0)+cStr(r,1,USERSHORT[k],0)+'</row>';r++});
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="1" width="14" customWidth="1"/><col min="2" max="2" width="30" customWidth="1"/></cols><sheetData>'+rows+'</sheetData></worksheet>';
  }
  function sumXml(list){
    var rows='<row r="1" ht="26" customHeight="1">'+cStr(1,0,'SP Inventory summary',4)+'</row><row r="3">';
    ['Category','Lines','In stock','Value at cost','Value at sale','Profit if sold','Sold','Profit from sales'].forEach(function(t,i){rows+=cStr(3,i,t,1)});
    rows+='</row>';
    var by=Object.create(null),order=[];
    list.forEach(function(it){var k=catKey(it.category||'Other')||'other';if(!by[k]){by[k]={label:String(it.category||'Other'),n:0,q:0,vc:0,vs:0,sq:0,pm:0};order.push(k)}var a=by[k];if(/^[a-z]/.test(a.label)&&/^[A-Z]/.test(String(it.category||'')))a.label=String(it.category);if(!soldOutRow(it))a.n++;a.q+=it.qty;a.vc+=it.qty*it.cost;a.vs+=it.qty*it.price;a.sq+=it.soldQty;a.pm+=it.soldRev-it.soldCost});
    order.sort(function(a,b){return by[a].label.toLowerCase()<by[b].label.toLowerCase()?-1:1});
    var S="'Stock'!",rng=function(L){return S+L+'2:'+L+'5000'},rngO=function(L){return "'Sold out'!"+L+'2:'+L+'5000'},T={n:0,q:0,vc:0,vs:0,sq:0,pm:0};
    order.forEach(function(k,i){
      var r=4+i,a=by[k],key='$A'+r;
      var cB=CL('category');rows+='<row r="'+r+'">'+cStr(r,0,a.label,0)+cFor(r,1,'COUNTIF('+rng(cB)+','+key+')',a.n,3)+cFor(r,2,'SUMIF('+rng(cB)+','+key+','+rng(CL('qty'))+')',a.q,3)+cFor(r,3,'SUMIF('+rng(cB)+','+key+','+rng(CL('_vc'))+')',a.vc,2)+cFor(r,4,'SUMIF('+rng(cB)+','+key+','+rng(CL('_vs'))+')',a.vs,2)+cFor(r,5,'E'+r+'-D'+r,a.vs-a.vc,2)+cFor(r,6,'SUMIF('+rng(cB)+','+key+','+rng(CL('soldQty'))+')+SUMIF('+rngO(cB)+','+key+','+rngO(CL('soldQty'))+')',a.sq,3)+cFor(r,7,'SUMIF('+rng(cB)+','+key+','+rng(CL('_pm'))+')+SUMIF('+rngO(cB)+','+key+','+rngO(CL('_pm'))+')',a.pm,2)+'</row>';
      ['n','q','vc','vs','sq','pm'].forEach(function(f){T[f]+=a[f]});
    });
    var tr=4+order.length,first=4,lastR=Math.max(4,tr-1);
    rows+='<row r="'+tr+'">'+cStr(tr,0,'Total',5)+['B','C','D','E','F','G','H'].map(function(L,i){var v=[T.n,T.q,T.vc,T.vs,T.vs-T.vc,T.sq,T.pm][i];return cFor(tr,i+1,'SUM('+L+first+':'+L+lastR+')',v,(i===0||i===1||i===5)?3:2)}).join('')+'</row>';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="1" width="18" customWidth="1"/><col min="2" max="8" width="17" customWidth="1"/></cols><sheetData>'+rows+'</sheetData></worksheet>';
  }
  var STYLES='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0.00"/></numFmts><fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="16"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F6B3A"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top style="medium"/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="9"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="1" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="3" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/><xf numFmtId="1" fontId="3" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/><xf numFmtId="0" fontId="3" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/></cellXfs></styleSheet>';
  async function buildXlsx(by){
    var z=new JSZip();
    z.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet3.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet4.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/></Types>');
    z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    z.file('xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Stock" sheetId="1" r:id="rId1"/><sheet name="Summary" sheetId="2" r:id="rId2"/><sheet name="Sold out" sheetId="4" r:id="rId6"/><sheet name="Shortcuts" sheetId="3" r:id="rId3"/></sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>');
    z.file('xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/><Relationship Id="rId6" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet4.xml"/><Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>');
    z.file('xl/styles.xml',STYLES);
    SST={list:[],idx:Object.create(null),count:0};
    try{z.file('xl/worksheets/sheet1.xml',sheetXml(by.filter(function(i){return !soldOutRow(i)})));z.file('xl/worksheets/sheet4.xml',sheetXml(by.filter(soldOutRow)));z.file('xl/worksheets/sheet2.xml',sumXml(by));z.file('xl/worksheets/sheet3.xml',shortXml());z.file('xl/sharedStrings.xml',sstXml())}finally{SST=null}
    return z.generateAsync({type:'uint8array',compression:'DEFLATE'});
  }
  function parseXml(t){return new DOMParser().parseFromString(t,'application/xml')}
  function kids(n,name){var o=[];for(var c=n.firstChild;c;c=c.nextSibling)if(c.nodeType===1&&c.localName===name)o.push(c);return o}
  function txt(n){var o='';(function w(x){for(var c=x.firstChild;c;c=c.nextSibling){if(c.nodeType===3)o+=c.nodeValue;else if(c.nodeType===1&&c.localName!=='rPh')w(c)}})(n);return o}
  /* A plain-text list (CSV) saved with an .xlsx name: turn it into a real workbook in memory,
     then read it the normal way, so it goes through the Convert screen (with a backup first). */
  function isZip(b){return b&&b.length>3&&b[0]===0x50&&b[1]===0x4b}
  function parseCsv(t){
    t=t.replace(/^\uFEFF/,'');
    var first=t.split(/\r?\n/)[0]||'',sep=[',',';','\t'].sort(function(x,y){return first.split(y).length-first.split(x).length})[0];
    var rows=[],row=[],cell='',q=false;
    for(var i=0;i<t.length;i++){
      var c=t[i];
      if(q){if(c==='"'){if(t[i+1]==='"'){cell+='"';i++}else q=false}else cell+=c}
      else if(c==='"'&&cell==='')q=true;
      else if(c===sep){row.push(cell);cell=''}
      else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell=''}
      else cell+=c;
    }
    if(cell!==''||row.length){row.push(cell);rows.push(row)}
    return rows.filter(function(r){return r.some(function(v){return String(v).trim()!==''})});
  }
  async function textToXlsx(bytes){
    var t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch(e){throw new Error('This file is not an Excel workbook.')}
    if(/\u0000/.test(t.slice(0,2000)))throw new Error('This file is not an Excel workbook.');
    var rows=parseCsv(t);if(!rows.length||rows[0].length<2)throw new Error('This file is not an Excel workbook.');
    var NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    var body=rows.map(function(r,ri){return '<row r="'+(ri+1)+'">'+r.map(function(v,ci){
      var ref=colL(ci)+(ri+1),x=String(v).trim();
      if(ri>0&&/^-?\d+(\.\d+)?$/.test(x))return '<c r="'+ref+'"><v>'+x+'</v></c>';
      return '<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+xe(v)+'</t></is></c>'}).join('')+'</row>'}).join('');
    var z=new JSZip();
    z.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
    z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    z.file('xl/workbook.xml','<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="'+NS+'" xmlns:r="'+R+'"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>');
    z.file('xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
    z.file('xl/worksheets/sheet1.xml','<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="'+NS+'"><sheetData>'+body+'</sheetData></worksheet>');
    return z.generateAsync({type:'uint8array'});
  }
  async function readXlsx(bytes){
    if(!isZip(bytes))bytes=await textToXlsx(bytes);
    var z=await JSZip.loadAsync(bytes),by={cactus:[],pot:[]},unz=0;
    z.forEach(function(pth,f){unz+=(f&&f._data&&f._data.uncompressedSize)||0});
    if(unz>300*1024*1024)throw new Error('This file is too big to be a stock list.');
    async function get(p){var f=z.file(p.replace(/^\//,''));return f?f.async('string'):null}
    var wb=await get('xl/workbook.xml');if(!wb)throw new Error('This file is not an Excel workbook.');
    var rels=await get('xl/_rels/workbook.xml.rels'),relMap={};
    if(rels)[].forEach.call(parseXml(rels).getElementsByTagName('Relationship'),function(r){var t=r.getAttribute('Target');relMap[r.getAttribute('Id')]=t.charAt(0)==='/'?t.slice(1):'xl/'+t});
    var sst=[],ss=await get('xl/sharedStrings.xml');
    if(ss)kids(parseXml(ss).documentElement,'si').forEach(function(si){sst.push(txt(si))});
    var sheets=[].map.call(parseXml(wb).getElementsByTagName('sheet'),function(s){return {name:s.getAttribute('name'),rid:s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||s.getAttribute('r:id')}});
    /* read every sheet; find the heading row near the top (it does not have to be row 1) */
    var SYN={name:['name','cactus name','plant name','pot name','plant','cactus','item','item name','variety','product','description'],
      genus:['genus','genus / type','size / type','size/type','size','type','species','latin name','scientific name','genus / species','genus/species'],
      vendor:['vendor','supplier','from','nursery','bought from','source','seller'],
      cost:['cost each','cost price','cost','unit cost','cost per unit','paid','buy price','purchase price','cost ($)'],
      price:['sell price','price','sale price','selling price','retail','retail price','sell','sell price ($)'],
      qty:['in stock','quantity','qty','stock','count','on hand','amount','how many'],
      reorderAt:['remind at','reorder at','reorder level','reorder point','minimum'],
      reorderQty:['usual reorder','reorder qty','reorder quantity'],onOrder:['on order'],
      soldQty:['sold so far','units sold','sold','qty sold','quantity sold'],
      snapSold:['sold (app, do not edit)'],snapQty:['in stock (app, do not edit)'],photos:['photos','photo numbers','photo #'],
      soldRev:['money in','sales total (money in)','sales total','revenue','money in from sold','sales total (do not edit)'],
      soldCost:['cost of sold','cost of units sold','cost of sold (do not edit)'],
      category:['category','categories','product type','item type','department','group','section'],
      soldRevX:[],id:['id (do not edit)'],onOrderHow:['order how'],snoozedQty:['snoozed at'],bundled:['sold with plants'],example:['example']};
    function hnorm(v){return String(v==null?'':v).toLowerCase().replace(/\s+/g,' ').trim()}
    var synIdx=Object.create(null);Object.keys(SYN).forEach(function(k){SYN[k].forEach(function(w){synIdx[w]=k})});
    /* the same reading rules as Import: exact SP Inventory headings first, then common wordings */
    function headKey(v){
      var x=hnorm(v);if(!x)return null;if(synIdx[x])return synIdx[x];
      if(/value|profit|total|worth|margin|status/.test(x))return null;
      if(/sold price|price sold|sold at/.test(x))return null;
      if(/vendor|supplier|nursery|bought from|\bseller\b|\bsource\b/.test(x))return 'vendor';
      if(/categor|department/.test(x))return 'category';
      if(/remind|reorder/.test(x))return 'reorderAt';
      if(/\bsold\b|units sold|sales qty/.test(x))return 'soldQty';
      if(/sell|sale|retail|selling/.test(x))return 'price';
      if(/cost|paid|purchase|buy|wholesale/.test(x))return 'cost';
      if(/price/.test(x))return 'price';
      if(/qty|quantity|stock|count|how many|amount|units|^no\.?$/.test(x))return 'qty';
      if(/genus|latin|scientific|size|type|species/.test(x))return 'genus';
      if(/name|cactus|plant|\bpots?\b|item|product|variety/.test(x))return 'name';
      return null;
    }
    by.isApp=false;by.hasContent=false;
    var seen=Object.create(null);
    for(var si=0;si<sheets.length;si++){
      var sh=sheets[si],lname=String(sh.name||'').toLowerCase();
      if(!relMap[sh.rid])continue;
      var xml=await get(relMap[sh.rid]);if(!xml)continue;
      var doc=parseXml(xml),rows=Object.create(null),noVal=Object.create(null),maxR=0,isShort=lname==='shortcuts';
      [].forEach.call(doc.getElementsByTagName('row'),function(row){
        var rn=Number(row.getAttribute('r'));if(rn>1048576)return; /* beyond Excel's last row: a damaged or booby-trapped file */
        kids(row,'c').forEach(function(c){
          var ci=colN(c.getAttribute('r')),t=c.getAttribute('t'),v=kids(c,'v')[0],val=null;
          if(!v&&kids(c,'f')[0])(noVal[rn]=noVal[rn]||{})[ci]=1;
          if(t==='inlineStr'){var is=kids(c,'is')[0];val=is?txt(is):''}
          else if(v){var raw=v.textContent;if(t==='s')val=sst[Number(raw)]||'';else if(t==='str'||t==='e')val=raw;else if(t==='b')val=raw==='1'?1:0;else{var nn=Number(raw);val=isFinite(nn)?nn:raw}}
          if(val===null||val==='')return;
          (rows[rn]=rows[rn]||{})[ci]=val;if(rn>maxR)maxR=rn;
        });
      });
      if(isShort){by.shortcuts=Object.create(null);for(var sr=2;sr<=maxR;sr++){var rw=rows[sr]||{},sk=String(rw[0]==null?'':rw[0]).trim().toLowerCase().replace(/\.$/,''),sv=String(rw[1]==null?'':rw[1]).trim();if(/^[a-z][a-z0-9]{0,7}$/.test(sk)&&sv)by.shortcuts[sk]=sv}continue}
      if(lname==='summary'||lname==='settings')continue;
      if(maxR>0)by.hasContent=true;
      var hdr=0,map=null,best=0;
      for(var hr=1;hr<=Math.min(maxR,15);hr++){
        var hrow=rows[hr];if(!hrow)continue;
        var m={},score=0;
        Object.keys(hrow).forEach(function(ci){var k=headKey(hrow[ci]);if(k&&m[k]==null){m[k]=Number(ci);score++}});
        if(m.name!=null&&score>=2&&score>best){best=score;hdr=hr;map=m}
      }
      if(!map)continue;
      if(map.id!=null)by.isApp=true;
      var kind=(lname==='pots'||/\bpots?\b/.test(lname))?'pot':'cactus';
      for(var r=hdr+1;r<=maxR;r++){
        var row=rows[r];if(!row)continue;
        var g=function(k){return map[k]==null?null:(row[map[k]]===undefined?null:row[map[k]])};
        var nm=g('name');if(nm==null)continue;
        nm=String(nm).trim();
        if(!nm||nm.length>80||/^(grand\s+)?(totals?|sum|subtotal)\b/i.test(nm)||/^example\b/i.test(nm)||headKey(nm)==='name'&&hnorm(nm)===hnorm(row[map.name]==null?'':rows[hdr][map.name]))continue;
        var id=g('id');id=id==null||String(id).trim()===''?slug(nm):String(id).trim();
        var base=id,k2=2;while(seen[id])id=base+'-'+(k2++);seen[id]=1;
        var num=function(k,d){var v=g(k);if(v===null||v==='')return d;var n=Number(String(v).replace(/[$,\s]/g,''));return isFinite(n)?n:d};
        var x={id:id,name:nm,category:g('category')==null?(kind==='pot'?'Pots':''):String(g('category')).trim(),genus:g('genus')==null?'':String(g('genus')),vendor:g('vendor')==null?'':String(g('vendor')),cost:num('cost',0),price:num('price',0),qty:Math.max(0,Math.round(num('qty',0))),reorderAt:num('reorderAt',1),reorderQty:num('reorderQty',10),onOrder:num('onOrder',0),
          onOrderHow:g('onOrderHow')==='inperson'?'inperson':'order',snoozedQty:num('snoozedQty',null),example:/^(y|yes|true|1)$/i.test(String(g('example')||'')),kind:kind,
          bundled:/^(y|yes|true|1)$/i.test(String(g('bundled')||'')),soldQty:num('soldQty',0),soldRev:num('soldRev',0),soldCost:num('soldCost',0),snapSold:num('snapSold',null),snapQty:num('snapQty',null),photos:photoNums(g('photos'))};
        /* "In stock" is a formula; if a program saved it without working it out, work it out here the same way */
        if(map.qty!=null&&noVal[r]&&noVal[r][map.qty]&&x.snapQty!=null&&x.snapSold!=null)x.qty=Math.max(0,Math.round(x.snapQty-(x.soldQty-x.snapSold)));
        if(map.soldRev==null&&x.soldQty>0){x.soldRev=x.soldQty*x.price;x.soldCost=x.soldQty*x.cost}
        by[kind].push(x);
      }
    }
    return by;
  }
  function flat(by){return by.cactus.concat(by.pot)}
  function rawToBy(raws){return raws.map(function(x){return mapItem(x.id,x)})}
  var rawList=[],sheetEdits=[],encPw=null,wasEnc=false,plainBytes=null,lastBackup='',backupErr='',idleTimer=null,fileFmt={isApp:true,hasContent:false},convertOk=false;
  function foreign(){return !fileFmt.isApp&&fileFmt.hasContent&&!convertOk}