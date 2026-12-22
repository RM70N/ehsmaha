(function(){
  'use strict';
  var TAG='roulette3d', ready=false, queue=[], statusTimer=null, streamerUser='', pendingCfg=null;
  function $(id){ return document.getElementById(id); }
  function frame(){ return $(TAG+'-frame'); }
  function api(){ try{ var w=frame().contentWindow; return w&&w.EhsemhaRoulette; }catch(e){ return null; } }
  function setStatus(kind,msg){ var n=$(TAG+'-status'); if(!n) return; n.className='status-msg '+(kind||''); n.textContent=msg||''; }
  function num(id,def,min,max){ var v=parseInt(($(id)||{}).value,10); if(isNaN(v)) v=def; return Math.max(min,Math.min(max,v)); }
  function proxied(u){ if(!u) return ''; try{ return (typeof avatarProxyUrl==='function')?avatarProxyUrl(u):u; }catch(e){ return u; } }
  function relay(uid,name,text,avatar){ var a=api(); if(ready&&a){ a.chat(uid,name,text,avatar,Date.now()); } else if(queue.length<200){ queue.push([uid,name,text,avatar,Date.now()]); } }
  function rr3dHandleEvent(d){
    var msgs=(d&&d.messages)||(d&&d.type?[d]:[]);
    for(var i=0;i<msgs.length;i++){ var m=msgs[i], t=m.type||m.event; if(t!=='WebcastChatMessage'&&t!=='chat'&&t!=='comment') continue;
      var u=(typeof extractUser==='function')?extractUser(m):{uniqueId:(m.user&&m.user.uniqueId)||m.uniqueId||'',nickname:(m.user&&m.user.nickname)||m.nickname||'',avatar:''};
      var txt=String(m.comment||m.content||'').trim(); if(!txt||!u.uniqueId) continue;
      relay(u.uniqueId,u.nickname||u.rawUniqueId||u.uniqueId,txt,proxied(u.avatar)); }
  }
  function connState(){ try{ var o=(typeof homeConnOverall==='function')?homeConnOverall():'connected'; if(o==='connected') return 'connected'; if(o==='connecting'||o==='reconnecting') return 'reconnecting'; return 'disconnected'; }catch(e){ return 'connected'; } }
  function onFrameLoad(){
    var a=api(); if(!a){ return; } ready=true;
    a.setChatStatus(connState());
    if(pendingCfg){ a.settings(pendingCfg); a.newMatch(); pendingCfg=null; }
    var q=queue.splice(0); q.forEach(function(x){ a.chat(x[0],x[1],x[2],x[3],x[4]); });
    if (statusTimer) clearInterval(statusTimer); /* أداء: لا نترك مؤقّتاً سابقاً يتيماً إن أُعيد تحميل الإطار دون تفكيك (كان يتراكم مؤقّت لكل إطلاق) */
    statusTimer=setInterval(function(){ var b=api(); if(b) b.setChatStatus(connState()); },1500);
  }
  function onMessage(e){ var d=e.data; if(!d||d.source!=='ehsemha-roulette3d') return; try{ if(e.source!==frame().contentWindow) return; }catch(x){ return; }
    if(d.type==='back') rr3dGoHome();
    if(d.type==='winner'&&typeof contestNoteActivity==='function') contestNoteActivity(); }
  function goSetupRoulette3d(){ show('setup-'+TAG); }
  function launchRoulette3d(){
    streamerUser=localStorage.getItem(STREAMER_USER_STORAGE_KEY)||'';
    if(typeof gamePlatform==='object') gamePlatform[TAG]=localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY)||gamePlatform[TAG];
    if(typeof homeHasActiveConnection==='function'&&(!homeHasActiveConnection()||!streamerUser)){ setStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)'); return; }
    var minP=num(TAG+'-min',2,2,30), maxP=Math.max(minP,num(TAG+'-max',12,2,24));
    pendingCfg={keyword:(($(TAG+'-join-kw')||{}).value||'دخول').trim()||'دخول',minP:minP,maxP:maxP,regTime:num(TAG+'-reg',45,0,600),decTime:num(TAG+'-dec',15,5,60),passes:num(TAG+'-passes',2,0,9),demo:false};
    /* BATMISH: قيم اللوحة تغلب قيم صفحة الإعداد (وإن لم تُضبط تبقى قيم الصفحة) */
    pendingCfg.minP = modGetSetting('roulette3d', 'minP', pendingCfg.minP);
    pendingCfg.maxP = Math.max(pendingCfg.minP, modGetSetting('roulette3d', 'maxP', pendingCfg.maxP));
    pendingCfg.regTime = modGetSetting('roulette3d', 'regTime', pendingCfg.regTime);
    pendingCfg.decTime = modGetSetting('roulette3d', 'decTime', pendingCfg.decTime);
    pendingCfg.passes = modGetSetting('roulette3d', 'passes', pendingCfg.passes);
    pendingCfg.earnPass = modGetSetting('roulette3d', 'earnPass', true);
    pendingCfg.tgtUses = modGetSetting('roulette3d', 'tgtUses', 1);
    pendingCfg.tgtGuaranteed = modGetSetting('roulette3d', 'tgtGuaranteed', false);
    pendingCfg.tgtTwo = modGetSetting('roulette3d', 'tgtTwo', false);
    if(typeof ownerRegisterActiveStreamer==='function') ownerRegisterActiveStreamer(TAG,streamerUser,(typeof gamePlatform==='object'?gamePlatform[TAG]:'tiktok'),'الغرفة المظلمة');
    if(typeof contestNoteActivity==='function') contestNoteActivity();
    if(typeof scoreCurrentStreamer!=='undefined'){ try{ scoreCurrentStreamer=streamerUser; }catch(e){} }
    var lu=$(TAG+'-live-user'); if(lu) lu.textContent='@'+streamerUser;
    ready=false; queue=[]; var f=frame(); f.onload=onFrameLoad; f.src='/roulette3d.html?embed=1&v=2';
    show(TAG);
    if(typeof homeRegisterGameListener==='function') homeRegisterGameListener(TAG,rr3dHandleEvent);
    setStatus('','');
  }
  function teardown(){
    if(typeof homeUnregisterGameListener==='function') homeUnregisterGameListener(TAG);
    if(statusTimer){ clearInterval(statusTimer); statusTimer=null; }
    var a=api(); if(a){ try{ a.stop(); }catch(e){} }
    ready=false; queue=[]; var f=frame(); if(f){ f.onload=null; f.src='about:blank'; }
  }
  function rr3dGoHome(){ teardown(); if(typeof goHome==='function') goHome(); else if(typeof show==='function') show('home'); }
  window.addEventListener('message',onMessage);
  window.goSetupRoulette3d=goSetupRoulette3d; window.launchRoulette3d=launchRoulette3d; window.rr3dHandleEvent=rr3dHandleEvent; window.rr3dGoHome=rr3dGoHome; window.rr3dTeardown=teardown;
  if(typeof TST_GAME_REGISTRY==='object'&&TST_GAME_REGISTRY){ TST_GAME_REGISTRY[TAG]={pageId:TAG,participantsVar:null,joinFn:null,handleFn:'rr3dHandleEvent',name:'الروسي'}; }
})();