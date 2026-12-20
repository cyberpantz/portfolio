// Inlined at the end of the homepage body, so it runs before first paint:
// arming here, not in the module, is what keeps a block from showing and
// then hiding. Without it the page renders complete and still.
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.setAttribute('data-anim', '');
  // The browser jumps to a #fragment only after this runs; jump first so
  // "on screen at load" means the section the visitor landed on.
  var target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (target) target.scrollIntoView({ behavior: 'instant' });
  var fold = window.innerHeight * 0.92;
  // The Opening builds once per tab session, and only if it is on screen.
  var opening = document.querySelector('[data-build]');
  var built = true;
  try { built = !!sessionStorage.getItem('fy-build'); } catch (e) {}
  var building = opening && !built && opening.getBoundingClientRect().top < fold;
  if (building) document.documentElement.setAttribute('data-building', '');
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
