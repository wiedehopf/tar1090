/* Original vector silhouettes for the optional Modern appearance. North faces up.
 * Keep upstream shape IDs, dimensions, and type mappings for atlas compatibility. */
let modernAircraftIconsActive = false;
const modernAircraftProfiles = {
    narrowJet: 'M32 2Q28 4 28 13V25L5 40V45L28 37V51L19 58V61L30 58L32 63L34 58L45 61V58L36 51V37L59 45V40L36 25V13Q36 4 32 2Z',
    longJet: 'M32 1Q29 3 29 13V29L4 43V47L29 39V53L20 59V62L31 59L32 64L33 59L44 62V59L35 53V39L60 47V43L35 29V13Q35 3 32 1Z',
    shortJet: 'M32 4Q28 6 28 16V26L6 39V44L28 36V49L19 56V59L30 56L32 61L34 56L45 59V56L36 49V36L58 44V39L36 26V16Q36 6 32 4Z',
    wideJet: 'M32 2Q27 5 27 15V25L3 40V45L27 38V51L17 58V62L30 58L32 63L34 58L47 62V58L37 51V38L61 45V40L37 25V15Q37 5 32 2Z M18 28H22V37H18Z M42 28H46V37H42Z',
    jumbo: 'M32 2Q26 4 26 16V26L3 39V44L27 38V51L16 58V62L30 58L32 63L34 58L48 62V58L37 51V38L61 44V39L38 26V16Q38 4 32 2Z M12 29H16V37H12Z M21 25H25V34H21Z M39 25H43V34H39Z M48 29H52V37H48Z',
    regional: 'M32 2Q29 4 29 14V29L6 43V47L29 40V50L20 56V60L30 57L32 63L34 57L44 60V56L35 50V40L58 47V43L35 29V14Q35 4 32 2Z M24 43H28V51H24Z M36 43H40V51H36Z',
    business: 'M32 3Q29 5 29 15V28L9 41V45L29 38V50L21 55V59L31 56L32 62L33 56L43 59V55L35 50V38L55 45V41L35 28V15Q35 5 32 3Z M24 42H28V49H24Z M36 42H40V49H36Z',
    light: 'M32 5Q29 7 29 17V25L5 28V34L29 32V49L20 52V57L30 55L32 61L34 55L44 57V52L35 49V32L59 34V28L35 25V17Q35 7 32 5Z',
    twin: 'M32 4Q29 7 29 16V26L4 32V37L18 34V42H22V33L29 31V49L19 54V59L31 56L32 62L33 56L45 59V54L35 49V31L42 33V42H46V34L60 37V32L35 26V16Q35 7 32 4Z',
    turboprop: 'M32 4Q29 7 29 17V27L6 34V39L29 33V49L21 54V58L30 55L32 61L34 55L43 58V54L35 49V33L58 39V34L35 27V17Q35 7 32 4Z',
    helicopter: 'M29 13Q25 15 25 25Q25 33 29 36L30 52L24 56V59L31 57L32 62L33 57L40 59V56L34 52L35 36Q39 33 39 25Q39 15 35 13Z M7 22H57V25H7Z M14 12L16 10L50 38L48 40Z',
};
const modernAircraftFamilies = {
    a319:'shortJet', a320:'narrowJet', a321:'longJet', b737:'shortJet', b738:'narrowJet', b739:'longJet',
    airliner:'narrowJet', a332:'wideJet', a359:'wideJet', heavy_2e:'wideJet', heavy_4e:'jumbo', a380:'jumbo',
    jet_swept:'regional', jet_nonswept:'business', cessna:'light', cirrus_sr22:'light', pa24:'light',
    twin_small:'twin', twin_large:'twin', single_turbo:'turboprop', helicopter:'helicopter',
};
const modernAircraftShapes = Object.fromEntries(Object.entries(modernAircraftFamilies).map(([name, family]) => {
    const original = shapes[name];
    return [name, { ...original, name:'modern-' + name, viewBox:'0 0 64 64', noAspect:true,
        transform:null, svg:null, accent:null, path:modernAircraftProfiles[family], strokeScale:1.25 }];
}));

function setModernAircraftIcons(enabled) {
    if (modernAircraftIconsActive === enabled) return;
    modernAircraftIconsActive = enabled;
    if (!loadFinished || heatmap || usp.has('iconTest')) return;
    if (webglLayer && !spritesDataURL) {
        const previous = webglLayer;
        const replacement = new ol.layer.WebGLPoints({
            name:previous.get('name'), type:previous.get('type'), title:previous.get('title'),
            source:webglFeatures, style:aircraftSpriteStyle(spriteSrc), declutter:false,
            zIndex:previous.getZIndex(), visible:previous.getVisible(), opacity:previous.getOpacity(),
            renderBuffer:renderBuffer,
        });
        const position = layers.getArray().indexOf(previous);
        if (position >= 0) layers.setAt(position, replacement);
        webglLayer = replacement;
        replacement.on('change:visible', () => { loStore['layer_webglLayer'] = replacement.getVisible(); });
        previous.dispose();
    }
    // Shape names give SVG caches separate keys; force existing aircraft to pick up the new profile.
    for (const plane of g.planesOrdered) plane.baseMarkerKey = null;
    refreshFilter();
}
