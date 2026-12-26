import test from 'node:test';
import assert from 'node:assert/strict';
import {roomState, command, tempColor, payload, cameraUrl, beaufort, numberOf, read, configured}
    from '../widgets/vis-2-widgets-smartrooms/model.js';

const d={allowControl:true,oidLight:'light',oidScene1:'movie',oidWindow:'first',oidWindow2:'second',
    oidHeat:'heat',oidCool:'ac',oidTarget:'target',oidCoolTarget:'coolTarget',oidTemp:'temp',
    oidVacStart:'clean',vacValueStart:'5'};
const values={'heat.val':false,'ac.val':false,'first.val':false,'second.val':0,'temp.val':25.4,
    'target.val':22,'coolTarget.val':23};
const run=(action,v={},data={})=>command({...d,...data},{...values,...v},action);
test('treat missing, empty, nonnumeric or bad quality measurements as unknown', () => {
    for (const v of [false,null,undefined,'',' ',Infinity,'22 °C']) assert.equal(numberOf(v),null);
    assert.equal(numberOf('22,8'),22.8);
    assert.equal(numberOf(0),0);
    assert.equal(read({'t.q':64,'t.val':22}, 't'),undefined);
    for(const id of ['nothing_selected','*','{a}','',null]) assert.equal(configured(id),false);
});
test('no writes unless the room is enabled and interaction is allowed',()=>{
    for(const action of ['off','on','scene1','vacStart','heat:plus','heat:start','cool:start','cool:stop']) {
        assert.equal(run(action,{}, {allowControl:false}),null);
        assert.equal(run(action,{}, {allowControl:'true'}),null);
        assert.equal(command(d,values,action,true),null);
    }
    for(const action of ['toggle','scene2','vacPause','heat:toggle','cool:plus1','constructor']) assert.equal(run(action),null);
});
test('visible functions follow the bound IDs',()=>{
    assert.deepEqual(roomState({},{}).available,[]);
    assert.deepEqual(roomState({oidVacProgress:'p'},{}).available,['Saugen']);
    assert.deepEqual(roomState(d,values).available,['Licht','Klima','Saugen']);
    assert.equal(roomState({oidWindow:'a'},{}).windowState,'unbekannt');
});
test('on/off, separate command ID, custom scene and vacuum payloads',()=>{
    assert.deepEqual(run('on'),{id:'light',value:true});
    assert.deepEqual(run('off',{}, {oidLightCmd:'switch'}),{id:'switch',value:false});
    assert.deepEqual(run('scene1'),{id:'movie',value:true});
    assert.deepEqual(run('scene1',{}, {sceneValue1:'Film'}),{id:'movie',value:'Film'});
    assert.deepEqual(run('vacStart'),{id:'clean',value:5});
    assert.equal(payload('false'),false);
    assert.equal(payload('0'),0);
    assert.equal(payload('"5"'),'5');
});
test('open, tilted, unknown and unconfirmed windows block climate except switching off',()=>{
    for (const v of [{'first.val':true},{'second.val':2},{'first.val':'tilted'},{'first.val':null},
        {'first.val':'open'},{'second.q':1},{'second.ack':false}]) {
        for(const a of ['heat:start','cool:start','heat:plus','cool:minus']) assert.equal(run(a,v),null);
        assert.deepEqual(run('heat:stop',{...v,'heat.val':true}),{id:'heat',value:false});
        assert.deepEqual(run('cool:stop',{...v,'ac.val':true}),{id:'ac',value:false});
    }
});
test('heating and cooling are mutually exclusive',()=>{
    assert.deepEqual(run('cool:start'),{id:'ac',value:true});
    assert.deepEqual(run('heat:start'),{id:'heat',value:true});
    for (const v of [true,undefined,null]) {
        assert.equal(run('cool:start',{'heat.val':v}),null);
        assert.equal(run('heat:start',{'ac.val':v}),null);
    }
    assert.equal(run('cool:start',{'heat.ack':false}),null);
    assert.equal(run('cool:start',{}, {oidHeat:''}),null);
    assert.equal(run('heat:start',{}, {oidCool:''}),null);
    assert.equal(run('cool:start',{}, {oidHeat:'ac'}),null);
    assert.equal(run('heat:plus',{'heat.val':22},{oidTarget:'heat'}),null);
});
test('cooling requires a warm room and a lower target when configured',()=>{
    for(const v of [null,24,23,undefined]) assert.equal(run('cool:start',{'temp.val':v}),null);
    for(const v of [null,25.4,26,undefined]) assert.equal(run('cool:start',{'coolTarget.val':v}),null);
    assert.equal(run('cool:start',{'coolTarget.ack':false}),null);
    assert.equal(run('cool:start',{}, {coolLimit:26}),null);
    assert.deepEqual(run('cool:start',{}, {oidCoolTarget:''}),{id:'ac',value:true});
});
test('target in half-degree steps obeys limits and acknowledgements',()=>{
    assert.deepEqual(run('heat:plus'),{id:'target',value:22.5});
    assert.deepEqual(run('cool:minus'),{id:'coolTarget',value:22.5});
    assert.equal(run('heat:plus',{'target.val':30}),null);
    assert.equal(run('heat:minus',{'target.val':12}),null);
    assert.equal(run('heat:plus',{'target.val':null}),null);
    assert.equal(run('heat:plus',{'target.ack':false}),null);
    assert.equal(run('heat:plus',{}, {maxTemp:22}),null);
});
test('comfort band and wind thresholds',()=>{
    assert.equal(tempColor(22),tempColor(24));
    assert.notEqual(tempColor(21.9),tempColor(22));
    assert.notEqual(tempColor(24.1),tempColor(24));
    assert.deepEqual([null,-1,0,1,6,18,20,118].map(beaufort),[null,null,0,1,2,3,4,12]);
});
test('camera accepts HTTP(S) snapshots and relative paths, blocks credentials and mixed content',()=>{
    const base='https://house.test/vis-2/index.html';
    assert.equal(cameraUrl('/cam.jpg',base),'https://house.test/cam.jpg');
    for (const path of ['javascript:1','data:abc','file:///xyz','https://user:pass@cam.test/s','http://cam.test/s',''])
        assert.equal(cameraUrl(path,base),'');
});
