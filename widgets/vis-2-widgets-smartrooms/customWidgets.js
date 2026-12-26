// Native ES module container as loaded by the vis-2 federation runtime.
// No second React copy or auxiliary server is needed.
import {connect, h, editing} from './shared.js';
import {metadata, translations} from './attributes.js';
import {SmartOutdoor} from './outdoor.js';
import {SmartRoom} from './room.js';
import {SmartHeader, SmartWind, SmartCamera} from './extras.js';

const components = {SmartRoom, SmartHeader, SmartWind, SmartCamera, SmartOutdoor};
const registry = new Map();

export async function init(shareScope) {
    await connect(shareScope);
    if (typeof document !== 'undefined' && !document.getElementById('smartrooms-styles')) {
        const link = document.createElement('link');
        link.id = 'smartrooms-styles';
        link.rel = 'stylesheet';
        link.href = new URL('./smartrooms.css', import.meta.url).href;
        document.head.appendChild(link);
    }
}

export async function get(request) {
    const name = request.replace(/^\.\//, '');
    if (name === 'translations') return () => ({default:translations});
    if (!Object.hasOwn(components, name)) throw Error('Unbekanntes SmartRooms-Modul ' + name);
    if (!registry.has(name)) {
        const Body = components[name];
        const Widget = class extends window.visRxWidget {
            static getWidgetInfo() { return metadata[name]; }
            getWidgetInfo() { return Widget.getWidgetInfo(); }
            renderWidgetBody(props) {
                super.renderWidgetBody(props);
                // Only the polygon itself should catch touches in an L-shaped room.
                if ((name === 'SmartRoom' || name === 'SmartOutdoor') && !editing(this)) props.style.pointerEvents = 'none';
                return h(Body, {widget:this});
            }
        };
        Object.defineProperty(Widget, 'name', {value:name});
        registry.set(name, Widget);
    }
    return () => ({default:registry.get(name)});
}
