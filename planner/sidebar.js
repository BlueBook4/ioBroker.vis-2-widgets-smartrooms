import {h, React, icon} from '../widgets/vis-2-widgets-smartrooms/shared.js';
import {metadata,translations} from '../widgets/vis-2-widgets-smartrooms/attributes.js';
import {Drawing,Gallery} from '../widgets/vis-2-widgets-smartrooms/outdoor.js';
import {assetById,assets} from '../widgets/vis-2-widgets-smartrooms/catalog.js';
import {typeOf,description,names,W,H} from './project.js';

const paths={
    copy:'M5 5V3h12v4M3 5h4v12H3zM8 8h13v13H8z',
    duplicate:'M3 16V3h13v4M8 8h13v13H8zM14.5 11v7m-3.5-3.5h7',
    file:'M3 6V4h7l3 3h7v4M2 9h20l-3 11H4Z',
    download:'M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5',
    tree:'M12 15v7m-5 0h10M6 17a4 4 0 0 1-2-7 5 5 0 0 1 4-5 4 4 0 0 1 8 0 5 5 0 0 1 4 5 4 4 0 0 1-2 7z',
    plan:'M3 3h18v18H3zM3 11h7V3M10 15v6M15 11h6',
    ruler:'M4 6h16M4 3v6M20 3v6M4 14h16v6H4zM8 14v2m4-2v3m4-3v2',
    layers:'M3 7l9-5 9 5-9 5zM3 12l9 5 9-5M3 17l9 5 9-5',
    wind:'M3 8h10a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2.5-2.5M4 16h10a3 3 0 1 1-3 3',
    bar:'M2 5h20v14H2zM2 10h20M6 7.5h.2M9 7.5h.2',
    undo:'M3 10h10a7 7 0 0 1 7 7v2M9 4l-6 6 6 6',
    redo:'M21 10H11a7 7 0 0 0-7 7v2M15 4l6 6-6 6',
    rotate:'M4 11a8 8 0 1 0 3-6L4 8M4 3v6h6',
    trash:'M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7',
    fit:'M4 9V4h5M15 4h5v5M4 15v5h5m6 0h5v-5',
    arrow:'M9 5l7 7-7 7',up:'M5 14l7-7 7 7M5 19h14',down:'M5 10l7 7 7-7M5 5h14',
    show:'M2 12Q12-4 22 12Q12 28 2 12zM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
    grid:'M8 3v18M16 3v18M3 8h18M3 16h18',pointer:'M4 3l16 8-7 2-3 7z',
    picture:'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M16 8h.4',
    new:'M5 2h10l4 4v16H5zM9 13h6m-3-3v6',
};
export function sym(name,size=18){
    if (!paths[name]) return icon(name,size);
    return h('svg',{width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',
        strokeLinecap:'round',strokeLinejoin:'round',strokeWidth:1.75,'aria-hidden':true},h('path',{d:paths[name]}));
}
export function button(text,symbol,action,options={},withText=true) {
    return h('button',{type:'button',title:text,'aria-label':text,onClick:action,...options},
        symbol&&sym(symbol),withText&&h('span',null,text));
}
const labels=translations.de;
const kinds={Room:'plan',Outdoor:'tree',Wind:'wind',Header:'bar',Camera:'Kamera'};

function Numeric({label,number,change,min=0,max=100}) {
    const [draft,setDraft]=React.useState(null);
    const apply=()=>{
        if(draft!==null&&draft!==''&&Number.isFinite(+draft)){
            const value=Math.min(max,Math.max(min,Math.round(+draft)));
            if(number!==value)change(value);
        }
        setDraft(null);
    };
    return h('label',{className:'ed-number'},label,
        h('input',{type:'number',min,max,step:1,value:draft??number,
            onChange:e=>setDraft(e.target.value),onBlur:apply,
            onKeyDown:e=>{if(e.key==='Enter')e.currentTarget.blur();if(e.key==='Escape')setDraft(null);}}));
}

function Slider({text,value,min,max,unit,change}) {
    return h('label',{className:'ed-slider'},h('span',null,text,h('output',null,value+' '+unit)),
        h('input',{type:'range',min,max,step:1,value,onChange:e=>change(+e.target.value)}));
}
function check(label,checked,change) {
    return h('label',{className:'ed-check'},label,
        h('input',{type:'checkbox',checked:!!checked,onChange:e=>change(e.target.checked)}));
}
function EditorField({field,item,patch}){
    const data=item.data,name=field.name,label=labels[field.label];
    const v=data[name]??field.default??'';
    const set=value=>patch({[name]:value},name);
    if(field.type==='id'||field.type==='views'||['allowControl','allowOutdoorControl','url','interval'].includes(name))return null;
    if(field.type==='custom')return h('div',{className:'ed-custom'},
        field.component(field,data,changes=>patch(changes),{disabled:false,selectedWidget:item}));
    if(field.type==='checkbox')return check(label,v,set);
    if(field.type==='color'){
        const hex=String(v).startsWith('#')?v:null;
        return h('label',{className:'ed-color'},label,
            h('span',null,h('strong',null,hex?hex.toUpperCase():'Transparent'),
                h('input',{type:'color',value:hex||'#eee4d0',onChange:e=>set(e.target.value)})),
            name==='floorColor'&&hex&&button('Durchsichtig','Schließen',e=>{e.preventDefault();set('rgba(255,255,255,0)');},{},false));
    }
    if(field.type==='number'){
        if(name==='rotation'||['extension','coverOpacity','opacity'].includes(name)){
            return h(Slider,{text:label.split(' (')[0],min:name==='rotation'?0:field.min,
                max:field.max,value:name==='rotation'?(+v+360)%360:v,unit:name==='rotation'?'°':'%',change:set});
        }
        return h(Numeric,{label,number:v,change:set,min:field.min,max:field.max});
    }
    return h('label',{className:'ed-text'},label,
        h('input',{type:'text',value:v,maxLength:42,placeholder:name==='objectName'?description(item):'',
            onChange:e=>set(e.target.value.replace(/[{}<>]/g,''))}));
}

function Properties({item,amend,setBox,perform,toggleLight,light}) {
    const {style,data}=item,type=typeOf(item);
    const info=metadata['Smart'+type];
    const f=info.visAttrs.flatMap(g=>g.fields);
    const field=name=>h(EditorField,{key:name,field:f.find(x=>x.name===name),item,patch:amend});
    const asset=assetById(data.motif);
    const room=type==='Room';
    return h('div',{className:'ed-properties'},
        h('div',{className:'ed-prop-top'},
            h('span',null,sym(kinds[type],20),names[type]),
            h('div',null,
                type==='Outdoor'&&button('90° drehen','rotate',()=>perform('rotate'),{},false),
                button('Duplizieren','duplicate',()=>perform('duplicate'),{},false),
                button('Löschen','trash',()=>perform('remove'),{className:'ed-danger'},false))),
        h('div',{className:'ed-fields'},
            room&&field('roomName'),
            room&&field('shape'),
            asset&&field('motif'),
            asset?.kind==='lamp'&&check('Licht in der Vorschau',light,toggleLight),
            asset?.kind==='awning'&&field('extension'),
            type==='Camera'&&field('cameraName'),
            type==='Camera'&&field('opacity'),
            type==='Wind'&&field('mps'),
            type==='Header'&&field('group'),
            type==='Header'&&field('clock'),
            h('div',{className:'ed-bounds'},[['left','X',0,W-style.width],['top','Y',0,H-style.height],
                ['width','Breite',10,W],['height','Höhe',10,H]].map(([k,label,min,max])=>
                h(Numeric,{key:k,label,min,max,number:style[k],change:value=>setBox({...style,[k]:value})}))),
            asset&&field('rotation'),asset&&field('coverOpacity'),asset&&field('mirror'),asset&&field('stretch'),
            asset&&field('objectName'),
            room&&field('floorColor'),room&&field('walls'),room&&data.walls!==false&&field('wallColor'),
            room&&h('details',null,h('summary',null,'Fenster und Tür'),
                h('div',{className:'ed-stack'},info.visAttrs[1].fields.map(v=>field(v.name)))),
            room&&h('details',null,h('summary',null,'Lichtszenen und Raumklima'),
                h('div',{className:'ed-stack'},['group','sceneName1','sceneName2','sceneName3','sceneName4',
                    'coolLimit','minTemp','maxTemp'].map(field))),
            h('div',{className:'ed-pair'},button('Nach vorn','up',()=>perform('front')),button('Nach hinten','down',()=>perform('back'))),
            h('small',null,'Alle Maße in Pixeln. Geräte und Datenpunkte ordnest du in VIS-2 zu.')));
}

function Layers({plan,current,pick}) {
    const [search,filter]=React.useState('');
    const list=plan.filter(i=>i.tpl!=='tplImage' && description(i).toLowerCase().includes(search.toLowerCase())).reverse();
    return h('div',{className:'ed-layers'},
        h('input',{type:'search',placeholder:'Objekt suchen','aria-label':'Objekt suchen',value:search,onChange:e=>filter(e.target.value)}),
        list.map(item=>h('button',{type:'button',key:item.key,onClick:()=>pick(item.key),'aria-pressed':item.key===current},
            typeOf(item)==='Outdoor'?h('span',null,h(Drawing,{asset:assetById(item.data.motif),light:true})):sym(kinds[typeOf(item)],20),
            h('b',null,description(item)),h('small',null,item.style.left+' / '+item.style.top))),
        !list.length && h('p',null,'Keine passenden Objekte.'));
}

export function Inspector(props) {
    const {view,setView,item,armed,arm,dragArt}=props;
    return h('aside',{className:'ed-side'},
        h('div',{className:'ed-tabs'},
            [['gallery','Motive','tree'],['props','Objekt','ruler'],['layers','Ebenen','layers']].map(([key,title,icon])=>
                button(title,icon,()=>setView(key),{key,disabled:key==='props'&&!item,'aria-pressed':view===key}))),
        h('div',{className:'ed-scroll',key:view+(view==='props'&&item?item.key:'')},
            view==='gallery'&&h('div',{className:'sr-ui ed-gallery'},
                h('div',{className:'ed-side-title'},h('strong',null,'Außenbereich'),h('small',null,assets.length+' Motive')),
                h(Gallery,{current:armed?.id,action:'Platzieren',select:arm,draggable:a=>({
                    draggable:true,onDragStart:e=>dragArt(e,a),onDragEnd:()=>arm(null),
                })})),
            view==='props'&&item&&h(Properties,props),
            view==='layers'&&h(Layers,props)));
}
