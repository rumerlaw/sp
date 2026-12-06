  /* ---------- start: choose the spreadsheet ---------- */
  var IS_NATIVE=!!window.cactusNative;
  function idb(mode,fn){return new Promise(function(res,rej){var o=indexedDB.open('cactus-xl',1);o.onupgradeneeded=function(){o.result.createObjectStore('h')};o.onerror=function(){rej(o.error)};o.onsuccess=function(){var t=o.result.transaction('h',mode),st=t.objectStore('h'),r;try{r=fn(st)}catch(e){rej(e);return}t.oncomplete=function(){res(r&&r.result)};t.onerror=function(){rej(t.error)}}})}
  function rememberFile(h){return idb('readwrite',function(st){return st.put(h,'file')}).catch(function(){})}
  function recallFile(){return idb('readonly',function(st){return st.get('file')}).catch(function(){return null})}
  function fsaFile(h){return {name:h.name,handle:h,
    read:async function(){var f=await h.getFile();return {bytes:new Uint8Array(await f.arrayBuffer()),mtime:f.lastModified}},
    write:async function(b){var w=await h.createWritable();await w.write(b);await w.close()},
    stat:async function(){return (await h.getFile()).lastModified}}}
  function nativeFile(p){return {name:p.split(/[\\/]/).pop(),path:p,
    read:async function(){var r=await window.cactusNative.read(p);return {bytes:new Uint8Array(r.bytes),mtime:r.mtime}},
    write:function(b){return window.cactusNative.write(p,b)},
    stat:function(){return window.cactusNative.stat(p)}}}
