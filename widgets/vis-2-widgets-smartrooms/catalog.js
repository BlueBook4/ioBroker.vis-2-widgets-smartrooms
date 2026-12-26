// Sizes are suggested starting values on a 1280 × 800 floor plan.
// Every object is an independent VIS widget, sized in the VIS editor.
const categories = [
    ['Bäume', [
        ['lime','Linde',107,107], ['maple','Blutahorn',91,91],
        ['birch','Birke',87,87], ['cherry','Blütenkirsche',98,98],
        ['apple','Apfelbaum',89,89], ['pine','Kiefer',95,95],
        ['fir','Tanne',87,87], ['palm','Palme',88,88],
    ]],
    ['Pflanzen', [
        ['boxwood','Buchsbaum',47,47], ['hedge','Hecke',144,31],
        ['lavender','Lavendel',82,45], ['grass','Ziergras',54,54],
        ['planter','Hochbeet',98,54], ['pot','Pflanzkübel',43,43],
    ]],
    ['Mauern & Wege', [
        ['stone','Natursteinmauer',175,22], ['brick','Klinkermauer',168,18],
        ['gabion','Gabione',160,26], ['wall','Putzmauer',155,18],
        ['screen','Holzsichtschutz',155,20], ['fence','Metallzaun',175,15],
        ['gate','Einfahrtstor',115,24], ['steps','Trittplatten',165,29],
        ['gravel','Kiesweg',155,46],
    ]],
    ['Terrasse', [
        ['glass','Glasdach',172,117], ['glasswood','Glasdach · Holz',172,117],
        ['pergola','Lamellendach',169,112],
        ['sand','Markise · Sand',162,99,'awning'], ['sage','Markise · Salbei',162,99,'awning'],
        ['sail','Sonnensegel',129,115], ['parasol','Sonnenschirm',93,93],
        ['lounger','Sonnenliege',47,97], ['bench','Gartenbank',91,42],
        ['pool','Pool',162,96],
    ]],
    ['Leuchten', [
        ['bollard','Wegeleuchte',60,60,'lamp'], ['walllight','Wandleuchte',77,71,'lamp'],
        ['spot','Bodenspot',61,61,'lamp'], ['double','Doppelleuchte',82,63,'lamp'],
        ['orb','Kugelleuchte',64,64,'lamp'], ['string','Lichterkette',162,42,'lamp'],
    ]],
];
export const families = categories.map(([label]) => label);
export const assets = categories.flatMap(([group,items]) =>
    items.map(([id,label,width,height,kind='graphic'])=>({id,label,width,height,kind,group})));
export const assetById = id => assets.find(item=>item.id===id);
export const assetFile = (asset,on=false) => asset.id + (asset.kind==='lamp' && on ? '-on' : '') + '.svg';
