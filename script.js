// The accuracy is seen to be high for precision points that seem to be on a circle, since the choice of phi2, phi3 and phi4 is fixed, any variety of points is not sure to be traced, i.e some points may seem to miss:(
// - this problem can be overcome by optimally choosing phi angles as well as we did with the gamma's
// This file contains the backend to index.html 
// This file has comments for explaination, please refer them
//  Canvas setup
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const wrap = document.getElementById('canvas-wrap');

// View transform: screen = world * scale + [ox, oy]
let scale = 1, ox = 0, oy = 0;

function w2s(wx, wy) { return [wx * scale + ox, wy * scale + oy]; }
function s2w(sx, sy) { return [(sx - ox) / scale, (sy - oy) / scale]; }

function resizeCanvas() {
    const r = wrap.getBoundingClientRect();
    canvas.width = r.width * devicePixelRatio;
    canvas.height = r.height * devicePixelRatio;
    if (!animating) drawScene();
}
window.addEventListener('resize', resizeCanvas);

function resetView() {
    const r = wrap.getBoundingClientRect();
    scale = devicePixelRatio;
    ox = r.width / 2 * devicePixelRatio;
    oy = r.height / 2 * devicePixelRatio;
    updateZoomLabel();
    if (!animating) drawScene();
}

function zoomBy(factor, cx, cy) {
    const r = wrap.getBoundingClientRect();
    const sx = (cx !== undefined ? cx : r.width / 2) * devicePixelRatio;
    const sy = (cy !== undefined ? cy : r.height / 2) * devicePixelRatio;
    ox = sx + (ox - sx) * factor;
    oy = sy + (oy - sy) * factor;
    scale = Math.max(0.05, Math.min(50, scale * factor));
    updateZoomLabel();
}

function updateZoomLabel() {
    document.getElementById('zoom-label').textContent =
        Math.round(scale / devicePixelRatio * 100) + '%';
}

// Pan
let panning = false, panLast = null, spaceDown = false;

window.addEventListener('keydown', e => { if (e.code === 'Space') { spaceDown = true; e.preventDefault(); } });
window.addEventListener('keyup', e => { if (e.code === 'Space') spaceDown = false; });

canvas.addEventListener('mousedown', e => {
    if (e.button === 1 || spaceDown) {
        panning = true; panLast = [e.clientX, e.clientY];
        canvas.classList.add('panning'); e.preventDefault();
    }
});
window.addEventListener('mousemove', e => {
    const r = wrap.getBoundingClientRect();
    const sx = (e.clientX - r.left) * devicePixelRatio;
    const sy = (e.clientY - r.top) * devicePixelRatio;
    const [wx, wy] = s2w(sx, sy);
    document.getElementById('coords').textContent =
        'x: ' + wx.toFixed(1) + '   y: ' + (-wy).toFixed(1);

    if (panning && panLast) {
        ox += (e.clientX - panLast[0]) * devicePixelRatio;
        oy += (e.clientY - panLast[1]) * devicePixelRatio;
        panLast = [e.clientX, e.clientY];
        if (!animating) drawScene();
    }
});
window.addEventListener('mouseup', () => {
    panning = false; panLast = null;
    canvas.classList.remove('panning');
});

canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const r = wrap.getBoundingClientRect();
    zoomBy(e.deltaY < 0 ? 1.1 : 0.9, e.clientX - r.left, e.clientY - r.top);
    if (!animating) drawScene();
}, { passive: false });

//Graph paper grid 
function drawGrid() {
    const W = canvas.width, H = canvas.height;

    
    const targetPx = 50 * devicePixelRatio;
    const rawWorld = targetPx / scale;
    const mag = Math.pow(10, Math.floor(Math.log10(rawWorld)));
    let worldStep = mag;
    for (const s of [1, 2, 5, 10]) {
        if (mag * s >= rawWorld) { worldStep = mag * s; break; }
    }

    const [x0w] = s2w(0, 0);
    const [x1w] = s2w(W, 0);
    const [, y0w] = s2w(0, 0);
    const [, y1w] = s2w(0, H);

    const xStart = Math.floor(x0w / worldStep) * worldStep;
    const yStart = Math.floor(y0w / worldStep) * worldStep;

    // Minor grid lines
    ctx.beginPath();
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = 0.5;
    for (let wx = xStart; wx <= x1w + worldStep; wx += worldStep) {
        const [sx] = w2s(wx, 0);
        ctx.moveTo(sx, 0); ctx.lineTo(sx, H);
    }
    for (let wy = yStart; wy <= y1w + worldStep; wy += worldStep) {
        const [, sy] = w2s(0, wy);
        ctx.moveTo(0, sy); ctx.lineTo(W, sy);
    }
    ctx.stroke();

    // Major grid every 5 minor lines
    const majorStep = worldStep * 5;
    const xStartM = Math.floor(x0w / majorStep) * majorStep;
    const yStartM = Math.floor(y0w / majorStep) * majorStep;

    ctx.beginPath();
    ctx.strokeStyle = '#d0d0d0';
    ctx.lineWidth = 1;
    for (let wx = xStartM; wx <= x1w + majorStep; wx += majorStep) {
        const [sx] = w2s(wx, 0);
        ctx.moveTo(sx, 0); ctx.lineTo(sx, H);
    }
    for (let wy = yStartM; wy <= y1w + majorStep; wy += majorStep) {
        const [, sy] = w2s(0, wy);
        ctx.moveTo(0, sy); ctx.lineTo(W, sy);
    }
    ctx.stroke();

    // Axes
    const [axX] = w2s(0, 0);
    const [, axY] = w2s(0, 0);

    ctx.strokeStyle = '#aaa';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(axX, 0); ctx.lineTo(axX, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, axY); ctx.lineTo(W, axY); ctx.stroke();

    // Tick labels on major lines
    ctx.fillStyle = '#bbb';
    ctx.font = `${10 * devicePixelRatio}px Arial`;
    ctx.textBaseline = 'top';
    for (let wx = xStartM; wx <= x1w + majorStep; wx += majorStep) {
        if (Math.abs(wx) < worldStep * 0.1) continue;
        const [sx] = w2s(wx, 0);
        ctx.fillText(wx % 1 === 0 ? wx.toFixed(0) : wx.toFixed(1),
            sx + 2 * devicePixelRatio, axY + 2 * devicePixelRatio);
    }
    ctx.textBaseline = 'alphabetic';
    for (let wy = yStartM; wy <= y1w + majorStep; wy += majorStep) {
        if (Math.abs(wy) < worldStep * 0.1) continue;
        const [, sy] = w2s(0, wy);
        ctx.fillText((-wy) % 1 === 0 ? (-wy).toFixed(0) : (-wy).toFixed(1),
            axX + 3 * devicePixelRatio, sy - 2 * devicePixelRatio);
    }
}

//Mechanism state 
let points = [], theta2 = 0, animating = false, prevB = null;
let deltas, O2, O4;
let r0, r1, r2, r3, r4, r5, z1, z2, z3, z4, z5, branchSign;
let tracePoints = [];
let paused = false;
let branchFlipped = false;
let animSpeed = 5;

// Default phi values (inspired from matlab reference); now mutable so optimizer can vary them
let phi2 = 12 * Math.PI / 180;
let phi3 = 34 * Math.PI / 180;
let phi4 = 84 * Math.PI / 180;
const BASE_STEP = 0.015;
let STEP = BASE_STEP;

// Click to place precision points 
canvas.addEventListener('click', e => {
    if (panning || spaceDown) return;
    if (points.length >= 4) { alert('4 points already placed. Reset to start over.'); return; }
    const r = wrap.getBoundingClientRect();
    const sx = (e.clientX - r.left) * devicePixelRatio;
    const sy = (e.clientY - r.top) * devicePixelRatio;
    const [wx, wy] = s2w(sx, sy);
    points.push({ x: wx, y: wy });
    document.getElementById('pt-count').textContent = points.length + ' / 4 pts';
    drawScene();
});

// Complex helpers 
function ptocomplex(p) { return { re: p.x, im: p.y }; }
function cadd(a, b) { return { re: a.re + b.re, im: a.im + b.im }; }
function csub(a, b) { return { re: a.re - b.re, im: a.im - b.im }; }
function cmul(a, b) { return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re }; }
function cdiv(a, b) { const d = b.re * b.re + b.im * b.im; return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d }; }
function expi(t) { return { re: Math.cos(t), im: Math.sin(t) }; }
function expiMinusOne(t) { return { re: Math.cos(t) - 1, im: Math.sin(t) }; }
function cabs(z) { return Math.hypot(z.re, z.im); }
function carg(z) { return Math.atan2(z.im, z.re); }
function cconj(z) { return { re: z.re, im: -z.im }; }
function ctopt(z) { return { x: z.re, y: z.im }; }

function computeDeltas() {
    const d = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
    for (let j = 1; j < 4; j++)
        d.push({ x: points[j].x - points[0].x, y: points[j].y - points[0].y });
    return d;
}

// Branch invariant: which side of line A→O4 is B on
function orientation(A, B) {
    return ((O4.x - A.x) * (B.y - A.y) - (O4.y - A.y) * (B.x - A.x)) > 0 ? 1 : -1;
}

//  Dyad solver — ph2/ph3/ph4 default to global phi2/phi3/phi4 when omitted
function solveforDyad(gamma, ph2, ph3, ph4) {
    if (ph2 === undefined) ph2 = phi2;
    if (ph3 === undefined) ph3 = phi3;
    if (ph4 === undefined) ph4 = phi4;
    const del2 = csub(cmul(ptocomplex(deltas[3]), expiMinusOne(ph4)),
        cmul(ptocomplex(deltas[4]), expiMinusOne(ph3)));
    const del3 = csub(cmul(ptocomplex(deltas[4]), expiMinusOne(ph2)),
        cmul(ptocomplex(deltas[2]), expiMinusOne(ph4)));
    const del4 = csub(cmul(ptocomplex(deltas[2]), expiMinusOne(ph3)),
        cmul(ptocomplex(deltas[3]), expiMinusOne(ph2)));
    const del1 = csub(cmul(expiMinusOne(gamma), del2), cadd(del3, del4));

    const tmp = cmul(cconj(del1), del3);
    const A = tmp.re, B = tmp.im;
    const C = cabs(del1) ** 2 + cabs(del3) ** 2 - cabs(del4) ** 2;
    const dm = Math.sqrt(Math.max(4 * A * A + 4 * B * B - C * C, 0));

    const gamma3 = 2 * Math.atan2(2 * B - dm, C - 2 * A);
    const numer = cadd(del1, cmul(expi(gamma3), del3));
    const gamma4 = carg(cdiv(numer, csub({ re: 0, im: 0 }, del4)));

    const a2 = expiMinusOne(gamma), a3 = expiMinusOne(gamma3);
    const b2 = expiMinusOne(phi2), b3 = expiMinusOne(phi3);
    const denom = csub(cmul(a2, b3), cmul(a3, b2));
    if (cabs(denom) < 1e-6) return null;

    const z1 = cdiv(csub(cmul(ptocomplex(deltas[2]), b3), cmul(ptocomplex(deltas[3]), b2)), denom);
    const z2 = cdiv(csub(cmul(ptocomplex(deltas[3]), a2), cmul(ptocomplex(deltas[2]), a3)), denom);
    const z0 = csub(ptocomplex(points[0]), cadd(z1, z2));
    return { z1, z2, z0 };
}

//  Solve button 
function solve() {
    if (points.length < 4) { alert('Place 4 points first.'); return; }

    const gamma21 = document.getElementById('g1').value * Math.PI / 180;
    const gamma22 = document.getElementById('g2').value * Math.PI / 180;

    deltas = computeDeltas();

    const d1 = solveforDyad(gamma21);
    if (!d1) { alert('Dyad 1: no solution. Try different γ₁.'); return; }
    z1 = d1.z1; z2 = d1.z2;
    O2 = { x: d1.z0.re, y: d1.z0.im };

    const d2 = solveforDyad(gamma22);
    if (!d2) { alert('Dyad 2: no solution. Try different γ₂.'); return; }
    z3 = d2.z1; z4 = d2.z2;
    O4 = { x: d2.z0.re, y: d2.z0.im };

    const A0 = cadd(ptocomplex(O2), z1);
    const B0 = cadd(ptocomplex(O4), z3);
    z5 = csub(B0, A0);

    r0 = cabs(csub(ptocomplex(O4), ptocomplex(O2)));
    r1 = cabs(z1); r2 = cabs(z2);
    r3 = cabs(z3); r4 = cabs(z4); r5 = cabs(z5);

    branchSign = orientation(ctopt(A0), ctopt(B0));

    // Panel stats
    document.getElementById('s-r0').textContent = r0.toFixed(1);
    document.getElementById('s-r1').textContent = r1.toFixed(1);
    document.getElementById('s-r3').textContent = r3.toFixed(1);
    document.getElementById('s-r5').textContent = r5.toFixed(1);

    const ls = [r0, r1, r3, r5].sort((a, b) => a - b);
    const grashof = ls[0] + ls[3] <= ls[1] + ls[2];
    const ratio = ls[3] / ls[0];

    const gEl = document.getElementById('s-grashof');
    gEl.textContent = grashof ? 'YES' : 'NO';
    gEl.className = 'v ' + (grashof ? 'good' : 'warn');

    const rEl = document.getElementById('s-ratio');
    rEl.textContent = ratio.toFixed(2);
    rEl.className = 'v ' + (ratio < 5 ? 'good' : ratio < 8 ? 'warn' : 'bad');

    tracePoints = [];
    animating = true;
    paused = false;
    document.getElementById('pause-btn').textContent = '⏸ Pause';
    theta2 = 0;
    prevB = null;
    branchFlipped = false;
    updateErrorPanel();
    requestAnimationFrame(animate);
}

//  getB: branch-safe follower position 
function getB(A) {
    const dx = O4.x - A.x, dy = O4.y - A.y;
    const d = Math.hypot(dx, dy);
    if (d > r5 + r3 || d < Math.abs(r5 - r3) || d < 1e-9) return null;

    const a = (r5 * r5 - r3 * r3 + d * d) / (2 * d);
    const Px = A.x + a * dx / d, Py = A.y + a * dy / d;
    const h = Math.sqrt(Math.max(0, r5 * r5 - a * a));
    if (h < 0.5) return prevB;   // toggle position — hold

    const rx = -dy * (h / d), ry = dx * (h / d);
    const B1 = { x: Px + rx, y: Py + ry };
    const B2 = { x: Px - rx, y: Py - ry };

    const effectiveSign = branchFlipped ? -branchSign : branchSign;
    if (orientation(A, B1) === effectiveSign) return B1;
    if (orientation(A, B2) === effectiveSign) return B2;
    return prevB;
}

//Draw helpers
function drawScene() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawGrid();
    drawPrecisionPoints();
}

function drawPrecisionPoints() {
    ctx.font = `${11 * devicePixelRatio}px Arial`;
    points.forEach((p, i) => {
        const [sx, sy] = w2s(p.x, p.y);
        const r = 5 * devicePixelRatio;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, 2 * Math.PI);
        ctx.fillStyle = '#e33';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#e33';
        ctx.fillText('P' + (i + 1), sx + 7 * devicePixelRatio, sy - 5 * devicePixelRatio);
    });
}

function drawLink(p1, p2, color, lw) {
    const [sx1, sy1] = w2s(p1.x, p1.y);
    const [sx2, sy2] = w2s(p2.x, p2.y);
    ctx.beginPath();
    ctx.moveTo(sx1, sy1);
    ctx.lineTo(sx2, sy2);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw * devicePixelRatio;
    ctx.lineCap = 'round';
    ctx.stroke();
}

function drawGroundLink(p1, p2) {
    const [sx1, sy1] = w2s(p1.x, p1.y);
    const [sx2, sy2] = w2s(p2.x, p2.y);
    ctx.save();
    ctx.setLineDash([5 * devicePixelRatio, 4 * devicePixelRatio]);
    ctx.beginPath();
    ctx.moveTo(sx1, sy1);
    ctx.lineTo(sx2, sy2);
    ctx.strokeStyle = '#bbb';
    ctx.lineWidth = 1 * devicePixelRatio;
    ctx.stroke();
    ctx.restore();
}

function drawJoint(p, color, r, label) {
    const [sx, sy] = w2s(p.x, p.y);
    const pr = r * devicePixelRatio;
    ctx.beginPath();
    ctx.arc(sx, sy, pr, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5 * devicePixelRatio;
    ctx.stroke();
    if (label) {
        ctx.font = `${11 * devicePixelRatio}px Arial`;
        ctx.fillStyle = '#333';
        ctx.fillText(label, sx + (pr + 3) * devicePixelRatio, sy - (pr + 1) * devicePixelRatio);
    }
}

function drawGroundPivot(p, label) {
    const [sx, sy] = w2s(p.x, p.y);
    const s = 6 * devicePixelRatio;

    // Ground hatch
    ctx.strokeStyle = '#999';
    ctx.lineWidth = 1 * devicePixelRatio;
    ctx.beginPath();
    ctx.moveTo(sx - 9 * devicePixelRatio, sy + s);
    ctx.lineTo(sx + 9 * devicePixelRatio, sy + s);
    ctx.stroke();
    for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(sx + i * 4 * devicePixelRatio, sy + s);
        ctx.lineTo(sx + i * 4 * devicePixelRatio - 4 * devicePixelRatio, sy + s + 5 * devicePixelRatio);
        ctx.stroke();
    }

    // Triangle pivot symbol
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - s, sy + s);
    ctx.lineTo(sx + s, sy + s);
    ctx.closePath();
    ctx.fillStyle = '#555';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1 * devicePixelRatio;
    ctx.stroke();

    if (label) {
        ctx.font = `${11 * devicePixelRatio}px Arial`;
        ctx.fillStyle = '#333';
        ctx.fillText(label, sx + (s + 3) * devicePixelRatio, sy - 2 * devicePixelRatio);
    }
}

// Animation loop
function animate() {
    if (!animating) return;
    if (paused) { requestAnimationFrame(animate); return; }

    drawScene();

    const th = theta2 + carg(z1);
    const A = { x: O2.x + r1 * Math.cos(th), y: O2.y + r1 * Math.sin(th) };
    const B = getB(A);

    if (!B) {
        theta2 += STEP;
        requestAnimationFrame(animate);
        return;
    }

    const zAB = csub(ptocomplex(B), ptocomplex(A));
    const rot = cdiv(zAB, z5);
    const z2p = cmul(z2, rot);
    const T = { x: A.x + z2p.re, y: A.y + z2p.im };

    prevB = B;

    
    tracePoints.push({ x: T.x, y: T.y });
    if (tracePoints.length > 1000) tracePoints.shift();
    if (tracePoints.length > 2) {
        ctx.save();
        ctx.beginPath();
        const [tsx, tsy] = w2s(tracePoints[0].x, tracePoints[0].y);
        ctx.moveTo(tsx, tsy);
        for (let i = 1; i < tracePoints.length; i++) {
            const [tx, ty] = w2s(tracePoints[i].x, tracePoints[i].y);
            ctx.lineTo(tx, ty);
        }
        ctx.strokeStyle = 'rgba(150,80,200,0.4)';
        ctx.lineWidth = 1.5 * devicePixelRatio;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
    }

   
    drawGroundLink(O2, O4);
    drawLink(O2, A, '#2563eb', 2.5);     
    drawLink(A, B, '#16a34a', 2.5);     
    drawLink(B, O4, '#ea580c', 2.5);     
    drawLink(A, T, '#16a34a', 1.5);     
    drawLink(B, T, '#16a34a', 1.5);

    
    drawGroundPivot(O2, 'O₂');
    drawGroundPivot(O4, 'O₄');

   
    drawJoint(A, '#2563eb', 4, 'A');
    drawJoint(B, '#ea580c', 4, 'B');
    drawJoint(T, '#7c3aed', 5, 'T');

    
    drawPrecisionPoints();

    document.getElementById('s-theta').textContent =
        ((theta2 * 180 / Math.PI) % 360).toFixed(1) + '°';

    theta2 += STEP;
    requestAnimationFrame(animate);
}

// Pause / resume 
function togglePause() {
    if (!animating) return;
    paused = !paused;
    document.getElementById('pause-btn').textContent = paused ? '▶ Resume' : '⏸ Pause';
}

//  Branch flip
function toggleBranch() {
    if (!animating) return;
    branchFlipped = !branchFlipped;
    tracePoints = [];
    prevB = null;
}

//Speed control 
function updateSpeed(v) {
    animSpeed = parseInt(v);
    STEP = BASE_STEP * animSpeed / 5;
    document.getElementById('speed-val').textContent = animSpeed + '×';
}

//  Error panel toggle 
function toggleErrorPanel() {
    const panel = document.getElementById('error-panel');
    panel.classList.toggle('visible');
}

//Compute positional errors at precision points
function computeErrors() {
    if (!O2 || !O4 || points.length < 4) return null;
    const errors = [];
    const phis = [0, phi2, phi3, phi4];
    for (let i = 0; i < 4; i++) {
        const th = phis[i] + carg(z1);
        const A = { x: O2.x + r1 * Math.cos(th), y: O2.y + r1 * Math.sin(th) };

        const dx = O4.x - A.x, dy = O4.y - A.y;
        const d = Math.hypot(dx, dy);
        if (d > r5 + r3 || d < Math.abs(r5 - r3)) { errors.push(null); continue; }

        const a = (r5 * r5 - r3 * r3 + d * d) / (2 * d);
        const Px = A.x + a * dx / d, Py = A.y + a * dy / d;
        const h = Math.sqrt(Math.max(0, r5 * r5 - a * a));
        const rx = -dy * (h / d), ry = dx * (h / d);
        const B1 = { x: Px + rx, y: Py + ry };
        const B2 = { x: Px - rx, y: Py - ry };
        const effectiveSign = branchFlipped ? -branchSign : branchSign;
        const B = orientation(A, B1) === effectiveSign ? B1 : B2;

        const zAB = csub(ptocomplex(B), ptocomplex(A));
        const rot = cdiv(zAB, z5);
        const z2p = cmul(z2, rot);
        const T = { x: A.x + z2p.re, y: A.y + z2p.im };
        const err = Math.hypot(T.x - points[i].x, T.y - points[i].y);
        errors.push(err);
    }
    return errors;
}

function updateErrorPanel() {
    const errors = computeErrors();
    if (!errors) return;
    let sumSq = 0, n = 0;
    errors.forEach((e, i) => {
        const el = document.getElementById('ep' + (i + 1));
        if (e === null) { el.textContent = 'N/A'; }
        else { el.textContent = e.toFixed(2); sumSq += e * e; n++; }
    });
    document.getElementById('ep-rms').textContent = n > 0 ? Math.sqrt(sumSq / n).toFixed(3) : '—';
}

// ─── Numerical optimisation helpers ────────────────────────────────────────

/**
 * Evaluate the objective for a candidate [g1, g2, ph2, ph3, ph4] (all radians).
 * Returns a scalar score (lower = better). Leaves globals unchanged.
 */
function scoreCandidate(g1, g2, ph2, ph3, ph4) {
    // Enforce ordering constraint: 0 < ph2 < ph3 < ph4 < 2π
    // (if violated, return large penalty so optimizer avoids that region)
    const twoPi = 2 * Math.PI;
    if (ph2 <= 0 || ph3 <= ph2 || ph4 <= ph3 || ph4 >= twoPi) return 1e12;

    const d1 = solveforDyad(g1, ph2, ph3, ph4);
    if (!d1) return 1e12;
    const d2 = solveforDyad(g2, ph2, ph3, ph4);
    if (!d2) return 1e12;

    // Temporarily install candidate into globals
    const sv = { z1, z2, z3, z4, z5, r0, r1, r2, r3, r4, r5, O2, O4, branchSign };

    z1 = d1.z1; z2 = d1.z2;
    O2 = { x: d1.z0.re, y: d1.z0.im };
    z3 = d2.z1; z4 = d2.z2;
    O4 = { x: d2.z0.re, y: d2.z0.im };
    const A0 = cadd(ptocomplex(O2), z1);
    const B0 = cadd(ptocomplex(O4), z3);
    z5 = csub(B0, A0);
    r0 = cabs(csub(ptocomplex(O4), ptocomplex(O2)));
    r1 = cabs(z1); r2 = cabs(z2);
    r3 = cabs(z3); r4 = cabs(z4); r5 = cabs(z5);
    branchSign = orientation(ctopt(A0), ctopt(B0));

    const errors = computeErrors();
    let score = 0;
    if (errors) {
        errors.forEach(e => { score += (e !== null) ? e * e : 1e9; });
    } else {
        score = 1e12;
    }
    // Penalise extreme link-length ratios (promotes practical mechanisms)
    const ls = [r0, r1, r3, r5].sort((a, b) => a - b);
    if (ls[0] > 1e-6) score += ls[3] / ls[0] * 0.5;

    // Restore globals
    z1 = sv.z1; z2 = sv.z2; z3 = sv.z3; z4 = sv.z4; z5 = sv.z5;
    r0 = sv.r0; r1 = sv.r1; r2 = sv.r2; r3 = sv.r3; r4 = sv.r4; r5 = sv.r5;
    O2 = sv.O2; O4 = sv.O4; branchSign = sv.branchSign;

    return score;
}

/**
 * Nelder–Mead (downhill simplex) minimiser.
 * @param {Function} f      objective f(x) → scalar, x is Float64Array
 * @param {Float64Array} x0 initial guess
 * @param {Object} opts     { maxIter, tol, step }
 * @returns {{ x: Float64Array, fval: number }}
 */
function nelderMead(f, x0, opts = {}) {
    const n = x0.length;
    const maxIter = opts.maxIter || 2000;
    const tol = opts.tol || 1e-7;
    const initStep = opts.step || 0.15;  // ~8.6° initial simplex radius

    // Build initial simplex
    let simplex = [];
    let fvals = [];
    simplex.push(Float64Array.from(x0));
    fvals.push(f(x0));
    for (let i = 0; i < n; i++) {
        const xi = Float64Array.from(x0);
        xi[i] += initStep;
        simplex.push(xi);
        fvals.push(f(xi));
    }

    // Sort
    const sort = () => {
        const idx = [...Array(n + 1).keys()].sort((a, b) => fvals[a] - fvals[b]);
        simplex = idx.map(i => simplex[i]);
        fvals = idx.map(i => fvals[i]);
    };

    const centroid = (excl) => {
        const c = new Float64Array(n);
        for (let i = 0; i <= n; i++) { if (i === excl) continue; for (let j = 0; j < n; j++) c[j] += simplex[i][j]; }
        for (let j = 0; j < n; j++) c[j] /= n;
        return c;
    };

    const reflect  = (c, x, a) => { const r = new Float64Array(n); for (let j=0;j<n;j++) r[j]=c[j]+a*(c[j]-x[j]); return r; };

    for (let iter = 0; iter < maxIter; iter++) {
        sort();
        // Convergence check
        let spread = 0;
        for (let i = 1; i <= n; i++) spread = Math.max(spread, Math.abs(fvals[i] - fvals[0]));
        if (spread < tol) break;

        const c = centroid(n);  // centroid of all but worst
        const xr = reflect(c, simplex[n], 1.0);  const fr = f(xr);

        if (fr < fvals[0]) {
            // Expansion
            const xe = reflect(c, simplex[n], -2.0); const fe = f(xe);
            if (fe < fr) { simplex[n] = xe; fvals[n] = fe; }
            else          { simplex[n] = xr; fvals[n] = fr; }
        } else if (fr < fvals[n - 1]) {
            simplex[n] = xr; fvals[n] = fr;
        } else {
            // Contraction
            const xc = reflect(c, simplex[n], -0.5); const fc = f(xc);
            if (fc < fvals[n]) { simplex[n] = xc; fvals[n] = fc; }
            else {
                // Shrink
                for (let i = 1; i <= n; i++) {
                    for (let j = 0; j < n; j++) simplex[i][j] = simplex[0][j] + 0.5*(simplex[i][j]-simplex[0][j]);
                    fvals[i] = f(simplex[i]);
                }
            }
        }
    }
    sort();
    return { x: simplex[0], fval: fvals[0] };
}

/**
 * Gamma-only optimiser (original behaviour, but now feeds into Nelder-Mead).
 * Keeps phi2/phi3/phi4 fixed at their current global values.
 */
function optimizeGammas() {
    if (points.length < 4) { alert('Place 4 points first.'); return; }
    deltas = computeDeltas();
    setOptStatus('⏳ Grid search…');

    // Stage 1: coarse 5° grid search over γ₁, γ₂ only
    let bestScore = Infinity;
    let bestG1 = phi2, bestG2 = phi3;  // will be overwritten
    for (let g1 = 5; g1 <= 355; g1 += 5) {
        for (let g2 = 5; g2 <= 355; g2 += 5) {
            const s = scoreCandidate(g1*Math.PI/180, g2*Math.PI/180, phi2, phi3, phi4);
            if (s < bestScore) { bestScore = s; bestG1 = g1*Math.PI/180; bestG2 = g2*Math.PI/180; }
        }
    }

    // Stage 2: Nelder-Mead refinement of γ₁ and γ₂ only (2-DOF)
    setOptStatus('⏳ Refining γ…');
    const res2 = nelderMead(
        v => scoreCandidate(v[0], v[1], phi2, phi3, phi4),
        Float64Array.from([bestG1, bestG2]),
        { maxIter: 800, tol: 1e-9, step: 0.08 }
    );

    const g1deg = Math.round(((res2.x[0] * 180/Math.PI) % 360 + 360) % 360);
    const g2deg = Math.round(((res2.x[1] * 180/Math.PI) % 360 + 360) % 360);

    document.getElementById('g1').value = g1deg;
    document.getElementById('g1-val').textContent = g1deg + '°';
    document.getElementById('g2').value = g2deg;
    document.getElementById('g2-val').textContent = g2deg + '°';

    setOptStatus('✓ γ optimised');
    setTimeout(() => setOptStatus(''), 3000);
    solve();
}

/**
 * Full 5-DOF optimiser: jointly optimises γ₁, γ₂, φ₂, φ₃, φ₄.
 * Uses a coarser grid warm-start then Nelder-Mead over all 5 variables.
 * Updates globals phi2/phi3/phi4 so subsequent Solve uses them.
 */
function optimizeFull() {
    if (points.length < 4) { alert('Place 4 points first.'); return; }
    deltas = computeDeltas();
    setOptStatus('⏳ Full grid search…');

    // Stage 1: coarse 15° grid over γ₁, γ₂ × fixed candidate φ sets
    // We try a handful of φ seeds inspired by the original defaults
    const phiSeeds = [
        [12, 34, 84], [15, 40, 100], [10, 25, 70], [20, 50, 120],
        [8, 30, 90],  [25, 60, 140], [10, 45, 110], [18, 55, 130]
    ].map(s => s.map(d => d * Math.PI / 180));

    let bestScore = Infinity;
    let bestX = Float64Array.from([
        parseInt(document.getElementById('g1').value) * Math.PI / 180,
        parseInt(document.getElementById('g2').value) * Math.PI / 180,
        phi2, phi3, phi4
    ]);

    for (const [ph2, ph3, ph4s] of phiSeeds) {
        for (let g1 = 5; g1 <= 355; g1 += 15) {
            for (let g2 = 5; g2 <= 355; g2 += 15) {
                const s = scoreCandidate(g1*Math.PI/180, g2*Math.PI/180, ph2, ph3, ph4s);
                if (s < bestScore) {
                    bestScore = s;
                    bestX = Float64Array.from([g1*Math.PI/180, g2*Math.PI/180, ph2, ph3, ph4s]);
                }
            }
        }
    }

    // Stage 2: Nelder-Mead over all 5 DOFs
    setOptStatus('⏳ NM refining (5-DOF)…');
    const result = nelderMead(
        v => scoreCandidate(v[0], v[1], v[2], v[3], v[4]),
        bestX,
        { maxIter: 3000, tol: 1e-10, step: 0.1 }
    );

    const [rg1, rg2, rph2, rph3, rph4] = result.x;

    // Update phi globals
    phi2 = rph2; phi3 = rph3; phi4 = rph4;

    // Update UI sliders for gammas
    const g1deg = Math.round(((rg1 * 180/Math.PI) % 360 + 360) % 360);
    const g2deg = Math.round(((rg2 * 180/Math.PI) % 360 + 360) % 360);
    document.getElementById('g1').value = g1deg;
    document.getElementById('g1-val').textContent = g1deg + '°';
    document.getElementById('g2').value = g2deg;
    document.getElementById('g2-val').textContent = g2deg + '°';

    // Update phi display
    document.getElementById('s-phi2').textContent = (rph2*180/Math.PI).toFixed(1) + '°';
    document.getElementById('s-phi3').textContent = (rph3*180/Math.PI).toFixed(1) + '°';
    document.getElementById('s-phi4').textContent = (rph4*180/Math.PI).toFixed(1) + '°';

    setOptStatus('✓ Full optimise done  (RMS ≈ ' + Math.sqrt(result.fval/4).toFixed(3) + ')');
    setTimeout(() => setOptStatus(''), 5000);
    solve();
}

function setOptStatus(msg) {
    const el = document.getElementById('opt-status');
    if (el) el.textContent = msg;
}

function resetGammas() {
    document.getElementById('g1').value = 20;
    document.getElementById('g1-val').textContent = '20°';
    document.getElementById('g2').value = 345;
    document.getElementById('g2-val').textContent = '345°';
    // Reset phi angles to original defaults
    phi2 = 12 * Math.PI / 180;
    phi3 = 34 * Math.PI / 180;
    phi4 = 84 * Math.PI / 180;
    document.getElementById('s-phi2').textContent = '12.0°';
    document.getElementById('s-phi3').textContent = '34.0°';
    document.getElementById('s-phi4').textContent = '84.0°';
    setOptStatus('');
}

// Reset / undo
function resetpoints() {
    animating = false; paused = false; branchFlipped = false;
    points = []; tracePoints = []; prevB = null;
    document.getElementById('pause-btn').textContent = '⏸ Pause';
    document.getElementById('pt-count').textContent = '0 / 4 pts';
    ['s-r0', 's-r1', 's-r3', 's-r5', 's-grashof', 's-ratio', 's-theta'].forEach(id => {
        const el = document.getElementById(id);
        el.textContent = '—'; el.className = 'v';
    });
    ['ep1','ep2','ep3','ep4','ep-rms'].forEach(id => document.getElementById(id).textContent = '—');
    drawScene();
}

function undo() {
    if (animating) return;
    points.pop();
    document.getElementById('pt-count').textContent = points.length + ' / 4 pts';
    drawScene();
}


resizeCanvas();
resetView();