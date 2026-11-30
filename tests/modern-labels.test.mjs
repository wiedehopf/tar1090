import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function renderer() {
    class Style { constructor(options){this.options=options;} }
    const context = {
        ol:{style:{Fill:Style,Stroke:Style,Text:Style,Style}},
        modernAircraftIconsActive:false, globalScale:1, labelScale:1, loadFinished:true,
        refreshFilter:()=>{}, hslToRgb:()=> '#f2bd54', webgl:true,
        g:{enableLabels:true,extendedLabels:2,zoomLvl:12}, multiSelect:false,
        labelZoom:6,labelZoomGround:12,labelZoomAIS:8,useRouteAPI:true,
        NBSP:'\u00a0',NNBSP:'\u202f',labelsGeom:false,labels_top:false,
        adjust_geom_alt:value=>value,adjust_baro_alt:value=>value,
        format_altitude_brief:(value,rate)=>`${rate < 0 ? '▼' : '▲'}${value} ft`,
        format_speed_brief:value=>`${value} kt`,format_speed_long:value=>`${value} kt`,
        format_track_arrow:()=> '↗', DisplayUnits:'aeronautical',showLabelUnits:true,
        atcStyle:false,windLabelsSlim:false,SelectedAllPlanes:false,
        labelFill:{native:'fill'},bgFill:{native:'background'},labelStrokeNarrow:{native:'stroke'},labelFont:'bold 12px Tahoma',
    };
    vm.createContext(context);
    for(const file of ['modern-labels.js','planeObject.js']) vm.runInContext(fs.readFileSync(new URL(`../html/${file}`,import.meta.url),'utf8'),context);
    const plane = Object.assign(Object.create(context.PlaneObject.prototype),{
        shape:{name:'a320',w:30,h:34},scale:1,strokeWidth:1,getMarkerColor:()=>[],
        flight:'UAL1875 ',registration:'N37470',icaoType:'B739',icao:'a32893',
        altitude:4825,alt_geom:4875,vert_rate:-500,speed:245,squawk:'1234',
        dataSource:'adsb',routeString:'ORD–DEN',selected:false,onGround:false,wd:270,ws:42,zIndex:100,
        marker:{getStyle(){return this.style;},setStyle(style){this.style=style;}},
    });
    return {context,plane,render(){plane.updateIcon();return plane.marker.style.options.text?.options;}};
}

test('Modern preserves native text in every label mode, including emergency and fallback fields',()=>{
    const {context,plane,render}=renderer();
    for(const mode of [0,1,2,3]) for(const atc of [false,true]) for(const squawk of ['1234','7500','7600','7700']) {
        context.g.extendedLabels=mode;context.atcStyle=atc;plane.squawk=squawk;
        context.modernAircraftIconsActive=false;
        const native=render().text;
        context.modernAircraftIconsActive=true;
        assert.equal(render().text,native,`${mode}/${atc}/${squawk}`);
    }
    context.atcStyle=false;context.g.extendedLabels=2;plane.flight='';
    for(const registration of ['N37470',null]) for(const altitude of [4825,null]) {
        plane.registration=registration;plane.altitude=altitude;
        context.modernAircraftIconsActive=false;const native=render().text;
        context.modernAircraftIconsActive=true;assert.equal(render().text,native);
    }
    context.g.enableLabels=false;assert.equal(render(),undefined,'respect native visibility');
});

test('Modern uses outlined text without boxes across selection states; Classic is restored exactly',()=>{
    const {context,plane,render}=renderer();
    const native=JSON.stringify(render());
    context.modernAircraftIconsActive=true;
    const light=render();assert.match(light.font,/500 12px\/15px system-ui/);
    assert.equal(light.fill.options.color,'#ffffff');
    assert.equal(light.stroke.options.color,'rgba(0,0,0,0.8)');
    assert.equal(light.backgroundFill,null);assert.equal(light.backgroundStroke,null);
    plane.selected=true;const selected=render();
    assert.equal(selected.backgroundFill,null);assert.equal(selected.backgroundStroke,null);
    plane.squawk='7700';const emergency=render();
    assert.equal(emergency.backgroundFill,null);assert.equal(emergency.backgroundStroke,null);
    assert.equal(emergency.fill.options.color,light.fill.options.color);
    context.labelScale=1.5;assert.match(render().font,/18px\/22.5px/);
    context.labelScale=1;plane.selected=false;plane.squawk='1234';
    context.modernAircraftIconsActive=false;
    assert.equal(JSON.stringify(render()),native,'native text/style/offsets/padding restored');
});
