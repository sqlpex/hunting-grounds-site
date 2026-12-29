// The landscape behind the page: a small WebGL2 terrain with trees, sun, mist and a
// map that loads tile by tile. No library. main.js tells it where in the day we are.
// World units: x east, z south, y up. The saved area is the square |x|,|z| < AREA.
const Scene = (() => {
  const SIZE = 160, AREA = 60, N = 512;

  // ---- Terrain ----
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
    const u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10);
    const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const streamX = (z) => -6 + 9 * Math.sin(z / 21) + 4 * Math.sin(z / 8.5 + 1);
  const shape = (x, z) => {
    let f = 0, a = 1, k = 1 / 34;
    for (let o = 0; o < 5; o++) { f += a * noise(x * k + 40 + o * 7, z * k + 90); a *= 0.44; k *= 2.07; }
    const bank = 1 - Math.exp(-(((x - streamX(z)) / 17) ** 2));
    const r = Math.hypot(x, z * 0.95);
    const ridge = 1 - Math.abs(2 * noise(x / 46 + 11, z / 46 + 5) - 1);
    const rim = step(58, 150, r) * (z > 0 ? 0.35 + 0.65 * step(90, 0, z) : 1);
    return bank * (3 + f * 8.5) + rim * (12 + 40 * ridge * ridge + 9 * f);
  };
  const H = new Float32Array(N * N);
  const world = (i) => (i / (N - 1) * 2 - 1) * SIZE;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = shape(world(i), world(j));
  const height = (x, z) => {
    const u = Math.min(N - 1.01, Math.max(0, (x / SIZE + 1) / 2 * (N - 1))), v = Math.min(N - 1.01, Math.max(0, (z / SIZE + 1) / 2 * (N - 1)));
    const i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * N + i;
    return (H[k] * (1 - f) + H[k + 1] * f) * (1 - g) + (H[k + N] * (1 - f) + H[k + N + 1] * f) * g;
  };
  const woods = (x, z) => step(0.4, 0.56, noise(x / 15 + 3, z / 15 + 8) * 0.7 + noise(x / 5, z / 5) * 0.3) * step(2, 5, Math.abs(x - streamX(z)));

  // ---- What the map shows ----
  const border = [[-29, -28], [2, -40], [34, -32], [44, -4], [36, 24], [6, 40], [-26, 30], [-41, 2]];
  const loop = [[2, 34], [-14, 26], [-25, 10], [-23, -8], [-20, -24], [-8, -30], [0, -20], [3, -6], [14, 2], [26, 8], [24, 22], [13, 30]];
  const track = [];
  loop.forEach((_, i) => {
    const [a, b, c, d] = [-1, 0, 1, 2].map((o) => loop[(i + o + loop.length) % loop.length]);
    for (let s = 0; s < 24; s++) {
      const t = s / 24;
      track.push([0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)));
    }
  });
  track.push(track[0]);
  const onTrack = (p) => { const f = p * (track.length - 1), i = Math.min(track.length - 2, f | 0), t = f - i; return [0, 1].map((n) => track[i][n] + (track[i + 1][n] - track[i][n]) * t); };

  const PX = 2048;
  const paint = (draw) => {
    const c = document.createElement("canvas");
    c.width = c.height = PX;
    const g = c.getContext("2d");
    g.setTransform(PX / 2 / AREA, 0, 0, PX / 2 / AREA, PX / 2, PX / 2);
    g.lineCap = g.lineJoin = "round";
    draw(g);
    return c;
  };
  const line = (g, pts, width, style, dash = []) => {
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
    g.lineWidth = width; g.strokeStyle = style; g.setLineDash(dash); g.stroke();
  };
  const drawn = () => paint((g) => {
    const stream = []; for (let z = -AREA; z <= AREA; z++) stream.push([streamX(z), z]);
    line(g, stream, 0.85, "#4a9cc4");
    line(g, [[60, -22], [40, -17], [22, -24], [12, -14], [streamX(-6), -4]], 0.45, "#4a9cc4");
    line(g, [[-60, 22], [-44, 14], [-34, 20], [-16, 38], [4, 44], [20, 60]], 0.45, "#a0703f", [1.5, 1.1]);
    line(g, [[60, 14], [48, 8], [36, -12], [20, -42], [24, -60]], 0.45, "#a0703f", [1.5, 1.1]);
    g.beginPath(); border.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath();
    g.fillStyle = "#ff7a1a24"; g.fill(); g.lineWidth = 0.62; g.setLineDash([]); g.strokeStyle = "#ff7a1a"; g.stroke();
  });
  // Red: how far along the hunt this point is. Green: the line itself.
  const trail = () => paint((g) => {
    g.fillStyle = "#000"; g.fillRect(-AREA, -AREA, AREA * 2, AREA * 2);
    g.globalCompositeOperation = "lighten";
    for (let i = 0; i < track.length - 1; i++) line(g, [track[i], track[i + 1]], 2.6, `rgb(${Math.round((i / (track.length - 1)) * 245) + 5},0,0)`);
    line(g, track, 0.85, "#0f0");
  });

  // ---- Shaders ----
  const common = `#version 300 es
  precision highp float; precision highp sampler2D;
  uniform mat4 uVP; uniform vec3 uEye,uSun,uSunCol,uAmb,uMist; uniform float uLoad,uNight,uFog,uHaze,uTime;
  uniform sampler2D uH;
  const float SIZE=${SIZE}.,AREA=${AREA}.;
  vec4 land(vec2 p){return texture(uH,(p/SIZE*.5+.5)*${((N - 1) / N).toFixed(6)}+${(0.5 / N).toFixed(6)});}
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float loaded(vec2 p){vec2 t=floor((p+AREA)/10.);
    float inside=step(max(abs(p.x),abs(p.y)),AREA-.02);
    float at=length(t-5.5)/7.8*.72+h21(t+3.)*.2;
    return inside*smoothstep(at,at+.07,uLoad);}
  float sunlit(vec3 p){float s=1.;for(int i=1;i<20;i++){float t=float(i*i)*.24+.5;vec3 q=p+uSun*t;
    s=min(s,1.-clamp((land(q.xz).r-q.y)*.9,0.,1.));}return s;}
  vec4 air(vec3 c,vec3 p){float d=distance(p,uEye);
    float low=exp(-max(p.y,0.)/5.)*uHaze*smoothstep(12.,70.,d);
    c=mix(c,uMist,clamp(low,0.,.85));
    float a=exp(-pow(d*uFog,1.7));
    c=mix(uMist*.88,c,.12+.88*a);
    float edge=smoothstep(${SIZE}.,${SIZE - 22}.,max(abs(p.x),abs(p.z)));
    a=clamp(.88+.2*a,0.,1.)*edge;return vec4(c*a,a);}`;
  const groundV = common + `
  layout(location=0) in vec2 g; out vec3 vP; out float vS;
  void main(){vec2 q=g*(.5+.5*g*g)*SIZE;vP=vec3(q.x,land(q).r,q.y);vS=sunlit(vP+vec3(0,.25,0));gl_Position=uVP*vec4(vP,1);}`;
  const groundF = common + `
  in vec3 vP; in float vS; out vec4 o;
  uniform sampler2D uMap,uTrail; uniform float uTrack; uniform vec4 uCone; uniform float uConeOn;
  void main(){
    vec4 L=land(vP.xz); vec3 n=normalize(vec3(L.b,1.,L.a));
    float d=max(dot(n,uSun),0.)*vS;
    vec3 wild=mix(vec3(.45,.49,.27),vec3(.19,.27,.16),L.g);
    wild=mix(wild,vec3(.42,.40,.33),smoothstep(.72,.55,n.y));
    wild*=.86+.28*h21(floor(vP.xz*2.5));
    vec3 c=wild*(uAmb+uSunCol*d);
    float on=loaded(vP.xz);
    if(on>0.){
      vec2 uv=vP.xz/AREA*.5+.5;
      vec3 day=mix(vec3(.815,.885,.70),vec3(.70,.815,.56),L.g), ngt=mix(vec3(.125,.18,.145),vec3(.095,.15,.115),L.g);
      vec3 m=mix(day,ngt,uNight);
      float relief=dot(n,normalize(vec3(-.55,.62,-.55)))-.62;
      m*=1.+relief*mix(.62,.9,uNight);
      m*=mix(vec3(1),uSunCol*.95+uAmb*.35,.3*(1.-uNight));
      m*=mix(1.,.82+.18*vS,1.-uNight);
      vec3 ink=mix(vec3(.36,.47,.22),vec3(.50,.62,.43),uNight);
      float e=L.r/1.25,w=fwidth(e)+1e-4,f=abs(fract(e-.5)-.5)/w;
      float e5=e/5.,w5=fwidth(e5)+1e-4,f5=abs(fract(e5-.5)-.5)/w5;
      m=mix(m,ink,(1.-smoothstep(.4,1.3,f))*.42*smoothstep(.55,.2,w));
      m=mix(m,ink,(1.-smoothstep(.8,1.8,f5))*.6);
      vec4 k=texture(uMap,uv); m=mix(m,k.rgb/max(k.a,.001),k.a);
      vec2 t=texture(uTrail,uv).rg; float past=step(.004,uTrack)*(1.-smoothstep(uTrack-.004,uTrack+.004,t.r));
      m=mix(m,vec3(1.,.48,.10),t.g*past);
      vec2 q=vP.xz-uCone.xy; float r=length(q);
      float ang=acos(clamp(dot(q/max(r,.01),uCone.zw),-1.,1.));
      float cone=smoothstep(.50,.42,ang)*smoothstep(30.,20.,r)*smoothstep(1.,2.,r)*uConeOn;
      float puff=.55+.45*sin(r*1.1-uTime*2.6+sin(ang*9.+r*.4)*1.3);
      m=mix(m,vec3(.36,.24,.78),cone*(.42+.34*puff));
      vec2 tl=abs(fract((vP.xz+AREA)/10.-.5)-.5)*10.;
      float seam=1.-smoothstep(.0,.18,min(tl.x,tl.y));
      m=mix(m,vec3(1.,.48,.1),seam*(1.-smoothstep(.9,1.,uLoad))*.55);
      m=mix(m,vec3(1.,.62,.28),(1.-on)*.9);
      c=mix(c,m,smoothstep(0.,.25,on));
    }
    vec2 b=abs(vP.xz)-AREA; float frame=max(b.x,b.y);
    c=mix(c,vec3(1.,.48,.10),(1.-smoothstep(.12,.42,abs(frame)))*smoothstep(.0,.06,uLoad)*.9);
    o=air(c,vP);}`;
  const treeV = common + `
  layout(location=0) in vec3 v; layout(location=1) in vec3 nrm; layout(location=2) in vec4 at;
  out vec3 vP; out vec3 vC;
  void main(){
    float s=at.z*(1.-smoothstep(0.,.5,loaded(at.xy)));
    float y=land(at.xy).r;
    vec3 q=v*vec3(s*(.8+.4*at.w),s,s*(.8+.4*at.w));
    float a=at.w*6.28; q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz; vec3 n=nrm; n.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*n.xz;
    vP=vec3(at.x,y-.15,at.y)+q;
    float d=(max(dot(n,uSun),0.)*.85+.15)*sunlit(vec3(at.x,y+s*.8,at.y));
    vec3 leaf=mix(vec3(.13,.22,.14),vec3(.27,.33,.15),at.w*at.w);
    vC=leaf*(.55+.6*v.y)*(uAmb*1.1+uSunCol*d*1.7);
    gl_Position=uVP*vec4(vP,1);}`;
  const treeF = common + `in vec3 vP; in vec3 vC; out vec4 o; void main(){o=air(vC,vP);}`;

  // ---- Matrices (column-major) ----
  const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  const viewProj = (eye, to, fov, aspect, sx, sy) => {
    const f = 1 / Math.tan(fov / 2), z = norm(sub(eye, to)), x = norm(cross([0, 1, 0], z)), y = cross(z, x), near = 0.5, far = 600;
    const V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
    // sx, sy slide the picture sideways or up without turning the camera, to make room for text.
    const P = [f / aspect, 0, 0, 0, 0, f, 0, 0, -sx, -sy, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0];
    const M = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) M[c * 4 + r] += P[k * 4 + r] * V[c * 4 + k];
    return M;
  };
  const project = (M, [x, y, z], w = 1) => {
    const q = [0, 1, 3].map((r) => M[r] * x + M[4 + r] * y + M[8 + r] * z + M[12 + r] * w);
    return { x: (q[0] / q[2] + 1) / 2, y: (1 - q[1] / q[2]) / 2, depth: q[2] };
  };

  // ---- GPU set-up ----
  const start = (canvas) => {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "high-performance" });
    if (!gl) return null;
    const small = Math.min(screen.width, screen.height) < 700;
    const program = (vs, fs) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "shader");
      const u = {};
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
      return { p, u };
    };
    const ground = program(groundV, groundF), tree = program(treeV, treeF);
    const buffer = (data, target = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b; };
    const attr = (i, n, stride = 0, off = 0, div = 0) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(i, div); };

    const G = small ? 220 : 360, grid = new Float32Array((G + 1) ** 2 * 2), index = new Uint32Array(G * G * 6);
    for (let j = 0, k = 0; j <= G; j++) for (let i = 0; i <= G; i++) { grid[k++] = (i / G) * 2 - 1; grid[k++] = (j / G) * 2 - 1; }
    for (let j = 0, k = 0; j < G; j++) for (let i = 0; i < G; i++) { const a = j * (G + 1) + i, b = a + G + 1; index.set([a, b, a + 1, a + 1, b, b + 1], k); k += 6; }
    const groundVAO = gl.createVertexArray();
    gl.bindVertexArray(groundVAO); buffer(grid); attr(0, 2); buffer(index, gl.ELEMENT_ARRAY_BUFFER);

    // A spruce: two stacked seven-sided cones.
    const cone = [];
    for (const [y0, y1, r] of [[0, 0.68, 0.27], [0.36, 1, 0.19]]) for (let i = 0; i < 7; i++) {
      const [a, b] = [i, i + 1].map((k) => (k / 7) * Math.PI * 2), m = (a + b) / 2, n = norm([Math.cos(m), 0.42, Math.sin(m)]);
      cone.push(Math.cos(a) * r, y0, Math.sin(a) * r, ...n, 0, y1, 0, ...n, Math.cos(b) * r, y0, Math.sin(b) * r, ...n);
    }
    const spots = [];
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let tries = 0, want = small ? 7000 : 17000; spots.length < want * 4 && tries < want * 6; tries++) {
      const x = (rnd() * 2 - 1) * 146, z = (rnd() * 2 - 1) * 146;
      if (rnd() < woods(x, z) * 0.95 + 0.05 && height(x, z) < 46 && Math.abs(x - streamX(z)) > 2) spots.push(x, z, 2.6 + rnd() * 2.8, rnd());
    }
    const treeVAO = gl.createVertexArray();
    gl.bindVertexArray(treeVAO); buffer(new Float32Array(cone)); attr(0, 3, 24, 0); attr(1, 3, 24, 12); buffer(new Float32Array(spots)); attr(2, 4, 0, 0, 1);

    const texture = (unit) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); };
    const data = new Float32Array(N * N * 4), cell = (SIZE * 2) / (N - 1);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const at = (a, b) => H[Math.min(N - 1, Math.max(0, b)) * N + Math.min(N - 1, Math.max(0, a))];
      data.set([at(i, j), woods(world(i), world(j)), (at(i - 1, j) - at(i + 1, j)) / cell / 2, (at(i, j - 1) - at(i, j + 1)) / cell / 2], (j * N + i) * 4);
    }
    texture(0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, N, 0, gl.RGBA, gl.FLOAT, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    [drawn(), trail()].forEach((c, i) => {
      texture(1 + i);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    });
    gl.enable(gl.DEPTH_TEST);

    return (s, M) => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (const { p, u } of [ground, tree]) {
        gl.useProgram(p);
        gl.uniformMatrix4fv(u.uVP, false, M);
        for (const [k, v] of [["uEye", s.eye], ["uSun", s.sunDir], ["uSunCol", s.sun], ["uAmb", s.amb], ["uMist", s.hor]]) gl.uniform3fv(u[k], v);
        for (const [k, v] of [["uLoad", s.load], ["uNight", s.night], ["uFog", s.fog], ["uHaze", s.haze], ["uTime", s.time], ["uTrack", s.track], ["uConeOn", s.cone]]) if (u[k]) gl.uniform1f(u[k], v);
        if (u.uH) gl.uniform1i(u.uH, 0);
        if (p === ground.p) {
          gl.uniform1i(u.uMap, 1); gl.uniform1i(u.uTrail, 2);
          const w = (s.wind * Math.PI) / 180;
          gl.uniform4f(u.uCone, ...s.stand, Math.sin(w), -Math.cos(w));
          gl.bindVertexArray(groundVAO); gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_INT, 0);
        } else { gl.bindVertexArray(treeVAO); gl.drawArraysInstanced(gl.TRIANGLES, 0, cone.length / 6, spots.length / 4); }
      }
    };
  };
  return { start, height, onTrack, viewProj, project, norm };
})();
