// Pack original VIS modules, artwork and the local React UMD distributions
// into an offline planner. The ioBroker adapter does not depend on this build.
import {readFileSync as read, writeFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
const here=dirname(fileURLToPath(import.meta.url));
const root=resolve(here,'..');
const base=resolve(root,'widgets/vis-2-widgets-smartrooms');
const vendor=resolve(here,process.env.SMARTROOMS_VENDOR||'node_modules');
const get=p=>read(p,'utf8');
const embedded=p=>'data:image/svg+xml;base64,'+read(resolve(base,p)).toString('base64');
const {version}=JSON.parse(get(resolve(root,'package.json')));
const imageMap=Object.fromEntries(readdirSync(resolve(base,'garden')).filter(n=>n.endsWith('.svg')).map(n=>[n,embedded('garden/'+n)]));
const license=get(resolve(root,'LICENSE'));
const reactLicense=get(resolve(vendor,'react/LICENSE'));
const scripts=['geometry','model','shared','openings','editor','floor','room','extras','catalog','outdoor','attributes',
    'planner/project','planner/preview','planner/sidebar','planner/app'];
// The modules use named ESM imports. Keep each in its own closure and use the
// identical editor and render functions in both the planner and VIS.
function inline(name) {
    const file=resolve(name.startsWith('planner/')?root:base,name+'.js');
    let body=get(file);
    body=body.replace(/^import\s+\{([\s\S]*?)\}\s+from\s+['"]([^'"]+)\.js['"];/gm,
        (_,names,path)=>'const {'+names+'}=modules.'+path.split('/').pop()+';');
    const names=Array.from(body.matchAll(/^export\s+(?:async )?(?:function|const|let)\s+(\w+)/gm)).map(m=>m[1]);
    body=body.replace(/^export /gm,'');
    if(name==='outdoor')body=body.replace("new URL('./garden/' + assetFile(asset,on), import.meta.url).href",
        'images[assetFile(asset,on)]');
    if(/\bimport\.meta\b|^import /m.test(body))throw Error('Unhandled import in '+name);
    return 'modules.'+name.split('/').pop()+'=(()=>{\n'+body+'\nreturn {'+
        names.map(n=>n==='React'?'get React(){return React}':n).join(',')+'};})();\n'+
        (name==='shared'?'await modules.shared.connect({react:{"18":{lib:()=>window.React}}});\n':'');
}
const sample=JSON.parse(get(resolve(root,'examples/Erdgeschoss.json')));
const escape=s=>s.replace(/<\/script/gi,'<\\/script');
const script=s=>'<script>'+escape(s)+'</script>';
const head='<!doctype html><html lang="de"><head><meta charset="utf-8">'+
    '<meta name="viewport" content="width=device-width, initial-scale=1">'+
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data: blob:; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; connect-src \'none\'; form-action \'none\'">'+
    '<title>SmartRooms · Planer '+version+'</title><link rel="icon" href="'+embedded('logo.svg')+'"><style>';
const html=head+get(resolve(base,'smartrooms.css'))+'\n'+get(resolve(here,'planner.css'))+'</style></head>'+
    '<body><main id="root"></main><!--\nSmartRooms\n'+license+'\nReact and React DOM\n'+reactLicense+'\n-->'+
    script(get(resolve(vendor,'react/umd/react.production.min.js')))+
    script(get(resolve(vendor,'react-dom/umd/react-dom.production.min.js')))+
    script('(async()=>{\nconst modules={},images='+JSON.stringify(imageMap)+';\n'+scripts.map(inline).join('\n')+
    '\nmodules.app.start('+JSON.stringify({sample,version,logo:embedded('logo.svg'),background:embedded('grundlage.svg')})+');\n'+
    '})().catch(err=>{document.getElementById("root").textContent="Planer konnte nicht starten. "+String(err)});')+
    '</body></html>';
const out=resolve(process.argv[2]||('SmartRooms-Planer-v'+version+'.html'));
writeFileSync(out,html);
console.log(out);
