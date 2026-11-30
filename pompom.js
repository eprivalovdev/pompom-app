// Pompom on the site, with the app's gestures: tap = pet (squish, happy eyes, hearts), press and hold = the raindrop shake.
// Until the first touch he invites one with a little hop now and then, like on the app's first onboarding screen.
// The artwork and every animation live in the rig (inline SVG + pompom-rig.css); this only sets its classes.
(() => {
  const root = document.getElementById('pompom');
  if (!root) return;

  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const applyReduce = () => root.classList.toggle('reduce', reduceQuery.matches);
  applyReduce();
  if (reduceQuery.addEventListener) reduceQuery.addEventListener('change', applyReduce);

  const HOLD_MS = 450;   // a press this long is a hold (UIKit's long press is 0.5 s)
  const PET_MS = 900;    // fx-pet in the rig contract
  const SHAKE_MS = 1800; // fx-sig in the rig contract
  let holdTimer = 0;
  let pressing = false;
  let held = false;
  let shakingUntil = 0;
  let touched = false;

  // Transient classes restart cleanly when triggered again mid-animation.
  function pulse(cls, ms) {
    root.classList.remove(cls);
    void root.getBoundingClientRect();
    root.classList.add(cls);
    clearTimeout(root['_t_' + cls]);
    root['_t_' + cls] = setTimeout(() => root.classList.remove(cls), ms);
  }

  function firstTouch() {
    if (touched) return;
    touched = true;
    clearTimeout(inviteTimer);
    root.classList.remove('invite');
  }

  function pet() {
    firstTouch();
    if (performance.now() < shakingUntil) return; // the shake plays to the end
    pulse('fx-pet', PET_MS);
  }

  function shake() {
    firstTouch();
    if (performance.now() < shakingUntil) return;
    shakingUntil = performance.now() + SHAKE_MS;
    root.classList.remove('fx-pet');
    pulse('fx-sig', SHAKE_MS);
  }

  function press() {
    pressing = true;
    held = false;
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => { held = true; shake(); }, HOLD_MS);
  }

  function release(completed) {
    if (!pressing) return;
    pressing = false;
    clearTimeout(holdTimer);
    if (completed && !held) pet();
  }

  root.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    press();
  });
  root.addEventListener('pointerup', () => release(true));
  root.addEventListener('pointercancel', () => release(false));
  root.addEventListener('pointerleave', () => release(false));
  // A long press on a phone would open the image menu or select text instead of the shake.
  root.addEventListener('contextmenu', (e) => e.preventDefault());

  // Keyboard: Enter or Space pets; holding either one shakes.
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (!e.repeat) press();
  });
  root.addEventListener('keyup', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    release(true);
  });
  root.addEventListener('blur', () => release(false));

  // The invitation: after 4 s on screen untouched, a hop and a wiggle, then every 7 s, four times at most.
  let inviteTimer = 0;
  let invites = 0;
  let visible = false;
  function scheduleInvite(delay) {
    clearTimeout(inviteTimer);
    if (touched || invites >= 4 || reduceQuery.matches) return;
    inviteTimer = setTimeout(() => {
      if (!visible || touched) return;
      invites += 1;
      pulse('invite', 900);
      scheduleInvite(7000);
    }, delay);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) scheduleInvite(4000); else clearTimeout(inviteTimer);
    }, { threshold: 0.6 }).observe(root);
  }
})();
