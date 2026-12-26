import {h, React, Modal, icon, fmt, defaultScene, useFilter, blocked, editing} from './shared.js';
import {configured, command, roomState, climateBlock, tempColor, tabs} from './model.js';
import {parseShape, titleBox} from './geometry.js';
import {Floor, usePlan} from './floor.js';

function details(filter, state) {
    if (filter === 1) {
        if (state.light == null) return state.scenes.length ? state.scenes.length + ' Szenen' : '–';
        return state.light ? 'Licht an' : 'Licht aus';
    }
    if (filter === 2) {
        const target = state.cool ? state.coolTarget : state.heatTarget;
        return [target != null && 'Soll ' + fmt(target), state.humidity != null && Math.round(state.humidity) + ' %']
            .filter(Boolean).join(' · ') || (state.windowState && 'Fenster ' + state.windowState) || '–';
    }
    if (filter === 3) return [state.vacStatus, state.progress != null ? state.progress + ' %' : null]
        .filter(x => x != null).join(' · ') || 'Saugen';
    return '';
}

function Climate({s, data, button}) {
    const heating = configured(data.oidHeat) || configured(data.oidTarget);
    const cooling = configured(data.oidCool) || configured(data.oidCoolTarget);
    const [mode, setMode] = React.useState(cooling && (!heating || s.cool) ? 'cool' : 'heat');
    const cool = mode === 'cool';
    const target = cool ? s.coolTarget : s.heatTarget;
    const power = cool ? s.cool : s.heat;
    const reason = climateBlock(data, s, cool);
    const stateLabel = (label, power) => label + (power == null ? ' –' : power ? ' an' : ' aus');
    const status = [
        configured(data.oidHeat) && stateLabel('Heizung', s.heat),
        configured(data.oidCool) && stateLabel('Kühlung', s.cool),
    ].filter(Boolean).join(' · ');
    const [radioGroup] = React.useState(() => 'sr-' + Math.random().toString(36).slice(2));
    return h(React.Fragment, null,
        (heating || cooling) && h('div', {className:'sr-row sr-choice', role:'radiogroup', 'aria-label':'Betriebsart'},
            [['heat','Heizen','Heizung',heating], ['cool','Kühlen','Kühlen',cooling]]
                .map(([id,label,symbol,visible]) => visible && h('label', {key:id,
                    className:'sr-btn' + (id === mode ? ' sr-green' : '')},
                    h('input', {type:'radio', name:radioGroup, checked:id === mode, onChange:() => setMode(id)}),
                    label, icon(symbol)))),
        status && h('small', null, status),
        (heating || cooling) && reason && h('div', {className:'sr-notice', role:'status'}, reason),
        cool && !reason && configured(data.oidCoolTarget) && (target == null || target >= s.temp) &&
            h('div', {className:'sr-notice'}, target == null ? 'Solltemperatur fehlt' : 'Solltemperatur unter Raumtemperatur wählen'),
        configured(cool ? data.oidCoolTarget : data.oidTarget) && h('div', {className:'sr-row sr-target'},
            button(mode + ':minus', '0,5 Grad weniger', 'Minus', false, true),
            h('div', null, h('small', null, 'Solltemperatur'), h('b', null, fmt(target) + (target == null ? '' : 'C'))),
            button(mode + ':plus', '0,5 Grad mehr', 'Plus', false, true)),
        h('div', {className:'sr-row sr-space sr-readings'},
            configured(data.oidTemp) && h('span', null, icon('Klima'), fmt(s.temp) + (s.temp == null ? '' : 'C') + ' im Raum'),
            configured(data.oidHumidity) && h('span', null, icon('Wasser'), (s.humidity ?? '–') + ' % Luftfeuchte')),
        configured(cool ? data.oidCool : data.oidHeat) &&
            button(mode + (power === false ? ':start' : ':stop'),
                (cool ? 'Kühlung' : 'Heizung') + (power === false ? ' einschalten' : ' ausschalten'), 'Strom', true));
}

function RoomMenu({widget, filter, close, s}) {
    const data = widget.state.rxData;
    const [tab, select] = React.useState(s.available.includes(tabs[filter-1]) ? tabs[filter-1] : s.available[0]);
    const [error, setError] = React.useState('');
    const locked = () => blocked(widget) || typeof widget.props.context.setValue !== 'function';
    const getCommand = action => command(widget.state.rxData, widget.state.values || {}, action, locked());
    const act = async action => {
        const request = getCommand(action);
        if (!request) return;
        try {
            setError('');
            await widget.props.context.setValue(request.id, request.value);
            if (tab === 'Licht') close();
        } catch { setError('Befehl konnte nicht gesendet werden.'); }
    };
    const btn = (action, label, symbol, active = false, round = false) => h('button', {key:action,
        type:'button', 'aria-label':label, className:(round ? 'sr-round' : 'sr-btn') + (active ? ' sr-green' : ''),
        disabled:!getCommand(action), onClick:() => act(action)}, icon(symbol,20), !round && label);
    const showSwitch = configured(data.oidLight) || configured(data.oidLightCmd);

    return h(Modal, {title:data.roomName || 'Raum', close},
        s.available.length > 1 && h('div', {className:'sr-row sr-tabs'}, s.available.map(key =>
            h('button', {key, type:'button', 'aria-pressed':key === tab, onClick:() => { setError(''); select(key); },
                className:'sr-btn' + (key === tab ? ' sr-green' : '')}, icon(key), key))),
        !s.available.length && h('p', null, 'Für diesen Raum sind noch keine Funktionen eingerichtet.'),
        s.windowState && s.windowState !== 'zu' && (tab !== 'Klima' ||
            ![data.oidHeat,data.oidTarget,data.oidCool,data.oidCoolTarget].some(configured)) &&
            h('div', {className:'sr-notice'}, icon('Fenster'), 'Fenster ' + s.windowState),
        configured(data.oidDoor) && h('small', null, 'Tür ' + s.door),
        tab === 'Licht' && h(React.Fragment, null,
            showSwitch && h('div', {className:'sr-row'}, btn('off', 'Aus', 'Strom', s.light === false),
                btn('on', 'An', 'Licht', s.light === true)),
            s.scenes.length > 0 && h('div', {className:'sr-tiles'}, s.scenes.map(i =>
                btn('scene' + i, defaultScene(data, i), 'Szene')))),
        tab === 'Klima' && h(Climate, {data, s, button:btn}),
        tab === 'Saugen' && h(React.Fragment, null,
            h('div', {className:'sr-row sr-target'}, icon('Saugen',32),
                h('strong', null, String(s.vacStatus ?? 'Saugroboter')), s.progress != null && ' · ' + s.progress + ' %'),
            h('div', {className:'sr-tiles'}, s.vacuum.map(k => btn('vac' + k, k, k, k === 'Start')))),
        s.available.length > 0 && (data.allowControl !== true || locked()) && h('small', null, 'Nur Anzeige · Steuerung deaktiviert'),
        error && h('small', {role:'alert'}, error));
}

export function SmartRoom({widget}) {
    const {rxData:data, values = {}} = widget.state;
    const [filter] = useFilter(widget);
    const [open, setOpen] = React.useState(false);
    const points = React.useMemo(() => parseShape(data.shape), [data.shape]);
    const ref = React.useRef(null);
    const box = usePlan(widget, ref, points, data.walls !== false);
    const s = roomState(data, values);
    const sub = details(filter, s);
    const inactive = !!filter && !s.available.includes(tabs[filter-1]);
    const title = titleBox(points, box.width, box.height, sub && !inactive ? 56 : 34);
    if (title.width > 182) {
        title.left += (title.width - 172) / 2;
        title.width = 172;
    }
    const style = {
        pointerEvents:editing(widget) ? 'none' : 'auto',
        clipPath:'polygon(' + points.map(([x, y]) => x + '% ' + y + '%').join(',') + ')',
        backgroundColor:data.floorColor || 'transparent',
    };
    const name = data.roomName || 'Raum';
    const alert = (type, status) => status && status !== 'zu' &&
        h('span', {className:'sr-open', title:type + ' ' + status, 'aria-label':type + ' ' + status},
            status === 'unbekannt' ? '?' : icon(type, 17));
    const showTemp = configured(data.oidTemp) && (!filter || filter === 2);
    return h(React.Fragment, null,
        h('button', {ref, style, type:'button', className:'sr-ui sr-room' +
            (s.light ? ' sr-lit' : '') + (inactive ? ' sr-muted' : ''),
            disabled:blocked(widget), 'aria-haspopup':'dialog',
            onClick:e => { e.stopPropagation(); if (!blocked(widget)) setOpen(true); }},
            h(Floor, {box, points, data, values}),
            h('span', {className:'sr-badge', style:{...title, top:title.top+2}},
                h('span', {className:'sr-main'},
                    h('b', {title:name}, name),
                    showTemp && h('span', {className:'sr-temp', style:{borderColor:tempColor(s.temp)}}, fmt(s.temp)),
                    alert('Fenster', s.windowState), configured(data.oidDoor) && alert('Tür', s.door)),
                !!sub && !inactive && h('span', {className:'sr-sub'}, sub))),
        open && !blocked(widget) && h(RoomMenu, {widget, filter, s, close:() => setOpen(false)}));
}
