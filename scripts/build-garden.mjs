// Original top-down drawings. Regenerate the standalone SVG files with
// node scripts/build-garden.mjs. No drawing library or network is needed.
import {mkdirSync,writeFileSync} from 'node:fs';
import {assets,assetFile} from '../widgets/vis-2-widgets-smartrooms/catalog.js';
const directory = new URL('../widgets/vis-2-widgets-smartrooms/garden/',import.meta.url);
mkdirSync(directory,{recursive:true});
let seed;
const random = () => (seed = Math.imul(1664525,seed)+1013904223>>>0) / 4294967296;
const n = v => typeof v === 'number' ? Math.round(v*10)/10 : v;
const range = (a,b) => a+(b-a)*random();
const pick = arr => arr[Math.floor(random()*arr.length)];
const many = (k,f) => Array.from({length:k},(_,i)=>f(i)).join('');
const point = (r,a,x=0,y=0) => [n(x+r*Math.cos(a)),n(y+r*Math.sin(a))];
const tau = Math.PI*2;
const url = id => 'url(#'+id+')';
const tag = (name,attrs,children='') => {
    const props = Object.entries(attrs).map(([k,v])=>v==null?'':' '+k+'="'+n(v)+'"').join('');
    return '<'+name+props+(children?'>'+children+'</'+name+'>':'/>');
};
const G = (body,attrs={})=>tag('g',attrs,body);
const at = (x,y,body,angle=0,scale=1) => G(body,{transform:'translate('+n(x)+' '+n(y)+')'+
    (angle?' rotate('+n(angle)+')':'')+(scale!==1?' scale('+Math.round(scale*100)/100+')':'')});
const use = (id,x=0,y=0,scale=1,angle=0) => tag('use',{'xlink:href':'#'+id,
    transform:'translate('+n(x)+' '+n(y)+')'+(angle?' rotate('+n(angle)+')':'')+
        (scale===1?'':' scale('+Math.round(scale*100)/100+')')});
const R = (x,y,width,height,fill,rx=0,extra={}) => tag('rect',{x,y,width,height,rx:rx||null,fill,...extra});
const E = (cx,cy,rx,ry,fill,opacity=1,angle=0) => tag('ellipse',{cx,cy,rx,ry,fill,opacity:opacity===1?null:opacity,
    transform:angle?'rotate('+n(angle)+' '+n(cx)+' '+n(cy)+')':null});
const C = (x,y,r,fill,opacity=1) => tag('circle',{cx:x,cy:y,r,fill,opacity:opacity===1?null:opacity});
const P = (d,fill,extra={})=>tag('path',{d,fill,...extra});
const L = (d,stroke,w=1,opacity=1)=>P(d,'none',{stroke,'stroke-width':w,
    'stroke-linecap':'round','stroke-linejoin':'round',opacity:opacity===1?null:opacity});
const stops = colors => colors.map((c,i)=>tag('stop',{offset:Math.round(i/(colors.length-1)*100)+'%',
    'stop-color':typeof c==='string'?c:c[0],'stop-opacity':typeof c==='string'?null:c[1]})).join('');
const linear = (id,colors,x='0%',y='100%')=>tag('linearGradient',{id,x2:x,y2:y},stops(colors));
const radial = (id,colors,cx='30%',cy='23%',r='79%')=>tag('radialGradient',{id,cx,cy,r},stops(colors));
const soft = radial('soft',[['#192e29',.4],['#182d28',.3],['#1b372b',0]],'50%','50%','50%');
const timber = linear('wood',['#f0d7b4','#d6ae88','#ae7c55']);
const metal = linear('metal',['#becdcc','#839696','#3b5254','#203637']);
const tile = linear('tile',['#f3f1e7','#d6d2c7','#b8b8b1'],'40%');
const art = (width,height,defs,body) => ({width,height,defs,body});
const shadow = (x,y,w,h,o=.2) => R(x+2,y+4,w,h,'#233c36',3,{opacity:o});
const palettes = {
    lime:['#d4e4a5','#abc880','#7eaa62','#5a8854','#385f48','#dfeea9'],
    maple:['#f3ad7b','#d9835d','#b05142','#813934','#5b3632','#ffc28d'],
    birch:['#eef1bd','#c7d994','#a5c779','#7ba060','#527e58','#f5ffd4'],
    cherry:['#fff4e6','#f6d4d1','#edb1ba','#cb7f88','#966274','#fffdf9'],
    apple:['#ddeab3','#b2cc83','#86b363','#507e49','#365c41','#edf5bd'],
    pine:['#bbd6ad','#91b592','#588e72','#3c6b5b','#204d48','#d9e7bc'],
};
function crown(id) {
    const [white,light,mid,dark,deep,glint]=palettes[id];
    let defs=soft+radial('foliage',[light,mid,dark,deep])+radial('sun',[white,light,mid,dark])+
        radial('inner',[mid,dark,deep]);
    for (let l=0;l<3;l++) {
        const color=[url('sun'),url('foliage'),url('inner')][l];
        let bunch=E(0,1.8,14,13,deep,.4)+C(0,0,13,color);
        for(let i=0;i<8;i++){
            const [x,y]=point(range(8,11),tau*i/8);
            bunch+=C(x,y,range(5,8),color);
        }
        bunch+=C(-1,-1,12,color);
        // Finer details are clustered, preserving a soft silhouette at tablet size.
        for(let i=0;i<34;i++){
            const [x,y]=point(range(.3,15),random()*tau);
            const fill=y+x<-4?pick([white,light,glint]):pick([light,mid,dark,white]);
            const radius=range(.8,2.4);
            bunch+=E(x,y,radius,id==='pine'?radius*.36:radius*.72,fill,range(.2,.6),range(-70,40));
        }
        if(id==='cherry')bunch+=many(7,()=>C(...point(range(3,14),random()*tau),range(1.1,2.4),'#fff7ea',.85));
        if(id==='apple')bunch+=many(3,()=>{
            const [x,y]=point(range(4,14),random()*tau);
            return C(x,y+1.3,1.9,deep,.5)+C(x,y,1.8,pick(['#e89550','#d75636']))+C(x-.5,y-.6,.65,'#ffe5ae');
        });
        defs+=G(bunch,{id:'branch'+l});
    }
    const loose = ['birch','pine'].includes(id);
    let wood=E(78,83,67,61,url('soft'));
    wood+=C(70,70,loose?26:44,url('inner'));
    const number=loose?9:13;
    for(let i=0;i<number;i++){
        const a=tau*i/number+range(-.10,.10);
        const [x,y]=point(range(38,48),a,70,70);
        wood+=L('M70 70Q'+point(24,a+.1,70,70)+' '+[x,y],id==='birch'?'#d1c7ac':'#665a43',3);
        wood+=use('branch'+(x+y>147?2:1),x,y,range(.9,1.27),range(-28,27));
    }
    wood+=many(loose?7:10,i=>{
        const [x,y]=point(range(22,33),tau*i/(loose?7:10),68,68);
        return use('branch'+(x+y<119?0:1),x,y,range(.93,1.36),range(-40,55));
    });
    wood+=use('branch1',78,76,1.35)+use('branch0',61,70,1.14)+use('branch0',69,55,1.2);
    return art(144,144,defs,wood);
}
function fir() {
    const defs=soft+linear('needle',['#255143','#558568','#a5c297'],'10%','5%')+
        linear('shadow',['#234d41','#42745c','#729b76'],'0%','15%');
    const bough=P('M0 4L-8-3 -5-5 -14-17 -8-16 -12-29 -6-26 -9-41 -4-37 -5-50 0-63 5-49 4-38 10-42 6-27 13-29 9-16 14-18 6-5 8-2Z',url('needle'))+
        P('M0 3V-63L5-49 4-38 10-42 6-27 13-29 9-16 14-18 6-5 8-2Z',url('shadow'))+
        L('M0-57V-2M0-12L-7-21M0-23L-6-34M0-34L-4-46M0-12L7-21M0-23L6-34M0-34L4-46','#cde2af',.9,.55);
    let body=E(76,80,68,64,url('soft'));
    for (const [k,length] of [[15,1],[13,.77],[11,.53],[9,.33]]) {
        body+=C(71,70,39*length,'#1c483c',.4)+many(k,i=>use('twig',70,70,range(.89,1.06)*length,i*360/k+length*39));
    }
    return art(144,144,defs+G(bough,{id:'twig'}),body+C(70,70,4,'#acc795'));
}
function palm() {
    const defs=soft+linear('frond',['#d6df83','#7ba755','#417749','#b9ce72'],'90%','10%');
    let body=E(77,80,66,59,url('soft'));
    let leaf=L('M0 0Q-7-24 0-61','#476637',2.8);
    leaf+=many(19,i=>{
        const y=-6-i*2.7,w=Math.sin((i+2)/22*Math.PI)*9+1,x=Math.sin(i/19*Math.PI)*-3.5;
        return P('M'+n(x)+' '+n(y)+'l'+n(-w)+' -10 1.5 6 '+n(w)+' 6Z',url('frond'))+
            P('M'+n(x)+' '+n(y)+'l'+n(w)+' -11 -1 6 '+n(-w)+' 6Z',url('frond'));
    });
    leaf+=L('M0 0Q-7-24 0-61','#d8df86',1.3);
    body+=many(11,i=>use('palm',70,70,range(.84,1.02),i*32.72+range(-9,9)))+
        many(7,i=>use('palm',70,70,range(.46,.69),i*51+14));
    return art(144,144,defs+G(leaf,{id:'palm'}),body+C(70,70,4,'#66762e'));
}
function plants(id) {
    const sprig = many(11,i=>{
        const angle=i*32.72;
        return at(0,0,P('M0 0 Q-8-7 0-17 Q8-9 0 0',url('leaf'))+
            L('M0 0V-14','#f1f8c5',.7,.58),angle,i%2?.8:1);
    });
    let defs=soft+timber+linear('leaf',['#bdd671','#659956','#396941'],'10%','100%')+
        radial('bush',['#c6da8a','#88b166','#4f834e','#365e46'])+G(sprig,{id:'lettuce'});
    const bush=C(0,0,19,url('bush'))+many(40,()=>{
        const [x,y]=point(range(1,17),random()*tau);
        return E(x,y,range(1.6,3),1.5,pick(['#e4efa2','#9dc678','#638552','#34663b']),range(.3,.55),range(0,180));
    });
    defs+=G(bush,{id:'box'});
    if (id==='hedge') {
        return art(202,40,defs,R(5,6,195,32,'#264731',12,{opacity:.22})+R(3,3,194,30,url('bush'),7)+
            many(13,i=>use('box',16+i*14,range(16,19),range(.73,.88),range(-12,15)))+
            many(12,i=>use('box',23+i*14,range(12,21),range(.38,.57))));
    }
    if (id==='planter') {
        let body=shadow(0,1,118,62)+R(1,1,117,61,url('wood'),5,{stroke:'#916a51'})+
            R(6,6,107,51,'#60483a',2)+R(8,9,103,46,'#87674e',3);
        body+=many(4,i=>many(2,j=>use('lettuce',21+i*25,20+j*24,range(.57,.74),i*42+j*7)));
        return art(122,68,defs,body);
    }
    if (id==='pot' || id==='boxwood') {
        const container=id==='pot'?C(32,32,28,'#914d3b')+C(31,30,27,'#dfa574')+C(31,30,23,'#724c37'):'';
        return art(66,66,defs,C(35,36,31,url('soft'))+container+
            (id==='pot'? use('lettuce',31,30,1.34)+use('lettuce',31,30,.82,80) : use('box',30,30,1.45)));
    }
    if (id==='grass') {
        const blades=many(28,i=>{
            const length=range(22,39);
            return at(41,40,P('M0 0Q-8 -22 5 -'+n(length)+'Q-4 -21 3 0Z',url('leaf')),
                i*12.85,range(.75,1.04));
        });
        return art(84,84,defs,C(45,45,38,url('soft'))+blades+
            many(11,i=>at(41,40,L('M0 0Q-5-7 3-27','#d6c38c',1)+E(3,-27,1.6,6,'#f3ecc9',.85,30),i*32.7,range(.56,1.1))));
    }
    const lavender=many(20,i=>at(0,0,L('M0 0Q2-8 0-15',pick(['#51734e','#75995b','#bace81']),1.7)+
        E(0,-16,1.4,3.8,pick(['#af91cf','#816698','#cfc0e2','#92699d']),1),i*18,range(.65,1.2)));
    return art(120,64,defs+G(lavender,{id:'violet'}),E(62,35,58,27,url('soft'))+
        many(4,i=>use('violet',22+i*25,37,.9,i*30))+many(3,i=>use('violet',32+i*26,24,1,33*i)));
}

function boundaries(id) {
    const W=240;
    let defs=soft+tile+timber+metal;
    let body='';
    let H=28;
    if(id==='steps') {
        body=many(5,i=>R(4+48*i,5,39,36,'#1c3628',6,{opacity:.15})+
            R(2+48*i,2,39,35,url('tile'),5,{stroke:'#e9e5d7','stroke-width':1.5}));
        H=42;
    } else if (['gabion','gravel'].includes(id)) {
        const wire=id==='gabion';
        H=wire?36:68;
        const rock=wire?['#a59d89','#bcb7a5','#ebe5d7','#918c86','#928976']:['#c1bba8','#dedace','#e8e3d8','#cecabd'];
        const field=R(0,0,32,32,wire?'#726e64':'#d8d1c0')+
            many(5,i=>many(5,j=>{
                const x=i*6.4+range(-1,1),y=j*6.4+range(-1,1);
                return E(x,y,range(2.2,5.1),range(2.2,3.8),pick(rock),1,range(0,160));
            }));
        defs+=tag('pattern',{id:'stone',width:32,height:32,patternUnits:'userSpaceOnUse'},field);
        body=shadow(0,1,238,H-6)+R(1,1,237,H-6,url('stone'),2,{stroke:wire?'#515f5b':'#bcb5a7','stroke-width':2});
        if(wire)body+=many(29,i=>L('M'+(7+i*8)+' 2v28','#46565a',i%5===0?2:1,.83))+
            many(3,i=>L('M1 '+(8+i*8)+'h237','#42555a',1,.84))+
            L('M1 1h237M1 30h237','#d2d9ce',1.2,.9);
        else body+=L('M0 4h240M0 60h240','#fff8e9',2,.52);
    } else if (id==='stone'||id==='brick') {
        const brick=id==='brick';
        H=brick?25:32;
        const fills=brick?['#b97d61','#c6876c','#ce9679','#bd7054']:['#b0a694','#d7c6a9','#c8c0af','#bab6ab'];
        body=R(0,5,W,H-5,'#233c36',1,{opacity:.19})+R(0,0,W,H-4,brick?'#8f5d4c':'#817e75',1);
        for(let y=0;y<2;y++) {
            let x=0;
            const y0=y*(H-6)/2+1;
            for(let i=0;x<W;i++){
                const w=Math.min(W-x,brick?((y===1&&i===0)?12:24):range(22,46));
                if (w>2) body+=R(x+.6,y0,w-1.2,(H-6)/2-1,pick(fills),1.3)+L('M'+n(x+1.4)+' '+n(y0+1)+'h'+n(w-2.8),'#fff4d9',1,.52);
                x+=w;
            }
        }
        body+=L('M1 1h238','#fffaee',1.6,.6)+L('M0 '+(H-5)+'h240','#604b3d',1.5,.4);
    } else if(id==='wall') {
        H=26;
        body=R(1,5,239,21,'#293233',1,{opacity:.2})+R(0,2,240,20,'#868c83')+
            R(0,1,240,17,url('tile'),1,{stroke:'#fffefa'})+many(5,i=>L('M'+(8+i*56)+' 1v17','#969b8f',1.6));
    } else if(id==='gate') {
        H=54;
        body=R(2,15,236,35,'#19332a',3,{opacity:.15})+
            many(2,i=>R(14+105*i,8,103,31,url('metal'),3)+R(16+105*i,10,99,26,'#496061',2)+
                many(3,j=>L('M'+(18+105*i)+' '+(13+j*9)+'h95','#849694',3)))+
            many(2,i=>R(1+220*i,1,18,44,'#4e625f',2)+R(3+220*i,3,14,39,url('tile'),1));
    } else {
        const wood=id==='screen';
        H=wood?30:22;
        body=R(0,7,W,H-8,'#17372e',3,{opacity:.15})+
            R(1,wood?5:7,238,wood?13:5,wood?url('wood'):url('metal'),1);
        if(wood)body+=many(39,i=>L('M'+(i*6+5)+' 5v13','#895d46',.8,.7));
        body+=many(5,i=>R(1+i*57,1,10,H-6,wood?'#966f55':'#435556',2)+
            R(2+i*57,1.7,8,H-9,wood?url('wood'):url('metal'),1.8));
    }
    return art(W,H,defs,body);
}
function patio(id) {
    let defs=soft+timber+tile+metal+linear('cloth',['#fffdf4','#f3e7d4','#cdb89d'],'60%');
    const wood=id==='glasswood';
    const frame=wood?url('wood'):'#3c5355';
    const edge=wood?'#865b3e':'#273d41';
    let body='';
    if (['glass','glasswood','pergola'].includes(id)) {
        const glass=id!=='pergola';
        defs+=linear('pane',[['#e3f9ff',.62],['#8dc6cf',.19],['#a8d1d6',.4],['#e9ffff',.29]],'74%','65%');
        body=R(5,5,230,149,'none',1,{stroke:'#23352f','stroke-width':6,opacity:.2});
        if(glass){
            body+=R(4,4,228,147,url('pane'))+
                P('M5 111L98 5H127L5 144Z M39 150L166 5H176L50 150Z M142 150L232 47V84L174 150Z','#ffffff',{opacity:.32})+
                L('M5 103L91 5M186 150L232 97','#faffff',1.8,.58);
        } else {
            body+=many(14,i=>R(4,6+i*10.35,228,10,'#283f3a',1,{opacity:.43})+
                R(4,4+i*10.35,228,7.3,url('tile'),1));
        }
        // Joists and glazing bars cast a shadow across the transparent panes.
        for (const x of [3,49,95,141,187,233]) {
            body+=R(x+2,4,4,149,'#17352b',0,{opacity:.18})+R(x-2,1,4,152,frame,.8,{stroke:edge,'stroke-width':.45})+
                L('M'+n(x-1)+' 4v145','#fdffef',.7,.54);
        }
        for(const y of [1,147]) body+=R(1,y,235,6,frame,1,{stroke:edge})+L('M3 '+(y+1)+'h230','#f1f8f6',1,.65);
        for(const x of [1,227]) for (const y of [1,144]) {
            body+=R(x,y,9,9,edge,1)+R(x+1,y+1,7,7,wood?'#e4be8e':'#798b8c',1)+C(x+4,y+4,1.15,edge);
        }
        return art(240,160,defs,body);
    }
    if(id==='sand'||id==='sage') {
        const sage=id==='sage';
        defs+=linear('stripe',sage?['#487469','#90ad94','#89a991','#628d7e']:['#af8762','#e1bf94','#dfb581','#a37553']);
        defs+=linear('cream',['#c7c1ae','#fffdf4','#f8f2e6','#e5d7c2']);
        body=R(3,10,232,125,'#394735',3,{opacity:.21})+
            many(15,i=>R(6+i*15,6,15.2,119,i%2?url('cream'):url('stripe')))+
            R(4,2,229,9,url('metal'),3)+L('M9 10h218','#4c493f',1)+
            many(15,i=>P('M'+(6+i*15)+' 122v5q7.5 9 15 0v-5Z',i%2?'#f8f0dd':sage?'#649485':'#bd9061'))+
            R(5,119,227,4,edge,1)+L('M7 120h223','#f6fbf7',1,.7);
        return art(238,139,defs,body);
    }
    if (id==='sail') {
        const p='M7 13Q105 57 210 8Q141 76 126 186Q82 90 7 13Z';
        return art(224,195,defs,at(5,6,P(p,'#364c43',{opacity:.18}))+P(p,url('cloth'),{stroke:'#b89d73','stroke-width':2})+
            L('M11 16Q105 61 203 13M126 179Q79 84 11 15','#fff',2,.67)+
            [[7,13],[210,8],[126,186]].map(([x,y])=>C(x,y,5,'#435756')+C(x,y,3,'#e5e9dd')).join(''));
    }
    if (id==='parasol') {
        const cols=['#fffbef','#f2e9db','#ddd0b5','#d8cbb1','#e9d8bd','#f2eadc','#fffaed','#fffdf6'];
        body=E(79,84,72,65,url('soft'));
        for(let i=0;i<8;i++){
            const start=point(67,i*tau/8,70,70),end=point(67,(i+1)*tau/8,70,70);
            body+=P('M70 70L'+start+' Q'+point(66,(i+.5)*tau/8,70,70)+' '+end+'Z',cols[i],{stroke:'#fdfbf2','stroke-width':1.2});
        }
        return art(146,146,defs,body+C(70,70,5,url('wood'))+C(70,70,2,'#795532'));
    }
    if (id==='lounger') {
        body=shadow(0,0,66,139)+R(1,1,64,134,url('wood'),7)+many(16,i=>R(4,i*8+5,58,5.5,url('wood'),2))+
            R(7,6,52,119,url('cloth'),7)+R(8,7,50,33,'#f8f4e9',7)+
            R(13,10,40,18,url('tile'),5)+R(6,84,54,24,'#7fa49b',3)+
            L('M7 89h51M7 103h51','#eaf3e9',2);
        return art(70,144,defs,body);
    }
    if (id==='bench') {
        return art(132,61,defs,shadow(0,0,128,56)+R(4,4,120,51,'#7c5945',3)+
            many(5,i=>R(5,4+i*10,118,9,url('wood'),1))+
            R(3,1,124,9,url('metal'),3)+[7,116].map(x=>R(x,5,5,49,url('metal'),2)).join(''));
    }
    defs+=linear('water',['#4c999d','#7cc2c3','#84d3d4','#65b8c7'],'68%');
    const wave=many(6,i=>L('M0 '+i*8+' q9 -6 22 0t21 0t22 0','#e3ffff',range(.5,1.5),range(.2,.6)));
    defs+=tag('pattern',{id:'waves',width:43,height:46,patternUnits:'userSpaceOnUse',patternTransform:'rotate(-19)'},wave);
    body=shadow(0,0,227,127)+R(1,1,226,125,url('tile'),17,{stroke:'#fff8eb','stroke-width':2})+
        R(10,9,208,108,url('water'),12,{stroke:'#408d98','stroke-width':3})+R(10,9,208,108,url('waves'),12)+
        many(3,i=>R(11,14,10+11*i,98,'#dafff4',4,{opacity:.25}))+
        L('M150 3v26m23-26v26M150 17h23M150 25h23','#ebf2ed',3);
    return art(232,133,defs,body);
}

function light(id, on) {
    const glass = on ? '#ffeda0' : '#cdded9';
    const defs=soft+metal+radial('globe',on?['#ffffff','#fff6c1','#ffdc78']:['#ffffff','#e3e7df','#aabbb5'])+
        radial('halo',[['#fffbcd',.98],['#ffda5c',.66],['#ffce37',.27],['#ffce37',0]],'50%','50%','50%')+
        linear('beam',[['#fff6b8',.97],['#ffdf65',.43],['#ffdf62',0]]);
    const halo=(x,y,r)=>on?C(x,y,r,url('halo')):'';
    const lamp=(x,y,r)=>C(x+1,y+2,r+1,'#243731',.29)+C(x,y,r,'#203635')+
        C(x,y,r-2,url('metal'))+C(x,y,r-4,url('globe'));
    let body=halo(60,60,59);
    if(id==='orb') body+=E(63,68,28,25,url('soft'))+C(61,62,18,'#61716d')+C(60,60,18,url('globe'))+E(55,53,6,3,'white',.61,-28);
    if(id==='spot')body+=lamp(60,60,14)+C(60,60,6,glass)+C(60,60,3,on?'#fff':'#9fafaa');
    if(id==='bollard')body+=E(65,67,23,19,url('soft'))+C(60,60,18,'#384a49')+C(60,60,16,glass)+
        many(4,i=>L('M60 60L'+point(16,i*tau/4,60,60),'#405252',3))+
        C(60,60,11,'#1d3838')+C(60,60,9,url('metal'))+C(60,59,3,'#465b5c');
    if(id==='walllight') {
        body=(on?P('M46 22L2 103Q58 119 117 103L73 22Z',url('beam'))+halo(60,42,38):'')+
            shadow(37,6,46,19)+R(35,4,50,8,'#2d4341',2)+R(42,8,36,19,'#223837',3)+
            R(44,11,32,14,url('metal'),3)+R(46,23,28,7,glass,2);
        return art(120,110,defs,body);
    }
    if(id==='double'){
        body=E(81,66,34,16,url('soft'))+R(54,52,53,16,url('metal'),6);
        for(const sign of [-1,1]){
            body+=at(80,57,(on?P('M-9 0L-39 49Q0 68 39 49L9 0Z',url('beam')):'')+
                R(-10,1,20,20,'#253c3c',4)+R(-9,2,18,18,url('metal'),4)+R(-8,18,16,5,glass,2),sign*43);
        }
        return art(160,120,defs,halo(80,60,60)+body+C(80,55,7,url('metal')));
    }
    if(id==='string'){
        const cord='M9 8Q64 48 120 10Q177 48 232 8';
        body=L(cord,'#243935',2)+C(9,8,4,'#314444')+C(232,8,4,'#314444');
        body+=many(2,j=>many(5,i=>{
            const t=(i+.5)/5,x=9+j*111+111*t,y=9+(1-t)*t*78;
            return L('M'+n(x)+' '+n(y)+'v6','#2c4440',2)+halo(x,y+7,17)+lamp(x,y+7,5.8)+C(x,y+7,3.8,glass);
        }));
        return art(240,57,defs,body);
    }
    return art(120,120,defs,body);
}

for(const asset of assets) {
    const {id,group,label,kind}=asset;
    for(const on of (kind==='lamp'?[false,true]:[false])){
        seed=[...id].reduce((s,c)=>s*13+c.charCodeAt(0),11)>>>0;
        const drawing = group==='Bäume' ? id==='palm'?palm():id==='fir'?fir():crown(id) :
            group==='Pflanzen' ? plants(id) : group==='Mauern & Wege' ? boundaries(id) :
                group==='Terrasse' ? patio(id) : light(id,on);
        const {width,height,defs,body}=drawing;
        const result='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '+
            'width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'" preserveAspectRatio="none">\n'+
            '<title>'+label.replaceAll('&','&amp;')+(kind==='lamp'?(on?' · an':' · aus'):'')+'</title>\n'+
            '<defs>'+defs+'</defs>\n'+body+'\n</svg>\n';
        writeFileSync(new URL(assetFile(asset,on),directory),result);
    }
}
console.log(assets.length+' Motive und '+assets.filter(item=>item.kind==='lamp').length+' Lichtzustände');
