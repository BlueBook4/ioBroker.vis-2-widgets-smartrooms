import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {assets,assetById,assetFile} from '../widgets/vis-2-widgets-smartrooms/catalog.js';
import {artSource,exteriorState,lampCommand,outdoorSize} from '../widgets/vis-2-widgets-smartrooms/outdoor.js';
import {editValues,editPatch,place,reshape,conflicts} from '../widgets/vis-2-widgets-smartrooms/openings.js';
import {fromVIS,toVIS,makeWidget,rotateRight,alignBox} from '../planner/project.js';

const sample = JSON.parse(readFileSync(new URL('../examples/Erdgeschoss.json',import.meta.url)));
const size = {width:200,height:100};

test('the gallery contains 39 distinct motifs and six additional illuminated drawings',()=>{
    const names = new Set(assets.flatMap(a=>[assetFile(a),assetFile(a,true)]));
    assert.equal(new Set(assets.map(a=>a.id)).size,39);
    assert.equal(assets.filter(a=>a.group==='Bäume').length,8);
    assert.equal(names.size,45);
    const dir = new URL('../widgets/vis-2-widgets-smartrooms/garden/',import.meta.url);
    assert.deepEqual(new Set(readdirSync(dir)),names);
    for(const asset of assets) {
        for(const on of [true,false]){
            const svg = readFileSync(new URL(artSource(asset,on)),'utf8');
            assert.match(svg,/<svg\b/);
            assert.doesNotMatch(svg,/<script|<foreignObject|href="(?!#)/i);
        }
    }
    assert.equal(exteriorState({motif:'../../file'}).asset,undefined);
});

test('exterior lights only send an explicit change from a known value in runtime',()=>{
    const data={motif:'spot',oidLamp:'light',oidLampCmd:'switch',allowOutdoorControl:true};
    const values={'light.val':false,'light.ack':true};
    assert.deepEqual(lampCommand(data,values,true),{id:'switch',value:true});
    assert.deepEqual(lampCommand({...data,oidLampCmd:''},values,true),{id:'light',value:true});
    assert.equal(lampCommand(data,values,false),null);
    assert.equal(lampCommand(data,values,true,true),null);
    assert.equal(lampCommand({...data,allowOutdoorControl:false},values,true),null);
    for(const status of [{},{'light.val':2},{...values,'light.q':1},{...values,'light.ack':false}])
        assert.equal(lampCommand(data,status,true),null);
});

test('awnings show measured extension, handle a reversed scale and never trigger writes',()=>{
    const data={motif:'sage',oidAwning:'shade',reverse:true,allowOutdoorControl:true,oidLamp:'light'};
    const values={'shade.val':35,'light.val':false};
    assert.equal(exteriorState(data,values).extension,65);
    assert.equal(exteriorState(data,{}).extension,null);
    assert.equal(exteriorState(data,{'shade.val':120}).extension,0);
    assert.equal(lampCommand(data,values,true),null);
    assert.deepEqual(outdoorSize(assetById('sage'),90),{width:99,height:162});
});

test('a window dragged to the left wall follows wall direction without changing control fields',()=>{
    const data={windowEdge:1,oidWindow:'x',allowControl:true};
    const draft=editValues(data);
    const moved=place(draft,'window',[0,40],size);
    assert.deepEqual(editPatch(data,moved),{windowEdge:4,windowPos:60});
    assert.equal(conflicts(moved,size),'');
    assert.match(conflicts(place(moved,'door',[0,42],size),size),/überlappen/);
});

test('inserting a vertex retains windows and door on their original physical walls',()=>{
    const draft=editValues({windowEdge:1,windowPos:75,doorEdge:3});
    const result=reshape(draft,[[0,0],[50,0],[100,0],[100,100],[0,100]],size);
    assert.deepEqual([result.windowEdge,result.windowPos,result.doorEdge,result.window2Edge],[2,50,4,0]);
});

test('the full example plus a new object is stable through VIS layout export and reopening',()=>{
    const items=fromVIS(sample);
    assert.equal(items.length,69);
    assert.equal(items.filter(w=>w.tpl==='tplSmartRoomsOutdoor').length,46);
    items.push(makeWidget(69,'Outdoor',500,400,'maple'));
    const layout=toVIS(items);
    assert.deepEqual(toVIS(fromVIS(JSON.parse(JSON.stringify(layout)))),layout);
    assert.ok(layout.every(w=>!('key' in w) && !w.data.allowControl && !w.data.allowOutdoorControl));
    assert.equal(layout[69].data.motif,'maple');
});

test('the planner rejects foreign scripts and device sources and never exports permissions',()=>{
    const lamp=makeWidget(1,'Outdoor',300,300,'orb');
    lamp.data.allowOutdoorControl=true;
    lamp.data.oidLamp='secret';
    assert.throws(()=>fromVIS([lamp]));
    const [clean]=toVIS([lamp]);
    assert.equal(clean.data.allowOutdoorControl,false);
    assert.ok(!('oidLamp' in clean.data));
    assert.throws(()=>fromVIS([{...clean,js:'code'}]));
    assert.throws(()=>fromVIS([{...clean,data:{motif:'unknown'}}]));
    assert.throws(()=>fromVIS([{...clean,tpl:'tplThirdParty'}]));
    assert.throws(()=>fromVIS([{...sample[0],data:{src:'external'}}]));
});

test('outdoor objects rotate around their centre and align with adjacent edges',()=>{
    const wall=makeWidget(0,'Outdoor',200,200,'brick');
    assert.deepEqual(rotateRight(wall).style,{left:191,top:116,width:18,height:168});
    const {box,guides}=alignBox(1,{left:286,top:14,width:24,height:25},[wall]);
    assert.equal(box.left,284);
    assert.deepEqual(guides,[{pos:'left',at:284}]);
});
