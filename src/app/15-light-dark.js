  /* ---------- light / dark choice ---------- */
  function applyTheme(t){
    document.documentElement.setAttribute('data-theme',t);
    $('theme').textContent=t==='light'?'Dark mode':'Light mode';
  }
  var cur=document.documentElement.getAttribute('data-theme')==='light'?'light':'dark';
  try{var saved=localStorage.getItem('cactus-theme');if(saved==='light'||saved==='dark')cur=saved}catch(e){}
  applyTheme(cur);
  $('theme').addEventListener('click',function(){
    cur=cur==='light'?'dark':'light';applyTheme(cur);
    try{localStorage.setItem('cactus-theme',cur)}catch(e){}
  });
  try{var sv=localStorage.getItem('cactus-view');if(sv==='cards'||sv==='sheet')view=sv}catch(e){}
  syncView();applyCat();
  try{var so=localStorage.getItem('sp-sort');if(so==='plants'||so==='products'||so==='name'||so==='category'||so==='genus'||so==='low'||so==='most')sortMode=so}catch(e){}
  $('sort').value=sortMode;
  $('sort').addEventListener('change',function(){
    sortMode=$('sort').value;
    try{localStorage.setItem('sp-sort',sortMode)}catch(e){}
    render();
  });

