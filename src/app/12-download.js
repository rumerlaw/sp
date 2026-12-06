  /* ---------- download ---------- */
  /* a name starting with = + - @ could run as a formula when the file is opened in Excel; a leading ' keeps it plain text (numbers are left alone) */
  function csvCell(v){var s=String(v==null?'':v);if(/^[=+\-@\t\r]/.test(s)&&!/^-?\d+(\.\d+)?$/.test(s))s="'"+s;return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}
  function buildCsv(){
    var rows=[['Name','Category','Genus','Vendor','Cost Price','Sell Price','Quantity','Remind At','On Order','Stock Value at Cost','Stock Value at Sale','Profit if Sold','Sold So Far','Profit from Sold']];
    var t={qty:0,vc:0,vs:0,pf:0};
    sorted().forEach(function(it){
      var c=calc(it);t.qty+=it.qty;t.vc+=c.vc;t.vs+=c.vs;t.pf+=c.pf;
      rows.push([it.name,it.category,it.genus,it.vendor||'',it.cost.toFixed(2),it.price.toFixed(2),it.qty,it.reorderAt,it.onOrder,c.vc.toFixed(2),c.vs.toFixed(2),c.pf.toFixed(2),it.soldQty,(it.soldRev-it.soldCost).toFixed(2)]);
    });
    rows.push(['TOTAL','','','','','',t.qty,'','',t.vc.toFixed(2),t.vs.toFixed(2),t.pf.toFixed(2)]);
    return '﻿'+rows.map(function(r){return r.map(csvCell).join(',')}).join('\r\n');
  }
  $('dl').addEventListener('click',async function(){
    if(!dlApi||!items.length)return;
    try{
      await dlApi.save({filename:'stock-'+new Date().toISOString().slice(0,10)+'.csv',data:buildCsv()});
      say('Spreadsheet saved. It opens in Excel, Numbers and Google Sheets.');
    }catch(e){
      if(!e||e.code!=='declined')say('The spreadsheet could not be saved here. Try again in a moment.',true);
    }
  });
