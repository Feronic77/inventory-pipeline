(() => {
  const body = document.body;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(any-hover: hover) and (any-pointer: fine)");
  const controls = "a[href], button:not(:disabled), summary, select:not(:disabled), input:not(:disabled), textarea:not(:disabled), label[for]";
  const entry = ".showcase-intro, .showcase-card, .school-hero, .programme-grid article, .workspace > .page-heading, .workspace .surface, .hero, .project, .resume, main > header, #inventory li, main > section[id]";
  const resultAreas = "[role='status'], #items, #roster, #timeline-image, #inventory, #map";
  const ease = "cubic-bezier(.22,.78,.28,1)";
  body.classList.add("motion-ui");

  if (!reduced.matches) {
    [...document.querySelectorAll(entry)].slice(0, 9).forEach((node, index) => {
      node.style.setProperty("--motion-delay", Math.min(index, 5) * 35 + "ms");
      node.classList.add("motion-intro");
    });
  }

  const cursor = document.createElement("span");
  cursor.className = "motion-cursor";
  cursor.setAttribute("aria-hidden", "true");
  body.append(cursor);
  let target = null;
  let x = 0;
  let y = 0;
  let toX = 0;
  let toY = 0;
  let animationFrame = 0;

  function move() {
    animationFrame = 0;
    const dx = toX - x;
    const dy = toY - y;
    if (Math.abs(dx) + Math.abs(dy) < 0.35) {
      x = toX;
      y = toY;
    } else {
      x += dx * .28;
      y += dy * .28;
      animationFrame = requestAnimationFrame(move);
    }
    cursor.style.transform = "translate3d(" + x + "px," + y + "px,0)";
  }

  function hide() {
    target = null;
    cursor.removeAttribute("data-visible");
    cursor.removeAttribute("data-pressed");
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
  }

  function pickControl(event) {
    return event.target instanceof Element ? event.target.closest(controls) : null;
  }

  document.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || reduced.matches || !fine.matches || event.buttons) {
      if (event.buttons !== 1) hide();
      return;
    }
    const next = pickControl(event);
    if (!next) {
      if (target) hide();
      return;
    }
    toX = event.clientX;
    toY = event.clientY;
    if (next !== target) {
      if (!target) {
        x = toX;
        y = toY;
        cursor.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      }
      const color = getComputedStyle(next).getPropertyValue("--motion-ink").trim();
      cursor.style.setProperty("--motion-color", color || "#5568a8");
      target = next;
      cursor.setAttribute("data-visible", "");
    }
    if (!animationFrame) animationFrame = requestAnimationFrame(move);
  }, {passive:true});
  document.addEventListener("pointerout", event => {
    if (!event.relatedTarget || (target && !target.contains(event.relatedTarget))) hide();
  }, {passive:true});
  document.addEventListener("pointerdown", () => {
    if (target) cursor.setAttribute("data-pressed", "");
  }, {passive:true});
  document.addEventListener("pointerup", () => cursor.removeAttribute("data-pressed"), {passive:true});
  document.addEventListener("pointercancel", hide);
  window.addEventListener("blur", hide);
  window.addEventListener("scroll", hide, {passive:true});
  reduced.addEventListener("change", hide);
  fine.addEventListener("change", hide);

  const running = new WeakMap();
  function animate(node, frames, duration) {
    if (reduced.matches || typeof node.animate !== "function") return;
    running.get(node)?.cancel();
    const handle = node.animate(frames, {duration, easing:ease});
    running.set(node, handle);
    handle.addEventListener("finish", () => {
      if (running.get(node) === handle) running.delete(node);
    }, {once:true});
  }

  document.addEventListener("click", event => {
    const control = pickControl(event);
    if (!control || !control.matches("button, .button, summary")) return;
    animate(control, [{scale:1}, {scale:.975,offset:.25}, {scale:1}], 240);
  });
  document.addEventListener("change", event => {
    if (!(event.target instanceof Element) || !event.target.matches("select, input[type=checkbox], input[type=radio]")) return;
    animate(event.target, [{scale:.985}, {scale:1}], 200);
  });

  const observer = new MutationObserver(records => {
    const areas = new Set();
    for (const record of records) {
      const node = record.target instanceof Element ? record.target : record.target.parentElement;
      const area = node?.closest(resultAreas);
      if (area) areas.add(area);
    }
    for (const area of areas) {
      animate(area, [{opacity:.78,translate:"0 3px"}, {opacity:1,translate:"0 0"}], 260);
      if (area.id === "directions") {
        const map = document.querySelector("#map");
        if (map) animate(map, [{opacity:.85}, {opacity:1}], 260);
      }
    }
  });
  for (const area of document.querySelectorAll(resultAreas)) {
    observer.observe(area, {childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:["src"]});
  }
})();
