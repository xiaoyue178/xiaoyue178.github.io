const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const sky = document.querySelector('.sky');
const clouds = document.querySelector('.clouds');
const hero = document.querySelector('.hero');
let skyFrame = 0;
let pointerX = 0, pointerY = 0;
function scheduleSky() {
  if (!skyFrame) skyFrame = requestAnimationFrame(paintSky);
}
function centerSky() {
  pointerX = pointerY = 0;
  scheduleSky();
}
hero.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || reduced.matches) return;
  const bounds = hero.getBoundingClientRect();
  pointerX = clamp(2 * (event.clientX - bounds.left) / bounds.width - 1, -1, 1);
  pointerY = clamp(2 * (event.clientY - bounds.top) / bounds.height - 1, -1, 1);
  scheduleSky();
});
hero.addEventListener('pointerleave', centerSky);
function paintSky() {
  skyFrame = 0;
  sky.style.translate = (pointerX * 36) + 'px ' + (pointerY * 22) + 'px';
  clouds.style.translate = (pointerX * 17) + 'px ' + (pointerY * 9) + 'px';
  const distance = reduced.matches ? 0 : clamp(-hero.getBoundingClientRect().top, 0, hero.offsetHeight);
  sky.style.transform = 'translateY(' + distance * .18 + 'px)';
  clouds.style.transform = 'translateY(' + distance * -.09 + 'px)';
}
window.addEventListener('scroll', scheduleSky, {passive:true});
reduced.addEventListener('change', centerSky);
paintSky();

document.querySelectorAll('.hang').forEach((card, index) => {
  let drag = null, pull = 0, tilt = 0, speed = 0, spin = 0, frame = 0;
  const paint = () => {
    card.style.setProperty('--pull', pull.toFixed(2) + 'px');
    card.style.setProperty('--twist', tilt.toFixed(2) + 'deg');
  };
  function release() {
    drag = null;
    cancelAnimationFrame(frame);
    if (reduced.matches) {
      pull = tilt = speed = spin = 0;
      paint();
      return;
    }
    let previous;
    function tick(now) {
      const step = previous ? Math.min((now - previous) / 16.67, 2) : 1;
      previous = now;
      speed = (speed - .092 * pull * step) * Math.pow(.78, step);
      spin = (spin - .065 * tilt * step) * Math.pow(.83, step);
      pull += speed * step;
      tilt += spin * step;
      if (Math.abs(pull) + Math.abs(tilt) + Math.abs(speed) + Math.abs(spin) < .12) {
        pull = tilt = speed = spin = 0;
        paint(); return;
      }
      paint(); frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  card.ondragstart = event => event.preventDefault();
  card.onpointerdown = event => {
    if (event.button !== 0 || !event.isPrimary) return;
    cancelAnimationFrame(frame);
    speed = spin = 0;
    drag = {id:event.pointerId,x:event.clientX,y:event.clientY,base:pull,angle:tilt,moved:false};
    card.setPointerCapture(event.pointerId);
  };
  card.onpointermove = event => {
    if (!drag || drag.id !== event.pointerId) return;
    if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 6) drag.moved = true;
    const dy = Math.max(0,event.clientY - drag.y + drag.base);
    pull = 130 * (1 - Math.exp(-dy / 140));
    tilt = clamp(drag.angle + (drag.x - event.clientX) * .09, -14, 14);
    paint();
  };
  card.onpointerup = event => {
    if (!drag || event.pointerId !== drag.id) return;
    if (!drag.moved) {
      // A tap nudges the badge without changing pages. Real drags keep their own release.
      speed = 3.5;
      spin = index === 0 ? -1.9 : 1.9;
      if (reduced.matches) card.querySelector('.sleeve').animate(
        [{filter:'brightness(1.12)'},{filter:'brightness(1)'}],{duration:180}
      );
    }
    release();
  };
  card.onpointercancel = card.onlostpointercapture = () => {
    if (drag) release();
  };
  card.onkeydown = event => {
    if (![' ','Enter'].includes(event.key)) return;
    event.preventDefault();
    if (event.repeat) return;
    cancelAnimationFrame(frame); pull = 52; tilt = -3; paint();
  };
  card.onkeyup = event => {
    if ([' ','Enter'].includes(event.key)) {event.preventDefault();release();}
  };
  card.onblur = () => {if (!drag && pull) release();};
  if (!reduced.matches) card.animate([{translate:'0 -110%'},{translate:'0 8px',offset:.78},{translate:'0 0'}],
    {duration:800,delay:100 + index * 170,easing:'cubic-bezier(.22,.7,.28,1)',fill:'backwards'});
});
