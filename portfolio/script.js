{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Menu do celular
  const btn = $('#menu'), nav = $('#nav');
  const toggle = open => {
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  };
  btn.addEventListener('click', () => toggle(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) toggle(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });

  // Números que contam
  const count = el => {
    const end = +el.dataset.n, t0 = performance.now();
    const step = t => {
      const k = Math.min(1, (t - t0) / 1100);
      el.textContent = Math.round(end * (1 - (1 - k) ** 3));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // Entrada dos blocos ao rolar
  const seen = new IntersectionObserver(list => list.forEach(x => {
    if (!x.isIntersecting) return;
    x.target.classList.add('in');
    seen.unobserve(x.target);
    const n = $('[data-n]', x.target);
    if (n && !calm) count(n);
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rise').forEach(el => seen.observe(el));

  // Seção atual no menu
  const spy = new IntersectionObserver(list => list.forEach(x => {
    if (x.isIntersecting) $$('a', nav).forEach(a => a.classList.toggle('on', a.hash === '#' + x.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section').forEach(s => spy.observe(s));

  // Linha da experiência
  const line = $('.line');
  const fill = () => {
    const r = line.getBoundingClientRect();
    line.style.setProperty('--p', Math.max(0, Math.min(1, (innerHeight * .6 - r.top) / r.height)));
  };
  addEventListener('scroll', fill, { passive: true });
  fill();

  // Copiar e-mail
  const copy = $('#copy');
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('neulopz98@gmail.com'); copy.textContent = 'E-mail copiado'; }
    catch { copy.textContent = 'Não deu para copiar'; }
    setTimeout(() => { copy.textContent = 'Copiar e-mail'; }, 2000);
  });

  // Luz em movimento da abertura (WebGL). Sem WebGL, fica o degradê do CSS.
  const cv = $('#luz'), gl = cv.getContext('webgl', { antialias: false });
  if (gl) {
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const p = gl.createProgram();
    gl.attachShader(p, make(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(p, make(gl.FRAGMENT_SHADER, `
      precision highp float;
      uniform vec2 r, m; uniform float t;
      void main() {
        vec2 u = (gl_FragCoord.xy * 2. - r) / min(r.x, r.y);
        vec2 q = u * .62 + vec2(.3, -.2) + m * .16;
        for (float i = 1.; i < 5.; i++) {
          q.x += .62 / i * sin(i * 1.55 * q.y + t * .32 + i * 1.7);
          q.y += .55 / i * cos(i * 1.35 * q.x + t * .27 + i * .8);
        }
        float a = .5 + .5 * sin(q.x * 1.7 + q.y * 1.2);
        float b = .5 + .5 * sin(q.y * 2.3 - q.x * .8 + 1.4);
        float fold = pow(1. - abs(sin(q.x * 1.6 + q.y * 1.9)), 5.);
        vec3 c = mix(vec3(.07, .02, .12), vec3(.86, .07, .36), smoothstep(.12, .8, a));
        c = mix(c, vec3(1., .5, .33), smoothstep(.5, 1., a * b) * .95);
        c = mix(c, vec3(.36, .08, .5), smoothstep(.55, 1., b) * (1. - a) * .8);
        c += fold * vec3(1., .68, .62) * .34 * a;
        c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) * .035;
        gl_FragColor = vec4(c, 1.);
      }`));
    gl.linkProgram(p);
    if (gl.getProgramParameter(p, gl.LINK_STATUS)) {
      gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(p, 'a');
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      const [R, M, T] = ['r', 'm', 't'].map(n => gl.getUniformLocation(p, n));
      let on = false, raf = 0, mx = 0, my = 0, x = 0, y = 0;
      const draw = now => {
        x += (mx - x) * .04; y += (my - y) * .04;
        gl.uniform2f(R, cv.width, cv.height); gl.uniform2f(M, x, y); gl.uniform1f(T, now / 1000 + 8);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        raf = on && !calm ? requestAnimationFrame(draw) : 0;
      };
      new ResizeObserver(() => {
        const k = Math.min(1, 1100 / cv.clientWidth);
        cv.width = cv.clientWidth * k; cv.height = cv.clientHeight * k;
        gl.viewport(0, 0, cv.width, cv.height);
        if (!raf) draw(performance.now());
      }).observe(cv);
      new IntersectionObserver(([v]) => { on = v.isIntersecting; if (on && !raf) raf = requestAnimationFrame(draw); }).observe(cv);
      addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = 1 - e.clientY / innerHeight * 2; }, { passive: true });
    } else cv.remove();
  } else cv.remove();
}
