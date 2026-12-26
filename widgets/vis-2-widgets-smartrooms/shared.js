// The same React instance as vis-2 is essential for hooks and context.
export let React;
export const h = (...args) => React.createElement(...args);

export async function connect(scope) {
    const versions = Object.values(scope?.react || {});
    const entry = versions.find(v => v.loaded) || versions[0];
    const factory = entry?.lib || await entry?.get?.();
    const mod = typeof factory === 'function' ? await factory() : factory;
    const instance = mod?.default?.createElement ? mod.default : mod || globalThis.window?.React;
    if (!instance?.createElement || !instance.useState) throw Error('SmartRooms benötigt React aus vis-2.');
    React = instance;
    if (entry && !entry.loaded && Object.isExtensible(entry)) entry.loaded = 1;
}

// Filters follow the user when changing floors. Two dashboards can have
// independent filters by assigning different groups in the editor.
const groups = new Map();
function group(widget) {
    const ctx = widget.props.context;
    return JSON.stringify([ctx?.instance, ctx?.projectName, widget.state.rxData?.group || 'Haus']);
}
export function useFilter(widget) {
    const key = group(widget);
    const getValue = () => groups.get(key)?.index ?? 0;
    const [, refresh] = React.useReducer(n => n + 1, 0);
    React.useEffect(() => {
        if (!groups.has(key)) groups.set(key, {index: 0, listeners: new Set()});
        const entry = groups.get(key);
        entry.listeners.add(refresh);
        refresh();
        return () => entry.listeners.delete(refresh);
    }, [key]);
    return [getValue(), index => {
        const entry = groups.get(key);
        if (!entry || entry.index === index) return;
        entry.index = index;
        entry.listeners.forEach(fn => fn());
    }];
}
export function editing(widget) {
    return !!(widget.props.editMode || widget.state.editMode);
}
export function blocked(widget) {
    return !!(editing(widget) || widget.state.disabled || widget.props.disabled ||
        widget.props.context?.disableInteraction || widget.state.rxData?.disabled);
}
export const fmt = n => n == null ? '–' : n.toFixed(1).replace('.', ',') + '°';
export const names = ['Fernsehen', 'Lesen', 'Hintergrund', 'Abend'];
export const defaultScene = (data, i) => data['sceneName' + i] || names[i - 1];

const paths = {
    Licht: 'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9H9Zm0 3h6m-5 3h4',
    Klima: 'M10 5a3 3 0 0 1 6 0v8a5 5 0 1 1-6 0V5zm3 4v8m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0M5 6h2M4 10h3',
    Heizung: 'M5 21c7-8-7-10 0-18m7 18c7-8-7-10 0-18m7 18c7-8-7-10 0-18',
    Kühlen: 'M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3M3 7l18 10M3 11l4-2-1-4m12 14-1-4 4-2M3 17 21 7M3 13l4 2-1 4M18 5l-1 4 4 2',
    Saugen: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM3 10q9 8 18 0M9 8a3 3 0 1 1 6 0 3 3 0 1 1-6 0Zm2 9h2',
    Übersicht: 'M2 11l10-9 10 9M4 10v11h6v-7h4v7h6V10',
    Fenster: 'M2 2l8 3v14l-8 3zm12 2h8v16h-8zM7 11v2',
    Tür: 'M5 21V3h14v18M6 4l9 2v16l-9-2zm6 8v1',
    Kamera: 'M2 6h13v12H2zM15 10l7-4v12l-7-4M5 9h2',
    Menü: 'M2 5h20M2 12h20M2 19h20',
    Wäsche: 'M4 2h16v20H4zM7 5h1m4 0h5M7 14a5 5 0 1 1 10 0 5 5 0 1 1-10 0zm0 0c4-4 6 3 10 0',
    Wasser: 'M12 2s-7 9-7 13a7 7 0 0 0 14 0c0-4-7-13-7-13z',
    Schließen: 'M6 6l12 12M6 18 18 6',
    Strom: 'M12 2v10M7 5a9 9 0 1 0 10 0',
    Start: 'M6 3v18l14-9z', Pause: 'M8 4v16M16 4v16', Weiter: 'M5 4v16l12-8zM20 5v14',
    Station: 'M3 3v18h18V3M7 12a5 5 0 1 1 10 0 5 5 0 1 1-10 0z',
    Szene: 'M12 2q2 8 10 10-8 2-10 10-2-8-10-10 8-2 10-10z',
    Minus: 'M4 12h16', Plus: 'M4 12h16M12 4v16',
};
export function icon(name, size = 18) {
    return h('svg', {width:size, height:size, viewBox:'0 0 24 24', fill:'none', stroke:'currentColor',
        strokeWidth:1.75, strokeLinecap:'round', strokeLinejoin:'round', 'aria-hidden':true},
        h('path', {d:paths[name] || paths.Szene}));
}

export function Modal({title, close, children, extra = ''}) {
    const ref = React.useRef(null);
    React.useLayoutEffect(() => {
        const dialog = ref.current;
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
        return () => dialog.close?.();
    }, []);
    return h('dialog', {ref, className:'sr-ui sr-modal ' + extra, 'aria-label':title,
        onCancel:e => { e.preventDefault(); close(); },
        onPointerDown:e => e.stopPropagation(),
        onClick:e => { e.stopPropagation(); if (e.target === ref.current) close(); }},
        h('div', {className:'sr-content'},
            h('div', {className:'sr-row sr-space sr-heading'},
                h('strong', null, title),
                h('button', {type:'button', className:'sr-round', onClick:close,
                    'aria-label':'Schließen'}, icon('Schließen'))),
            children));
}
