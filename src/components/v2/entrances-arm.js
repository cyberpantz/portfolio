// Inlined at the end of the homepage body, so it runs before first paint:
// arming here, not in the module, is what keeps a block from showing and
// then hiding. Without it the page renders complete and still.
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var root = document.documentElement;
  root.setAttribute('data-anim', '');
  // Nothing but the module ever plays a hidden block: if it never runs, stand down.
  setTimeout(function () {
    if (window.__fyEntrances) return;
    root.removeAttribute('data-anim');
    root.removeAttribute('data-building');
  }, 2500);

  // "On screen at load" must mean where the visitor will actually stand. The
  // browser restores a reload's scroll, or jumps to a #fragment, only after
  // this runs, so stand there first.
  var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  var saved = null;
  try { saved = sessionStorage.getItem('fy-y'); } catch (e) {}
  if (nav && nav.type !== 'navigate' && saved && saved.split('|')[0] === location.pathname) {
    window.scrollTo({ top: Number(saved.split('|')[1]) || 0, behavior: 'instant' });
  } else if (location.hash) {
    try {
      var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target) target.scrollIntoView({ behavior: 'instant' });
    } catch (e) {}
  }

  var fold = window.innerHeight * 0.92;
  // The Opening builds once per tab session, and only if it is on screen.
  var opening = document.querySelector('[data-build]');
  var built = true;
  try { built = !!sessionStorage.getItem('fy-build'); } catch (e) {}
  var building = opening && !built && opening.getBoundingClientRect().top < fold;
  if (building) root.setAttribute('data-building', '');
  var els = document.querySelectorAll('[data-enter]');
  for (var i = 0; i < els.length; i++) {
    if (building && opening.contains(els[i])) continue;
    if (els[i].getBoundingClientRect().top < fold) {
      els[i].setAttribute('data-in', '');
      els[i].setAttribute('data-still', '');
      els[i].setAttribute('data-done', '');
    }
  }
})();
