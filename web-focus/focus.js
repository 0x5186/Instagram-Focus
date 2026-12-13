/* Instagram Focus: local UI-only filters. No analytics, credentials, or API interception. */
(function () {
  'use strict';
  function classify(path) {
    const parts = path.split('/').filter(Boolean);
    return {
      feed: parts.length === 0,
      explore: parts[0] === 'explore',
      dm: parts[0] === 'direct',
      reel: ['reel', 'reels'].includes(parts[0]) && parts.length > 1 ? parts[1] : null,
      reelFeed: ['reels', 'reel'].includes(parts[0]) && parts.length === 1,
      plural: parts[0] === 'reels'
    };
  }
  function authPath(path) {
    return /^(accounts|challenge|checkpoint|captcha|oauth|login|two_factor|web|consent|privacy)$/.test(path.split('/').filter(Boolean)[0] || '');
  }
  function canonical(url, base) {
    const u = new URL(url, base);
    if (!['instagram.com', 'www.instagram.com'].includes(u.hostname)) return u.href;
    const c = classify(u.pathname);
    if (c.reelFeed) return u.origin + '/?variant=following';
    if (c.plural && c.reel) return u.origin + '/reel/' + encodeURIComponent(c.reel) + '/';
    return u.href;
  }
  function recommended(text) {
    return /^(suggested (for you|posts|reels|accounts)|because you (follow|watched)|recommended for you|suggestions pour vous|suggestions pour toi|publications suggérées|reels suggérés|comptes suggérés|recommandé pour (vous|toi)|sponsorisé|sponsored)(?:\s|$)/i.test(text.trim());
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { classify, canonical, recommended, authPath };
    return;
  }
  if (!['instagram.com', 'www.instagram.com'].includes(location.hostname)) return;
  function install() {
  if (authPath(location.pathname) || !window.__instagramFocusEnabled) return;
  if (window.__instagramFocusInstalled) {
    if (window.__instagramFocusSync) window.__instagramFocusSync();
    return;
  }
  window.__instagramFocusInstalled = true;
  const root = document.documentElement;
  function enabled() {
    return window.__instagramFocusEnabled === true && !authPath(location.pathname) && !document.querySelector('input[type="password"]');
  }
  const approved = new WeakSet();
  const nativePush = history.pushState;
  const nativeReplace = history.replaceState;
  let activeReel = classify(location.pathname).reel;
  let lastURL = location.href;
  let scheduled = false;
  function current() { return classify(location.pathname); }
  function setMode() {
    const c = current();
    const on = enabled();
    root.classList.toggle('focus-enabled', on);
    root.classList.toggle('focus-feed', on && c.feed);
    root.classList.toggle('focus-explore', on && c.explore);
    root.classList.toggle('focus-reel', on && !!c.reel);
    activeReel = c.reel;
  }
  function redirect(url) {
    const next = canonical(url, location.href);
    if (next !== location.href) location.replace(next);
  }
  function guardedHistory(original, context, args) {
    if (args.length < 3 || args[2] == null || !enabled()) { const r = original.apply(context, args); schedule(); return r; }
    let next;
    try { next = new URL(args[2], location.href); } catch (_) { return original.apply(context, args); }
    if (authPath(next.pathname)) { const r = original.apply(context, args); setMode(); schedule(); return r; }
    const target = classify(next.pathname);
    if (activeReel && target.reel && target.reel !== activeReel) return;
    if (target.reelFeed || (target.plural && target.reel)) {
      redirect(next.href);
      return;
    }
    const result = original.apply(context, args);
    setMode();
    schedule();
    return result;
  }
  history.pushState = function (...args) { return guardedHistory(nativePush, this, args); };
  history.replaceState = function (...args) { return guardedHistory(nativeReplace, this, args); };
  const css = document.createElement('style');
  css.textContent = [
    '.focus-enabled a[href="/reels/"],.focus-enabled a[href="/reels"],.focus-enabled a[href="/reel/"],.focus-enabled a[href="/reel"]{display:none!important}',
    '.focus-enabled a[href^="/reels/?"]{display:none!important}',
    '.focus-enabled .focus-hidden{display:none!important}',
    '.focus-explore main a[href^="/p/"],.focus-explore main a[href^="/reel/"],.focus-explore main a[href^="/reels/"],.focus-explore main a[href^="/tv/"]{display:none!important}',
    '.focus-reel [aria-label="Next reel"],.focus-reel [aria-label="Previous reel"],.focus-reel [aria-label="Reel suivant"],.focus-reel [aria-label="Reel précédent"]{display:none!important}'
  ].join('\n');
  root.appendChild(css);

  function hide(el) { if (el) el.classList.add('focus-hidden'); }
  function scan() {
    scheduled = false;
    setMode();
    if (!enabled()) return;
    if (lastURL !== location.href) {
      lastURL = location.href;
      const c = current();
      if (c.reelFeed || (c.plural && c.reel)) { redirect(location.href); return; }
      setMode();
    }
    const c = current();
    if (c.feed) {
      // Only remove complete post cards with a recommendation label near their header.
      document.querySelectorAll('main article').forEach(article => {
        const labels = article.querySelectorAll('header span, header div, [role="heading"]');
        if ([...labels].some(n => n.children.length === 0 && recommended(n.textContent || ''))) hide(article);
      });
      // Some mobile layouts place an independent suggestion carousel in a section.
      document.querySelectorAll('main section [role="heading"], main section h2, main section h3').forEach(n => {
        const section = n.closest('section');
        if (section && !section.querySelector('input,textarea') && recommended(n.textContent || '')) hide(section);
      });
      document.querySelectorAll('main video').forEach(v => {
        if (!approved.has(v)) {
          v.autoplay = false;
          v.removeAttribute('autoplay');
          if (!v.paused) v.pause();
        }
      });
    }
    if (c.reel) {
      // In the single-post viewer, suppress other reel links and next/previous controls.
      document.querySelectorAll('main a[href]').forEach(a => {
        try {
          const other = classify(new URL(a.href, location.href).pathname).reel;
          if (other && other !== c.reel) hide(a);
        } catch (_) {}
      });
    }
  }
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(scan);
  }
  document.addEventListener('click', event => {
    if (!enabled()) return;
    const el = event.target instanceof Element ? event.target : event.target?.parentElement;
    if (!el) return;
    const a = el.closest('a[href]');
    if (a) {
      let url;
      try { url = new URL(a.href, location.href); } catch (_) { return; }
      if (url.origin === location.origin) {
        const c = classify(url.pathname);
        if (c.reelFeed || (activeReel && c.reel && c.reel !== activeReel)) {
          event.preventDefault(); event.stopImmediatePropagation(); return;
        }
        if (c.plural && c.reel) {
          event.preventDefault(); event.stopImmediatePropagation(); redirect(url.href); return;
        }
      }
    }
    if (current().feed && event.isTrusted) {
      const article = el.closest('article');
      const video = el.closest('video');
      if (video) approved.add(video);
      else if (article && !a) article.querySelectorAll('video').forEach(v => approved.add(v));
    }
  }, true);
  document.addEventListener('play', e => {
    if (enabled() && current().feed && e.target instanceof HTMLVideoElement && !approved.has(e.target)) e.target.pause();
  }, true);
  let touch = null;
  document.addEventListener('touchstart', e => {
    touch = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null;
  }, {passive: true, capture: true});
  document.addEventListener('touchmove', e => {
    if (!enabled() || !current().reel || !touch || e.touches.length !== 1) return;
    const el = e.target instanceof Element ? e.target : null;
    if (!el || el.closest('input, textarea, [contenteditable="true"], [role="slider"], [role="dialog"]')) return;
    const dx = Math.abs(e.touches[0].clientX - touch[0]), dy = Math.abs(e.touches[0].clientY - touch[1]);
    if (dy > 12 && dy > dx && e.cancelable) e.preventDefault();
  }, {passive: false, capture: true});
  window.addEventListener('popstate', () => { setMode(); schedule(); });
  new MutationObserver(schedule).observe(root, {childList:true, subtree:true, attributes:true, attributeFilter:['href','autoplay']});
  window.__instagramFocusSync = function () { setMode(); schedule(); };
  setMode();
  if (enabled() && (current().reelFeed || (current().plural && current().reel))) redirect(location.href);
  schedule();
  }
  if (document.documentElement) install();
  else {
    const waitForRoot = new MutationObserver(() => {
      if (!document.documentElement) return;
      waitForRoot.disconnect();
      install();
    });
    waitForRoot.observe(document, {childList:true});
  }
})();
