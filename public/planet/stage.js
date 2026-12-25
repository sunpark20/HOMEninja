'use strict'
// 고양이 행성: 후원한 만큼 자라는 고양이들이 한 행성에 산다. 그림은 모두 GPU(WebGL2)로 한꺼번에 그린다.
//   고양이 목록(/api/planet/cats): { count, cats: [{ id, nick, word, tall, coat, mark, ink }, …] }
//     tall 키(1,000원이 1) · word 월 후원 중인 고양이의 한마디 · coat 털색 · mark 무늬 · ink 무늬 색. COATS, MARKS, INKS의 순서와 개수는 lib/planet/looks.ts와 같아야 한다.

const $ = id => document.getElementById(id)
const still = matchMedia('(prefers-reduced-motion:reduce)').matches
const TAU = Math.PI * 2, NAME_MAX = 10, WORD_MAX = 20
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t)
const near = a => a - TAU * Math.round(a / TAU)                 // -π ~ π
const seeded = (n, salt) => { const x = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453; return x - Math.floor(x) }
const FONT = '-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif'
const INK = '#28301f', PAPER = '#fffef8', TEAL = '#28647a'

// ── 크기 ── 1,000원이 1이고, 후원이 10배가 될 때마다 키가 2배가 된다. 끝이 없다.
const tall = total => (Math.max(total, 1000) / 1000) ** Math.log10(2)

// ── 털과 무늬 ──
const COATS = [['크림', '#fbdfb2'], ['하양', '#fdf8ef'], ['치즈', '#f2b064'], ['갈색', '#b98a66'], ['회색', '#b4b7c0'], ['먹색', '#74727e'], ['분홍', '#f7bfc6'], ['하늘', '#a9cfe8']]
const MARKS = ['민무늬', '줄무늬', '얼룩', '턱시도', '샴']
const INKS = [['먹색', '#4b4852'], ['갈색', '#8a5a3a'], ['주황', '#e08a3c'], ['회색', '#8b8f9b'], ['하양', '#fbf6ec'], ['분홍', '#e88fa0'], ['파랑', '#5f8fc4'], ['초록', '#7fa860']]
const CREAM = [0.973, 0.851, 0.671]                              // 그림 속 크림색 털
const tints = COATS.map(([, c]) => [1, 3, 5].map((i, n) => parseInt(c.slice(i, i + 2), 16) / 255 / CREAM[n]).concat(1)), inks = INKS.map(([, c]) => parseInt(c.slice(1), 16))

// 후원자가 없을 때 행성을 지키는 고양이. 후원자로 세지 않는다.
const HOUSE = [['개발자네 치즈', 2, 1, 1], ['개발자네 까망', 5, 0, 0], ['개발자네 얼룩이', 1, 2, 2]].map(([name, coat, mark, ink], i) => ({ id: 'house' + i, name, tall: tall(1000 * (i + 1)), word: '', coat, mark, ink, house: true }))

// ── GPU ──
const canvas = $('space'), gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' })
if (!gl) { $('said').textContent = '이 브라우저에서는 고양이를 그릴 수 없습니다.'; throw new Error('WebGL2 없음') }
const VS = `#version 300 es
in vec2 q,a,b,r; in vec4 u,c; in vec2 m; uniform vec2 v; out vec2 uv,l; out vec4 col,col2; flat out vec2 mode,size;
void main(){ vec2 p=q*b; l=p; size=b; mode=m; col=c; col2=u; uv=mix(u.xy,u.zw,q+.5);
 vec2 s=a+vec2(p.x*r.x-p.y*r.y,p.x*r.y+p.y*r.x); gl_Position=vec4(s.x/v.x*2.-1.,1.-s.y/v.y*2.,0,1); }`
const FS = `#version 300 es
precision highp float; in vec2 uv,l; in vec4 col,col2; flat in vec2 mode,size; uniform sampler2D t,marks; uniform float k; out vec4 o;
void main(){ vec4 x=texture(t,uv,-.6); float M=mode.x;
 if(M<.5) o=x*col;                                                            // 그림
 else if(M<1.5){ vec2 h=size*.5; float R=min(mode.y,min(h.x,h.y)); vec2 d=abs(l)-h+R; o=col*clamp(.5-(length(max(d,0.))+min(max(d.x,d.y),0.)-R)*k,0.,1.); }  // 둥근 상자
 else if(M<2.5) o=col*(1.-smoothstep(mode.y,1.,length(l/(size*.5))));          // 번지는 원
 else if(M<3.5) o=mix(col,col2,l.y/size.y+.5);                                 // 위아래로 변하는 색
 else if(M<4.5) o=col*x.r;                                                     // 글자
 else if(M<5.5) o=x*col*clamp((size.x*.5-length(l))*k,0.,1.);                          // 원 안에만 그림
 else {                                                                       // 고양이: 크림색 털은 col로, 무늬 자리는 mode.y에 담긴 색으로 물들인다. mode.x는 6 + 무늬 번호
  vec3 p=x.rgb/max(x.a,.004), CREAM=vec3(.973,.851,.671); float n=floor(M-6.5), m=n<-.5?0.:texture(marks,(clamp(uv,.001,.999)+vec2(mod(n,2.),floor(n/2.)))*.5,-.6).r;
  float fur=smoothstep(.5,.66,p.g/max(p.r,.05))*(1.-smoothstep(.91,.98,p.b/max(p.r,.05)))*smoothstep(.22,.42,p.r);
  vec3 ink=vec3(mod(floor(mode.y/65536.),256.),mod(floor(mode.y/256.),256.),mod(mode.y,256.))/255.;
  o=vec4(min(p*mix(vec3(1.),mix(col.rgb/max(col.a,.004),ink/CREAM,m),fur),1.),1.)*x.a*col.a; } }
`
const program = gl.createProgram()
for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(program, s) }
;['q', 'a', 'b', 'r', 'u', 'c', 'm'].forEach((n, i) => gl.bindAttribLocation(program, i, n))
gl.linkProgram(program); gl.useProgram(program)
const uniform = { v: gl.getUniformLocation(program, 'v'), k: gl.getUniformLocation(program, 'k') }
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW)
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
const MAX = 4096, FIELDS = 16, batch = new Float32Array(MAX * FIELDS), store = gl.createBuffer()
gl.bindBuffer(gl.ARRAY_BUFFER, store); gl.bufferData(gl.ARRAY_BUFFER, batch.byteLength, gl.DYNAMIC_DRAW)
;[[1, 2, 0], [2, 2, 2], [3, 2, 4], [4, 4, 6], [5, 4, 10], [6, 2, 14]].forEach(([i, n, at]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, FIELDS * 4, at * 4); gl.vertexAttribDivisor(i, 1) })
gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)

let used = 0, bound = null
function flush() { if (!used) return; gl.bufferData(gl.ARRAY_BUFFER, batch.byteLength, gl.DYNAMIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch, 0, used * FIELDS); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, used); used = 0 }
function push(tex, x, y, w, h, cos, sin, u0, v0, u1, v1, c, alpha, mode, extra) {
  if (tex && tex !== bound) { flush(); gl.bindTexture(gl.TEXTURE_2D, bound = tex) }
  if (used === MAX) flush()
  const i = used++ * FIELDS, a = c[3] * alpha
  batch[i] = x; batch[i + 1] = y; batch[i + 2] = w; batch[i + 3] = h; batch[i + 4] = cos; batch[i + 5] = sin; batch[i + 6] = u0; batch[i + 7] = v0; batch[i + 8] = u1; batch[i + 9] = v1
  batch[i + 10] = c[0] * a; batch[i + 11] = c[1] * a; batch[i + 12] = c[2] * a; batch[i + 13] = a; batch[i + 14] = mode; batch[i + 15] = extra
}
const colors = new Map(), WHITE = [1, 1, 1, 1]
function rgb(c) { if (typeof c !== 'string') return c; let v = colors.get(c); if (!v) colors.set(c, v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).concat(c.length > 7 ? parseInt(c.slice(7, 9), 16) / 255 : 1)); return v }
const blend = (a, b, t) => { a = rgb(a); b = rgb(b); return a.map((v, i) => mix(v, b[i], t)) }
function texture(source, { repeat = false, mip = true } = {}) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, bound = t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
  if (mip) gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE)
  return t
}

// ── 그림 ── cats는 모든 자세를 모은 한 장, marks는 같은 자리에 무늬가 어디 있는지만 담은 지도(줄무늬, 얼룩, 턱시도, 샴이 2x2칸).
const art = {}, SHEET_W = 1928, SHEET_H = 1365, FIT = SHEET_W / 2048
const POSES = { walk: [44, 30, 490, 411], sit0: [1100, 1040, 342, 400], sit1: [1600, 1055, 330, 370] }
for (let i = 0; i < 6; i++) POSES['loaf' + i] = [60 + i % 4 * 500, i < 4 ? 500 : 1040, 424, 408]
const picture = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(n)); i.src = `/planet/art/${n}.webp` })
async function loadArt() {
  const [planet, grass, sheet, marks] = await Promise.all(['planet', 'grass', 'cats', 'marks'].map(picture))
  for (const [n, m, repeat] of [['planet', planet, false], ['grass', grass, true], ['cats', sheet, false]]) art[n] = { tex: texture(m, { repeat }), u0: 0, v0: 0, u1: 1, v1: 1, w: m.width, h: m.height }
  // 무늬 지도는 1번 자리에 늘 걸어 둔다
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, marks); gl.generateMipmap(gl.TEXTURE_2D)
  for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v)
  gl.uniform1i(gl.getUniformLocation(program, 'marks'), 1); gl.activeTexture(gl.TEXTURE0)
}
// 자세가 그림의 어디에 있는지
function spot(pose, f = 0) { const [x, y, w, h] = POSES[pose], X = (x + w * f) * FIT, Y = (y - 14) * FIT; return [X / SHEET_W, Y / SHEET_H, (X + w * FIT) / SHEET_W, (Y + h * FIT) / SHEET_H] }


// ── 글자 ── 처음 보이는 이름만 그때그때 한 칸에 써 두고 다시 쓴다.
const CELL_W = 512, CELL_H = 72, COLS = 8, SIDE = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)), ROWS = Math.floor(SIDE / CELL_H)
const labelTex = gl.createTexture(), labels = new Map(), cells = Array.from({ length: (SIDE / CELL_W | 0) * ROWS }, (_, i) => ({ x: i % (SIDE / CELL_W | 0) * CELL_W, y: Math.floor(i / (SIDE / CELL_W | 0)) * CELL_H, text: null, seen: -1 }))
gl.bindTexture(gl.TEXTURE_2D, bound = labelTex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, SIDE, SIDE)
for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v)
const pen = document.createElement('canvas'); pen.width = CELL_W; pen.height = CELL_H; const ink = pen.getContext('2d', { willReadFrequently: true })
let frame = 0, budget = 0, hand = 0
function label(text) {
  let c = labels.get(text); if (c) { c.seen = frame; return c }
  if (budget <= 0) return null
  for (let i = 0; i < cells.length; i++) { const o = cells[hand = (hand + 1) % cells.length]; if (o.seen < frame - 1) { c = o; break } }
  if (!c) return null
  budget--; if (c.text) labels.delete(c.text)
  ink.fillStyle = '#000'; ink.fillRect(0, 0, CELL_W, CELL_H); let f = 48; ink.font = `700 ${f}px ${FONT}`; let w = ink.measureText(text).width
  if (w > CELL_W - 12) { f *= (CELL_W - 12) / w; ink.font = `700 ${f}px ${FONT}`; w = ink.measureText(text).width }
  ink.fillStyle = '#fff'; ink.textAlign = 'center'; ink.textBaseline = 'middle'; ink.fillText(text, CELL_W / 2, CELL_H / 2 + 2)
  flush(); gl.bindTexture(gl.TEXTURE_2D, bound = labelTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, c.x, c.y, gl.RED, gl.UNSIGNED_BYTE, pen)
  c.text = text; c.f = f; c.em = w / f; c.seen = frame; c.born = performance.now(); labels.set(text, c); return c
}
function write(c, x, y, size, cos, sin, color, alpha) { const w = CELL_W * size / c.f, h = CELL_H * size / c.f; push(labelTex, x, y, w, h, cos, sin, c.x / SIDE, c.y / SIDE, (c.x + CELL_W) / SIDE, (c.y + CELL_H) / SIDE, rgb(color), alpha, 4, 0) }

// ── 장면이 쓰는 그리기 도구 ── w:로 시작하는 것은 장면 좌표, s:는 화면 좌표
const toScreen = (x, y) => { const c = Math.cos(cam.rot), s = Math.sin(cam.rot); return { x: area.cx + (x * c + y * s - cam.x) * cam.s, y: area.cy + (cam.y - (y * c - x * s)) * cam.s } }
const toWorld = (px, py, k = cam) => { const X = (px - area.cx) / k.s + k.x, Y = k.y - (py - area.cy) / k.s, c = Math.cos(k.rot), s = Math.sin(k.rot); return { x: X * c - Y * s, y: X * s + Y * c } }
const paint = {
  sky(top, bottom) { const t = rgb(top), b = rgb(bottom); push(null, W / 2, H / 2, W, H, 1, 0, b[0], b[1], b[2], 1, t, 1, 3, 0) },
  sGlow(x, y, rx, ry, color, alpha = 1, inner = 0, cos = 1, sin = 0) { push(null, x, y, rx * 2, ry * 2, cos, sin, 0, 0, 0, 0, rgb(color), alpha, 2, inner) },
  sBox(x, y, w, h, r, color, alpha = 1, cos = 1, sin = 0) { push(null, x, y, w, h, cos, sin, 0, 0, 0, 0, rgb(color), alpha, 1, r) },
  sImage(name, x, y, w, h, alpha = 1, tint = WHITE) { const a = art[name]; push(a.tex, x, y, w, h, 1, 0, a.u0, a.v0, a.u1, a.v1, rgb(tint), alpha, 0, 0) },
  // 장면 좌표: x, y는 그림의 가운데
  image(name, x, y, w, h, { alpha = 1, tint = WHITE, rot = 0, flip = false } = {}) {
    const a = art[name], p = toScreen(x, y), t = rot + cam.rot, k = cam.s; if (outside(p, Math.max(w, h) * k)) return
    push(a.tex, p.x, p.y, w * k, h * k, Math.cos(t), Math.sin(t), flip ? a.u1 : a.u0, a.v0, flip ? a.u0 : a.u1, a.v1, rgb(tint), alpha, 0, 0)
  },
  // 되풀이되는 무늬로 채운 상자나 원. tile은 무늬 하나의 폭(장면 좌표). grass만 된다.
  tiles(name, x, y, w, h, tile, { alpha = 1, tint = WHITE, round = false, tall = false } = {}) {
    const a = art[name], p = toScreen(x, y), k = cam.s, u = w / tile / 2, v = h / (tile * a.h / a.w) / 2
    push(a.tex, p.x, p.y, w * k, h * k, Math.cos(cam.rot), Math.sin(cam.rot), -u, tall ? 0.006 : -v, u, tall ? 0.994 : v, rgb(tint), alpha, round ? 5 : 0, 0)
  },
  glow(x, y, rx, ry, color, alpha = 1, inner = 0, rot = 0) { const p = toScreen(x, y), t = rot + cam.rot; if (!outside(p, Math.max(rx, ry) * cam.s)) paint.sGlow(p.x, p.y, rx * cam.s, ry * cam.s, color, alpha, inner, Math.cos(t), Math.sin(t)) },
  line(x0, y0, x1, y1, width, color, alpha = 1) { const a = toScreen(x0, y0), b = toScreen(x1, y1), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d) paint.sBox((a.x + b.x) / 2, (a.y + b.y) / 2, d + width, width, width / 2, color, alpha, dx / d, dy / d) },
  stars(alpha, turn = 0) { if (alpha <= 0.01) return; const reach = Math.hypot(W, H) / 2; for (const s of STARS) { const a = s.a + turn; paint.sGlow(W / 2 + Math.sin(a) * s.r * reach, H / 2 - Math.cos(a) * s.r * reach, s.s, s.s, '#fff6d6', alpha * (still ? 0.8 : 0.6 + 0.4 * Math.sin(clock / 1400 + s.t)), 0.35) } }
}
const STARS = Array.from({ length: 260 }, (_, i) => ({ a: seeded(i, 7) * TAU, r: Math.sqrt(seeded(i, 8)), s: 0.8 + seeded(i, 9) ** 3 * 1.8, t: seeded(i, 10) * TAU }))
const outside = (p, reach) => p.x < -reach || p.x > W + reach || p.y < -reach || p.y > H + reach

// ── 고양이 ── x, y 발 위치 · size 지금 키 · want 자라서 될 키 · rot 기울기 · z 그리는 순서(작을수록 먼저)
let cats = [], order = [], me = null
const HUB = 0.3, WALKERS = 90                                     // 행성 가운데 비워 두는 만큼, 돌아다니는 고양이의 최대 수
const seedOf = id => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 100003, 7)   // 같은 고양이는 언제 봐도 같은 자리, 같은 표정이다
const makeCat = (p, i) => {
  const s = seedOf(p.id), dark = p.coat === 5, faces = dark ? [2, 3, 5] : [0, 1, 2, 3, 4, 5]
  return { ...p, want: p.tall, size: p.tall, walks: seeded(s, 5) < 0.4, face: faces[Math.floor(seeded(s, 11) * faces.length)], flip: seeded(s, 12) < 0.4, a: seeded(s, 13) * TAU, u: 0.04 + seeded(s, 14) * 0.96, r: 0, x: 0, y: 0, rot: 0, z: 0, tilt: (seeded(s, 15) - 0.5) * 0.1,
    dir: seeded(s, 22) < 0.5 ? -1 : 1, speed: 0.24 + seeded(s, 23) * 0.2, way: seeded(s, 24) * 10, rest: still || seeded(s, 26) < 0.35 ? 2 + seeded(s, 27) * 6 : 0, next: 4 + seeded(s, 25) * 12, pose: i % 2, fresh: true }
}
const SCENE = {
  title: '고양이 행성', spin: true, R: 3, aim: 3,
  hub() { return this.R * HUB }, reach() { return { y0: this.R * HUB, y1: this.R + Math.max(1, ...cats.map(c => c.want)) } }, turns: () => cats.length > 12,
  bounds(rot) {
    let R = this.R, x0 = -R, x1 = R, y0 = -R, y1 = R
    for (const c of cats) if (c.r + c.size > R) { const a = c.a + rot, r = c.r + c.size, h = c.size * 0.5, x = Math.sin(a) * r, y = Math.cos(a) * r; x0 = Math.min(x0, x - h); x1 = Math.max(x1, x + h); y0 = Math.min(y0, y - h * 0.3); y1 = Math.max(y1, y + h * 0.3) }
    return { x0, x1, y0, y1, pad: R * 0.05 + 0.2 }
  },
  back(low) {
    const R = this.R; paint.sky(blend('#0b1029', '#6fa9ec', low), blend('#262f63', '#d7f3ea', low)); paint.stars(1 - low, cam.rot * 0.12)
    paint.glow(0, 0, R * 1.4, R * 1.4, '#8fd0ff', 0.75, 0.69); paint.image('planet', 0, 0, R * 2, R * 2)
    const close = clamp((R * 2 * cam.s * dpr - 1700) / 1700, 0, 0.85); if (close) paint.tiles('grass', 0, 0, R * 1.985, R * 1.985, 4, { alpha: close, round: true })
  }
}
const place = (c, r = c.r) => { c.x = Math.sin(c.a) * r; c.y = Math.cos(c.a) * r }
// 자리를 정한다. 행성은 고양이들의 몸집에 맞춰 커지고, 큰 고양이는 가장자리에 서서 작은 고양이를 가리지 않는다.
function arrange(now) {
  let walking = 0, sum = 0, most = 1; const before = SCENE.aim
  for (const c of cats) { c.want = c.tall; c.roams = c.walks && walking < WALKERS && ++walking > 0; sum += c.want ** 2; most = Math.max(most, c.want) }
  const usual = cats.map(c => c.want).sort((a, b) => a - b)[cats.length >> 1] ?? 1, big = c => c.want > usual * 2.2
  let R = SCENE.aim = Math.max(2.8, most * 1.1 + 0.9, Math.sqrt(0.5 * sum))
  const sits = cats.filter(c => !c.roams)
  const wide = clamp(cats.length / 14, 0.3, 1)                     // 몇 마리 없을 때는 위쪽에 모여 바로 선다
  for (const c of cats) if (c.fresh && wide < 1) c.a = near(c.a) * wide
  for (const c of cats) if (c.fresh || !c.r) c.r = R * (big(c) ? 1 : Math.sqrt(mix(HUB ** 2, 1, c.u))); else c.r *= R / before
  // 겹친 고양이를 서로 밀어낸다. 무거운 고양이일수록 덜 밀린다.
  const n = sits.length, X = new Float64Array(n), Y = new Float64Array(n), rad = sits.map(c => c.want * 0.45), up = sits.map(c => c.want * 0.4)
  sits.forEach((c, i) => { X[i] = Math.sin(c.a) * (c.r + up[i]); Y[i] = Math.cos(c.a) * (c.r + up[i]) })
  for (let turn = 0; turn < 90; turn++) {
    let worst = 0
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const dx = X[j] - X[i], room = rad[i] + rad[j]; if (dx > room || dx < -room) continue
      const dy = Y[j] - Y[i]; if (dy > room || dy < -room) continue
      const d = Math.hypot(dx, dy) || 0.001; if (d >= room) continue
      const over = room - d, wi = rad[i] ** 2, wj = rad[j] ** 2, k = over / d * 0.6 / (wi + wj); worst = Math.max(worst, over / Math.min(rad[i], rad[j]))
      X[i] -= dx * k * wj; Y[i] -= dy * k * wj; X[j] += dx * k * wi; Y[j] += dy * k * wi
    }
    for (let i = 0; i < n; i++) { const d = Math.hypot(X[i], Y[i]) || 0.001, r = clamp(d - up[i], R * HUB, R), k = (r + up[i]) / d; X[i] *= k; Y[i] *= k }
    if (worst < 0.12) break
    if (turn % 30 === 29 && worst > 0.5) R = SCENE.aim *= 1.06
  }
  sits.forEach((c, i) => { c.a = Math.atan2(X[i], Y[i]); c.r = Math.hypot(X[i], Y[i]) - up[i] })
  if (now) SCENE.R = SCENE.aim
  for (const c of cats) {
    const was = [c.x, c.y, c.rot], jump = now || still || c.fresh; place(c); c.rot = c.a + (c.roams ? 0 : c.tilt)
    c.u = (c.r / SCENE.aim) ** 2; c.goal = c.roams ? null : [c.x, c.y, c.want, c.rot]; if (jump) { if (c.fresh || still || now) c.size = c.want } else if (!c.roams) [c.x, c.y, c.rot] = was
    c.fresh = false
  }
}
function fill(list, mine) {
  cats = (list.length ? list : HOUSE).map(makeCat); me = null; if (mine) { me = makeCat(mine, 0); me.walks = false; cats.push(me) }
  SCENE.aim = SCENE.R = 3; arrange(true); picked = null; bubbles = []; told()
}
const at = c => { const p = toScreen(c.x, c.y); p.px = c.size * cam.s; p.t = c.rot + cam.rot; return p }
function stroll(dt, k) {
  for (const c of cats) {
    if (!c.roams) { c.z = -Math.hypot(c.x, c.y); continue }
    c.size += (c.want - c.size) * k; c.r = SCENE.R * Math.sqrt(Math.max(c.u, HUB ** 2))
    if (c.rest > 0) { if (!still && c !== picked && (c.rest -= dt) <= 0) { if (Math.random() < 0.5) c.dir *= -1; c.next = 5 + Math.random() * 14 } }
    else if (!still) { c.a += c.dir * c.speed * c.size * dt / c.r; c.way += c.speed * dt; if ((c.next -= dt) <= 0) c.rest = 3 + Math.random() * 6 }
    place(c); c.rot = c.a; c.z = -c.r - 0.01
  }
}
function falling(c) {
  if (!c.born) return [0, 0]
  const t = (clock - c.born) / 700
  if (t < 0) return [99, 0]
  if (t < 1) return [6 * (1 - t * t), 0]
  if (t < 1.6) return [0, Math.sin((t - 1) / 0.6 * Math.PI) * 0.1 * (1.6 - t) / 0.6]
  c.born = 0; return [0, 0]
}
const LOOK = { walk: [0.92, 0.772, 0.03], sit0: [0.68, 0.795, 0.03], sit1: [0.68, 0.762, 0.03] }; for (let i = 0; i < 6; i++) LOOK['loaf' + i] = [1, 0.962, 0.02]
function drawCat(c) {
  const p = at(c), px = p.px; if (outside(p, px * 1.6)) return
  const [up, squash] = falling(c); if (up > 50) return
  const cos = Math.cos(p.t), sin = Math.sin(p.t), lift = up * px * 0.78, x = p.x + sin * lift, y = p.y - cos * lift
  const sleep = c.rest > 0, pose = !c.roams ? 'loaf' + c.face : sleep ? 'sit' + c.pose : 'walk', flip = !c.roams ? c.flip : !sleep && c.dir < 0
  let [w, h, foot] = LOOK[pose]; w *= px * (1 + squash); h *= px * (1 - squash); const off = h / 2 - foot * px, [u0, v0, u1, v1] = spot(pose, pose === 'walk' ? Math.floor(c.way / 0.17) % 4 : 0)
  if (!up) paint.sGlow(p.x, p.y, 0.44 * px, 0.09 * px, '#16300a', 0.5, 0, cos, sin)
  push(art.cats.tex, x + sin * off, y - cos * off, w, h, cos, sin, flip ? u1 : u0, v0, flip ? u0 : u1, v1, tints[c.coat], 1, 6 + c.mark, inks[c.ink])
  if (c.name && c !== picked) nameTag(c, p)
}
function nameTag(c, p, chosen) {
  const px = p.px, show = clamp((px - 50) / 10, 0, 1) * (chosen ? 1 : clamp((Math.cos(p.t) - 0.25) / 0.25, 0, 1)); if (!show || outside(p, px)) return
  const t = label(c.name); if (!t) return
  const wide = c.roams ? 0.85 : 0.9, big = chosen ? 1.22 : 1, size = Math.min(big * Math.min(px * 0.15, px * (wide - 0.14) / t.em), 30), pad = size * 0.9, w = t.em * size + pad, h = size * 1.42
  const cos = Math.cos(p.t), sin = Math.sin(p.t), off = h * 0.36, x = p.x + sin * off, y = p.y - cos * off, a = show * clamp((clock - t.born) / 160, 0, 1)
  push(null, x, y, w + 1.5, h + 1.5, cos, sin, 0, 0, 0, 0, rgb('#78542888'), a, 1, 99); push(null, x, y, w, h, cos, sin, 0, 0, 0, 0, rgb(chosen ? TEAL : PAPER), a, 1, 99)
  write(t, x, y, size, cos, sin, chosen ? '#ffffff' : INK, a)
}


// ── 카메라 ── x, y 화면 가운데의 자리 · s 크기 1인 고양이의 화면 폭 · rot 회전
//   SCENE.spin이면 좌우로 끌 때 옆으로 가지 않고 가운데를 축으로 돈다.
let W, H, dpr = 1, sharp = 1, area, clock = 0, low = 0
let cam = { x: 0, y: 0, s: 1, rot: 0 }, goal = { ...cam }, far = true, picked = null, bubbles = [], idle = 0, spin = 0, glide = [0, 0]
function resize() {
  W = innerWidth; H = innerHeight; dpr = Math.min(3, devicePixelRatio || 1) * sharp; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
  gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(uniform.v, W, H); gl.uniform1f(uniform.k, dpr)
  // 카드와 '내 고양이' 칸을 뺀 자리의 가운데에 장면을 둔다
  const box = id => $(id).hidden || getComputedStyle($(id)).display === 'none' ? null : $(id).getBoundingClientRect(), a = box('card'), b = box('mine') ?? box('bar')
  area = W < 760 ? { x: 0, y: a ? a.bottom : 0, w: W, h: (b ? b.top : H - 64) - (a ? a.bottom : 0) } : { x: a.right, y: 0, w: (b ? b.left : W) - a.right, h: H }
  area.w = Math.max(120, area.w); area.h = Math.max(120, area.h); area.cx = area.x + area.w / 2; area.cy = area.y + area.h / 2
}
function overview(rot) {
  const b = SCENE.bounds(rot, area.w / area.h), pad = b.pad ?? 0.5, s = Math.min(area.w / (b.x1 - b.x0 + pad * 2), area.h / (b.y1 - b.y0 + pad * 2), 150)
  return { x: (b.x0 + b.x1) / 2, y: b.floor ? b.y0 - pad + area.h / 2 / s : (b.y0 + b.y1) / 2, s }
}
const closeUp = () => clamp(Math.min(area.w / 3.4, area.h / 4), 84, 170)
function follow() {
  const c = picked; goal.s = closeUp() / c.size
  { const a = Math.atan2(c.x, c.y); goal.rot = cam.rot + near(-a - cam.rot); goal.x = 0; goal.y = Math.hypot(c.x, c.y) + 0.55 * c.size }
}
function flyTo(c) { picked = c; far = false; follow(); told() }
function flyOut() { far = true; picked = null; idle = 0; glide = [0, 0]; if (!SCENE.spin) goal.rot = 0; told() }
function limit() { const b = SCENE.reach?.() ?? SCENE.bounds(0, area.w / area.h); if (SCENE.spin) goal.y = clamp(goal.y, b.y0, b.y1); else { goal.x = clamp(goal.x, b.x0, b.x1); goal.y = clamp(goal.y, b.y0, b.y1) } }
let grip = null
function zoom(px, py, by) {
  const t = performance.now(); if (!grip || t - grip.t > 350 || (!pinch && Math.hypot(px - grip.px, py - grip.py) > 12)) grip = { ...toWorld(px, py), px, py }
  grip.t = t; idle = 0; glide = [0, 0]
  const out = overview(goal.rot).s, s = clamp(goal.s * by, out, 190); if (s <= out * 1.04 && by < 1) return flyOut()
  far = false; picked = null; const X = (px - area.cx) / s, Y = (area.cy - py) / s
  if (!SCENE.spin) { goal.x = grip.x - X; goal.y = grip.y - Y }
  else { const r = Math.hypot(grip.x, grip.y); if (r > SCENE.hub() && r > Math.abs(X)) { const up = Math.sqrt(r * r - X * X); goal.y = up - Y; goal.rot = cam.rot + near(Math.atan2(X, up) - Math.atan2(grip.x, grip.y) - cam.rot) } goal.x = 0 }
  goal.s = s; limit(); told()
}

// ── 말풍선 ── 멀리서는 이름을, 월 후원 고양이는 한마디까지 보여 준다.
function bubbleBox(c) {
  const p = at(c), t = label(c.name || '별명 없는 고양이'), s = c.word ? label(c.word) : null; if (!t || (c.word && !s)) return null
  const w = Math.max(t.em * (s ? 12 : 14), s ? s.em * 15 : 0) + 24, h = s ? 46 : 28, top = p.px * (c.roams ? 0.8 : 0.96), tx = p.x + Math.sin(p.t) * top, ty = p.y - Math.cos(p.t) * top
  return { t, s, w, h, tx, ty, x: clamp(tx - w / 2, 8, W - w - 8), y: Math.max(8, ty - h - 9), px: p.px }
}
const cross = (a, b) => a.x < b.x + b.w + 8 && b.x < a.x + a.w + 8 && a.y < b.y + b.h + 8 && b.y < a.y + a.h + 8
function balloon(b, a) {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, tx = clamp(b.tx, b.x + 14, b.x + b.w - 14), d = Math.SQRT1_2
  paint.sGlow(cx, cy + 3, b.w / 2 + 12, b.h / 2 + 11, '#0a1432', a * 0.35, 0.35); paint.sBox(tx, b.y + b.h - 1, 9, 9, 1.5, PAPER, a, d, d); paint.sBox(cx, cy, b.w, b.h, 14, PAPER, a)
  if (b.s) { write(b.t, cx, cy - 10, 12, 1, 0, TEAL, a); write(b.s, cx, cy + 8, 15, 1, 0, INK, a) } else write(b.t, cx, cy, 14, 1, 0, INK, a)
}
const talks = c => c.word
function drawBubbles() {
  const most = W < 760 ? 3 : 5, shown = []
  for (const b of bubbles) { const box = still || clock < b.until ? bubbleBox(b.c) : null; if (!box || (box.px > 56 && !talks(b.c)) || b.c === picked) { b.dead = true; continue } b.box = box; if (shown.some(o => cross(o, box))) b.until = Math.min(b.until, clock + 280); shown.push(box) }
  bubbles = bubbles.filter(b => !b.dead)
  if (bubbles.length < most) for (let i = 0; i < 6; i++) {
    const c = cats[Math.floor(Math.random() * cats.length)]; if (!c?.name || c.born || c === picked || bubbles.some(b => b.c === c) || (!talks(c) && Math.random() < 0.7)) continue
    const box = bubbleBox(c); if (!box || (box.px > 50 && !talks(c)) || box.y < area.y + 4 || box.tx < area.x + 20 || box.tx > area.x + area.w - 20 || box.y + box.h > H - 90 || bubbles.some(b => cross(b.box, box))) continue
    bubbles.push({ c, box, from: clock, until: clock + 3600 + Math.random() * 2600 }); break
  }
  for (const b of bubbles) balloon(b.box, still ? 1 : clamp(Math.min(clock - b.from, b.until - clock) / 280, 0, 1))
  for (const c of new Set([hover, picked])) if (c && !c.born) { const b = bubbleBox(c); if (b && (b.px < 56 || talks(c) || !c.name)) balloon(b, 1) }
}

// ── 한 장면 그리기 ──
function draw() {
  frame++; budget = 6; low = ease(clamp(Math.min((cam.s - 55) / 55, (cam.s / overview(cam.rot).s - 1.1) / 0.5), 0, 1))    // 0 멀리, 1 가까이
  SCENE.back(low); order = cats.slice().sort((a, b) => a.z - b.z); for (const c of order) if (c !== picked) drawCat(c)
  if (picked) drawCat(picked)
  if (picked?.name && !picked.born) nameTag(picked, at(picked), true)
  drawBubbles(); flush()
}


// ── 시간 ── 화면이 계속 밀리면 해상도를 조금 낮춰 움직임을 지킨다.
let last = 0, slow = 0
function tick(now) {
  const gap = now - last, dt = Math.min(0.05, gap / 1000); last = now; clock = now; idle += dt
  slow = gap > 21 && gap < 200 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 24 && sharp > 0.5) { sharp *= 0.8; slow = 0; resize() }
  const k = still ? 1 : 1 - Math.exp(-dt * 3.4), held1 = held.size && !still, q = held1 ? 1 - Math.exp(-dt * 16) : k
  for (const c of cats) if (c.goal) { c.x += (c.goal[0] - c.x) * k; c.y += (c.goal[1] - c.y) * k; c.size += (c.goal[2] - c.size) * k; c.rot += near(c.goal[3] - c.rot) * k }
  SCENE.R += (SCENE.aim - SCENE.R) * k; stroll(dt, k)
  if (far) { if (SCENE.spin && !still && !held.size) { goal.rot += spin * dt; spin *= Math.exp(-dt * 2); if (idle > 2 && SCENE.turns?.()) goal.rot += 0.025 * dt } Object.assign(goal, overview(goal.rot)) }
  else if (picked) follow()
  else if (!held.size && !still && (Math.abs(glide[0]) + Math.abs(glide[1])) > 0.01) { if (SCENE.spin) goal.rot += glide[0] * dt / Math.max(1, goal.y); else goal.x -= glide[0] * dt; goal.y += glide[1] * dt; const f = Math.exp(-dt * 4); glide = [glide[0] * f, glide[1] * f]; limit() }
  cam.rot += (goal.rot - cam.rot) * q; cam.x += (goal.x - cam.x) * q; cam.y += (goal.y - cam.y) * q; cam.s = Math.exp(mix(Math.log(cam.s), Math.log(goal.s), q))
  draw(); requestAnimationFrame(tick)
}
// ── 손가락과 마우스 ──
const held = new Map(); let hover = null, moved = 0, pinch = 0, lastMove = 0
function catAt(px, py) {
  const hit = c => { const p = at(c), dx = px - p.x, dy = py - p.y, X = dx * Math.cos(p.t) + dy * Math.sin(p.t), Y = -(dy * Math.cos(p.t) - dx * Math.sin(p.t)); return Math.abs(X) < Math.max(0.46 * p.px, 14) && Y > -0.08 * p.px && Y < Math.max(0.8 * p.px, 22) }
  return order.findLast(hit) ?? null
}
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); held.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = held.size > 1 ? 99 : 0; pinch = 0; grip = null; spin = 0; glide = [0, 0]; idle = 0; canvas.classList.add('drag') }
canvas.onpointermove = e => {
  const was = held.get(e.pointerId)
  if (!was) { if (e.pointerType === 'mouse') { hover = catAt(e.clientX, e.clientY); canvas.classList.toggle('over', !!hover) } return }
  const p = { x: e.clientX, y: e.clientY }, dt = Math.max(4, e.timeStamp - lastMove) / 1000; lastMove = e.timeStamp; moved += Math.hypot(p.x - was.x, p.y - was.y)
  if (held.size === 1 && moved > 6) {
    if (picked) { picked = null; told() } idle = 0
    if (SCENE.spin) { const o = toScreen(0, 0), turn = near(Math.atan2(p.x - o.x, o.y - p.y) - Math.atan2(was.x - o.x, o.y - was.y)); goal.rot += turn; spin = clamp(turn / dt, -3, 3); if (!far) { goal.y += (p.y - was.y) / cam.s; limit() } }
    else { if (far) { far = false; told() } goal.x -= (p.x - was.x) / cam.s; goal.y += (p.y - was.y) / cam.s; limit() }
    glide = [mix(glide[0], (p.x - was.x) / cam.s / dt, 0.4), mix(glide[1], (p.y - was.y) / cam.s / dt, 0.4)]
  }
  held.set(e.pointerId, p)
  if (held.size === 2) { const [a, b] = [...held.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoom((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinch); pinch = d }
}
const drop = e => {
  if (!held.delete(e.pointerId)) return; canvas.classList.remove('drag'); pinch = 0; if (e.timeStamp - lastMove > 90) { glide = [0, 0]; spin = 0 }
  if (moved <= 6 && e.type === 'pointerup') { const c = catAt(e.clientX, e.clientY); if (c) flyTo(c); else if (picked) { picked = null; told() } }
}
canvas.onpointerup = canvas.onpointercancel = drop; canvas.onpointerleave = () => hover = null
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(e.clientX, e.clientY, Math.exp(-clamp(e.deltaY, -60, 60) * (e.ctrlKey ? 0.012 : 0.004))) }, { passive: false })
document.addEventListener('gesturestart', e => e.preventDefault())
canvas.onkeydown = e => {
  const x = { ArrowLeft: -1, ArrowRight: 1 }[e.key], y = { ArrowUp: 1, ArrowDown: -1 }[e.key]
  if (e.key === 'Escape') flyOut(); else if (e.key === '+' || e.key === '=') zoom(area.cx, area.cy, 1.3); else if (e.key === '-') zoom(area.cx, area.cy, 0.77)
  else if (x || y) { picked = null; idle = 0; if (SCENE.spin) { if (x) goal.rot -= x * (far ? 0.2 : 1 / goal.y); else if (!far) goal.y += y * 0.78 } else { far = false; goal.x += (x || 0) * 110 / cam.s; goal.y += (y || 0) * 110 / cam.s } limit(); told() } else return
  e.preventDefault()
}

// ── 이름 찾기와 안내 ──
let asked = '', turnOf = 0
const real = () => cats.filter(c => !c.house)
let count = 0                                                     // 행성에 사는 모든 고양이. 다 그리지 못할 만큼 많을 수 있다
$('find').onsubmit = e => {
  e.preventDefault(); const text = $('name').value.trim().replace(/\s+/g, '').toLowerCase(); if (!text) return
  const found = cats.filter(c => c.name?.toLowerCase().includes(text)).sort((a, b) => (b.name.toLowerCase() === text) - (a.name.toLowerCase() === text))
  turnOf = text === asked ? (turnOf + 1) % Math.max(1, found.length) : 0; asked = text
  if (!found.length) return $('said').textContent = '그 별명의 고양이가 없습니다.'
  flyTo(found[turnOf]); if (found.length > 1) $('said').textContent += ` (${turnOf + 1}/${found.length})`
  if (W < 760) $('name').blur()
}
$('name').oninput = () => asked = ''
$('view').onclick = flyOut
$('go').onclick = () => { if (me) flyTo(me); else $('said').textContent = '앱의 개발자 후원 화면에서 들어오면 내 고양이를 만날 수 있습니다.' }
const won = n => n.toLocaleString() + '원', times = n => (n < 10 ? Math.round(n * 10) / 10 : Math.round(n)).toLocaleString()
function told() {
  const n = Math.max(count, real().length); $('count').textContent = n ? `${n.toLocaleString()}마리가 살고 있습니다` : '첫 고양이를 기다리고 있습니다'
  $('said').textContent = !picked || picked === me ? '' : (picked.name || '별명 없는 고양이') + (picked.house ? '. 행성을 지키는 고양이입니다' : '')
  $('report').hidden = !picked || picked === me || picked.house || !(picked.name || picked.word); $('report').textContent = '신고'; $('report').disabled = false
  $('view').hidden = far; if (picked !== me) opened = false
  const open = !!me && opened, was = !$('mine').hidden, bar = $('bar').hidden
  document.body.classList.toggle('editing', open); $('mine').hidden = !open; if (open && !was) form(); if (open) grown()
  document.body.classList.toggle('owner', !!me); document.body.classList.toggle('unsaved', !!me && unsaved); $('bar').hidden = !me || open; $('unsaved').hidden = !unsaved
  if (open !== was || $('bar').hidden !== bar) resize()
  canvas.setAttribute('aria-label', `고양이 행성. 고양이 ${n}마리.`)
}

// ── 내 고양이 꾸미기 ── 처음에는 펼쳐 두고, 한 번 꾸민 뒤에는 '내 고양이 찾기'만 남긴다.
let opened = false, unsaved = false
$('home').onclick = () => flyTo(me)
$('open').onclick = () => { opened = true; flyTo(me); $('fold').focus() }
$('fold').onclick = () => { opened = false; told(); $('open').focus() }
$('more').onclick = () => { const on = document.body.classList.toggle('searching'); $('more').setAttribute('aria-expanded', on); $('more').textContent = on ? '닫기' : '다른 고양이 찾기'; resize(); if (on) $('name').focus() }
function grown() { $('grown').textContent = `지금까지 ${won(me.total)}, 처음 키의 ${times(me.tall)}배입니다.`; $('wordrow').hidden = !me.monthly || me.muted; $('nickrow').hidden = me.muted; $('monthly').textContent = me.monthly ? '월 후원 중이라 매달 저절로 자랍니다.' : '월 후원 고양이는 매달 자라고, 한마디를 남길 수 있습니다.'; $('inkrow').hidden = !me.mark }
function form() {
  const dots = (key, list) => list.map(([n, c], i) => `<label title="${n}"><input type="radio" name="${key}" value="${i}" aria-label="${n}"${me[key] === i ? ' checked' : ''}><i style="background:${c}"></i></label>`).join('')
  $('coats').innerHTML = dots('coat', COATS); $('inks').innerHTML = dots('ink', INKS)
  $('marks').innerHTML = MARKS.map((n, i) => `<label class="chip"><input type="radio" name="mark" value="${i}"${me.mark === i ? ' checked' : ''}><span>${n}</span></label>`).join('')
  $('leave').dataset.sure = ''; $('leave').textContent = '내 고양이 지우기'; $('saved').textContent = WAIT; $('nick').value = me.name; $('word').value = me.word
}
// 앱이 준 열쇠. 30분이 지나면 앱에서 다시 들어와야 한다. 주소에 남지 않게 바로 지우고, 새로 고침을 위해 이 탭에만 둔다.
const fromApp = new URLSearchParams(location.hash.slice(1)).get('key'); if (fromApp) { sessionStorage.setItem('key', fromApp); history.replaceState(null, '', location.pathname) }
let key = sessionStorage.getItem('key')
async function ask(path, method = 'GET', body) {
  const r = await fetch('/api/planet/' + path, { method, headers: { ...(key && { authorization: 'Bearer ' + key }), ...(body && { 'content-type': 'application/json' }) }, body: body && JSON.stringify(body) })
  if (r.status === 401) { key = null; sessionStorage.removeItem('key') }
  if (!r.ok) throw Object.assign(new Error('planet'), { status: r.status, said: (await r.json().catch(() => ({}))).message })
  return r.json()
}
const cute = c => ({ ...c, name: c.nick, tall: c.total ? tall(c.total) : c.tall })
const WAIT = $('saved').textContent, SORRY = { 401: '시간이 지났습니다. 앱에서 다시 들어와 주세요.' }
const sorry = e => e.said ?? SORRY[e.status] ?? '연결하지 못했습니다. 잠시 뒤 다시 해 주세요.'
$('mine').onsubmit = async e => {
  e.preventDefault(); if ($('done').disabled) return; $('done').disabled = true; $('saved').textContent = ''
  try { const { name: nick, word, coat, mark, ink } = me; Object.assign(me, cute(await ask('me', 'PUT', { nick, word, coat, mark, ink }))); $('saved').textContent = WAIT; unsaved = false; flyOut(); if (me.waiting) $('said').textContent = '저장했습니다. 새 별명과 한마디는 확인한 뒤 모두에게 보입니다.' }
  catch (e) { $('saved').textContent = sorry(e) }
  $('done').disabled = false
}
// 지우기는 두 번 눌러야 한다
$('leave').onclick = async () => {
  if (!$('leave').dataset.sure) { $('leave').dataset.sure = 1; $('leave').textContent = '정말 지울까요? 별명과 모습이 모두 사라집니다'; return }
  try { await ask('me', 'DELETE'); cats = cats.filter(c => c !== me); me = null; key = null; sessionStorage.removeItem('key'); count--; if (!cats.length) fill([]); arrange(false); flyOut(); $('said').textContent = '내 고양이를 지웠습니다.' } catch (e) { $('saved').textContent = sorry(e) }
}
$('report').onclick = async () => { const { id } = picked; $('report').disabled = true; try { await ask('report', 'POST', { id }); $('report').textContent = '신고했습니다' } catch (e) { $('report').disabled = false; $('said').textContent = sorry(e) } }
$('mine').oninput = e => {
  const t = e.target; unsaved = true; if (t.type === 'radio') { me[t.name] = +t.value; if (t.name === 'coat' && me.coat === 5 && [0, 1, 4].includes(me.face)) me.face = 2; grown(); resize() }
  else if (!e.isComposing || t.value) { if (t.id === 'nick') me.name = t.value.trim().slice(0, NAME_MAX); if (t.id === 'word') me.word = t.value.trim().slice(0, WORD_MAX) }
}

addEventListener('resize', resize)
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload() })
async function begin() {
  const [list, mine] = await Promise.all([ask('cats').catch(() => null), key ? ask('me').catch(e => { $('said').dataset.wait = sorry(e); return null }) : null, loadArt()])
  if (!list) throw new Error('목록 없음')
  count = list.count + (mine && !list.cats.some(c => c.id === mine.id) ? 1 : 0)
  resize(); fill(list.cats.filter(c => c.id !== mine?.id).map(cute), mine && cute(mine)); resize()
  goal.rot = near(-(me ?? cats.reduce((m, c) => c.want > m.want ? c : m)).a); Object.assign(goal, overview(goal.rot)); Object.assign(cam, goal); if (!still) cam.s *= 0.5     // 멀리서 다가오며 시작한다
  if (me) { opened = !me.muted && !me.name && !me.word; flyTo(me) }
  if ($('said').dataset.wait) $('said').textContent = $('said').dataset.wait
  requestAnimationFrame(t => { last = t; tick(t) })
}
begin().catch(e => { $('said').textContent = '고양이를 불러오지 못했습니다. 새로 고쳐 주세요.'; throw e })
