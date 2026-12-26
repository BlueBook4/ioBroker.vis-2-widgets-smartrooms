import {h, React} from './shared.js';
import {clamp, edges, toPixels, wallParts} from './geometry.js';
import {contact, numberOf, read} from './model.js';

// Track rooms in the same rendered VIS view. Recalculate only on geometry
// changes, including when a neighbouring room is resized, moved or removed.
const plans = new Map();
function measure(plan) {
    const rooms = [...plan];
    let dirty = false;
    for (const room of rooms) {
        const node = room.node;
        const {left, top, width, height} = node.getBoundingClientRect();
        const key = [left, top, width, height, node.clientWidth, node.clientHeight].join('/');
        if (key === room.key) continue;
        room.key = key;
        room.sides = width && height ? edges(toPixels(room.points, {left, top, width, height})) : [];
        dirty = true;
    }
    if (!dirty && !plan.removed) return;
    plan.removed = false;
    for (const room of rooms) {
        const neighbours = rooms.filter(r => r !== room && r.walls).flatMap(r => r.sides);
        const box = {
            width:room.node.clientWidth || 1, height:room.node.clientHeight || 1,
            parts:room.walls ? room.sides.map(edge => wallParts(edge, neighbours)) : [],
        };
        const key = JSON.stringify(box);
        if (key !== room.last) { room.last = key; room.setBox(box); }
    }
}

export function usePlan(widget, ref, points, walls) {
    const {view, context} = widget.props;
    const planId = JSON.stringify([context.instance, context.projectName, view]);
    const [box, setBox] = React.useState({width:180, height:145, parts:[]});
    React.useLayoutEffect(() => {
        if (!plans.has(planId)) plans.set(planId, new Set());
        const plan = plans.get(planId);
        const room = {node:ref.current, points, walls, setBox};
        plan.add(room);
        const refresh = () => measure(plan);
        const resize = typeof ResizeObserver !== 'undefined' && new ResizeObserver(refresh);
        if (resize) resize.observe(room.node);
        const parent = room.node.parentElement;
        const move = typeof MutationObserver !== 'undefined' && new MutationObserver(refresh);
        if (move && parent) move.observe(parent, {attributes:true, attributeFilter:['style','class']});
        window.addEventListener('resize', refresh);
        refresh();
        return () => {
            if (resize) resize.disconnect();
            if (move) move.disconnect();
            window.removeEventListener('resize', refresh);
            plan.delete(room);
            if (!plan.size) plans.delete(planId);
            else { plan.removed = true; measure(plan); }
        };
    }, [planId, ref, points, walls]);
    return box;
}

const line = (a,b,stroke,width,key) => h('line', {key, x1:a[0], y1:a[1], x2:b[0], y2:b[1],
    stroke, strokeWidth:width});
const path = (d, stroke, width, dash) => h('path', {d, stroke, fill:'none', strokeWidth:width, strokeDasharray:dash});

function opening(edge, name, data, values) {
    const isDoor = name === 'door';
    const key = name[0].toUpperCase() + name.slice(1);
    const status = contact(read(values, data['oid' + key]));
    const open = status === 'offen' || status === 'gekippt';
    const span = Math.min(edge.length * 0.78, isDoor ? 33 : 44);
    const half = span / (2 * edge.length);
    const at = clamp((numberOf(data[name + 'Pos']) ?? 50) / 100, half, 1 - half);
    const a = edge.at(at - half, 2.7), b = edge.at(at + half, 2.7);
    const color = open ? '#cc690c' : isDoor ? '#63635b' : '#3c8289';
    const leaf = edge.at(at - half, span + 2.7);
    const turn = edge.u[0] * edge.normal[1] > edge.u[1] * edge.normal[0] ? 1 : 0;
    return h('g', {key:name},
        line(a, b, isDoor ? '#e6e1d6' : '#d7f0f3', 6),
        isDoor && path('M' + b + ' A' + span + ',' + span + ' 0 0 ' + turn + ' ' + leaf, '#75756a', 1, '2 2'),
        isDoor && line(a, open ? leaf : b, color, 2.6),
        !isDoor && line(edge.at(at-half, 0.8), edge.at(at+half, 0.8), color, 1.6),
        !isDoor && (open ? path('M' + a + ' L' + edge.at(at, status === 'gekippt' ? 6 : 12) + ' L' + b, color, 1.9)
            : line(edge.at(at-half, 4.5), edge.at(at+half, 4.5), color, 1.4)),
        [at-half,at+half].map(t => line(edge.at(t), edge.at(t, 6), color, 2, t)));
}

export function Floor({box, points, data, values}) {
    const sides = edges(toPixels(points, box));
    return h('svg', {className:'sr-floor', viewBox:'0 0 ' + box.width + ' ' + box.height,
        preserveAspectRatio:'none', 'aria-hidden':true},
        data.walls !== false && sides.map((edge, i) => h('g', {key:i},
            (box.parts[i] || [[0, 1, false]]).map(([a,b,shared], j) => {
                const size = shared ? 2 : 5;
                return h('g', {key:j},
                    line(edge.at(a), edge.at(b), data.wallColor || '#56615d', size * 2),
                    line(edge.at(a,size), edge.at(b,size), '#26342f35', 1.7),
                    line(edge.at(a,0.65), edge.at(b,0.65), '#ffffff4a', 1.2));
            }))),
        ['window','window2','door'].map(k => {
            const edge = sides[Number(data[k + 'Edge']) - 1];
            return edge && edge.length > 10 ? opening(edge, k, data, values) : null;
        }));
}
