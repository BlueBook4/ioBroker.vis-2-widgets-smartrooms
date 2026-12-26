import {h, React, Modal, icon} from './shared.js';
import {RECT, CORNER, edges, toPixels, parseShape, validShape, clamp} from './geometry.js';
import {openings, openingNames, roomSize, extent, editValues, editPatch, place, reshape, conflicts} from './openings.js';

function control(text, onClick, options = {}) {
    return h('button', {type:'button', onClick, className:'sr-btn', ...options}, text);
}

function coordinates(event, svg, frame, size) {
    const rect = svg.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * frame.w;
    const y = (event.clientY - rect.top) / rect.height * frame.h;
    return {
        point:[(x-frame.x) / frame.scale, (y-frame.y) / frame.scale],
        inside:x >= 0 && x <= frame.w && y >= 0 && y <= frame.h,
        percent:[x - frame.x, y - frame.y].map((v,i) =>
            clamp(Math.round(v / frame.scale * 100 / (i ? size.height : size.width)), 0, 100)),
    };
}

function openingMark({side, draft, name, selected, editing, scale, start}) {
    const door = name === 'door';
    const flip = door && draft.doorFlip;
    const span = extent({length:side.length / scale}, name, draft);
    const a = side.at(flip ? span.end : span.start), b = side.at(flip ? span.start : span.end);
    const center = side.at(span.center);
    const radius = span.span * scale;
    const leaf = side.at(flip ? span.end : span.start, radius);
    const sweep = (side.u[0] * side.normal[1] > side.u[1] * side.normal[0]) !== !!flip ? 1 : 0;
    const ink = selected ? '#0c7d63' : door ? '#976137' : '#30778c';
    const line = (from, to, width, color) => h('line', {x1:from[0], y1:from[1], x2:to[0], y2:to[1],
        stroke:color, strokeWidth:width, strokeLinecap:'round'});
    return h('g', {style:{cursor:editing ? 'grab' : 'default',pointerEvents:editing ? 'auto' : 'none'},
        'data-opening':name, onPointerDown:e => start(e,{opening:name})},
        h('title', null, openingNames[name]),
        line(a,b,12,'#fff'), line(a,b,8,ink), line(a,b,4,door ? '#fde6cb' : '#c9eef4'),
        door && h('path', {d:'M'+b+' A'+radius+','+radius+' 0 0 '+sweep+' '+leaf,
            stroke:ink, strokeDasharray:'4 3', strokeWidth:1.75, fill:'none'}),
        door && line(a,leaf,3,ink),
        editing && line(a,b,28,'transparent'),
        editing && h('g', {transform:'translate('+center+')'},
            h('circle',{r:20,fill:'transparent'}),
            h('circle',{r:15,fill:selected ? ink : 'white',stroke:selected ? '#fff' : ink,strokeWidth:2}),
            h('text',{fontSize:12,fontWeight:700,textAnchor:'middle',y:4,fill:selected ? '#fff' : ink},
                door ? 'T' : name === 'window2' ? 'F2' : 'F1')));
}

function PlanEditor({data, size, onSave, close, disabled}) {
    const [draft,setDraft] = React.useState(() => editValues(data));
    const [selected,select] = React.useState(0);
    const [tab,chooseTab] = React.useState(0);
    const [active,choose] = React.useState('window');
    const [undo,setUndo] = React.useState([]);
    const [dragging,setDragging] = React.useState(false);
    const svg = React.useRef(null);
    const drag = React.useRef(null);
    const points = draft.shape;
    const valid = validShape(points);
    const mark = (item = draft) => setUndo(history => [...history.slice(-39), item]);
    const update = next => { mark(); setDraft(next); };
    const alter = changes => update({...draft,...changes});
    const replace = shape => { update(reshape(draft,shape,size)); select(0); };
    const frame = {w:400, h:354};
    frame.scale = Math.min((frame.w - 56)/size.width, (frame.h - 56)/size.height);
    frame.x = (frame.w - size.width*frame.scale)/2;
    frame.y = (frame.h - size.height*frame.scale)/2;
    const plotted = toPixels(points, {left:frame.x, top:frame.y, width:size.width*frame.scale, height:size.height*frame.scale});
    const sides = edges(plotted);
    const edgeKey = active+'Edge', posKey = active+'Pos', widthKey = active+'Width';
    const edge = draft[edgeKey];
    const hit = sides[edge-1];
    const overlap = conflicts(draft,size);

    const start = (e, item) => {
        if (drag.current || e.button !== 0 || e.isPrimary === false) return;
        e.preventDefault();
        e.stopPropagation();
        if (item.opening) choose(item.opening);
        if (item.vertex != null) select(item.vertex);
        drag.current = {...item, id:e.pointerId, initial:draft, moved:false};
        e.currentTarget.setPointerCapture?.(e.pointerId);
        setDragging(true);
    };
    const move = e => {
        const d = drag.current;
        if (!d || e.pointerId !== d.id) return;
        const {point,percent,inside} = coordinates(e,svg.current,frame,size);
        if (d.fromTool && !inside) return;
        d.moved = true;
        if (d.opening) setDraft(place(d.initial,d.opening,point,size));
        else setDraft({...d.initial, shape:d.initial.shape.map((old,i) => i === d.vertex ? percent : old)});
    };
    const end = (e, cancel = false) => {
        const d = drag.current;
        if (!d || e.pointerId !== d.id) return;
        drag.current = null;
        if (cancel || (d.fromTool && !coordinates(e,svg.current,frame,size).inside)) setDraft(d.initial);
        else if (d.moved) mark(d.initial);
        setDragging(false);
    };
    const gestures = {onPointerMove:move,onPointerUp:e=>end(e),onPointerCancel:e=>end(e,true),
        onLostPointerCapture:e=>end(e,true)};
    const split = (i,side) => {
        if (points.length >= 32) return;
        const next = points.slice();
        next.splice(i+1, 0, side.at(0.5).map(Math.round));
        replace(next);
        select(i+1);
    };
    const change = (axis,num) => alter({shape:points.map((a,i)=>i===selected?
        a.map((v,j)=>j===axis?clamp(Math.round(num),0,100):v):a)});
    const changeWall = v => alter({[edgeKey]:v, [posKey]:edge ? draft[posKey] : 50});
    const option = (n,title) => h('option',{key:n,value:n},title);
    const toggle = (i,caption) => control(caption,()=>chooseTab(i),{
        className:'sr-btn'+(tab===i?' sr-green':''),'aria-pressed':tab===i,disabled:i===1&&!valid});
    const undoOne = () => {
        if (!undo.length) return;
        const previous = undo[undo.length-1];
        setDraft(previous);
        select(Math.min(selected,previous.shape.length-1));
        if (!validShape(previous.shape)) chooseTab(0);
        setUndo(undo.slice(0,-1));
    };
    const hints = !valid ? 'Kanten dürfen sich nicht kreuzen oder überlappen.' : overlap ||
        (tab ? 'Symbol auf eine Wand ziehen oder Werkzeug wählen und auf die Wand tippen.' :
        'Ecken ziehen. Eine Wandnummer antippen, um eine Ecke einzufügen.');

    return h(Modal,{title:data.roomName || 'Raumform',close,extra:'sr-form'},
        h('div',{className:'sr-row sr-tabs'},toggle(0,'Raumform'),toggle(1,'Fenster & Tür')),
        h('div',{className:'sr-drawing'},
            h('div',{className:'sr-drawing-pad'},
                h('svg',{ref:svg,viewBox:'0 0 400 354',className:'sr-grid',...gestures,
                    'aria-label':'Grundriss mit '+points.length+' Wänden',
                    onPointerDown:e=>{
                        if (!tab || drag.current || e.button !== 0) return;
                        const {point} = coordinates(e,svg.current,frame,size);
                        update(place(draft,active,point,size));
                    }},
                    h('polygon',{points:plotted.join(' '),fill:'#d9ece4',strokeLinejoin:'round',
                        stroke:!valid?'#c36128':tab?'#59726d':'#186650',strokeWidth:tab?6:3}),
                    !!tab && sides.map((side,i)=>h('line',{key:i,
                        x1:side.a[0],y1:side.a[1],x2:side.b[0],y2:side.b[1],
                        stroke:i+1===edge?'#0c846d':'transparent',strokeWidth:i+1===edge?6:24})),
                    openings.map(name=>{
                        const side = sides[draft[name+'Edge']-1];
                        return side && h(openingMark,{key:name,side,draft,name,selected:!!tab&&active===name,
                            editing:!!tab,scale:frame.scale,start});
                    }),
                    !tab && sides.map((side,i)=>{
                        const [x,y] = side.at(.5);
                        return h('g',{key:i,onClick:()=>split(i,edges(points)[i]),style:{cursor:'copy'}},
                            h('title',null,'Wand '+(i+1)+' teilen'),
                            h('circle',{cx:x,cy:y,r:18,fill:'transparent'}),
                            h('circle',{cx:x,cy:y,r:13.5,fill:'white',stroke:'#75988e',strokeWidth:1.3}),
                            h('text',{x,y:y+4.5,textAnchor:'middle',fontSize:13,fill:'#164c43'},i+1));
                    }),
                    !tab && plotted.map(([x,y],i)=>h('g',{key:i,style:{cursor:'grab'},'data-corner':i+1,
                        onPointerDown:e=>start(e,{vertex:i})},
                        h('circle',{cx:x,cy:y,r:19,fill:'transparent'}),
                        h('circle',{cx:x,cy:y,r:i===selected?12:10,fill:i===selected?'#10836a':'#385556',
                            stroke:'white',strokeWidth:2.5})))),
                h('small',null,size.width+' × '+size.height+' px · '+points.length+' Ecken')),
            h('div',{className:'sr-drawing-tools'},
                h('p',{role:'status',className:!valid||overlap?'sr-attention':''},hints),
                !tab ? h(React.Fragment,null,
                    h('div',{className:'sr-row'},control('Rechteck',()=>replace(RECT)),control('L-Form',()=>replace(CORNER))),
                    h('label',null,'Ecke',h('select',{value:selected,onChange:e=>select(+e.target.value)},
                        points.map((_,i)=>option(i,i+1)))),
                    h('div',{className:'sr-row sr-space'},['X','Y'].map((m,j)=>h('label',{key:m},m+' %',
                        h('input',{type:'number',step:1,min:0,max:100,value:points[selected][j],
                            onChange:e=>change(j,Number(e.target.value))})))),
                    control('Ecke löschen',()=>replace(points.filter((_,i)=>i!==selected)),{disabled:points.length<=3}))
                    : h(React.Fragment,null,
                    h('div',{className:'sr-drawing-objects'},openings.map((name,i)=>
                        control([h('span',{key:'i'},icon(i===2?'Tür':'Fenster',20)),h('span',{key:'n'},i===2?'Tür':'F'+(i+1))],()=>choose(name),{
                            key:name,title:openingNames[name],'aria-label':openingNames[name],
                            'aria-pressed':active===name,className:'sr-btn'+(active===name?' sr-green':''),
                            onPointerDown:e=>start(e,{opening:name,fromTool:true}),...gestures}))),
                    h('label',null,openingNames[active],h('select',{value:edge,onChange:e=>changeWall(+e.target.value)},
                        option(0,'Ausgeblendet'),...sides.map((_,i)=>option(i+1,'Wand '+(i+1))))),
                    hit && h(React.Fragment,null,
                        h('label',null,'Position (%)',h('input',{type:'number',min:0,max:100,value:draft[posKey],
                            onChange:e=>alter({[posKey]:clamp(+e.target.value,0,100)})})),
                        h('label',null,'Breite',h('output',null,draft[widthKey]?draft[widthKey]+' %':'Automatisch')),
                        h('input',{type:'range','aria-label':'Breite in Prozent',min:0,max:96,step:1,value:draft[widthKey],
                            onChange:e=>alter({[widthKey]:+e.target.value})}),
                        active==='door' && control('Anschlag wechseln',()=>alter({doorFlip:!draft.doorFlip})),
                        control('Ausblenden',()=>changeWall(0),{className:'sr-link'}))),
                h('div',{className:'sr-drawing-bottom'},
                    control('Rückgängig',undoOne,{className:'sr-link',disabled:!undo.length||dragging})))),
        h('div',{className:'sr-row'},control('Abbrechen',close),
            control('Übernehmen',()=>{onSave(editPatch(data,draft));close();},
                {className:'sr-btn sr-green',disabled:dragging||!valid||disabled})));
}

export function ShapeEditor({data, size, onSave, disabled}) {
    const [visible,show] = React.useState(false);
    return h('div',{className:'sr-ui sr-edit'},
        control('Raumform bearbeiten · '+parseShape(data.shape).length+' Ecken',()=>show(true),{disabled}),
        visible && h(PlanEditor,{data,size,onSave,disabled,close:()=>show(false)}));
}

export function shapeField(field, data, onDataChange, props) {
    return h(ShapeEditor,{data,size:roomSize(props),disabled:props?.disabled,onSave:onDataChange});
}
