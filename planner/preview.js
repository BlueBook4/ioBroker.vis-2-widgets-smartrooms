import {h} from '../widgets/vis-2-widgets-smartrooms/shared.js';
import {assetById} from '../widgets/vis-2-widgets-smartrooms/catalog.js';
import {SmartOutdoor} from '../widgets/vis-2-widgets-smartrooms/outdoor.js';
import {SmartRoom} from '../widgets/vis-2-widgets-smartrooms/room.js';
import {SmartWind,SmartHeader,SmartCamera} from '../widgets/vis-2-widgets-smartrooms/extras.js';
import {typeOf} from './project.js';

const components = {Room:SmartRoom,Wind:SmartWind,Header:SmartHeader,Camera:SmartCamera,Outdoor:SmartOutdoor};
const bind = (data,values,item,key,initial,changes) => {
    const id = 'demo.'+item.key+'.'+key;
    data[key]=id;
    values[id+'.val']=Object.hasOwn(changes,id) ? changes[id] : initial;
    return values[id+'.val'];
};

// Simulate only in memory. Neither the demo IDs nor the synthetic readings are
// part of the layout data that can be exported or restored.
export function simulate(plan,changes,enabled) {
    const values={};
    const widgets=new Map();
    let lights=0,windows=0;
    for(const item of plan) {
        const data={...item.data};
        widgets.set(item.key,data);
        const oid=(key,initial)=>bind(data,values,item,key,initial,changes);
        const k=item.key;
        switch(typeOf(item)) {
            case 'Room':
                if(!enabled)break;
                if(data.walls!==false && k!==11){
                    oid('oidTemp',[0,22.3,23.5,25.6,21.8,22.1,23.2,21.4,22.5,24.7][k]??22.6);
                    oid('oidHumidity',46);oid('oidHeat',false);oid('oidTarget',22);
                    if(k===3){oid('oidCool',false);oid('oidCoolTarget',23);}
                    if(data.windowEdge)oid('oidWindow',false);
                    if(data.window2Edge && oid('oidWindow2',k===9))windows++;
                    oid('oidVacStatus','Bereit');
                    for(const cmd of ['Start','Pause','Weiter','Station'])oid('oidVac'+cmd,false);
                }
                if(oid('oidLight',[2,3,12,15].includes(k)))lights++;
                data.allowControl=true;
                for(let i=1;i<=3;i++)oid('oidScene'+i,false);
                break;
            case 'Outdoor':
                if(assetById(data.motif)?.kind==='lamp'){
                    const lit=enabled&&!['double','orb'].includes(data.motif);
                    if(oid('oidLamp',lit))lights++;
                    data.allowOutdoorControl=true;
                }
                break;
            case 'Wind':
                if(enabled){oid('oidDirection',225);oid('oidSpeed',data.mps?5:18);}
                break;
        }
    }
    for (const item of plan.filter(x=>typeOf(x)==='Header')) {
        const data=widgets.get(item.key);
        data.viewEG='Erdgeschoss';
        if(enabled) {
            for(const [key,value] of Object.entries({oidLights:lights,oidWindows:windows,oidLaundry:true,oidMinutes:38})){
                bind(data,values,item,key,value,changes);
            }
        }
    }
    return {widgets,values};
}

export function simulateCommand(previous,id,value) {
    if (!/^demo\.\d+\.oid\w+$/.test(id))return previous;
    const updated={...previous,[id]:value};
    if(id.includes('.oidScene'))updated[id.split('.oidScene')[0]+'.oidLight']=true;
    if(id.includes('.oidVac')){
        const [prefix,cmd]=id.split('.oidVac');
        updated[prefix+'.oidVacStatus']={Start:'Reinigt',Pause:'Pausiert',Weiter:'Reinigt',Station:'Zur Station'}[cmd]||'Bereit';
    }
    return updated;
}

export function StageWidget({item,simulation,context,runtime}) {
    const widget={props:{id:item.key,view:'Erdgeschoss',editMode:!runtime,context},
        state:{editMode:!runtime,rxData:simulation.widgets.get(item.key),values:simulation.values}};
    return h(components[typeOf(item)],{widget});
}
