// <g-icon name="house" size="20" stroke="2"> — renders Lucide icons (same set as lucide-react in the repo), loaded from CDN.
(function () {
  if (customElements.get('g-icon')) return;
  var SRC = 'https://unpkg.com/lucide@latest/dist/umd/lucide.min.js';
  var NS = 'http://www.w3.org/2000/svg';
  var pending = new Set();
  function ensure() {
    if (window.lucide || document.querySelector('script[data-g-lucide]')) return;
    var s = document.createElement('script');
    s.src = SRC; s.async = true; s.setAttribute('data-g-lucide', '');
    s.onload = function () { pending.forEach(function (el) { el.render(); }); pending.clear(); };
    document.head.appendChild(s);
  }
  function pascal(n) {
    return n.split('-').map(function (p) { return p.charAt(0).toUpperCase() + p.slice(1); }).join('');
  }
  class GIcon extends HTMLElement {
    static get observedAttributes() { return ['name', 'size', 'stroke']; }
    connectedCallback() {
      if (!this.style.display) this.style.display = 'inline-flex';
      if (!this.style.flexShrink) this.style.flexShrink = '0';
      this.render();
    }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      var L = window.lucide;
      if (!L || !L.icons) { pending.add(this); ensure(); return; }
      var node = L.icons[pascal(this.getAttribute('name') || '')];
      var size = this.getAttribute('size') || '20';
      var svg = document.createElementNS(NS, 'svg');
      var base = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        'stroke-width': this.getAttribute('stroke') || '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' };
      for (var k in base) svg.setAttribute(k, base[k]);
      svg.style.display = 'block';
      if (node) {
        var kids = node[0] === 'svg' ? node[2] : node;
        kids.forEach(function (c) {
          var el = document.createElementNS(NS, c[0]);
          for (var a in c[1]) el.setAttribute(a, c[1][a]);
          svg.appendChild(el);
        });
      }
      this.replaceChildren(svg);
    }
  }
  customElements.define('g-icon', GIcon);
})();
