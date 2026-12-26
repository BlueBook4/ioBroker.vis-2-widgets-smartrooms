// Vertices are percentages of each widget. All comparisons between rooms
// happen in a single coordinate system (viewport pixels of the rendered view).
export const RECT = [[0, 0], [100, 0], [100, 100], [0, 100]];
export const CORNER = [[0, 0], [100, 0], [100, 52], [55, 52], [55, 100], [0, 100]];
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const sub = ([x, y], [a, b]) => [x - a, y - b];
const cross = ([x, y], [a, b]) => x * b - y * a;
const dot = ([x, y], [a, b]) => x * a + y * b;
const area = p => p.reduce((sum, a, i) => sum + cross(a, p[(i + 1) % p.length]), 0) / 2;
const orient = (a, b, p) => cross(sub(b, a), sub(p, a));

function intersects(a, b, c, d) {
    for (const i of [0, 1]) {
        if (Math.max(a[i], b[i]) < Math.min(c[i], d[i]) ||
            Math.max(c[i], d[i]) < Math.min(a[i], b[i])) return false;
    }
    return orient(a, b, c) * orient(a, b, d) <= 0 && orient(c, d, a) * orient(c, d, b) <= 0;
}

export function validShape(p) {
    if (!Array.isArray(p) || p.length < 3 || p.length > 32 ||
        !p.every(v => Array.isArray(v) && v.length === 2 &&
            v.every(x => Number.isFinite(x) && x >= 0 && x <= 100))) return false;
    if (Math.abs(area(p)) < 25) return false;
    const n = p.length;
    for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], prev = p[(i + n - 1) % n];
        if (Math.hypot(...sub(b, a)) < 1) return false;
        if (!orient(prev, a, b) && dot(sub(prev, a), sub(b, a)) > 0) return false;
        for (let j = i + 2; j < n; j++) {
            if (!i && j === n - 1) continue;
            if (intersects(a, b, p[j], p[(j + 1) % n])) return false;
        }
    }
    return true;
}

export function parseShape(raw) {
    if (!raw) return RECT;
    try {
        const points = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (validShape(points)) return points;
    } catch { /* An incomplete editor value must not break the rest of the view. */ }
    return RECT;
}

export function toPixels(points, {left = 0, top = 0, width, height}) {
    return points.map(([x, y]) => [left + width * x / 100, top + height * y / 100]);
}

export function edges(points) {
    const sign = Math.sign(area(points));
    return points.map((a, i) => {
        const b = points[(i + 1) % points.length];
        const d = sub(b, a);
        const length = Math.hypot(...d) || 1;
        const u = d.map(x => x / length);
        const normal = [-u[1] * sign, u[0] * sign];
        return { a, b, u, normal, length, at: (t, inset = 0) => a.map((v, k) =>
            v + t * d[k] + inset * normal[k]) };
    });
}

// Split at each overlapping neighbour, including T junctions. Only matching
// opposite interior normals make a partition. Return fractions, so CSS scaling
// cannot change the coordinates of the resulting SVG paths.
export function wallParts(edge, neighbours, tolerance = 0.8) {
    const intervals = [];
    for (const other of neighbours) {
        if (dot(edge.normal, other.normal) > -0.99999) continue;
        const ends = [sub(other.a, edge.a), sub(other.b, edge.a)];
        if (ends.some(v => Math.abs(cross(edge.u, v)) > tolerance)) continue;
        const t = ends.map(v => clamp(dot(edge.u, v) / edge.length, 0, 1));
        if (Math.abs(t[0] - t[1]) * edge.length > 0.1) intervals.push([Math.min(...t), Math.max(...t)]);
    }
    const result = [];
    let cursor = 0;
    for (const [lo, hi] of intervals.sort((a, b) => a[0] - b[0])) {
        if (lo > cursor) result.push([cursor, lo, false]);
        if (hi > cursor) result.push([Math.max(lo, cursor), hi, true]);
        cursor = Math.max(cursor, hi);
    }
    if (cursor < 1) result.push([cursor, 1, false]);
    return result;
}

// Find a wide strip INSIDE the polygon for the glass title, including L shapes.
export function titleBox(points, width, height, desiredHeight) {
    const poly = edges(toPixels(points, {width, height}));
    const h = Math.min(desiredHeight, height - 8);
    const strip = y => {
        const cuts = [];
        for (const {a, b, at} of poly) {
            if ((a[1] > y) !== (b[1] > y)) cuts.push(at((y - a[1]) / (b[1] - a[1]))[0]);
        }
        cuts.sort((a, b) => a - b);
        return cuts.flatMap((x, i) => i % 2 ? [] : [[x, cuts[i + 1]]]);
    };
    let best = {left: 4, top: 4, width: 0};
    for (let y = 5; y + h < height; y += Math.max(4, height / 30)) {
        let spans = strip(y);
        for (const yy of [y + h, ...poly.map(e => e.a[1]).filter(t => t > y && t < y + h)]) {
            const row = strip(yy);
            spans = spans.flatMap(([l, r]) => row.map(([a, b]) =>
                [Math.max(a, l), Math.min(b, r)]).filter(([a, b]) => b > a));
        }
        for (const [l, r] of spans) {
            if (r - l - 12 > best.width) best = {left: l + 6, top: y, width: r - l - 12};
        }
        if (best.width >= Math.min(width - 13, 135)) break;
    }
    return best;
}
