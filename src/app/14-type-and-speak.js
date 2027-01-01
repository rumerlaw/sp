  /* ---------- speaking and typing get their own prompts ---------- */
  var mode='type';
  var MODES=NP({
    speak:{
      placeholder:'Tap the microphone on your keyboard, then talk…',
      help:'Tap the microphone on your keyboard and talk the way you would to a person. Say the whole thing in one go. When you pause for a couple of seconds it saves what you said, or tap “Save” yourself. Say prices as plain numbers, like “fifty”. Mishearings and typos are fine.',
      eg:['Add cactus called bg, I got 5 of them for 20 dollars, going to sell them for 50 dollars each, genus pg','I sold 3 golden barrel','Got 10 bunny ears','Set bunny ears price to 10']
    },
    type:{
      placeholder:'sold 3 golden barrel',
      help:'Quickest way to add: the name, how many, what you paid each, then the sell price each. For example “golden barrel 2 5 20” adds 2 Golden Barrel bought for $5, selling for $20. Put one on each line to add many at once. To sell, type “sold”, how many and the name, like “sold 2 golden barrel”. You can also write it out, like “bought 6 aloe at 5 sell for 12”. Shortcuts work: VRG = Variegated, H = Haworthia, CRE = Crested, TRICH = Trichocereus, SM / MED / LG = Small / Medium / Large. Add your own with “pk means pachypodium”, or type “shortcuts” to see them all. Press Enter to save. Typos are fine. Tap an example to fill it in.',
      eg:['golden barrel 2 5 20','sold 3 golden barrel','vrg h cooperi 2 12 30','bought 6 aloe at 5 sell for 12','set bunny ears price to 10']
    }
  });
  /* quick, easy-to-scan cheat sheet for typing */
  function cheatHtml(){
    function ex(t){return '<code>'+h(t)+'</code>'}
    var base=[['VRG','Variegated'],['H','Haworthia'],['CRE','Crested'],['TRICH','Trichocereus'],['MON','Monstrose'],['SM','Small'],['MED','Medium'],['LG','Large'],['XL','Extra Large']];
    var mine=Object.keys(USERSHORT).sort().map(function(k){return [k.toUpperCase(),USERSHORT[k]]});
    var sc=base.concat(mine).map(function(x){return '<li><b>'+h(x[0])+'</b> '+h(x[1])+'</li>'}).join('');
    var op=true;try{op=localStorage.getItem('sp-cheat')!=='closed'}catch(e){}
    return '<details class="cheatwrap" id="cheatd"'+(op?' open':'')+'><summary>How to type it · cheat sheet</summary><div class="cheat">'+
      '<div class="cs"><h4>Add, the quickest way</h4>'+ex('golden barrel 2 5 20')+'<ul><li>name → <b>Golden Barrel</b></li><li>how many → <b>2</b></li><li>paid each → <b>$5</b></li><li>sell price each → <b>$20</b></li></ul>'+
        '<h4>Add many at once</h4><ul><li>one per line: press <b>Shift + Enter</b> for a new line</li><li>or put <b>;</b> between them: '+ex('trich 1 5 20; h cooperi 2 6 15')+'</li><li>or paste a whole list</li><li>then press <b>Enter</b> to save them all</li></ul>'+
        '<h4>Lists work too</h4>'+ex('Dioscorea elephantides x 4  $5.00  will sell for $10')+'<ul><li><b>x 4</b> how many · <b>$5.00</b> paid each · <b>$10</b> sell price each</li></ul>'+ex('Dioscorea elephantides x 4 x 5 x $10')+'<ul><li>name x how many x paid each x sell price each</li></ul></div>'+
      '<div class="cs"><h4>Sell</h4>'+ex('sold 2 golden barrel')+'<ul><li>or quicker: '+ex('-2 golden')+'</li><li>sold for a different price? add it: '+ex('-2 golden 15')+'</li><li>two lines at different costs? '+ex('-2 golden cost 5')+'</li></ul>'+'<h4>Change</h4>'+ex('set tephrocactus to 12')+'<ul><li>that changes the sell price</li><li>cost: '+ex('tephrocactus cost 6')+'</li><li>stock: '+ex('tephrocactus stock 4')+'</li><li>genus: '+ex('black mamba genus sansevieria')+' (every size of it, and it remembers)</li></ul>'+'<h4>Pots</h4><ul><li>tap <b>Pots</b> next to the order menu</li><li>then type it the same way: '+ex('terracotta 6 inch 10 2 6')+' (name, how many, paid each, sell price each)</li><li>any name works; they stay in Pots</li></ul><h4>Candles</h4><ul><li>tap <b>Candles</b>, then type '+ex('lavender 8 oz 12 6 20')+'</li></ul>'+'<h4>Delete</h4>'+ex('delete golden barrel')+'<ul><li>deletes right away</li><li>press <b>Undo</b> to bring it back</li></ul></div>'+
      '<div class="cs"><h4>Shortcuts</h4><ul class="sc">'+sc+'</ul><ul><li>add your own: type '+ex('pk means pachypodium')+' in the box and press <b>Enter</b></li><li>remove one: '+ex('delete shortcut pk')+'</li><li>see them all: '+ex('shortcuts')+'</li></ul></div>'+
      '</div><p class="fine" style="margin-top:6px">Press <b>Enter</b> to save. Typos are fine.</p></details>';
  }
  document.addEventListener('toggle',function(e){if(e.target&&e.target.id==='cheatd'){try{localStorage.setItem('sp-cheat',e.target.open?'open':'closed')}catch(x){}}},true);
  function syncMode(){
    var m=MODES[mode],ta=$('say');
    /* On a computer, talking goes through the computer's own dictation, which types into the box */
    if(mode==='speak'&&window.cactusNative){
      var mac=/Mac/i.test(navigator.platform||navigator.userAgent);
      m=Object.assign({},m,{placeholder:mac?'Press the microphone key (or Fn twice), then talk…':'Press Windows key + H, then talk…',
        help:(mac?'Click in the box, then press the microphone key on your keyboard (or press Fn / 🌐 twice). If nothing happens, turn on Dictation once in System Settings → Keyboard. ':'Click in the box, then press the Windows key + H to start voice typing. ')+
          'Talk the way you would to a person and say the whole thing in one go. When you stop for a couple of seconds it saves what you said, or press Enter. Say prices as plain numbers, like “fifty”.'});
    }
    [].forEach.call(document.querySelectorAll('[data-mode]'),function(b){b.setAttribute('aria-pressed',b.getAttribute('data-mode')===mode?'true':'false')});
    ta.placeholder=(side!=='plants'&&mode==='type')?(side==='candles'?'lavender 8 oz 12 6 20':'terracotta 6 inch 10 2 6'):m.placeholder;ta.className=mode==='speak'?'speak':'';
    if(mode==='type')$('sayhelp').innerHTML=cheatHtml();else $('sayhelp').textContent=m.help;
    $('chips').innerHTML='';$('chips').hidden=true;
  }
  [].forEach.call(document.querySelectorAll('[data-mode]'),function(b){
    b.addEventListener('click',function(){
      mode=b.getAttribute('data-mode');clearTimeout(pauseTimer);
      try{localStorage.setItem('cactus-mode',mode)}catch(e){}
      syncMode();$('say').focus();
    });
  });
  $('chips').addEventListener('click',function(e){
    var c=e.target.closest&&e.target.closest('[data-eg]');if(!c)return;
    $('say').value=MODES[mode].eg[Number(c.getAttribute('data-eg'))];$('say').focus();
  });
  function growSay(){var ta=$('say');if(!ta)return;ta.style.height='auto';ta.style.height=Math.min(ta.scrollHeight+2,Math.round(window.innerHeight*0.6))+'px'}
  $('say').addEventListener('input',growSay);
  $('say').addEventListener('keydown',function(e){
    if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();viaEnter=true;$('go').click()}
  });
  try{var sm=localStorage.getItem('cactus-mode');if(sm==='speak'||sm==='type')mode=sm}catch(e){}
  syncMode();
