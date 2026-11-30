/* Modern map-label presentation only. The native label text remains authoritative. */
let modernLabelSizeKey = '';
const modernLabelCache = new Map();

function modernAircraftLabelAppearance() {
    if (!modernAircraftIconsActive) return null;
    const scale = globalScale * labelScale;
    const sizeKey = `${scale}:${globalScale}`;
    if (sizeKey !== modernLabelSizeKey) {
        modernLabelCache.clear();
        modernLabelSizeKey = sizeKey;
    }
    const key = `modern-label-outline:${sizeKey}`;
    if (modernLabelCache.has(key)) return modernLabelCache.get(key);
    const appearance = {key, options:{
        font:`500 ${12 * scale}px/${15 * scale}px system-ui, -apple-system, "Segoe UI", sans-serif`,
        fill:new ol.style.Fill({color:'#ffffff'}),
        stroke:new ol.style.Stroke({color:'rgba(0,0,0,0.8)',width:2.5 * globalScale}),
        backgroundFill:null,
        backgroundStroke:null,
        padding:[0,0,0,0],
    }};
    modernLabelCache.set(key, appearance);
    return appearance;
}
