import {h, React, Modal, icon, blocked} from './shared.js';
import {configured, numberOf, read, asSwitch} from './model.js';
import {assets, families, assetById, assetFile} from './catalog.js';
import {clamp} from './geometry.js';

// Never derive a path from arbitrary project input.
export function artSource(asset, on) {
    return new URL('./garden/' + assetFile(asset,on), import.meta.url).href;
}

export function exteriorState(data, values = {}) {
    const asset = assetById(data.motif ?? 'lime');
    const light = asset?.kind === 'lamp' ? asSwitch(read(values,data.oidLamp)) : null;
    const motor = asset?.kind === 'awning' && configured(data.oidAwning);
    const raw = motor ? numberOf(read(values,data.oidAwning)) : numberOf(data.extension) ?? 100;
    const extension = raw == null ? null : clamp(motor && data.reverse ? 100-raw : raw,0,100);
    return {
        asset, light, extension, angle:clamp(numberOf(data.rotation) ?? 0,-360,360),
        mirror:data.mirror === true, stretch:data.stretch === true,
        opacity:clamp(numberOf(data.coverOpacity) ?? 100,10,100)/100,
    };
}

// A garden light needs a known status, explicit write permission and
// an intentional on/off choice. A motor position is always read-only.
export function lampCommand(data, values, desired, locked = false) {
    if (locked || data.allowOutdoorControl !== true || typeof desired !== 'boolean') return null;
    const {asset,light} = exteriorState(data,values);
    if (asset?.kind !== 'lamp' || light == null || light === desired ||
        !configured(data.oidLamp) || values[data.oidLamp + '.ack'] === false) return null;
    return {id:configured(data.oidLampCmd) ? data.oidLampCmd : data.oidLamp,value:desired};
}

export function outdoorSize(asset, angle) {
    const radians = (angle % 360)*Math.PI/180;
    const c = Math.abs(Math.cos(radians)), s = Math.abs(Math.sin(radians));
    return {
        width:Math.round((asset.width*c+asset.height*s)*100)/100,
        height:Math.round((asset.height*c+asset.width*s)*100)/100,
    };
}

export function Drawing({asset, light=false, extension=100, angle=0, opacity=1, mirror=false, stretch=false}) {
    if (!asset) return null;
    const {width:w, height:hgt} = asset;
    const bounds = outdoorSize(asset,angle);
    const awning = asset.kind === 'awning';
    const end = awning ? (extension ?? 0)/100 : 1;
    const transform = 'translate(' + bounds.width/2 + ' ' + bounds.height/2 + ') rotate(' + angle +
        ') scale(' + (mirror?-1:1) + ' 1) translate(' + (-w/2) + ' ' + (-hgt/2) + ')';
    const url = artSource(asset,light === true);
    return h('svg',{viewBox:'0 0 '+bounds.width+' '+bounds.height,width:'100%',height:'100%',
        preserveAspectRatio:stretch?'none':'xMidYMid meet',style:{opacity},'aria-hidden':true},
        h('g',{transform},
            end>0 && h('image',{href:url,width:w,height:hgt*(awning? .08+.92*end:1),preserveAspectRatio:'none'}),
            awning && h('rect',{x:2,y:1,width:w-5,height:4,rx:1.5,fill:'#374e50',stroke:'#9baead'}),
            awning && extension==null && h('text',{x:w/2,y:22,textAnchor:'middle',fill:'#294545',
                fontSize:15,fontWeight:700},'–')));
}

function LampMenu({widget, close}) {
    const [error,setError] = React.useState(false);
    const {rxData:data,values} = widget.state;
    const {asset,light} = exteriorState(data, values);
    const request = desired => lampCommand(widget.state.rxData,widget.state.values || {},desired,
        blocked(widget) || typeof widget.props.context.setValue !== 'function');
    const write = async desired => {
        const cmd = request(desired);
        if (!cmd) return;
        try {
            await widget.props.context.setValue(cmd.id,cmd.value);
            close();
        } catch { setError(true); }
    };
    return h(Modal,{title:data.objectName || asset.label,close},
        h('div',{className:'sr-row'},[false,true].map(value=>h('button',{key:String(value),type:'button',
            className:'sr-btn'+(light===value?' sr-green':''),'aria-pressed':light===value,
            disabled:!request(value),onClick:()=>write(value)},
            icon(value?'Licht':'Strom',20),value?'An':'Aus'))),
        light==null && h('small',null,'Lichtstatus fehlt'),
        values?.[data.oidLamp+'.ack']===false && h('small',null,'Bestätigung ausstehend'),
        error && h('small',{role:'alert'},'Schaltbefehl konnte nicht gesendet werden.'));
}

export function SmartOutdoor({widget}) {
    const [open,show] = React.useState(false);
    const {rxData:data,values} = widget.state;
    const state = exteriorState(data, values);
    const {asset,light} = state;
    if (!asset) return null;
    const interactive = asset.kind==='lamp' && !blocked(widget) &&
        data.allowOutdoorControl===true && configured(data.oidLamp);
    const name = data.objectName || asset.label;
    return h('div',{className:'sr-ui sr-land',role:interactive?undefined:'img',
        'aria-label':interactive?undefined:name},
        h(Drawing,state),
        interactive && h('button',{className:'sr-light-target',type:'button',
            'aria-haspopup':'dialog','aria-label':name+(light==null?' · Status fehlt':light?' · an':' · aus'),
            onClick:e=>{e.stopPropagation();show(true);}}),
        interactive && open && h(LampMenu,{widget,close:()=>show(false)}));
}

export function Gallery({current, select, title, action, draggable}) {
    const [category,setCategory] = React.useState(assetById(current)?.group || families[0]);
    const [term,search] = React.useState('');
    const query = term.trim().toLocaleLowerCase('de');
    const results = assets.filter(a=>query ? (a.label+' '+a.group).toLocaleLowerCase('de').includes(query)
        : a.group===category);
    return h('div',{className:'sr-gallery'},
        h('input',{type:'search',placeholder:'Motive suchen',value:term,'aria-label':'Motive suchen',
            onChange:e=>search(e.target.value)}),
        h('div',{className:'sr-groups'},families.map(g=>h('button',{key:g,type:'button',
            'aria-pressed':!query&&category===g,onClick:()=>{setCategory(g);search('');}},g))),
        title && h('p',null,title),
        h('div',{className:'sr-thumbs'},results.map(a=>{
            const selected=a.id===current;
            return h('button',{className:'sr-tile',key:a.id,type:'button','aria-pressed':selected,
                title:(action || 'Auswählen')+' · '+a.label,'data-art':a.id,onClick:()=>select(a),
                ...(draggable?.(a)||{})},
                h('span',{className:'sr-thumb'+(a.kind==='lamp'?' sr-night':'')},
                    h(Drawing,{asset:a,light:true})),a.label);
        })),
        !results.length && h('p',{role:'status'},'Kein passendes Motiv gefunden.'));
}

function Picker({raw,onSave,disabled}) {
    const [open,show] = React.useState(false);
    const asset = assetById(raw || 'lime');
    return h('div',{className:'sr-ui sr-edit'},
        h('button',{type:'button',className:'sr-btn sr-pick',disabled,onClick:()=>show(true)},
            h('span',{className:'sr-thumb'},h(Drawing,{asset,light:true})),
            h('span',null,h('strong',null,asset?.label || 'Motiv auswählen'),h('small',null,'Motiv wechseln'))),
        open && h(Modal,{title:'Außenbereich',close:()=>show(false),extra:'sr-palette'},
            h(Gallery,{current:asset?.id,title:'Ein Motiv auswählen. Größe und Position bestimmst du im Grundriss.',
                select:a=>{if(!disabled)onSave(a.id);show(false);}})));
}

export function outdoorField(field,data,onDataChange,props) {
    return h(Picker,{raw:data[field.name],disabled:props?.disabled,onSave:value=>{
        const current = assetById(data[field.name]);
        const next = assetById(value);
        if (!next) return;
        const patch = {[field.name]:value};
        if (current?.kind!==next.kind) patch.allowOutdoorControl = false;
        onDataChange(patch);
    }});
}
