import {h, React, Modal, icon, useFilter, blocked, editing} from './shared.js';
import {configured, read, asSwitch, numberOf, views, cameraUrl, beaufort} from './model.js';
import {clamp} from './geometry.js';

export const levels = ['KG','EG','OG'];
const filters = ['Übersicht','Licht','Klima','Saugen'];
const time = () => new Date().toLocaleTimeString('de-DE', {hour:'2-digit', minute:'2-digit'});

export function SmartHeader({widget}) {
    const {rxData:data, values = {}} = widget.state;
    const [active, select] = useFilter(widget);
    const [menu, open] = React.useState(false);
    const [clock, setClock] = React.useState(time);
    React.useEffect(() => {
        const timer = setInterval(() => setClock(time()), 10000);
        return () => clearInterval(timer);
    }, []);
    const go = target => {
        if (blocked(widget) || !target) return;
        open(false);
        widget.props.context.changeView(target);
    };
    const locked = blocked(widget);
    const disabled = target => locked || !target;
    const count = (id, name, cls) => configured(id) && h('span', {className:'sr-stat ' + cls, title:name},
        icon(name), numberOf(read(values, id)) ?? '–');
    const running = asSwitch(read(values, data.oidLaundry));
    const remaining = numberOf(read(values, data.oidMinutes));
    const links = [1,2,3,4].filter(i => data['menuView' + i]);
    const floors = levels.filter(k => data['view' + k] || editing(widget));
    return h(React.Fragment, null,
        h('div', {className:'sr-ui sr-bar', role:'group', 'aria-label':'Hausübersicht'},
            h('button', {className:'sr-burger', type:'button', 'aria-label':'Menü', disabled:locked,
                onClick:() => open(true)}, icon('Menü', 21)),
            !!floors.length && h('div', {className:'sr-floors'}, floors.map(k =>
                h('button', {key:k, type:'button', disabled:disabled(data['view' + k]),
                    'aria-pressed':widget.props.view === data['view' + k],
                    onClick:() => go(data['view' + k])}, k))),
            h('div', {className:'sr-filters'}, views.map((label, i) =>
                h('button', {type:'button', key:i, onClick:() => select(i), 'aria-label':label, title:label,
                    disabled:locked, 'aria-pressed':active === i},
                    icon(filters[i]), h('span', null, label)))),
            h('div', {className:'sr-stats'},
                count(data.oidLights, 'Licht', 'sr-lamps'), count(data.oidWindows, 'Fenster', 'sr-open'),
                running && h('button', {type:'button', className:'sr-laundry', disabled:disabled(data.viewKG),
                    onClick:() => go(data.viewKG), title:'Waschmaschine im Keller läuft'},
                    icon('Wäsche'), h('span', null, 'Wäsche · KG'), remaining != null && h('b', null, remaining + ' min'))),
            data.clock !== false && h('time', null, clock)),
        menu && !locked && h(Modal, {title:'Menü', close:() => open(false)},
            floors.map(k => h('button', {key:k, type:'button', className:'sr-btn', onClick:() => go(data['view' + k])},
                icon('Übersicht'), {KG:'Keller', EG:'Erdgeschoss', OG:'Obergeschoss'}[k])),
            links.map(i => h('button', {key:i, type:'button', className:'sr-btn', onClick:() => go(data['menuView' + i])},
                data['menuName' + i] || data['menuView' + i])),
            !links.length && !floors.length && h('p', null, 'Weitere Ansichten im VIS-Editor auswählen.')));
}

export function SmartWind({widget}) {
    const {rxData:data, values = {}} = widget.state;
    const raw = numberOf(read(values, data.oidDirection));
    const degrees = raw == null ? null : ((raw % 360) + 360) % 360;
    const speed = numberOf(read(values, data.oidSpeed));
    const gust = numberOf(read(values, data.oidGust));
    const unit = data.mps ? 3.6 : 1;
    const kmh = speed != null && speed >= 0 ? speed * unit : null;
    const compass = degrees == null ? '–' : ['N','NO','O','SO','S','SW','W','NW'][Math.round(degrees / 45) % 8];
    const label = compass + '  ' + (kmh == null ? '–' : Math.round(kmh)) + ' km/h · ' + (beaufort(kmh) ?? '–') + ' Bft';
    return h('div', {className:'sr-ui sr-wind', title:degrees == null ? '' : 'Wind aus ' + degrees + '°'},
        h('svg', {viewBox:'0 0 124 124', 'aria-hidden':true},
            h('circle', {cx:62, cy:62, r:60, fill:'#f8fff8', fillOpacity:0.72, stroke:'#ffffff', strokeOpacity:0.81, strokeWidth:2}),
            h('circle', {cx:62, cy:62, r:56, fill:'none', stroke:'#1b5b4c', strokeOpacity:0.26}),
            Array.from({length:48}, (_, i) => h('path', {key:i, stroke:'#204b46', strokeWidth:i % 3 ? 0.8 : 1.65,
                transform:'rotate(' + i * 7.5 + ' 62 62)', d:i % 3 ? 'M62 23V26' : 'M62 23V29'})),
            [['N',62,18],['O',109,66],['S',62,115],['W',15,66]].map(([k,x,y]) =>
                h('text', {key:k,x,y,fontSize:12,fontWeight:700,textAnchor:'middle',fill:'#193e39'}, k)),
            degrees != null && h('g', {transform:'rotate(' + degrees + ' 62 62)'},
                h('path', {d:'M62 22 71 62H53Z', fill:'#0c6a59', stroke:'#174d46'}),
                h('path', {d:'M62 102 71 62H53Z', fill:'white', stroke:'#30635c'}),
                h('circle', {cx:62,cy:62,r:5,fill:'#163b39',stroke:'white',strokeWidth:1.75}))),
        h('div', {className:'sr-badge'}, label,
            gust != null && gust >= 0 && h('span', {className:'sr-sub'}, 'Böen ' + Math.round(gust * unit) + ' km/h')));
}

function Snapshot({src, name, interval, modal}) {
    const [tick, update] = React.useState(0);
    const [bad, fail] = React.useState(false);
    React.useEffect(() => {
        fail(false);
        if (!interval || !src) return undefined;
        const timer = setInterval(() => {
            if (!document.hidden) update(Date.now());
        }, 1000 * clamp(interval, 5, 3600));
        return () => clearInterval(timer);
    }, [interval, src]);
    const url = src && new URL(src);
    if (url && tick) url.searchParams.set('_sr', tick);
    return h(React.Fragment, null,
        url && h('img', {src:url.href, alt:name, referrerPolicy:'no-referrer', hidden:bad,
            loading:modal ? 'eager' : 'lazy', onError:() => fail(true), onLoad:() => fail(false)}),
        (!url || bad) && h('span', {className:'sr-camera-note'}, icon('Kamera'),
            src ? 'Bild nicht verfügbar' : 'Bildquelle fehlt'));
}

export function SmartCamera({widget}) {
    const {rxData:data, values = {}} = widget.state;
    const [open, setOpen] = React.useState(false);
    const source = configured(data.oidUrl) ? read(values, data.oidUrl) : data.url;
    const src = cameraUrl(source, window.location.href);
    const name = data.cameraName || 'Kamera';
    const interval = Math.max(0, numberOf(data.interval) || 0);
    const opacity = clamp(numberOf(data.opacity) ?? 58, 15, 100) / 100;
    const expanded = !!(open && !blocked(widget));
    return h(React.Fragment, null,
        h('button', {type:'button', 'aria-label':name, 'aria-haspopup':'dialog',
            className:'sr-ui sr-camera' + (src ? '' : ' sr-empty'), disabled:blocked(widget), onClick:() => setOpen(true)},
            h('span', {style:{opacity},className:'sr-shot'},
                !expanded && src && h(Snapshot, {src, name, interval})),
            h('span', {className:'sr-camicon',title:name}, icon('Kamera',16), !src && editing(widget) && name)),
        expanded && h(Modal, {title:name, close:() => setOpen(false), extra:'sr-screen'},
            h(Snapshot, {src, name, interval, modal:true})));
}
