// Unit conversions and the command allowlist are independent of React.
export const views = ['Übersicht', 'Licht', 'Heizung', 'Saugen'];
export const tabs = ['Licht', 'Klima', 'Saugen'];
export const vacButtons = ['Start', 'Pause', 'Weiter', 'Station'];

export function numberOf(x) {
    if (typeof x === 'string') {
        if (!x.trim()) return null;
        x = Number(x.trim().replace(',', '.'));
    }
    return Number.isFinite(x) ? x : null;
}

export function asSwitch(value) {
    if (value === true || value === 1 || value === '1' || value === 'true') return true;
    if (value === false || value === 0 || value === '0' || value === 'false') return false;
    return null;
}

export function configured(id) {
    return typeof id === 'string' && id.trim().length > 0 && id !== 'nothing_selected' &&
        !/[{}\s*]/.test(id);
}

export function read(values, id) {
    if (!configured(id) || values[id + '.q']) return undefined;
    return values[id + '.val'];
}

export function contact(v) {
    if (v === 2 || v === '2' || v === 'tilted') return 'gekippt';
    if (v === 'open' || asSwitch(v) === true) return 'offen';
    if (v === 'closed' || asSwitch(v) === false) return 'zu';
    return 'unbekannt';
}

export function roomState(data, values) {
    const value = key => read(values, data[key]);
    const contacts = ['oidWindow', 'oidWindow2'].filter(k => configured(data[k])).map(k => contact(value(k)));
    const windowState = ['offen', 'gekippt', 'unbekannt', 'zu'].find(s => contacts.includes(s));
    const scenes = [1, 2, 3, 4].filter(i => configured(data['oidScene' + i]));
    const light = asSwitch(value('oidLight'));
    const vacuum = vacButtons.filter(k => configured(data['oidVac' + k]));
    const available = [
        configured(data.oidLight) || configured(data.oidLightCmd) || scenes.length > 0,
        ['oidTemp','oidHumidity','oidHeat','oidCool','oidTarget','oidCoolTarget','oidWindow','oidWindow2']
            .some(k => configured(data[k])),
        vacuum.length > 0 || configured(data.oidVacStatus) || configured(data.oidVacProgress),
    ];
    return {
        temp: numberOf(value('oidTemp')), humidity: numberOf(value('oidHumidity')),
        heat: asSwitch(value('oidHeat')), cool: asSwitch(value('oidCool')),
        heatTarget: numberOf(value('oidTarget')), coolTarget: numberOf(value('oidCoolTarget')),
        light, scenes, windowState, door: contact(value('oidDoor')),
        vacStatus: value('oidVacStatus'), progress: numberOf(value('oidVacProgress')),
        vacuum, available: tabs.filter((_, i) => available[i]),
    };
}

export function tempColor(temp) {
    if (temp == null) return '#78918e';
    return temp < 20 ? '#246999' : temp < 22 ? '#3489ba' : temp <= 24 ? '#168267' :
        temp < 26 ? '#be741a' : '#b64926';
}

export function climateBlock(data, state, cooling) {
    if (state.windowState && state.windowState !== 'zu') {
        return state.windowState === 'unbekannt' ? 'Fensterstatus fehlt' : 'Fenster ' + state.windowState;
    }
    if (cooling) {
        if (state.heat !== false) return state.heat ? 'Zuerst Heizung ausschalten' : 'Heizung aus nicht bestätigt';
        if (state.temp == null) return 'Raumtemperatur fehlt';
        const limit = numberOf(data.coolLimit) ?? 24;
        if (state.temp <= limit) return 'Kühlen erst über ' + limit + ' °C';
    } else if ((configured(data.oidCool) || configured(data.oidCoolTarget)) && state.cool !== false) {
        return state.cool ? 'Zuerst Kühlung ausschalten' : 'Kühlstatus fehlt';
    }
    return '';
}

// A numeric scene code stays a number. Quoted strings keep e.g. leading zeros.
export function payload(raw) {
    if (raw == null || raw === '') return true;
    const s = String(raw).trim();
    if (s === 'true' || s === 'false') return s === 'true';
    if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(s) && Number.isFinite(Number(s))) return Number(s);
    if (s.startsWith('"') && s.endsWith('"')) {
        try { return JSON.parse(s); } catch { return s; }
    }
    return s;
}

// Called at click time with the latest VIS state. Never write on render, on a
// contact transition, or solely because the selected mode changed.
export function command(data, values, action, locked = false) {
    if (locked || data.allowControl !== true) return null;
    const state = roomState(data, values);
    const send = (id, value) => configured(id) ? {id, value} : null;
    if (action === 'on' || action === 'off') {
        return send(configured(data.oidLightCmd) ? data.oidLightCmd : data.oidLight, action === 'on');
    }
    for (const i of state.scenes) {
        if (action === 'scene' + i) return send(data['oidScene' + i], payload(data['sceneValue' + i]));
    }
    for (const key of state.vacuum) {
        if (action === 'vac' + key) return send(data['oidVac' + key], payload(data['vacValue' + key]));
    }
    const match = /^(heat|cool):(start|stop|plus|minus)$/.exec(action);
    if (!match) return null;
    const cooling = match[1] === 'cool';
    if (configured(data.oidHeat) && data.oidHeat === data.oidCool) return null;
    const powerId = cooling ? data.oidCool : data.oidHeat;
    const power = cooling ? state.cool : state.heat;
    if (match[2] === 'stop') return power === false ? null : send(powerId, false);
    if (climateBlock(data, state, cooling)) return null;
    const contacts = ['oidWindow','oidWindow2','oidHeat','oidCool', ...(cooling ? ['oidTemp','oidCoolTarget'] : [])];
    if (contacts.some(k => configured(data[k]) && values[data[k] + '.ack'] === false)) return null;
    if (match[2] === 'start') {
        if (power !== false) return null;
        if (cooling && configured(data.oidCoolTarget) &&
            (state.coolTarget == null || state.coolTarget >= state.temp)) return null;
        return send(powerId, true);
    }
    const target = cooling ? state.coolTarget : state.heatTarget;
    const id = cooling ? data.oidCoolTarget : data.oidTarget;
    if (configured(id) && [data.oidHeat, data.oidCool].includes(id)) return null;
    if (target == null || values[id + '.ack'] === false) return null;
    const next = Math.round(target * 2 + (match[2] === 'plus' ? 1 : -1)) / 2;
    if (next < (numberOf(data.minTemp) ?? 12) || next > (numberOf(data.maxTemp) ?? 30)) return null;
    return send(id, next);
}

export function beaufort(kmh) {
    return kmh === null || kmh < 0 ? null :
        [1,6,12,20,29,39,50,62,75,89,103,118].filter(lo => kmh >= lo).length;
}

export function cameraUrl(input, base) {
    if (!input || typeof input !== 'string' || !input.trim()) return '';
    try {
        const url = new URL(input.trim(), base);
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return '';
        if (base.startsWith('https:') && url.protocol !== 'https:') return '';
        return url.href;
    } catch { return ''; }
}
