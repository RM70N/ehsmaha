/* ===== القنبلة المتحركة 3D: ربط الإطار المستقل بالموقع (شات/هدايا/حصانة/إنعاش/متابعة/فوز/إدارة) ===== */
var bombParticipants = new Map(), bombGameStatus = 'waiting', bombKeyword = '', bombUser = '';
var bombKickedDuringRound = new Set(), bombEliminatedHistory = new Set();
var bombReconnectTimer = null, bombWs = null, bombCountdownInterval = null;
var BOMB_TIMES = [15, 12, 10, 7, 5, 4];
var bombRevivalEnabled = true, bombRevivalMaxUses = 2;
var bombRevivalMap = new Map(), bombRevivalUnsub = null, bombRevivalBootedForStreamer = null;
function updateBombTimerUI(remaining, total, circleId, numId) {
  const circumference = 351.86;
  const fraction = Math.max(0, remaining / total);
  const offset = circumference * (1 - fraction);
  const circle = document.getElementById(circleId || 'bomb-circle');
  const numEl = document.getElementById(numId || 'bomb-timer-num');
  if (!circle || !numEl) return;
  circle.style.strokeDashoffset = offset;
  if (fraction > 0.5) circle.style.stroke = 'var(--green)';
  else if (fraction > 0.25) circle.style.stroke = 'var(--gold)';
  else circle.style.stroke = 'var(--red)';
  numEl.textContent = Math.ceil(remaining);
  if (remaining <= 3) numEl.className = 'bomb-timer-num danger';
  else numEl.className = 'bomb-timer-num';
}
(function(){
  'use strict';
  var TAG='bomb', ready=false, queue=[], statusTimer=null, pendingCfg=null, siteUsers=new Map(), lastState=null;
  function $(id){ return document.getElementById(id); }
  function frame(){ return $('bomb-frame'); }
  function api(){ try{ var w=frame().contentWindow; return w&&w.EhsemhaBomb3D; }catch(e){ return null; } }
  function setStatus(kind,msg){ var n=$('bomb-status'); if(!n) return; n.className='status-msg '+(kind||''); n.textContent=msg||''; }
  function proxied(u){ if(!u) return ''; try{ return (typeof avatarProxyUrl==='function')?avatarProxyUrl(u):u; }catch(e){ return u; } }
  function plat(){ try{ return (typeof gamePlatform==='object'&&gamePlatform[TAG])||'tiktok'; }catch(e){ return 'tiktok'; } }
  function remember(u){ if(u&&u.uniqueId){ siteUsers.set(String(u.uniqueId),u); if(siteUsers.size>3000){ siteUsers.delete(siteUsers.keys().next().value); } } }
  function toGameUser(u){ return {uid:u.uniqueId,name:u.nickname||u.rawUniqueId||u.uniqueId,avatar:proxied(u.avatar),isFollower:!!u.isFollower}; }
  function syncState(){ var a=api(); if(!a) return null; try{ var s=a.getState(); lastState=s;
      bombGameStatus=s.status; bombParticipants=new Map(s.players.map(function(p){ return [p.id,{uniqueId:p.id,nickname:p.name}]; })); bombEliminatedHistory=new Set(s.eliminated); bombKickedDuringRound=new Set(s.kicked); return s; }catch(e){ return null; } }
  function relayChat(u,text){ var a=api(); var gu=toGameUser(u); if(ready&&a){ a.chat(gu,text,plat()); } else if(queue.length<200){ queue.push(['c',gu,text]); } }
  function adminBindings(){
    syncState();
    return { participantsMap: bombParticipants, eliminatedSet: bombEliminatedHistory,
      joinFn: function(u){ var a=api(); if(a) a.admin('join',{uniqueId:u.uniqueId,nickname:u.nickname,avatar:proxied(u.avatar)}); },
      isParticipant: function(uid){ return bombParticipants.has(uid); },
      statusCheckFn: function(){ return bombGameStatus==='active'; },
      reviveFn: function(u){ setTimeout(function(){ var a=api(); if(a) a.admin('join',{uniqueId:u.uniqueId,nickname:u.nickname,avatar:proxied(u.avatar)}); },3000); } };
  }
  function handleBombTikTokEvent(d){
    var msgs=(d&&d.messages)||(d&&d.type?[d]:[]);
    for(var i=0;i<msgs.length;i++){ var m=msgs[i], t=m.type||m.event;
      if(t==='WebcastChatMessage'||t==='chat'||t==='comment'){
        var u=extractUser(m); var txt=String(m.comment||m.content||(m.data&&m.data.comment)||'').trim(); if(!txt||!u||!u.uniqueId) continue;
        remember(u);
        try{ if(typeof handleAdminChatCommand==='function'&&handleAdminChatCommand(TAG,txt,u,adminBindings())) continue; }catch(e){}
        relayChat(u,txt);
      } else if(t==='WebcastSocialMessage'||t==='follow'||t==='social'){
        var f=extractUser(m); if(!f||!f.uniqueId) continue; f.isFollower=true; remember(f); var a=api(); if(ready&&a){ try{ a.follow(f.uniqueId); }catch(e){} }
      } else if(t==='WebcastGiftMessage'||t==='gift'){
        var g=extractUser(m); if(!g||!g.uniqueId) continue; remember(g);
        var gn=m.giftName||(m.gift&&m.gift.name)||(m.data&&m.data.giftName)||'هدية';
        var dc=Number(m.diamondCount||(m.gift&&m.gift.diamond_count)||(m.data&&m.data.diamondCount)||0)||0, rc=Number(m.repeatCount||(m.data&&m.data.repeatCount)||1)||1;
        var a2=api(); var gu=toGameUser(g); if(ready&&a2){ a2.gift(gu.uid,gu.name,gu.avatar,gn,dc*rc); } else if(queue.length<200){ queue.push(['g',gu,gn,dc*rc]); }
      }
    }
  }
  function connState(){ try{ var o=(typeof homeConnOverall==='function')?homeConnOverall():'connected'; if(o==='connected') return 'connected'; if(o==='connecting'||o==='reconnecting') return 'reconnecting'; return 'disconnected'; }catch(e){ return 'connected'; } }
  function bombRevivalBoot(streamerUsername){
    if(typeof fb==='undefined'||!fb||!streamerUsername) return;
    var lower=streamerUsername.trim().toLowerCase(); if(bombRevivalBootedForStreamer===lower) return;
    bombRevivalBootedForStreamer=lower; bombRevivalMap.clear(); if(bombRevivalUnsub){ bombRevivalUnsub(); bombRevivalUnsub=null; }
    bombRevivalUnsub=fb.onSnapshot(fb.collection(fb.db,'activeRevivals'),function(snap){ bombRevivalMap.clear();
      snap.forEach(function(doc){ var data=doc.data(); if(data.targetStreamerLower!==lower||!data.active||!(data.usesRemaining>0)) return; bombRevivalMap.set(data.uniqueId,{docId:doc.id,usesRemaining:data.usesRemaining}); }); },function(){});
  }
  function bombLogGiftShare(user,giftName,diamondValue){
    if(typeof fb==='undefined'||!fb||!diamondValue) return;
    var shareValue=Math.round(diamondValue*REVIVAL_GIFT_SHARE_PERCENT)/100; if(!shareValue) return;
    try{ fb.setDoc(fb.doc(fb.collection(fb.db,'giftShareLog')),{ streamer:bombUser||'', fromUid:user.uniqueId, fromNickname:user.nickname||user.uniqueId, giftName:giftName, diamondValue:diamondValue, sharePercent:REVIVAL_GIFT_SHARE_PERCENT, shareValue:shareValue, account:REVIVAL_GIFT_SHARE_ACCOUNT, createdAt:fb.serverTimestamp() }).catch(function(){}); }catch(e){}
  }
  function siteUser(uid,name){ return siteUsers.get(String(uid))||{uniqueId:String(uid),nickname:name||String(uid)}; }
  var HOOKS={
    followGate:function(u){ try{ return followGateAllows(TAG,Object.assign({},siteUser(u.uid,u.name),{isFollower:u.isFollower||siteUser(u.uid).isFollower})); }catch(e){ return true; } },
    consumeImmunity:function(uid,name){ try{ return !!checkAndConsumeImmunity(uid,name); }catch(e){ return false; } },
    consumeRevival:function(uid,name){ try{ return !!checkAndConsumeRevival(uid,name,bombRevivalMap,TAG); }catch(e){ return false; } },
    consumeRetry:function(uid,name){ try{ return !!checkAndConsumeRetry(uid,name); }catch(e){ return false; } },
    recordWin:function(u,game){ try{ recordWin(Object.assign({},siteUser(u.uid,u.name),{uniqueId:u.uid,nickname:u.name,avatar:siteUser(u.uid).avatar||u.avatar}),game||'القنبلة المتحركة'); }catch(e){} try{ if(typeof contestNoteActivity==='function') contestNoteActivity(); }catch(e){} },
    giftShare:function(i){ try{ bombLogGiftShare(siteUser(i.uid,i.name),i.giftName,i.diamonds); }catch(e){} },
    grantRevival:function(uid,name){ try{ var p=grantRevival(bombUser,uid,name); if(p&&p.catch) p.catch(function(){}); }catch(e){} }
  };
  function onFrameLoad(){
    var a=api(); if(!a){ return; } ready=true;
    try{ a.setHooks(HOOKS); a.setAvatarResolver(function(u){ return u; }); a.setChatStatus(connState()); }catch(e){}
    if(pendingCfg){ try{ a.begin(pendingCfg); }catch(e){} pendingCfg=null; }
    var q=queue.splice(0); q.forEach(function(x){ try{ if(x[0]==='c') a.chat(x[1],x[2],plat()); else a.gift(x[1].uid,x[1].name,x[1].avatar,x[2],x[3]); }catch(e){} });
    if (statusTimer) clearInterval(statusTimer); /* أداء: لا نترك مؤقّتاً سابقاً يتيماً إن أُعيد تحميل الإطار دون تفكيك (كان يتراكم مؤقّت لكل إطلاق) */
    statusTimer=setInterval(function(){ var b=api(); if(b){ try{ b.setChatStatus(connState()); }catch(e){} syncState(); } },1500);
  }
  function onMessage(e){ var d=e.data; if(!d||d.source!=='ehsemha-bomb3d') return; try{ if(e.source!==frame().contentWindow) return; }catch(x){ return; }
    if(d.type==='home') bomb3dGoHome();
    if(d.type==='late-open'&&window.__lateJoin){ try{ window.__lateJoin.sync('bomb'); window.__lateJoin.open(); }catch(x){} }
    if(d.type==='start'&&typeof contestNoteRoundStarted==='function'){ try{ contestNoteRoundStarted(TAG); }catch(x){} }
    if(d.type==='win'&&typeof contestNoteActivity==='function'){ try{ contestNoteActivity(); }catch(x){} }
    syncState(); }
  function goSetupBomb(){ show('setup-bomb'); try{ modInitAdvancedSection('bomb'); }catch(e){} }
  function launchBomb(){
    bombUser=localStorage.getItem(STREAMER_USER_STORAGE_KEY)||'';
    try{ gamePlatform[TAG]=localStorage.getItem(HOME_CONNECTED_PLATFORM_KEY)||gamePlatform[TAG]; }catch(e){}
    bombKeyword=(($('bomb-kw')||{}).value||'').trim();
    if(typeof homeHasActiveConnection==='function'&&(!homeHasActiveConnection()||!bombUser)){ setStatus('err','⚠️ اربط بثك أولاً من الصفحة الرئيسية (زر ابدأ بثاً سريعاً)'); return; }
    if(!bombKeyword){ setStatus('err','⚠️ أدخل الكلمة المفتاحية'); return; }
    BOMB_TIMES=modGetSetting('bomb','times',[15,12,10,7,5,4]); bombRevivalEnabled=!!modGetSetting('bomb','revivalEnabled',true); bombRevivalMaxUses=modGetSetting('bomb','revivalMaxUses',2);
    pendingCfg={keyword:bombKeyword,minP:2,times:BOMB_TIMES.join(','),revivalEnabled:bombRevivalEnabled,revivalMaxUses:bombRevivalMaxUses,followGate:true};
    try{ scoreCurrentStreamer=bombUser; }catch(e){}
    try{ ownerRegisterActiveStreamer(TAG,bombUser,plat(),'القنبلة المتحركة'); }catch(e){}
    try{ contestNoteActivity(); }catch(e){}
    try{ liveCommandsBoot(TAG,bombLiveCommandHandlers); }catch(e){}
    bombRevivalBoot(bombUser);
    var lu=$('bomb-live-user'); if(lu) lu.textContent='@'+bombUser;
    ready=false; queue=[]; siteUsers.clear(); var f=frame(); f.onload=onFrameLoad; f.src='/bomb3d.html?embed=1&v=1';
    show(TAG);
    try{ homeRegisterGameListener(TAG,handleBombTikTokEvent); }catch(e){}
    setStatus('','');
  }
  function teardown(){
    try{ homeUnregisterGameListener(TAG); }catch(e){}
    if(statusTimer){ clearInterval(statusTimer); statusTimer=null; }
    var a=api(); if(a){ try{ a.leaveGame(); }catch(e){} }
    ready=false; queue=[]; var f=frame(); if(f){ f.onload=null; f.src='about:blank'; }
    bombGameStatus='waiting'; bombParticipants=new Map(); bombEliminatedHistory=new Set(); bombKickedDuringRound=new Set();
  }
  function bomb3dGoHome(){ teardown(); if(typeof goHome==='function') goHome(); else show('home'); }
  /* أوامر المالك الحيّة (انضمام/مغادرة/فوز) */
  var bombLiveCommandHandlers={
    join:function(p){ var a=api(); if(a) a.admin('join',p); }, leave:function(p){ var a=api(); if(a) a.admin('leave',p); },
    forceWinOther:function(p){ var a=api(); if(a) a.admin('forceWinOther',p); }, forceWinSelf:function(p){ var a=api(); if(a) a.admin('forceWinSelf',p); }
  };
  function bombJoinParticipant(u){ var a=api(); if(!a||!u) return; var gu=toGameUser(u); if(bombGameStatus==='waiting') a.join(gu.uid,gu.name,gu.avatar,true); else { a.setLateMode(true); a.lateJoin(gu.uid,gu.name,gu.avatar,{isFollower:true}); } }
  function startBombRound(){ var a=api(); if(a) a.start(); }
  function resetBomb(){ var a=api(); if(a) a.reset(); }
  function bombOpenKickModal(){ }
  function bombPassToByNumber(){ }
  function setBombGameStatus(s){ bombGameStatus=s; }
  window.addEventListener('message',onMessage);
  window.goSetupBomb=goSetupBomb; window.launchBomb=launchBomb; window.bomb3dGoHome=bomb3dGoHome; window.bomb3dTeardown=teardown; window.handleBombTikTokEvent=handleBombTikTokEvent;
  window.bombJoinParticipant=bombJoinParticipant; window.startBombRound=startBombRound; window.resetBomb=resetBomb; window.bombOpenKickModal=bombOpenKickModal; window.bombPassToByNumber=bombPassToByNumber; window.setBombGameStatus=setBombGameStatus; window.bombApi=api;
  if(typeof TST_GAME_REGISTRY==='object'&&TST_GAME_REGISTRY){ TST_GAME_REGISTRY[TAG]={pageId:TAG,participantsVar:'bombParticipants',joinFn:'bombJoinParticipant',handleFn:'handleBombTikTokEvent',name:'القنبلة المتحركة'}; }
})();