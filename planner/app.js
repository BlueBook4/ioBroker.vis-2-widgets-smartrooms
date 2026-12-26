import {h, React, Modal} from '../widgets/vis-2-widgets-smartrooms/shared.js';
import {assetById} from '../widgets/vis-2-widgets-smartrooms/catalog.js';
import {Drawing} from '../widgets/vis-2-widgets-smartrooms/outdoor.js';
import {W,H,byId,names,description,typeOf,fitBox,alignBox,makeWidget,rotateRight,toVIS,fromVIS} from './project.js';
import {button,Inspector,sym} from './sidebar.js';
import {simulate,simulateCommand,StageWidget} from './preview.js';

const {useState,useEffect,useLayoutEffect,useRef,useMemo}=React;
const posNames={tl:['left','top'],tr:['right','top'],bl:['left','bottom'],br:['right','bottom']};

function saveFile(filename,body) {
    const link=document.createElement('a');
    link.download=filename;
    const url=URL.createObjectURL(new Blob([body],{type:'application/json'}));
    link.href=url;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),2000);
}

function FileMenu({close,reset,blank,load,chooseImage,clearImage,image}) {
    return h(Modal,{title:'Grundriss',close},
        h('p',null,'Änderungen bleiben bis zum Neuladen im Browser. Sichere deinen Entwurf vorher über „VIS-Export“.'),
        button('SmartRooms-Layout öffnen','file',load,{className:'sr-btn sr-green'}),
        button('Eigenes Bild als Zeichenhilfe','picture',chooseImage,{className:'sr-btn'}),
        image && button('Zeichenhilfe entfernen','Schließen',clearImage,{className:'sr-btn'}),
        h('small',null,'PNG, JPG oder WebP bleibt lokal. Beim Export legst du das Bild selbst als VIS-Hintergrund fest.'),
        h('div',{className:'sr-row'},button('Leerer Plan','new',blank,{className:'sr-btn'}),
            button('Beispiel laden','undo',reset,{className:'sr-btn'})));
}

function ExportMenu({close,plan,image}) {
    const [message,setMessage]=useState('');
    const [manual,setManual]=useState(false);
    const items=toVIS(image?plan.filter(i=>i.tpl!=='tplImage'):plan);
    const json=JSON.stringify(items,null,2);
    const copy=async()=>{
        try {
            await navigator.clipboard.writeText(json);
            setMessage('Layout kopiert. In VIS-2 unter „Widgets importieren“ einfügen.');
        } catch {setManual(true);}
    };
    return h(Modal,{title:'VIS-Export',close},
        h('strong',null,items.length+' Widgets · '+W+' × '+H+' px'),
        h('p',null,'In einer leeren VIS-2-Ansicht „Widgets importieren“ öffnen und den JSON-Inhalt einfügen. SmartRooms 0.2.0 muss installiert sein.'),
        image&&h('p',null,'Die lokale Zeichenhilfe bleibt auf diesem Gerät. Lege sie in VIS-2 separat hinter die Widgets.'),
        h('small',null,'Die Vorlage enthält keine Beispieldaten oder Schaltfreigaben. Datenpunkte richtest du anschließend in VIS-2 ein.'),
        button('Layout als JSON speichern','download',()=>saveFile('SmartRooms-Grundriss.json',json),{className:'sr-btn sr-green',disabled:!items.length}),
        button('JSON kopieren','duplicate',copy,{className:'sr-btn',disabled:!items.length}),
        message&&h('small',{role:'status'},message),
        manual&&h('textarea',{'aria-label':'JSON zum Kopieren',readOnly:true,rows:4,value:json,autoFocus:true,
            onFocus:e=>e.target.select()}));
}

function Planner({sample,version,logo,background}) {
    const [doc,store]=useState(()=>({items:fromVIS(sample),picture:null}));
    const plan=doc.items;
    const [current,focus]=useState(null);
    const item=byId(plan,current);
    const [view,setView]=useState('gallery');
    const [armed,arm]=useState(null);
    const [ghost,setGhost]=useState(null);
    const [drawer,open]=useState(null);
    const [demo,enableDemo]=useState(true);
    const [runtime,run]=useState(false);
    const [changes,change]=useState({});
    const [past,setPast]=useState([]),[future,setFuture]=useState([]);
    const [zoom,setZoom]=useState(1),[fit,adjust]=useState(.67);
    const [snap,enableSnap]=useState(true);
    const [guides,showGuides]=useState([]);
    const [toast,tell]=useState('');
    const next=useRef(1000);
    const viewport=useRef(null),sheet=useRef(null),drag=useRef(null);
    const jsonFile=useRef(null),imageFile=useRef(null),timer=useRef(null);
    const history=useRef({key:null,when:0});
    const scale=zoom*fit;
    const preview=useMemo(()=>simulate(plan,changes,demo),[plan,changes,demo]);
    const currentLamp=item?preview.widgets.get(item.key)?.oidLamp:null;
    const light=preview.values[currentLamp+'.val']===true;
    const notify=s=>{
        clearTimeout(timer.current);tell(s);timer.current=setTimeout(()=>tell(''),3800);
    };
    const context={instance:'0',projectName:'SmartRooms',disableInteraction:!runtime,
        setValue:(id,value)=>change(c=>simulateCommand(c,id,value)),
        changeView:()=>notify('Weitere Etagen verknüpfst du im VIS-Editor.')};

    function remember(snapshot,mergeKey) {
        const last=history.current;
        if(!mergeKey || mergeKey!==last.key || Date.now()-last.when>600)
            setPast(list=>[...list.slice(-49),snapshot]);
        setFuture([]);
        history.current={key:mergeKey,when:Date.now()};
    }
    function commit(items,mergeKey) {
        remember(doc,mergeKey);
        store({...doc,items});
    }
    function unarm() {arm(null);setGhost(null);}
    function pick(key) {
        unarm();
        focus(key);
        setView(key==null?'gallery':'props');
    }
    function section(key) {
        unarm();
        setView(key);
    }
    function undo(redo=false) {
        const list=redo?future:past;
        if (!list.length||drag.current) return;
        const previous=list[list.length-1];
        history.current.key=null;
        if(redo){
            setPast(p=>[...p,doc]);setFuture(list.slice(0,-1));
        } else {
            setFuture(p=>[...p,doc]);setPast(list.slice(0,-1));
        }
        store(previous);
        if (!byId(previous.items,current)) pick(null);
        unarm();
    }
    function amend(patch,key) {
        commit(plan.map(w=>w===item?{...w,data:{...w.data,...patch}}:w),key?current+'-'+key:null);
    }
    function setBox(box,mergeKey) {
        commit(plan.map(w=>w===item?{...w,style:fitBox(box)}:w),mergeKey);
    }
    function addAt(type,x,y,art) {
        if(plan.length>=400){notify('Dieser Plan hat bereits 400 Widgets.');return;}
        const fresh=makeWidget(next.current++,type,x,y,art?.id);
        commit([...plan,fresh]);
        pick(fresh.key);
    }
    function add(type) {
        const box=viewport.current.getBoundingClientRect();
        const [x,y]=locate({clientX:box.left+box.width/2,clientY:box.top+box.height/2});
        addAt(type,x,y);
    }
    function perform(action) {
        if(!item||runtime)return;
        const others=plan.filter(w=>w.key!==current);
        if(action==='remove'){
            commit(others);
            pick(null);
        } else if(action==='duplicate'){
            if(plan.length>=400){notify('Dieser Plan hat bereits 400 Widgets.');return;}
            const r=item.style, id=next.current++;
            const style=fitBox({...r,left:r.left+r.width+24>W?r.left-24:r.left+24,top:r.top+r.height+24>H?r.top-24:r.top+24});
            commit([...plan,{...item,key:id,style,data:{...item.data}}]);
            pick(id);
        } else if(action==='rotate'&&typeOf(item)==='Outdoor'){
            commit(plan.map(w=>w===item?rotateRight(item):w));
        } else if(action==='front'){
            commit([...others,item]);
        } else if(action==='back'){
            others.splice(others[0]?.tpl==='tplImage'?1:0,0,item);
            commit(others);
        }
    }

    function locate(e) {
        const page=sheet.current.getBoundingClientRect();
        return [(e.clientX-page.left)*W/page.width,(e.clientY-page.top)*H/page.height];
    }
    function pointerDown(e,w,corner=null) {
        if(runtime||e.button!==0||drag.current)return;
        const [x,y]=locate(e);
        e.stopPropagation();
        if (armed) {addAt('Outdoor',x,y,armed);return;}
        if(!w) {pick(null);return;}
        e.preventDefault();
        drag.current={id:e.pointerId,x,y,w,corner,doc,moved:false};
        sheet.current.setPointerCapture?.(e.pointerId);
        pick(w.key);
    }
    function pointerMove(e) {
        const d=drag.current;
        if(runtime)return;
        if(armed && !d){
            const [x,y]=locate(e);
            setGhost({x,y,art:armed});
            return;
        }
        if(!d||d.id!==e.pointerId)return;
        const [x,y]=locate(e);
        const dx=Math.round(x-d.x),dy=Math.round(y-d.y);
        if(!d.moved&&Math.hypot(dx,dy)*scale<2)return;
        d.moved=true;
        const box={...d.w.style};
        let result;
        if(d.corner) {
            const [horiz,vert]=posNames[d.corner];
            const right=box.left+box.width,bottom=box.top+box.height;
            if(horiz==='left'){
                box.left=Math.max(0,Math.min(right-10,box.left+dx));
                box.width=right-box.left;
            }else box.width=Math.min(W-box.left,box.width+dx);
            if(vert==='top'){
                box.top=Math.max(0,Math.min(bottom-10,box.top+dy));
                box.height=bottom-box.top;
            }else box.height=Math.min(H-box.top,box.height+dy);
        } else {
            box.left+=dx;box.top+=dy;
            if(snap&&!e.shiftKey)result=alignBox(d.w.key,box,d.doc.items,scale);
        }
        showGuides(result?.guides||[]);
        store({...d.doc,items:d.doc.items.map(prev=>prev.key===d.w.key?
            {...prev,style:result?.box||fitBox(box)}:prev)});
    }
    function pointerUp(e,cancel=false) {
        const d=drag.current;
        if(!d || d.id!==e.pointerId)return;
        drag.current=null;
        showGuides([]);
        if(cancel)store(d.doc);
        else if(d.moved)remember(d.doc);
    }
    function dragArt(e,a) {
        e.dataTransfer.setData('application/x-smartrooms',a.id);
        e.dataTransfer.setData('text/plain',a.label);
        e.dataTransfer.effectAllowed='copy';
        arm(a);
    }
    function drop(e) {
        e.preventDefault();
        const art=assetById(e.dataTransfer?.getData('application/x-smartrooms'));
        if(!art || runtime)return;
        const [x,y]=locate(e);
        addAt('Outdoor',x,y,art);
    }

    function reset(items,picture=null) {
        remember(doc);
        store({items,picture});
        change({});
        pick(null);
        open(null);
        setZoom(1);
    }
    async function readLayout(e) {
        const input=e.target,file=input.files[0];
        input.value='';
        if(!file)return;
        try{
            if(file.size>2e6)throw Error('Die Layoutdatei ist zu groß.');
            reset(fromVIS(JSON.parse(await file.text())));
            notify('Layout geladen.');
        } catch(error) {
            open(null);
            notify(error instanceof SyntaxError?'Die JSON-Datei ist unvollständig.':error.message);
        }
    }
    async function readImage(e) {
        const input=e.target,file=input.files[0];
        input.value='';
        if(!file)return;
        open(null);
        try{
            if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12e6)throw Error();
            const pic=await new Promise((ok,fail)=>{
                const fileReader=new FileReader();
                fileReader.onload=()=>ok(fileReader.result);
                fileReader.onerror=fail;
                fileReader.readAsDataURL(file);
            });
            const img=new Image();
            img.src=pic;await img.decode();
            remember(doc);
            store({...doc,picture:pic});
            notify('Bild lokal hinterlegt. Es wird nicht mit exportiert.');
        }catch {notify('Bitte ein gültiges PNG-, JPG- oder WebP-Bild bis 12 MB wählen.');}
    }

    useLayoutEffect(()=>{
        const resize=()=>{
            const root=viewport.current;
            if(root)adjust(Math.max(.12,Math.min((root.clientWidth-32)/W,(root.clientHeight-32)/H)));
        };
        const observer=new ResizeObserver(resize);
        observer.observe(viewport.current);resize();
        return ()=>observer.disconnect();
    },[]);
    useLayoutEffect(()=>{
        const box=item?.style??{left:0,top:0,width:W,height:H};
        const v=viewport.current;
        v.scrollLeft=zoom>1?(box.left+box.width/2)*scale-v.clientWidth/2:0;
        v.scrollTop=zoom>1?(box.top+box.height/2)*scale-v.clientHeight/2:0;
    },[zoom,runtime]);

    useEffect(()=>{
        const keyDown=e=>{
            if(drawer||document.querySelector('dialog[open]') ||
                ['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;
            if(e.key==='Escape'){
                if(drag.current)pointerUp({pointerId:drag.current.id},true);
                else if(runtime){setZoom(1);run(false);}
                else if (armed)unarm();else pick(null);
            }
            if(runtime||drag.current)return;
            const key=e.key.toLowerCase(),shortcut=e.ctrlKey||e.metaKey;
            if(shortcut&&(key==='z'||key==='y')){
                e.preventDefault();undo(key==='y'||e.shiftKey);return;
            }
            if(!item)return;
            if(shortcut&&key==='d'){e.preventDefault();perform('duplicate');return;}
            if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();perform('remove');return;}
            const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
            if(delta){
                e.preventDefault();
                const d=e.shiftKey?10:1;
                setBox({...item.style,left:item.style.left+d*delta[0],top:item.style.top+d*delta[1]},'key-'+item.key);
            }
        };
        window.addEventListener('keydown',keyDown);
        return ()=>window.removeEventListener('keydown',keyDown);
    });
    const quiet=(title,symbol,cb,options={})=>button(title,symbol,cb,options,false);
    const launch=flag=>{setZoom(1);unarm();run(flag);};
    const nodes=plan.filter(i=>i.tpl!=='tplImage');
    const scene=doc.picture || (plan[0]?.tpl==='tplImage'?background:'');
    const hud=armed?'Jetzt „'+armed.label+'“ im Plan platzieren':item?description(item):'Erdgeschoss';
    const choose=a=>{setGhost(null);arm(armed?.id===a?.id?null:a);};
    const bar=h('header',{className:'ed-header'},
        h('div',{className:'ed-brand'},h('img',{src:logo,alt:'',width:34,height:34}),
            h('div',null,h('strong',null,'SmartRooms'),h('small',null,'Grundrissplaner · '+version))),
        h('div',{className:'ed-switch'},button('Bearbeiten','edit',()=>launch(false),{'aria-pressed':!runtime}),
            button('Vorschau','show',()=>launch(true),{'aria-pressed':runtime})),
        h('div',{className:'ed-actions'},
            !runtime&&button('Datei','file',()=>open('file')),
            button('VIS-Export','download',()=>open('export'),{className:'ed-primary',disabled:!nodes.length})));
    const rail=h('nav',{className:'ed-rail','aria-label':'Widgets hinzufügen'},
        button('Garten','tree',()=>section('gallery'),{'aria-pressed':view==='gallery'}),
        [['Room','plan','Raum'],['Wind','wind','Wind'],['Camera','Kamera','Kamera'],['Header','bar','Leiste']].map(([type,sym,text])=>
            button(text,sym,()=>add(type),{key:type,title:names[type]+' einfügen','aria-label':names[type]+' einfügen'})));
    const tools=h('div',{className:'ed-tools'},
        !runtime&&quiet('Rückgängig','undo',()=>undo(),{disabled:!past.length}),
        !runtime&&quiet('Wiederholen','redo',()=>undo(true),{disabled:!future.length}),
        !runtime&&quiet('Kanten einrasten · mit Umschalt vorübergehend aus','grid',()=>enableSnap(!snap),{'aria-pressed':snap}),
        h('span',{className:'ed-project-name'},'Erdgeschoss'),
        h('div',{className:'ed-zoom'},quiet('Verkleinern','Minus',()=>setZoom(Math.max(zoom-.5,1)),{disabled:zoom===1}),
            h('small',null,Math.round(scale*100)+' %'),quiet('Vergrößern','Plus',()=>setZoom(Math.min(zoom+.5,5)),{disabled:zoom===5}),
            quiet('Einpassen','fit',()=>setZoom(1))));
    const handlers=runtime?{}:{
        onPointerMove:pointerMove,onPointerDown:e=>pointerDown(e,null),onPointerUp:e=>pointerUp(e),
        onPointerCancel:e=>pointerUp(e,true),onLostPointerCapture:e=>pointerUp(e,true),onPointerLeave:()=>setGhost(null),
        onDragOver:e=>{e.preventDefault();e.dataTransfer.dropEffect='copy';
            if(armed){const [x,y]=locate(e);setGhost({art:armed,x,y});}},
        onDragLeave:e=>{if(!sheet.current.contains(e.relatedTarget))setGhost(null);},onDrop:drop,
    };
    const surface=h('div',{className:'ed-canvas',ref:viewport},
        h('div',{className:'ed-page',style:{width:W*scale,height:H*scale}},
            h('div',{className:'ed-sheet'+(armed?' is-armed':''),ref:sheet,
                style:{transform:'scale('+scale+')','--unit':1/scale},...handlers},
                scene&&h('img',{src:scene,className:'ed-bg',style:doc.picture?{left:0,top:0,width:W,height:H}:plan[0].style,alt:''}),
                !scene&&!nodes.length&&h('div',{className:'ed-empty'},h('strong',null,'Leerer Grundriss'),
                    'Füge einen Raum hinzu oder wähle ein Gartenmotiv.'),
                nodes.map(w=>h('div',{className:'ed-wrap ed-'+typeOf(w),key:w.key,style:w.style,
                    'data-item':w.key,'data-motif':w.data.motif,
                    onPointerDown:runtime?undefined:e=>pointerDown(e,w)},
                    h(StageWidget,{item:w,simulation:preview,context,runtime}))),
                !runtime&&!armed&&item&&h('div',{className:'ed-focus',style:item.style},
                    Object.keys(posNames).map(k=>h('i',{key:k,className:'ed-corner-'+k,onPointerDown:e=>pointerDown(e,item,k)}))),
                !runtime&&guides.map(g=>h('div',{key:g.pos,className:'ed-guide ed-guide-'+g.pos,style:{[g.pos]:g.at}})),
                !runtime&&armed&&ghost&&h('div',{className:'ed-ghost',style:{left:ghost.x,top:ghost.y,width:ghost.art.width,height:ghost.art.height}},
                    h(Drawing,{asset:ghost.art,light:true})))));
    const status=h('div',{className:'ed-status'},
        sym(armed?'pointer':runtime?'show':'layers',16),
        h('strong',null,runtime?'Vorschau':hud),
        !runtime&&!armed&&h('span',null,item?item.style.width+' × '+item.style.height+' px':nodes.length+' Widgets'),
        armed&&quiet('Abbrechen','Schließen',unarm),
        h('label',null,h('input',{type:'checkbox',checked:demo,onChange:()=>{
            enableDemo(!demo);change({});
        }}),'Beispieldaten'));
    return h(React.Fragment,null,bar,
        h('div',{className:'ed-layout'+(runtime?' ed-live':'')},!runtime&&rail,
            h('div',{className:'ed-work'},tools,surface,status),
            !runtime&&h(Inspector,{item,plan,current,view,setView:section,armed,arm:choose,pick,dragArt,amend,setBox,perform,
                light,toggleLight:checked=>change(c=>({...c,[currentLamp]:checked}))})),
        drawer==='file'&&h(FileMenu,{close:()=>open(null),image:!!doc.picture,
            reset:()=>reset(fromVIS(sample)),blank:()=>reset([]),
            load:()=>jsonFile.current.click(),chooseImage:()=>imageFile.current.click(),
            clearImage:()=>{remember(doc);store({...doc,picture:null});open(null);}}),
        drawer==='export'&&h(ExportMenu,{close:()=>open(null),plan,image:!!doc.picture}),
        h('input',{type:'file',ref:jsonFile,accept:'.json,application/json',onChange:readLayout,hidden:true}),
        h('input',{type:'file',ref:imageFile,accept:'image/png,image/jpeg,image/webp',onChange:readImage,hidden:true}),
        toast&&h('div',{className:'ed-toast',role:'status'},toast));
}

export function start(props) {
    window.ReactDOM.createRoot(document.getElementById('root')).render(h(Planner,props));
}
