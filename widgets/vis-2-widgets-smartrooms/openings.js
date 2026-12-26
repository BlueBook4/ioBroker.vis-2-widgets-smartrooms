import {clamp, edges, parseShape, toPixels} from './geometry.js';
import {numberOf} from './model.js';

export const openings = ['window','window2','door'];
export const openingNames = {window:'Fenster 1', window2:'Fenster 2', door:'Tür'};

export function roomSize(props) {
    const item = props?.selectedWidget;
    const widget = typeof item === 'object' ? item :
        props?.context?.views?.[props?.selectedView]?.widgets?.[item];
    const px = v => typeof v === 'string' && v.endsWith('px') ? parseFloat(v) : numberOf(v);
    const width = px(widget?.style?.width), height = px(widget?.style?.height);
    return width > 0 && height > 0 ? {width, height} : {width:180, height:145};
}

// A value of 0 retains the pixel sizes used in version 0.1.0.
export function extent(edge, key, data) {
    const percent = clamp(numberOf(data[key + 'Width']) ?? 0, 0, 96);
    const span = percent ? percent * edge.length / 100 : Math.min(edge.length * 0.78, key === 'door' ? 33 : 44);
    const half = span / (2 * edge.length);
    const center = clamp((numberOf(data[key + 'Pos']) ?? 50) / 100, half, 1 - half);
    return {span, half, center, start:center - half, end:center + half};
}

// Work in the room's own pixels, never in the square x/y percentages.
// A corner is resolved in favour of the current wall to prevent flicker.
export function snapToWall(sides, point, preferred = 0) {
    let best;
    sides.forEach((side, i) => {
        const a = side.a, b = side.b;
        const t = clamp(((point[0]-a[0])*(b[0]-a[0]) + (point[1]-a[1])*(b[1]-a[1])) /
            (side.length * side.length), 0, 1);
        const [x,y] = side.at(t);
        const distance = Math.hypot(point[0]-x, point[1]-y);
        if (!best || distance < best.distance - 1e-6 ||
            (i + 1 === preferred && Math.abs(distance - best.distance) < 1e-6)) {
            best = {edge:i + 1, pos:Math.round(t * 100), distance};
        }
    });
    return best;
}

export function editValues(data) {
    const result = {shape:parseShape(data.shape), doorFlip:!!data.doorFlip};
    for (const key of openings) {
        const i = numberOf(data[key + 'Edge']);
        result[key + 'Edge'] = Number.isInteger(i) && i > 0 && i <= result.shape.length ? i : 0;
        result[key + 'Pos'] = clamp(numberOf(data[key + 'Pos']) ?? 50, 0, 100);
        result[key + 'Width'] = clamp(numberOf(data[key + 'Width']) ?? 0, 0, 96);
    }
    return result;
}

// Only return changed geometry attributes. In particular no OIDs, device
// permissions or other attributes can be replaced by a form edit.
export function editPatch(before, after) {
    const initial = editValues(before);
    const patch = {};
    for (const key of Object.keys(initial)) {
        if (key === 'shape') {
            if (JSON.stringify(initial.shape) !== JSON.stringify(after.shape)) patch.shape = JSON.stringify(after.shape);
        } else if (initial[key] !== after[key]) patch[key] = after[key];
    }
    return patch;
}

export function place(draft, key, point, size) {
    const sides = edges(toPixels(draft.shape, size));
    const {edge, pos} = snapToWall(sides, point, draft[key + 'Edge']);
    const {half} = extent(sides[edge-1], key, draft);
    const limit = Math.ceil(half * 100 - 1e-8);
    return {...draft, [key+'Edge']:edge, [key+'Pos']:clamp(pos,limit,100-limit)};
}

// Numbered wall references must follow the actual physical location if
// inserting/removing a vertex changes the order of the remaining sides.
export function reshape(draft, shape, size) {
    const next = {...draft, shape};
    const old = edges(toPixels(draft.shape, size));
    const sides = edges(toPixels(shape, size));
    for (const key of openings) {
        const edge = old[draft[key+'Edge'] - 1];
        if (!edge) continue;
        const {center} = extent(edge, key, draft);
        const hit = snapToWall(sides, edge.at(center), draft[key+'Edge']);
        next[key+'Edge'] = hit.edge;
        next[key+'Pos'] = hit.pos;
    }
    return next;
}

export function conflicts(draft, size) {
    const sides = edges(toPixels(draft.shape, size));
    const occupied = [];
    for (const key of openings) {
        const i = draft[key+'Edge'];
        const side = sides[i-1];
        if (!side) continue;
        const {start, end} = extent(side, key, draft);
        const other = occupied.find(o => o.i === i && start < o.end - 0.0001 && end > o.start + 0.0001);
        if (other) return openingNames[other.key] + ' und ' + openingNames[key] + ' überlappen sich.';
        occupied.push({i, key, start, end});
    }
    return '';
}
