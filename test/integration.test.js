import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {init, get} from '../widgets/vis-2-widgets-smartrooms/customWidgets.js';

const file = path => new URL('../' + path,import.meta.url);
const json = path => JSON.parse(readFileSync(file(path),'utf8'));
const pkg = json('package.json');
const {common} = json('io-package.json');
const set = common.visWidgets.vis2SmartRooms;

test('consistent adapter metadata, MIT license, entry and assets',()=>{
    assert.equal(pkg.version,common.version);
    assert.equal(pkg.name,'iobroker.'+common.name);
    assert.equal(pkg.license,'MIT');
    assert.equal(common.licenseInformation.license,'MIT');
    assert.equal(common.onlyWWW,true);
    assert.equal(pkg.main,'widgets/'+set.url);
    assert.equal(set.bundlerType,'module');
    assert.ok(existsSync(file('admin/'+common.icon)));
    const root='widgets/'+common.name+'/';
    for (const expose of json(root+'mf-manifest.json').exposes) {
        for (const asset of expose.assets.js.sync) assert.ok(existsSync(file(root+asset)));
    }
});

const React = {createElement:(type,props)=>({type,props}),useState:()=>{}};
globalThis.window = {visRxWidget:class {
    constructor() {this.state={rxData:{},values:{}};this.props={context:{}};}
    renderWidgetBody(props) {props.className='vis-widget';}
}};

test('module federation resolves the five VIS classes with translated fields',async()=>{
    await init({react:{'18':{get:async()=>()=>({default:React})}}});
    const {default:lang} = (await get('./translations'))();
    const ids = new Set();
    const groupLabels = new Set();
    for(const name of set.components) {
        const {default:Widget}=(await get('./'+name))();
        const widget=new Widget();
        assert.ok(widget instanceof window.visRxWidget);
        assert.equal(Widget,(await get('./'+name))().default);
        const info=widget.getWidgetInfo();
        assert.equal(info.visSet,common.name);
        assert.ok(existsSync(file(info.visPrev)));
        assert.ok(existsSync(file(info.visSetIcon)));
        assert.ok(lang.de[info.visWidgetLabel]);
        assert.match(info.id,/^tplSmartRooms/);
        ids.add(info.id);
        const title=lang.de[info.visAttrs[0].label];
        assert.ok(title);
        groupLabels.add(title);
        const props={style:{}};
        assert.equal(widget.renderWidgetBody(props).props.widget,widget);
        assert.equal(props.className,'vis-widget');
        const fields=info.visAttrs.flatMap(g=>g.fields);
        assert.equal(new Set(fields.map(f=>f.name)).size,fields.length);
        for (const field of fields) {
            assert.ok(lang.de[field.label]);
            if (field.type==='id') assert.match(field.name,/^oid/);
            if (field.type==='custom') assert.equal(typeof field.component,'function');
        }
    }
    assert.equal(ids.size,5);
    assert.equal(groupLabels.size,5);
    await assert.rejects(get('./missing'));
});
test('loaded React share takes precedence and init also supports a synchronous host',async()=>{
    await init({react:{'18':{get:()=>{throw Error('wrong share')}},'19':{loaded:1,lib:()=>React}}});
    const {default:Widget}=(await get('./SmartRoom'))();
    const room=new Widget();
    const runtime={style:{}},editor={style:{}};
    room.renderWidgetBody(runtime);
    room.props.editMode=true;
    room.renderWidgetBody(editor);
    assert.equal(runtime.style.pointerEvents,'none');
    assert.equal(editor.style.pointerEvents,undefined);
    assert.equal(room.getWidgetInfo().visAttrs.flatMap(g=>g.fields).find(f=>f.name==='allowControl').default,false);
});

test('import template fits the tablet, uses known widgets and contains no device bindings',async()=>{
    const sample=json('examples/Erdgeschoss.json');
    const ids=await Promise.all(set.components.map(async n=>(await get('./'+n))().default.getWidgetInfo().id));
    const count=id=>sample.filter(w=>w.tpl==='tplSmartRooms'+id).length;
    assert.equal(count('Camera'),4);
    assert.equal(count('Wind'),1);
    assert.equal(count('Header'),1);
    assert.equal(count('Room'),16);
    assert.equal(sample.filter(w=>w.tpl==='tplSmartRoomsRoom' && w.data.walls && w.data.roomName!=='Garage').length,9);
    for(const {tpl,data,style,widgetSet} of sample) {
        const {top,left,width,height}=style;
        assert.ok(top>=0 && left>=0 && top+height<=800 && left+width<=1280);
        if(tpl==='tplImage') {
            assert.equal(widgetSet,'basic');
            assert.ok(existsSync(file(data.src)));
        } else {
            assert.equal(widgetSet,common.name);
            assert.ok(ids.includes(tpl));
        }
        assert.ok(!data.allowControl && !data.url);
        assert.equal(Object.keys(data).filter(k=>k.startsWith('oid')).length,0);
    }
});
