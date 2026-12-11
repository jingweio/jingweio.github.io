/*
 * Research Trajectory connectors (see _includes/research.html).
 *
 * Each .tj-node lists its outgoing edges in data-links:
 *   [{"to": "<target id>", "label": "...", "from": 0.5, "at": 0.5, "dashed": false}]
 *   from   – vertical position of the start point on the card's right edge (0–1)
 *   at     – position of the label along the curve (0–1)
 *   dashed – draw a dashed (indirect) link
 * Targets inside the hub card are reached at the hub's left border.
 *
 * Curves are drawn only in the wide layout (CSS sets --tj-mode: wide on the
 * canvas through a container query). In the stacked layout the SVG is hidden
 * and every card's "tj-next" line states the connection instead.
 */
(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";

  function svgEl(name, attrs) {
    var el = document.createElementNS(SVG_NS, name);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) el.setAttribute(k, attrs[k]);
    return el;
  }

  function init(root) {
    var canvas = root.querySelector(".tj-canvas");
    var svg = root.querySelector(".tj-links");
    var mid = root.querySelector(".tj-col--mid");
    var anchor = document.getElementById("tj-tta");
    if (!canvas || !svg) return;

    var labels = [];
    var frame = 0;

    function isWide() {
      return getComputedStyle(canvas).getPropertyValue("--tj-mode").trim() === "wide";
    }

    function colorOf(el) {
      return getComputedStyle(el).getPropertyValue("--c").trim() || "#2f6db5";
    }

    function box(el, base) {
      var r = el.getBoundingClientRect();
      return { left: r.left - base.left, right: r.right - base.left,
               top: r.top - base.top, bottom: r.bottom - base.top,
               width: r.width, height: r.height };
    }

    function bezier(p0, p1, p2, p3, t) {
      var u = 1 - t;
      return {
        x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
        y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y
      };
    }

    function clear() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      labels.forEach(function (l) { if (l.parentNode) l.parentNode.removeChild(l); });
      labels = [];
    }

    // Drop the middle column so that its first card starts level with the
    // middle of the test-time adaptation card: the curves from the first
    // column then pass above it instead of through it.
    function alignMiddleColumn(wide) {
      if (!mid || !anchor) return;
      var want = "";
      if (wide) {
        var colTop = mid.getBoundingClientRect().top;
        var a = anchor.getBoundingClientRect();
        want = Math.max(0, Math.round(a.top - colTop + a.height * 0.5)) + "px";
      }
      if (mid.style.paddingTop !== want) mid.style.paddingTop = want;
    }

    function draw() {
      frame = 0;
      clear();
      var wide = isWide();
      alignMiddleColumn(wide);
      if (!wide) return;

      var base = canvas.getBoundingClientRect();
      var w = Math.round(base.width), h = Math.round(base.height);
      svg.setAttribute("width", w);
      svg.setAttribute("height", h);
      svg.setAttribute("viewBox", "0 0 " + w + " " + h);

      var defs = svgEl("defs", {});
      svg.appendChild(defs);
      var n = 0;

      Array.prototype.forEach.call(canvas.querySelectorAll(".tj-node[data-links]"), function (node) {
        var edges;
        try { edges = JSON.parse(node.getAttribute("data-links")); } catch (e) { return; }
        var nb = box(node, base);
        var from = colorOf(node);

        edges.forEach(function (edge) {
          var target = document.getElementById(edge.to);
          if (!target) return;
          var tb = box(target, base);
          var hub = target.closest(".tj-hub");
          var to = colorOf(target);

          var start = { x: nb.right, y: nb.top + nb.height * (typeof edge.from === "number" ? edge.from : 0.5) };
          var end = {
            x: hub ? box(hub, base).left : tb.left,
            y: target.classList.contains("tj-core") ? tb.top + tb.height / 2
             : tb.top + Math.min(tb.height / 2, 20)
          };
          var dx = Math.max(30, end.x - start.x);
          var c1 = { x: start.x + dx * 0.5, y: start.y };
          var c2 = { x: end.x - dx * 0.5, y: end.y };
          var d = "M" + start.x + "," + start.y + " C" + c1.x + "," + c1.y + " " +
                  c2.x + "," + c2.y + " " + end.x + "," + end.y;

          var id = "tj-grad-" + (n++);
          var grad = svgEl("linearGradient", { id: id, gradientUnits: "userSpaceOnUse",
            x1: start.x, y1: start.y, x2: end.x, y2: end.y });
          grad.appendChild(svgEl("stop", { offset: "0%", "stop-color": from }));
          grad.appendChild(svgEl("stop", { offset: "100%", "stop-color": to }));
          defs.appendChild(grad);

          svg.appendChild(svgEl("path", { d: d, "class": "tj-halo", stroke: "url(#" + id + ")" }));
          svg.appendChild(svgEl("path", { d: d, stroke: "url(#" + id + ")",
            "class": "tj-path" + (edge.dashed ? " tj-path--dashed" : "") }));
          svg.appendChild(svgEl("circle", { cx: start.x, cy: start.y, r: 3, fill: from, "class": "tj-dot" }));
          svg.appendChild(svgEl("circle", { cx: end.x, cy: end.y, r: 4, fill: to, "class": "tj-dot" }));

          if (edge.label) {
            var p = bezier(start, c1, c2, end, typeof edge.at === "number" ? edge.at : 0.5);
            var label = document.createElement("span");
            label.className = "tj-edge-label";
            label.textContent = edge.label;
            label.style.left = p.x + "px";
            label.style.top = p.y + "px";
            // Short hops only have the column gap to sit in.
            if (dx < 220) label.style.maxWidth = Math.max(60, dx - 8) + "px";
            canvas.appendChild(label);
            labels.push(label);
          }
        });
      });
    }

    // Drawn in an animation frame, so the curves always match the layout that
    // is painted (in a background tab the frame simply runs when it is shown).
    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(draw);
    }

    schedule();
    window.addEventListener("resize", schedule);
    window.addEventListener("load", schedule);
    if (window.ResizeObserver) new ResizeObserver(schedule).observe(root);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  }

  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll(".trajectory"), init);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
