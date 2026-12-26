import {h, React, Modal} from './shared.js';
import {RECT, CORNER, edges, parseShape, validShape, clamp} from './geometry.js';

export function ShapeEditor({raw, onSave, disabled}) {
    const [draft, setDraft] = React.useState(null);
    const [selected, select] = React.useState(0);
    const drag = React.useRef(null);
    const chart = React.useRef(null);
    const replace = p => { setDraft(p); select(0); drag.current = null; };
    const close = () => replace(null);
    const start = () => replace(parseShape(raw));
    const valid = validShape(draft);
    const move = e => {
        if (drag.current == null || !chart.current) return;
        const box = chart.current.getBoundingClientRect();
        const pos = (x, size) => clamp(Math.round(x / size * 100), 0, 100);
        const point = [pos(e.clientX - box.left, box.width), pos(e.clientY - box.top, box.height)];
        const i = drag.current;
        setDraft(p => p.map((a, k) => k === i ? point : a));
    };
    const change = (axis, num) => setDraft(p => p.map((a, i) => i === selected ?
        a.map((v, j) => j === axis ? clamp(Math.round(num), 0, 100) : v) : a));
    const insert = (index, edge) => {
        if (draft.length === 32) return;
        const copy = draft.slice();
        copy.splice(index + 1, 0, edge.at(0.5).map(Math.round));
        select(index + 1);
        setDraft(copy);
    };
    const button = (text, fn, off, cls = '') => h('button', {key:text, type:'button',
        className:'sr-btn ' + cls, onClick:fn, disabled:!!off}, text);

    return h('div', {className:'sr-ui sr-edit'},
        button('Raumform bearbeiten · ' + parseShape(raw).length + ' Ecken', start, disabled),
        draft && h(Modal, {title:'Raumform', close, extra:'sr-form'},
            h('div', {className:'sr-row'}, button('Rechteck', () => replace(RECT)),
                button('L-Form', () => replace(CORNER)),
                button('Ecke löschen', () => replace(draft.filter((_, i) => i !== selected)), draft.length < 4)),
            h('p', null, 'Ecken ziehen oder Werte in % ändern. Die Zahlen an den Kanten sind die Wandnummern.'),
            h('div', {className:'sr-grid-wrap'}, h('svg', {className:'sr-grid', ref:chart,
                viewBox:'0 0 100 100', preserveAspectRatio:'none',
                onPointerMove:move, onPointerUp:() => { drag.current = null; },
                onLostPointerCapture:() => { drag.current = null; }, onPointerCancel:() => { drag.current = null; }},
                h('polygon', {points:draft.join(' '), fill:'#13766024', stroke:valid ? '#186650' : '#c24625',
                    strokeWidth:1.2, strokeLinejoin:'round'}),
                edges(draft).map((edge, i) => {
                    const [x,y] = edge.at(0.5);
                    return h('g', {key:i, onClick:() => insert(i, edge), style:{cursor:'copy'}},
                        h('title', null, 'Wand ' + (i + 1) + ' teilen'),
                        h('circle', {cx:x,cy:y,r:4.2,fill:'#fff',stroke:'#75988e',strokeWidth:0.35}),
                        h('text', {x, y:y+1.5, fontSize:4.3, textAnchor:'middle', fill:'#184338'}, i+1));
                }),
                draft.map(([x, y], i) => h('circle', {key:i, cx:x, cy:y, r:3.65, strokeWidth:0.65,
                    fill:i === selected ? '#0c765e' : '#385556', stroke:'white', style:{cursor:'move'},
                    onPointerDown:e => {
                        e.preventDefault(); select(i); drag.current = i;
                        chart.current.setPointerCapture?.(e.pointerId);
                    }})))),
            h('div', {className:'sr-row sr-space'},
                h('label', null, 'Ecke ', h('select', {value:selected, onChange:e => select(+e.target.value)},
                    draft.map((_, i) => h('option', {key:i, value:i}, i+1)))),
                ['X', 'Y'].map((m, j) => h('label', {key:m}, m + ' ', h('input',
                    {type:'number', value:draft[selected][j], step:1, min:0, max:100,
                        onChange:e => change(j, Number(e.target.value))})))),
            h('p', {role:'status'}, !valid ? 'Kanten dürfen sich nicht kreuzen oder überlappen.' :
                'Eine Wandnummer antippen, um eine Ecke einzufügen. Danach Tür- und Fensternummern prüfen.'),
            h('div', {className:'sr-row'}, button('Abbrechen', close),
                button('Übernehmen', () => { onSave(JSON.stringify(draft)); close(); }, !valid || disabled, 'sr-green'))));
}

export function shapeField(field, data, onDataChange, props) {
    return h(ShapeEditor, {raw:data[field.name], disabled:props?.disabled,
        onSave:value => onDataChange({[field.name]:value})});
}
