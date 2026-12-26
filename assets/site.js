(function(){
  var head = document.getElementById('siteHead');
  var toggle = document.getElementById('navToggle');
  var mnav = document.getElementById('mobileNav');

  function onScroll(){
    if(window.scrollY > 6){ head.classList.add('scrolled'); }
    else { head.classList.remove('scrolled'); }
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  onScroll();

  function closeNav(){
    head.classList.remove('nav-open');
    toggle.setAttribute('aria-expanded','false');
    toggle.setAttribute('aria-label','메뉴 열기');
    mnav.hidden = true;
  }
  toggle.addEventListener('click', function(){
    var open = !head.classList.contains('nav-open');
    if(open){
      head.classList.add('nav-open');
      toggle.setAttribute('aria-expanded','true');
      toggle.setAttribute('aria-label','메뉴 닫기');
      mnav.hidden = false;
    } else {
      closeNav();
    }
  });
  mnav.addEventListener('click', function(e){
    if(e.target.closest('a')) closeNav();
  });
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape' && head.classList.contains('nav-open')) closeNav();
  });
  window.addEventListener('resize', function(){
    if(window.innerWidth >= 960) closeNav();
  });
})();

(function(){
  var prices = [
    { label:'35평 이하', water:15, heat:15, both:20 },
    { label:'36~40평',   water:20, heat:20, both:25 },
    { label:'41~50평',   water:25, heat:25, both:30 },
    { label:'50평대',    water:30, heat:30, both:35 }
  ];
  var typeNames = { water:'수도 배관 세척', heat:'난방 배관 세척', both:'수도·난방 함께' };
  var state = { area:0, type:'both' };
  var calc = document.getElementById('calc');
  if(!calc) return;
  var numEl = document.getElementById('calcNum');
  var detEl = document.getElementById('calcDetail');
  var areaBtns = [].slice.call(calc.querySelectorAll('[data-area]'));
  var typeBtns = [].slice.call(calc.querySelectorAll('[data-type]'));
  var link = calc.querySelector('.calc-link');
  var toast = document.getElementById('calcToast');
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var toastTimer = null, toastHide = null, first = true;

  function roll(){
    if(reduce || !numEl || typeof numEl.animate !== 'function') return;
    try{
      numEl.animate([
        { transform:'translate3d(0,0.36em,0) scale(.94)', opacity:0 },
        { transform:'translate3d(0,0,0) scale(1)', opacity:1 }
      ], { duration:300, easing:'cubic-bezier(0.22,1,0.36,1)' });
    }catch(e){}
  }
  function render(){
    var p = prices[state.area];
    numEl.textContent = p[state.type];
    detEl.textContent = p.label + ' · ' + typeNames[state.type];
    areaBtns.forEach(function(b){ b.setAttribute('aria-pressed', String(+b.getAttribute('data-area') === state.area)); });
    typeBtns.forEach(function(b){ b.setAttribute('aria-pressed', String(b.getAttribute('data-type') === state.type)); });
    if(!first) roll();
    first = false;
  }
  areaBtns.forEach(function(b){
    b.addEventListener('click', function(){ state.area = +b.getAttribute('data-area'); render(); });
  });
  typeBtns.forEach(function(b){
    b.addEventListener('click', function(){ state.type = b.getAttribute('data-type'); render(); });
  });

  function conditionText(){
    var p = prices[state.area];
    return p.label + ' / ' + typeNames[state.type] + ' / ' + p[state.type] + '만 원';
  }
  function showToast(msg){
    if(!toast) return;
    var txt = toast.querySelector('span');
    if(txt && msg) txt.textContent = msg;
    if(toastTimer){ clearTimeout(toastTimer); toastTimer = null; }
    if(toastHide){ clearTimeout(toastHide); toastHide = null; }
    toast.hidden = false;
    void toast.offsetWidth;
    toast.classList.add('show');
    toastTimer = setTimeout(function(){
      toast.classList.remove('show');
      toastHide = setTimeout(function(){ toast.hidden = true; toastHide = null; }, 340);
    }, 2600);
  }
  function legacyCopy(text){
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '-9999px'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try{ ok = document.execCommand('copy'); }catch(e){ ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  function copyText(text){
    return new Promise(function(resolve){
      if(navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(text).then(function(){ resolve(true); }, function(){ resolve(legacyCopy(text)); });
      } else {
        resolve(legacyCopy(text));
      }
    });
  }
  var bypassLink = false;
  if(link){
    link.addEventListener('click', function(e){
      if(bypassLink){ bypassLink = false; return; }
      if(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      copyText(conditionText()).then(function(){
        showToast('조건이 복사됐어요! 카카오톡에 붙여 넣어 주세요');
        setTimeout(function(){
          // 같은 <a href target="_blank"> 링크를 그대로 눌러 새 탭으로 연다 (앱 화면에서도 링크 열림)
          bypassLink = true;
          try{ link.click(); }catch(err){ bypassLink = false; }
        }, 450);
      });
    });
  }
  render();
})();

(function(){
  var items = [].slice.call(document.querySelectorAll('.lightbox-btn')).map(function(b){
    return {
      src: b.getAttribute('data-src'),
      title: b.getAttribute('data-title'),
      alt: b.getAttribute('data-alt') || b.getAttribute('data-title')
    };
  });
  var lb = document.getElementById('lightbox');
  if(!lb || !items.length) return;
  var img = document.getElementById('lbImg');
  var titleEl = document.getElementById('lbTitle');
  var countEl = document.getElementById('lbCount');
  var closeBtn = document.getElementById('lbClose');
  var prevBtn = document.getElementById('lbPrev');
  var nextBtn = document.getElementById('lbNext');
  var idx = 0, lastFocus = null, hideTimer = null;

  function render(){
    var it = items[idx];
    img.src = it.src;
    img.alt = it.alt;
    titleEl.textContent = it.title;
    countEl.textContent = (idx + 1) + ' / ' + items.length;
  }
  function open(i){
    if(hideTimer){ clearTimeout(hideTimer); hideTimer = null; }
    idx = i;
    lastFocus = document.activeElement;
    render();
    lb.hidden = false;
    document.documentElement.classList.add('lb-open');
    window.requestAnimationFrame(function(){
      window.requestAnimationFrame(function(){ lb.classList.add('open'); });
    });
    try{ closeBtn.focus({preventScroll:true}); }catch(e){ closeBtn.focus(); }
  }
  function close(){
    lb.classList.remove('open');
    document.documentElement.classList.remove('lb-open');
    hideTimer = setTimeout(function(){ lb.hidden = true; hideTimer = null; }, 210);
    if(lastFocus && lastFocus.focus){
      try{ lastFocus.focus({preventScroll:true}); }catch(e){ lastFocus.focus(); }
    }
  }
  function step(d){
    idx = (idx + d + items.length) % items.length;
    render();
  }

  [].slice.call(document.querySelectorAll('.lightbox-btn')).forEach(function(b, i){
    b.addEventListener('click', function(){ open(i); });
  });
  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', function(){ step(-1); });
  nextBtn.addEventListener('click', function(){ step(1); });
  lb.addEventListener('click', function(e){ if(e.target === lb) close(); });

  document.addEventListener('keydown', function(e){
    if(lb.hidden) return;
    if(e.key === 'Escape'){ close(); return; }
    if(e.key === 'ArrowLeft'){ step(-1); return; }
    if(e.key === 'ArrowRight'){ step(1); return; }
    if(e.key === 'Tab'){
      var f = [closeBtn, prevBtn, nextBtn];
      var cur = f.indexOf(document.activeElement);
      if(e.shiftKey){
        if(cur <= 0){ e.preventDefault(); f[f.length - 1].focus(); }
      } else {
        if(cur === -1 || cur === f.length - 1){ e.preventDefault(); f[0].focus(); }
      }
    }
  });

  var touchX = null, touchY = null;
  img.addEventListener('touchstart', function(e){
    if(e.touches.length !== 1) return;
    touchX = e.touches[0].clientX; touchY = e.touches[0].clientY;
  }, {passive:true});
  img.addEventListener('touchend', function(e){
    if(touchX === null) return;
    var t = e.changedTouches[0];
    var dx = t.clientX - touchX, dy = t.clientY - touchY;
    touchX = null; touchY = null;
    if(Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
  }, {passive:true});
})();

(function(){
  var root = document.documentElement;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // 카드 그리드 자식들을 순차 등장(.rv + --d)으로 등록
  [].slice.call(document.querySelectorAll('[data-stagger]')).forEach(function(box){
    var step = parseInt(box.getAttribute('data-stagger'), 10) || 80;
    [].slice.call(box.children).forEach(function(k, i){
      if(k.nodeType !== 1) return;
      k.classList.add('rv');
      k.style.setProperty('--d', (i * step) + 'ms');
    });
  });

  var items = [].slice.call(document.querySelectorAll('.rv'));

  if(!('IntersectionObserver' in window) || !items.length){
    root.classList.add('no-anim');
    items.forEach(function(el){ el.classList.add('in'); });
    return;
  }

  var pending = items.slice();
  function reveal(el){
    if(el.classList.contains('in')) return;
    el.classList.add('in');
    var i = pending.indexOf(el);
    if(i > -1) pending.splice(i, 1);
  }
  function sweep(){
    if(!pending.length) return;
    var vh = window.innerHeight || root.clientHeight;
    for(var i = pending.length - 1; i >= 0; i--){
      var r = pending[i].getBoundingClientRect();
      if(r.top < vh - 40 || r.bottom < 0){ reveal(pending[i]); }
    }
  }
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if(e.isIntersecting){ reveal(e.target); io.unobserve(e.target); }
    });
  }, {rootMargin:'0px 0px -40px 0px', threshold:0.06});
  items.forEach(function(el){ io.observe(el); });
  sweep();
  window.addEventListener('scroll', sweep, {passive:true});
  window.addEventListener('resize', sweep, {passive:true});
  window.addEventListener('load', sweep);
  window.addEventListener('beforeprint', function(){ items.forEach(function(el){ reveal(el); }); });
  window.setTimeout(sweep, 900);
  window.setTimeout(sweep, 2600);
})();

// 상단 스크롤 진행 바
(function(){
  var bar = document.getElementById('scrollProgressBar');
  if(!bar) return;
  var ticking = false;
  function update(){
    ticking = false;
    var doc = document.documentElement;
    var max = (doc.scrollHeight || 0) - (window.innerHeight || 0);
    var y = window.pageYOffset || doc.scrollTop || 0;
    var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    bar.setAttribute('data-progress', Math.round(p * 100) + '%');
  }
  function onScroll(){
    if(!ticking){ ticking = true; window.requestAnimationFrame(update); }
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('resize', onScroll, {passive:true});
  window.addEventListener('load', onScroll);
  update();
})();

// 히어로 배경 미세 패럴랙스 (PC)
(function(){
  var img = document.querySelector('.hero-media img');
  var hero = document.querySelector('.hero');
  var mq = window.matchMedia ? window.matchMedia('(min-width:900px)') : null;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if(!img || !hero || reduce) return;
  var ticking = false;
  function update(){
    ticking = false;
    if(mq && !mq.matches){ img.style.transform = ''; return; }
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var h = hero.offsetHeight || 640;
    var t = Math.max(0, Math.min(y, h));
    var ty = t * 0.14;
    var sc = 1.045 + (t / h) * 0.05;
    img.style.transform = 'translate3d(0,' + ty.toFixed(2) + 'px,0) scale(' + sc.toFixed(4) + ')';
  }
  function onScroll(){
    if(!ticking){ ticking = true; window.requestAnimationFrame(update); }
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('resize', onScroll, {passive:true});
  update();
})();

// 세척 전·후 비교 슬라이더 (터치·마우스·키보드 모두 지원, rAF로 부드럽게)
(function(){
  var frame = document.getElementById('baFrame');
  if(!frame) return;
  var before = document.getElementById('baBefore');
  var handle = document.getElementById('baHandle');
  if(!before || !handle) return;
  var p = 50, raf = 0, pendingX = null;
  function apply(){
    var rp = Math.round(p * 10) / 10;
    var clip = 'inset(0 ' + (100 - rp) + '% 0 0)';
    before.style.clipPath = clip;
    before.style.webkitClipPath = clip;
    handle.style.left = rp + '%';
    handle.setAttribute('aria-valuenow', String(Math.round(rp)));
    handle.setAttribute('aria-valuetext', '세척 전 ' + Math.round(rp) + '%, 세척 후 ' + (100 - Math.round(rp)) + '%');
    frame.setAttribute('data-pos', String(Math.round(rp)));
  }
  function setFromX(clientX){
    var r = frame.getBoundingClientRect();
    if(r.width <= 0) return;
    var next = ((clientX - r.left) / r.width) * 100;
    p = Math.max(0, Math.min(100, next));
    apply();
  }
  function schedule(clientX){
    pendingX = clientX;
    if(raf) return;
    raf = window.requestAnimationFrame(function(){
      raf = 0;
      if(pendingX !== null){ var x = pendingX; pendingX = null; setFromX(x); }
    });
  }
  var dragging = false, activeId = null;
  function onDown(e){
    if(e.pointerType !== 'touch' && e.button !== undefined && e.button !== 0) return;
    dragging = true;
    activeId = e.pointerId;
    frame.classList.add('dragging');
    try{ frame.setPointerCapture(e.pointerId); }catch(err){}
    schedule(e.clientX);
  }
  function onMove(e){
    if(!dragging || (activeId !== null && e.pointerId !== activeId)) return;
    schedule(e.clientX);
  }
  function endDrag(e){
    if(!dragging) return;
    if(e && activeId !== null && e.pointerId !== undefined && e.pointerId !== activeId) return;
    dragging = false;
    activeId = null;
    pendingX = null;
    frame.classList.remove('dragging');
  }
  if(window.PointerEvent){
    frame.addEventListener('pointerdown', onDown);
    frame.addEventListener('pointermove', onMove);
    frame.addEventListener('pointerup', endDrag);
    frame.addEventListener('pointercancel', endDrag);
    frame.addEventListener('lostpointercapture', endDrag);
  } else {
    frame.addEventListener('touchstart', function(e){
      if(e.touches.length !== 1) return;
      dragging = true; frame.classList.add('dragging');
      schedule(e.touches[0].clientX);
    }, {passive:true});
    frame.addEventListener('touchmove', function(e){
      if(!dragging || e.touches.length !== 1) return;
      e.preventDefault();
      schedule(e.touches[0].clientX);
    }, {passive:false});
    frame.addEventListener('touchend', endDrag, {passive:true});
    frame.addEventListener('touchcancel', endDrag, {passive:true});
    frame.addEventListener('mousedown', function(e){
      if(e.button !== 0) return;
      dragging = true; frame.classList.add('dragging');
      schedule(e.clientX);
    });
    window.addEventListener('mousemove', function(e){ if(dragging) schedule(e.clientX); });
    window.addEventListener('mouseup', endDrag);
  }
  handle.addEventListener('keydown', function(e){
    var step = e.shiftKey ? 10 : 4;
    if(e.key === 'ArrowLeft' || e.key === 'ArrowDown'){ p = Math.max(0, p - step); apply(); e.preventDefault(); }
    else if(e.key === 'ArrowRight' || e.key === 'ArrowUp'){ p = Math.min(100, p + step); apply(); e.preventDefault(); }
    else if(e.key === 'Home'){ p = 0; apply(); e.preventDefault(); }
    else if(e.key === 'End'){ p = 100; apply(); e.preventDefault(); }
  });
  apply();
})();

// 실제 현장 영상 슬라이드 (네이티브 scroll-snap 스와이프 · 화살표 · 도트 · 탭, 진입 시 무음 자동 재생, 영상이 끝나면 다음 슬라이드로 자동 전환)
(function(){
  var slider = document.getElementById('vSlider');
  if(!slider) return;
  var viewport = document.getElementById('vsViewport');
  var slides = [].slice.call(slider.querySelectorAll('.vs-slide'));
  if(!viewport || slides.length < 2) return;
  var total = slides.length;
  var videos = slides.map(function(s){ return s.querySelector('video'); });
  var playBtns = slides.map(function(s){ return s.querySelector('.vs-play'); });
  var tabs = [].slice.call(slider.querySelectorAll('.vs-tab'));
  var dots = [].slice.call(slider.querySelectorAll('.vs-dot'));
  var prevBtn = document.getElementById('vsPrev');
  var nextBtn = document.getElementById('vsNext');
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var idx = 0, inView = false, userPaused = false, settleTimer = null;
  var endGuard = [], lastTick = [];
  var animId = null, animating = false, snapTimer = null, safetyTimer = null;

  // iOS Safari·카톡 인앱에서도 자동 재생(무음)이 거부되지 않도록 속성과 JS 프로퍼티를 모두 강제한다
  function hardMute(v){
    try{ v.muted = true; v.defaultMuted = true; v.volume = 0; }catch(e){}
    try{ v.playsInline = true; }catch(e){}
    v.setAttribute('muted', '');
    v.setAttribute('defaultmuted', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
  }
  function safePlay(v, i){
    if(!v) return;
    hardMute(v);
    function showPlay(){
      if(typeof i === 'number' && videos[i] === v && v.paused) slides[i].classList.add('paused');
    }
    try{
      var pr = v.play();
      if(pr && typeof pr.then === 'function'){ pr.then(function(){}, showPlay); }
    }catch(e){ showPlay(); }
  }
  function pauseAll(){
    videos.forEach(function(v){ if(!v) return; try{ v.pause(); }catch(e){} });
  }
  function isNoVideo(i){ return slides[i].classList.contains('novideo'); }
  function markNoVideo(i){
    var s = slides[i];
    if(!s || s.classList.contains('novideo')) return;
    s.classList.add('novideo');
    var v = videos[i];
    if(v){ try{ v.removeAttribute('controls'); v.pause(); }catch(e){} }
  }
  // 화면에 실제로 보이는 비율(IO가 놓친 경우를 대비한 직접 측정)
  function visibleRatio(){
    var r = viewport.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    if(r.height <= 0 || vh <= 0) return 0;
    var shown = Math.min(r.bottom, vh) - Math.max(r.top, 0);
    if(shown <= 0) return 0;
    return shown / r.height;
  }

  // 영상이 끝나면(01 4초 → 02 4.4초 → 01 …) 옆 슬라이드로 자동 전환한다.
  // ended가 iOS에서 늦거나 누락돼도 timeupdate 폴백이 잡도록 슬라이드당 1회만 넘긴다.
  function recentlyPlaying(i){
    var v = videos[i];
    if(inView) return true;
    if(v && (v.ended || !v.paused)) return true;
    return (Date.now() - (lastTick[i] || 0)) < 1200;
  }
  function maybeAdvance(i){
    var v = videos[i];
    if(!v || idx !== i || isNoVideo(i) || document.hidden) return;
    if(endGuard[i]) return;
    if(!recentlyPlaying(i)) return;
    endGuard[i] = true;
    userPaused = false;
    go(i + 1);
  }

  videos.forEach(function(v, i){
    if(!v) return;
    endGuard[i] = false; lastTick[i] = 0;
    hardMute(v);
    var src = v.querySelector('source');
    if(src) src.addEventListener('error', function(){ markNoVideo(i); });
    v.addEventListener('error', function(){ markNoVideo(i); });
    v.addEventListener('volumechange', function(){ if(!v.muted) hardMute(v); });
    v.addEventListener('play', function(){
      hardMute(v);
      lastTick[i] = Date.now();
      userPaused = false;
      if(idx === i) slides[i].classList.remove('paused');
    });
    v.addEventListener('pause', function(){
      if(idx !== i) return;
      if(v.ended || v.currentTime >= v.duration - 0.12){ maybeAdvance(i); return; }
      slides[i].classList.add('paused');
      if(inView && !document.hidden) userPaused = true;
    });
    v.addEventListener('ended', function(){
      lastTick[i] = Date.now();
      maybeAdvance(i);
    });
    v.addEventListener('timeupdate', function(){
      lastTick[i] = Date.now();
      if(v.duration > 0 && isFinite(v.duration) && v.currentTime >= v.duration - 0.12){ maybeAdvance(i); }
    });
    v.addEventListener('loadedmetadata', function(){ endGuard[i] = false; });
    v.addEventListener('seeking', function(){ if(v.currentTime < 0.25) endGuard[i] = false; });
  });
  // mp4를 불러오지 못한 화면(예: mp4 파일이 실리지 않는 Pickle 미니앱)은 포스터 사진 슬라이드로 조용히 바꾼다
  window.setTimeout(function(){
    videos.forEach(function(v, i){
      if(!v || isNoVideo(i)) return;
      if(v.error || (v.networkState === 3 && v.readyState === 0)) markNoVideo(i);
    });
  }, 1500);

  function slideW(){ return viewport.clientWidth || 1; }
  function clampLeft(left){
    var max = Math.max(0, (total - 1) * slideW());
    return Math.max(0, Math.min(max, left));
  }
  function setSnap(on){
    try{
      viewport.style.scrollSnapType = on ? '' : 'none';
      viewport.style.webkitScrollSnapType = on ? '' : 'none';
    }catch(e){}
  }
  function setScroll(left){
    try{ viewport.scrollLeft = left; }catch(e){}
  }
  function stopAnim(){
    if(animId){ try{ window.cancelAnimationFrame(animId); }catch(e){} animId = null; }
    if(snapTimer){ clearTimeout(snapTimer); snapTimer = null; }
    if(safetyTimer){ clearTimeout(safetyTimer); safetyTimer = null; }
    animating = false;
  }
  // iOS Safari·카톡 인앱은 scroll-snap-type:x mandatory 상태에서 scrollTo({behavior:'smooth'})가
  // 먹히지 않거나 튕겨 돌아오는 버그가 있다 → 전환 중에는 snap을 잠시 끄고 scrollLeft를 직접 보간(ease-out 380ms)
  function animateScrollTo(target){
    var start = viewport.scrollLeft;
    var dur = reduceMotion ? 0 : 380;
    if(dur <= 0 || Math.abs(target - start) < 1){ setSnap(true); setScroll(target); return; }
    animating = true;
    setSnap(false);
    try{ void viewport.offsetWidth; }catch(e){}
    var nowFn = (window.performance && window.performance.now) ? function(){ return window.performance.now(); } : function(){ return Date.now(); };
    var t0 = nowFn();
    function finish(){
      if(animId){ try{ window.cancelAnimationFrame(animId); }catch(e){} animId = null; }
      if(safetyTimer){ clearTimeout(safetyTimer); safetyTimer = null; }
      setScroll(target);
      animating = false;
      // snap을 곧바로 되돌리면 iOS가 재스냅을 시도하며 튈 수 있어 잠깐 뒤에 복원
      snapTimer = setTimeout(function(){ snapTimer = null; setSnap(true); }, 80);
    }
    function step(){
      var t = Math.min(1, (nowFn() - t0) / dur);
      var e = 1 - Math.pow(1 - t, 3);
      setScroll(start + (target - start) * e);
      if(t < 1){ animId = window.requestAnimationFrame(step); return; }
      finish();
    }
    animId = window.requestAnimationFrame(step);
    // rAF가 멈추거나 백그라운드로 가도 최종 위치는 보장
    safetyTimer = setTimeout(function(){ safetyTimer = null; if(animating) finish(); }, dur + 400);
  }
  function scrollToIndex(n, animate){
    var target = clampLeft(n * slideW());
    stopAnim();
    if(animate === false){ setSnap(true); setScroll(target); return; }
    animateScrollTo(target);
  }
  function updateState(){
    slider.setAttribute('data-index', String(idx));
    tabs.forEach(function(t, i){ t.setAttribute('aria-selected', i === idx ? 'true' : 'false'); });
    dots.forEach(function(d, i){ d.setAttribute('aria-current', i === idx ? 'true' : 'false'); });
    slides.forEach(function(s, i){
      s.classList.toggle('active', i === idx);
      var pb = playBtns[i];
      if(pb) pb.tabIndex = i === idx ? 0 : -1;
    });
  }
  function activate(n, restart){
    n = ((n % total) + total) % total;
    var changed = n !== idx;
    idx = n;
    updateState();
    videos.forEach(function(v, i){
      if(!v || i === idx) return;
      try{ v.pause(); }catch(e){}
      try{ v.currentTime = 0; }catch(e){}
      slides[i].classList.add('paused');
    });
    var cur = videos[idx];
    if(cur && !isNoVideo(idx)){
      if(restart !== false){ userPaused = false; endGuard[idx] = false; }
      if(inView && !userPaused && !document.hidden){
        try{ cur.currentTime = 0; }catch(e){}
        endGuard[idx] = false;
        safePlay(cur, idx);
      } else {
        slides[idx].classList.add('paused');
      }
    }
    return changed;
  }
  function go(n){
    n = ((n % total) + total) % total;
    if(n === idx) return;
    activate(n, true);
    scrollToIndex(idx, true);
  }
  function settleFromScroll(){
    var n = Math.round(viewport.scrollLeft / slideW());
    n = Math.max(0, Math.min(total - 1, n));
    if(n !== idx) activate(n, true);
  }
  viewport.addEventListener('scroll', function(){
    if(animating) return; // 프로그램 전환 중의 스크롤 이벤트로 상태를 되돌리지 않는다
    clearTimeout(settleTimer);
    settleTimer = setTimeout(settleFromScroll, 110);
  }, {passive: true});
  window.addEventListener('resize', function(){
    if(animating) return;
    try{ viewport.scrollLeft = idx * slideW(); }catch(e){}
  });

  function toggleAt(i){
    var v = videos[i];
    if(!v) return;
    if(i !== idx){ go(i); return; }
    if(isNoVideo(i)) return;
    if(v.paused){ userPaused = false; endGuard[i] = false; safePlay(v, i); }
    else { userPaused = true; try{ v.pause(); }catch(e){} }
  }
  playBtns.forEach(function(b, i){
    if(b) b.addEventListener('click', function(e){ e.stopPropagation(); toggleAt(i); });
  });

  if(prevBtn) prevBtn.addEventListener('click', function(){ go(idx - 1); });
  if(nextBtn) nextBtn.addEventListener('click', function(){ go(idx + 1); });
  tabs.forEach(function(t, i){
    t.addEventListener('click', function(){ go(i); });
    t.addEventListener('keydown', function(e){
      if(e.key === 'ArrowRight'){ e.preventDefault(); go(idx + 1); tabs[idx].focus(); }
      else if(e.key === 'ArrowLeft'){ e.preventDefault(); go(idx - 1); tabs[idx].focus(); }
    });
  });
  dots.forEach(function(d, i){ d.addEventListener('click', function(){ go(i); }); });
  viewport.addEventListener('keydown', function(e){
    if(e.key === 'ArrowRight'){ e.preventDefault(); go(idx + 1); }
    else if(e.key === 'ArrowLeft'){ e.preventDefault(); go(idx - 1); }
  });

  if('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        // 임계값 미달로 false가 와도 실제로 화면에 보이면(10% 이상) 화면 안으로 본다
        inView = e.isIntersecting || visibleRatio() >= 0.1;
        if(inView){
          if(!document.hidden && !userPaused && !isNoVideo(idx)) safePlay(videos[idx], idx);
        } else {
          pauseAll();
        }
      });
    }, {threshold: 0.1});
    io.observe(viewport);
  } else {
    inView = true;
    if(!isNoVideo(idx)) safePlay(videos[idx], idx);
  }
  document.addEventListener('visibilitychange', function(){
    if(document.hidden){ pauseAll(); }
    else if((inView || visibleRatio() >= 0.1) && !userPaused && !isNoVideo(idx)){ safePlay(videos[idx], idx); }
  });

  updateState();
  try{ viewport.scrollLeft = 0; }catch(e){}
})();
(function(){
  var TEL_PARTS = ['010', '6615', '4438'];
  var TEL = TEL_PARTS.join('-');
  var TEL_URI = 'tel:' + TEL_PARTS.join('');
  var modal = document.getElementById('callModal');
  if(!modal) return;
  var closeBtn = document.getElementById('callModalClose');
  var numEl = document.getElementById('callModalNum');
  var dial = document.getElementById('callModalDial');
  var copyBtn = document.getElementById('callModalCopy');
  var copyText = document.getElementById('callModalCopyText');
  var lastFocus = null, hideTimer = null, copyTimer = null, isOpen = false;

  function resetCopy(){
    if(copyTimer){ clearTimeout(copyTimer); copyTimer = null; }
    copyBtn.classList.remove('copied');
    copyText.textContent = '번호 복사';
  }
  function openModal(){
    if(isOpen) return;
    isOpen = true;
    if(hideTimer){ clearTimeout(hideTimer); hideTimer = null; }
    lastFocus = document.activeElement;
    numEl.textContent = TEL;
    dial.setAttribute('href', TEL_URI);
    resetCopy();
    modal.hidden = false;
    document.documentElement.classList.add('cm-open');
    window.requestAnimationFrame(function(){
      window.requestAnimationFrame(function(){ modal.classList.add('open'); });
    });
    try{ closeBtn.focus({preventScroll:true}); }catch(e){ closeBtn.focus(); }
  }
  function closeModal(){
    if(!isOpen) return;
    isOpen = false;
    modal.classList.remove('open');
    document.documentElement.classList.remove('cm-open');
    hideTimer = setTimeout(function(){
      modal.hidden = true; hideTimer = null;
      numEl.textContent = '';
      dial.removeAttribute('href');
      resetCopy();
    }, 210);
    if(lastFocus && lastFocus.focus){
      try{ lastFocus.focus({preventScroll:true}); }catch(e){ lastFocus.focus(); }
    }
  }
  function showCopied(msg){
    copyBtn.classList.add('copied');
    copyText.textContent = msg;
    if(copyTimer) clearTimeout(copyTimer);
    copyTimer = setTimeout(resetCopy, 1500);
  }
  function legacyCopy(){
    var ta = document.createElement('textarea');
    ta.value = TEL;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '-9999px'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try{ ok = document.execCommand('copy'); }catch(e){ ok = false; }
    document.body.removeChild(ta);
    if(ok){ showCopied('복사됐어요'); }
    else { showCopied('길게 눌러 복사해 주세요'); }
  }
  function doCopy(){
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(TEL).then(function(){ showCopied('복사됐어요'); }, legacyCopy);
    } else {
      legacyCopy();
    }
  }

  document.addEventListener('click', function(e){
    var t = e.target && e.target.closest ? e.target.closest('[data-call-open]') : null;
    if(t){ e.preventDefault(); openModal(); }
  });
  closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', function(e){ if(e.target === modal) closeModal(); });
  copyBtn.addEventListener('click', doCopy);
  document.addEventListener('keydown', function(e){
    if(!isOpen) return;
    if(e.key === 'Escape'){ closeModal(); return; }
    if(e.key === 'Tab'){
      var f = [closeBtn, dial, copyBtn];
      var cur = f.indexOf(document.activeElement);
      if(e.shiftKey){
        if(cur <= 0){ e.preventDefault(); f[f.length - 1].focus(); }
      } else {
        if(cur === -1 || cur === f.length - 1){ e.preventDefault(); f[0].focus(); }
      }
    }
  });
})();
