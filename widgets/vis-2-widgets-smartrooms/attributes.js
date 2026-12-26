import {assetById} from './catalog.js';
import {outdoorField} from './outdoor.js';
import {shapeField} from './editor.js';
import {names} from './shared.js';
import {levels} from './extras.js';
import {vacButtons} from './model.js';

// Keep translation keys local to this set. German is the initial UI language.
const de = {};
function label(key, value) {
    const id = 'smartrooms_' + key;
    de[id] = value;
    return id;
}
const field = (name, title, type = 'text', initial, props) => ({
    name, label:label(name, title), type,
    ...(initial === undefined ? {} : {default:initial}), ...props,
});
const oid = (name, title) => field('oid' + name, title, 'id', undefined, {noInit:true});
const number = (name, title, initial, min, max) => field(name, title, 'number', initial, {min,max});
const group = (name, title, fields) => ({name, label:label('section_' + name + '_' + fields[0].name, title), fields});
const link = (name, title) => field(name, title, 'views');
const channel = field('group', 'Filtergruppe', 'text', 'Haus');
const edge = (key, title) => [
    number(key + 'Edge', title + ' · Wand (0 = aus)', 0, 0, 32),
    number(key + 'Pos', title + ' · Position (%)', 50, 0, 100),
    number(key + 'Width', title + ' · Breite in % (0 = automatisch)', 0, 0, 96),
    oid(key[0].toUpperCase() + key.slice(1), title + ' · Kontakt'),
];

const room = [
    group('common', 'Raum', [
        field('roomName', 'Kurzname', 'text', 'Raum'), channel,
        field('allowControl', 'Steuerung erlauben', 'checkbox', false, {noBinding:true}),
        field('shape', 'Grundriss', 'custom', undefined, {component:shapeField, noBinding:true}),
        field('floorColor', 'Bodenfarbe', 'color', 'rgba(255,255,255,0)'),
        field('walls', 'Wände zeichnen', 'checkbox', true),
        field('wallColor', 'Wandfarbe', 'color', '#56615d'),
    ]),
    group('openings', 'Fenster und Tür', [...edge('window','Fenster 1'), ...edge('window2','Fenster 2'), ...edge('door','Tür'),
        field('doorFlip','Türanschlag wechseln','checkbox',false)]),
    group('lighting', 'Licht', [
        oid('Light', 'Licht · Status und Schalter'), oid('LightCmd', 'Separater Schaltbefehl (optional)'),
        ...names.flatMap((title, j) => {
            const n = j + 1;
            return [field('sceneName' + n, 'Szene ' + n + ' · Name', 'text', title),
                oid('Scene' + n, 'Szene ' + n + ' · Befehl'),
                field('sceneValue' + n, 'Szene ' + n + ' · Wert', 'text', 'true')];
        }),
    ]),
    group('temperature', 'Klima', [
        oid('Temp', 'Isttemperatur (°C)'), oid('Humidity', 'Luftfeuchte (%)'),
        oid('Heat', 'Heizen · Schalter'), oid('Target', 'Heizen · Solltemperatur'),
        oid('Cool', 'Kühlen · Schalter'), oid('CoolTarget', 'Kühlen · Solltemperatur'),
        number('coolLimit','Kühlen erst über (°C)',24, 5, 40),
        number('minTemp','Minimaler Sollwert (°C)',12, 0, 40), number('maxTemp','Maximaler Sollwert (°C)',30, 0, 40),
    ]),
    group('cleaner', 'Saugroboter', [
        oid('VacStatus','Status'), oid('VacProgress','Fortschritt (%)'),
        ...vacButtons.flatMap(k => [oid('Vac' + k, k + ' · Befehl'), field('vacValue' + k, k + ' · Wert', 'text', 'true')]),
    ]),
];
const header = [
    group('common', 'Kopfzeile', [channel, field('clock', 'Uhrzeit', 'checkbox', true),
        ...levels.map(k => link('view' + k, k + ' · Ansicht'))]),
    group('home', 'Hausstatus', [oid('Lights', 'Anzahl Lichter an'), oid('Windows', 'Anzahl offene Fenster'),
        oid('Laundry', 'Waschmaschine läuft'), oid('Minutes','Restzeit (Minuten)')]),
    group('menu', 'Menüpunkte', [1,2,3,4].flatMap(n => [
        field('menuName' + n, 'Eintrag ' + n + ' · Name'), link('menuView' + n, 'Eintrag ' + n + ' · Ansicht'),
    ])),
];
const wind = [group('common', 'Windrose', [
    oid('Direction','Wind aus (Grad)'), oid('Speed','Windgeschwindigkeit'), oid('Gust','Böen'),
    field('mps','Eingabe in m/s (sonst km/h)','checkbox',false),
])];
const camera = [group('common', 'Kamerabild', [
    field('cameraName','Name','text','Kamera'), field('url','Bild-URL'), oid('Url','Bild-URL aus Datenpunkt'),
    number('interval','Aktualisieren (Sekunden, 0 = aus)',0,0,3600), number('opacity','Deckkraft (%)',58,15,100),
])];

const outside = [
    group('common','Außenbereich',[
        field('motif','Motiv','custom','lime',{component:outdoorField,noBinding:true}),
        field('objectName','Bezeichnung'),
        number('rotation','Drehung (°)',0,-360,360),
        number('coverOpacity','Deckkraft (%)',100,10,100),
        field('mirror','Horizontal spiegeln','checkbox',false),
        field('stretch','Fläche ausfüllen','checkbox',false),
    ]),
    {...group('outsideLight','Außenleuchte',[
        oid('Lamp','Licht · Status und Schalter'),
        oid('LampCmd','Separater Schaltbefehl (optional)'),
        field('allowOutdoorControl','Leuchte schaltbar','checkbox',false,{noBinding:true}),
    ]),hidden:data=>assetById(data.motif)?.kind!=='lamp'},
    {...group('shading','Markise',[
        number('extension','Ausgefahren (%)',100,0,100),
        oid('Awning','Position 0–100 % (optional)'),
        field('reverse','Datenpunkt umkehren','checkbox',false),
    ]),hidden:data=>assetById(data.motif)?.kind!=='awning'},
];

function info(name, title, visAttrs, width, height, image, help) {
    const base = 'widgets/vis-2-widgets-smartrooms/';
    return {
        id:'tplSmartRooms' + name.slice(5), visSet:'vis-2-widgets-smartrooms',
        visSetLabel:label('set', 'SmartRooms'), visSetIcon:base + 'logo.svg', visSetColor:'#126b59',
        visName:name, visWidgetLabel:label(name, title), visAttrs,
        visPrev:base + image + '.svg', visHelp:label(name + '_help', help),
        visDefaultStyle:{width, height},
    };
}
export const metadata = {
    SmartOutdoor:info('SmartOutdoor','Außenobjekt',outside,108,108,'garden/lime',
        'Bäume, Mauern, Glasdächer, Markisen und Außenleuchten platzieren.'),
    SmartRoom:info('SmartRoom', 'Raum', room, 180, 145, 'logo', 'Raumform, Licht, Klima und Reinigung im Grundriss.'),
    SmartHeader:info('SmartHeader', 'Kopfzeile', header, 1080, 54, 'header', 'Etagen wechseln, Hausstatus und Raumfilter anzeigen.'),
    SmartWind:info('SmartWind', 'Windrose', wind, 185, 178, 'wind', 'Windrichtung, Geschwindigkeit, Böen und Beaufort.'),
    SmartCamera:info('SmartCamera', 'Kamera', camera, 174, 108, 'camera', 'Ein Kamerabild anzeigen und per Fingertipp vergrößern.'),
};
export const translations = {de, en:{...de}};
