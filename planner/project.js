import {assetById} from '../widgets/vis-2-widgets-smartrooms/catalog.js';
import {clamp,validShape} from '../widgets/vis-2-widgets-smartrooms/geometry.js';

export const W = 1280;
export const H = 800;
export const setName = 'vis-2-widgets-smartrooms';
export const backgroundFile = 'widgets/' + setName + '/grundlage.svg';
export const typeOf = item => item.tpl.slice('tplSmartRooms'.length);
export const byId = (plan,key) => plan.find(w=>w.key===key);
export const names = {Room:'Raum',Header:'Kopfzeile',Wind:'Windrose',Camera:'Kamera',Outdoor:'Außenobjekt'};

export function description(item) {
    const {data} = item;
    return data.roomName || data.objectName || data.cameraName || assetById(data.motif)?.label || names[typeOf(item)];
}

export function fitBox(rect) {
    const width=clamp(Math.round(rect.width),10,W);
    const height=clamp(Math.round(rect.height),10,H);
    return {
        left:clamp(Math.round(rect.left),0,W-width),
        top:clamp(Math.round(rect.top),0,H-height),width,height,
    };
}

// Suggested size for a new VIS widget. Initial coordinates are its centre.
export function makeWidget(key,type,x,y,motif) {
    const asset=assetById(motif);
    let params;
    switch(type) {
        case 'Outdoor':
            if(!asset) throw Error('Motiv fehlt.');
            params=[asset.width,asset.height,{motif,rotation:0,stretch:true,coverOpacity:100}];
            break;
        case 'Room':
            params=[180,145,{roomName:'Raum',walls:true,floorColor:'rgba(255,255,255,0)',wallColor:'#56615d',group:'Haus'}];
            break;
        case 'Wind': params=[180,160,{}];break;
        case 'Camera': params=[167,88,{cameraName:'Kamera',opacity:55}];break;
        case 'Header': params=[W,54,{group:'Haus',clock:true}]; x=W/2;y=27;break;
        default:throw Error('Widgettyp unbekannt.');
    }
    const [width,height,data]=params;
    const style=fitBox({left:x-width/2,top:y-height/2,width,height});
    return {key,tpl:'tplSmartRooms'+type,widgetSet:setName,data,style};
}

export function rotateRight(item) {
    const {style:s,data}=item;
    return {...item,data:{...data,rotation:((Number(data.rotation)||0)+450)%360},
        style:fitBox({left:s.left+(s.width-s.height)/2,top:s.top+(s.height-s.width)/2,width:s.height,height:s.width})};
}

export function alignBox(key,box,others,scale=1) {
    const out=fitBox(box), guides=[];
    for (const [pos,span,max] of [['left','width',W],['top','height',H]]) {
        const points=[0,max,max/2];
        for (const w of others) {
            if(w.key===key || w.tpl==='tplImage')continue;
            points.push(w.style[pos],w.style[pos]+w.style[span]);
        }
        let best=5/Math.max(.5,scale), line=null, result=out[pos];
        for(const candidate of [out[pos],out[pos]+out[span]]){
            for(const target of points){
                const delta=target-candidate;
                if(Math.abs(delta)<best && out[pos]+delta>=0 && out[pos]+delta+out[span]<=max){
                    best=Math.abs(delta);
                    result=out[pos]+delta;
                    line=target;
                }
            }
        }
        out[pos]=result;
        if(line!==null)guides.push({pos,at:line});
    }
    return {box:out,guides};
}

// The planner exchanges a VIS Widget[] layout, not a complete project.
// It cannot load arbitrary third-party widgets, scripts or external images.
// Device bindings stay in the VIS editor. They are never inferred from demos.
const fields = {
    Room:new Set(['roomName','group','shape','floorColor','walls','wallColor',
        'doorFlip','coolLimit','minTemp','maxTemp','sceneName1','sceneName2','sceneName3','sceneName4',
        ...['door','window','window2'].flatMap(k=>['Edge','Pos','Width'].map(s=>k+s))]),
    Header:new Set(['group','clock']),
    Camera:new Set(['cameraName','interval','opacity']),
    Wind:new Set(['mps']),
    Outdoor:new Set(['motif','objectName','rotation','coverOpacity','mirror','stretch','extension','reverse']),
};
function cleanWidget(w) {
    const invalid=()=>{throw Error('Bitte eine unveränderte Layoutdatei des SmartRooms-Planers öffnen.');};
    if (!w?.style || !w?.data || typeof w.tpl!=='string')invalid();
    const {left,top,width,height}=w.style;
    if (![left,top,width,height].every(Number.isFinite))invalid();
    const style=fitBox({left,top,width,height});
    if (w.tpl==='tplImage' && w.data.src===backgroundFile) {
        return {tpl:'tplImage',widgetSet:'basic',data:{src:backgroundFile,stretch:true,allowUserInteractions:false},style};
    }
    const type=typeOf(w);
    if(w.tpl!=='tplSmartRooms'+type || !Object.hasOwn(fields,type) || w.widgetSet!==setName)invalid();
    const data={};
    for (const k of fields[type]) {
        if(!Object.hasOwn(w.data,k))continue;
        const v=w.data[k];
        if(!['boolean','number','string'].includes(typeof v))invalid();
        if(typeof v==='number'&&!Number.isFinite(v))invalid();
        if(typeof v==='string' && (v.length>768 || /[{}<>]/.test(v)))invalid();
        if(k==='shape'){
            let shape;
            try {shape=JSON.parse(v);} catch {invalid();}
            if (!validShape(shape))invalid();
        }
        if((k==='floorColor'||k==='wallColor') && !/^#[0-9a-f]{6}$|^rgba\(255,255,255,0\)$/i.test(v))invalid();
        data[k]=v;
    }
    if(type==='Outdoor' && !assetById(data.motif))invalid();
    if(type==='Room')data.allowControl=false;
    if(type==='Outdoor' && assetById(data.motif).kind==='lamp')data.allowOutdoorControl=false;
    return {tpl:w.tpl,data,style,widgetSet:setName};
}

export function toVIS(items) {
    return items.map(cleanWidget);
}

export function fromVIS(raw) {
    if(!Array.isArray(raw) || raw.length>400 || raw.some((w,i)=>w?.tpl==='tplImage'&&i!==0))
        throw Error('Das ist keine passende SmartRooms-Layoutdatei (maximal 400 Widgets).');
    if (raw.some(w=>w?.js || w?.css || Object.keys(w?.data||{}).some(k=>k.startsWith('oid') ||
        k==='url'||k==='src'&&w.tpl!=='tplImage'))) {
        throw Error('Diese Datei enthält Datenpunkte, externe Quellen oder Skripte. Bitte nur Layouts aus dem Planer öffnen.');
    }
    return raw.map((w,key)=>({...cleanWidget(w),key}));
}
