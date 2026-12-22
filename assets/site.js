// Light/dark toggle. Dark is the default; the choice is kept in localStorage and applied by a tiny
// inline script in <head> before paint. This wires the button and keeps the browser chrome colour in step.
(function () {
  const root = document.documentElement;
  const current = () => root.getAttribute('data-theme') || 'dark';
  const buttons = document.querySelectorAll('.utility .theme');
  function apply(t) {
    root.setAttribute('data-theme', t);
    document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', t === 'dark' ? '#0e0e0e' : '#ffffff'));
    label();
    document.dispatchEvent(new Event('themechange'));
  }
  function label() {
    const next = current() === 'dark' ? 'light' : 'dark';
    buttons.forEach(b => { b.setAttribute('aria-label', 'Switch to ' + next + ' mode'); b.title = next[0].toUpperCase() + next.slice(1) + ' mode'; });
  }
  buttons.forEach(b => b.addEventListener('click', () => {
    const t = current() === 'dark' ? 'light' : 'dark';
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {   // fade from one to the other
      root.classList.add('theming');
      document.startViewTransition(() => apply(t)).finished.finally(() => root.classList.remove('theming'));
    } else apply(t);
    try { localStorage.setItem('theme', t); } catch (e) { /* private mode: the choice just lasts this page */ }
  }));
  if (root.getAttribute('data-theme')) apply(root.getAttribute('data-theme')); else label();
  // a page kept or prepared by the browser may have been drawn before the theme was last changed
  const sync = () => { let t; try { t = localStorage.getItem('theme'); } catch (e) { return; } if ((t === 'dark' || t === 'light') && t !== current()) apply(t); };
  document.addEventListener('prerenderingchange', sync);
  window.addEventListener('pageshow', e => { if (e.persisted) sync(); });
})();

// The bar: on the home page it only appears once the intro text has scrolled away
(function () {
  const mark = document.querySelector('.bar.away'), blurb = document.querySelector('.blurb');
  if (!mark) return;
  if (!blurb || !('IntersectionObserver' in window)) { mark.classList.remove('away'); return; }
  new IntersectionObserver(([e]) => mark.classList.toggle('away', e.isIntersecting), { threshold: 0 }).observe(blurb);
})();
// The demo clip plays by itself, except for people who have asked their device for less motion.
(function () {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('video[autoplay]').forEach(v => { v.autoplay = false; v.pause(); });
})();
// The back arrow returns to the place on the home page the visitor came from; for anyone who arrived another way it is a plain link home.
(function () {
  const back = document.querySelector('.home.back');
  if (!back) return;
  back.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || history.length < 2) return;
    let from; try { from = new URL(document.referrer); } catch (err) { return; }
    if (from.origin !== location.origin || !/^\/(index\.html)?$/.test(from.pathname)) return;
    e.preventDefault(); history.back();
  });
})();
// Opening a project carries its picture across from the tile, and going back returns it. Only that one picture is named
// for the transition, so nothing else on the page moves.
(function () {
  const cards = [...document.querySelectorAll('.card')], key = 'card:' + location.pathname;
  if (!cards.length) return;
  const own = document.querySelector('.pics [style*="view-transition-name"]');   // the BSc page has a picture of its own as well as tiles
  const name = card => {
    const pic = card && [...card.children].find(e => e.matches('img, .tile') && e.offsetWidth);
    if (pic) { pic.style.viewTransitionName = 'pic'; if (own) own.style.viewTransitionName = 'none'; }
    return pic;
  };
  const clear = pic => { if (pic) pic.style.viewTransitionName = ''; if (own) own.style.viewTransitionName = 'pic'; };
  const find = url => { let i = -1; try { i = +(sessionStorage.getItem(key) ?? -1); } catch (e) { /* private mode */ } return cards[i] && cards[i].href === url ? cards[i] : cards.find(c => c.href === url); };
  cards.forEach((c, i) => c.addEventListener('click', () => { try { sessionStorage.setItem(key, i); } catch (e) { /* private mode */ } }));
  let left = null;
  window.addEventListener('pageswap', e => { if (e.viewTransition && e.activation && e.activation.entry) left = name(find(e.activation.entry.url)); });
  window.addEventListener('pagereveal', e => {
    clear(left); left = null;
    const from = window.navigation && navigation.activation && navigation.activation.from;
    if (!e.viewTransition || !from) return;
    const pic = name(find(from.url));
    if (pic) e.viewTransition.finished.finally(() => clear(pic));
  });
})();
