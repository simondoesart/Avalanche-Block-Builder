/*  Pixel Screen v2 — 3D monitor close-up with camera + depth of field
    ------------------------------------------------------------------
    Puts the active comp (or a selected comp/footage in the Project panel)
    on a pixel screen, then films it with a 3D camera, like a macro shot
    of a trading monitor.

    Builds a new comp "<name> - Pixel Screen 3D" containing:
      Pixel Screen Controls  null with every setting as a slider (tweak live)
      Pixel Screen Look      adjustment: contrast, tint, glow, flicker, grain, vignette
      Pixel Screen Camera    one-node camera, depth of field on
      Pixel Screen Rig       3D null the camera orbits around (move it to re-frame)
      Pixel Screen Focus     null parented to the screen: drag it to set what's sharp
      Pixel Screen           your comp as a 3D layer with RGB sub-pixels + mesh

    Install: copy to ~/Library/Preferences/Adobe/After Effects/<ver>/Scripts/ScriptUI Panels/
             restart AE, open from the Window menu.
*/
(function PixelScreenV2(thisObj) {
    var NAME = "Pixel Screen";
    var CTRL = "Pixel Screen Controls", LOOK = "Pixel Screen Look", CAM = "Pixel Screen Camera",
        RIG = "Pixel Screen Rig", FOCUS = "Pixel Screen Focus", SCREEN = "Pixel Screen";

    // Grid "Blending Mode" menu values (verified in AE 2026).
    var BLEND_SOFT_LIGHT = 9, BLEND_DARKEN = 15;

    function C(n) { return 'thisComp.layer("' + CTRL + '").effect("' + n + '")(1)'; }

    var ADV = "Mesh (advanced)";
    var COMP_SECONDS = 60;                                // length of the comp the button makes
    // Values every preset starts from (presets only list what they change)
    var DEFAULTS = { sat: 100, clipLo: 0, clipHi: 100, gamma: 1, lift: 0, subStr: 100, subGap: 2,
                     meshW: 2, meshScale: 133 };
    var DEFAULT_MESH_COL = [0, 0, 0];

    // key, panel label, slider name on the Controls null, min, max, decimals, section
    var FIELDS = [
        ["size",     "Pixel size",     "Pixel Size",      2,   30,  0, "Pixels"],
        ["mesh",     "Mesh opacity",   "Mesh Opacity",    0,   100, 0, "Pixels"],
        ["curve",    "Screen curve",   "Screen Curve",    0,   2,   1, "Pixels"],
        ["sat",      "Saturation",     "Screen Saturation", 0, 200, 0, ADV],
        ["clipLo",   "Clip low",       "Clip Low",        0,   100, 0, ADV],
        ["clipHi",   "Clip high",      "Clip High",       0,   100, 0, ADV],
        ["gamma",    "Gamma",          "Gamma",           0.2, 3,   2, ADV],
        ["lift",     "Black lift",     "Black Lift",      0,   50,  0, ADV],
        ["subStr",   "Sub-pixel str.", "Sub-pixel Strength", 0, 100, 0, ADV],
        ["subGap",   "Sub-pixel gap",  "Sub-pixel Gap",   0,   10,  1, ADV],
        ["meshW",    "Mesh line width","Mesh Width",      0,   20,  1, ADV],
        ["meshScale","Mesh scale %",   "Mesh Scale",      50,  300, 0, ADV],
        ["lens",     "Lens (mm)",      "Lens (mm)",       15,  200, 0, "Camera"],
        ["orbit",    "Orbit",          "Orbit",           -80, 80,  0, "Camera"],
        ["tilt",     "Tilt",           "Tilt",            -60, 60,  0, "Camera"],
        ["roll",     "Roll",           "Roll",            -45, 45,  0, "Camera"],
        ["dist",     "Distance %",     "Distance %",      15,  200, 0, "Camera"],
        ["drift",    "Handheld drift", "Camera Drift",    0,   10,  1, "Camera"],
        ["blur",     "Depth blur",     "Depth Blur",      0,   100, 0, "Camera"],
        ["focus",    "Focus offset",   "Focus Offset",    -800, 800, 0, "Camera"],
        ["contrast", "Contrast",       "Contrast",        -50, 100, 0, "Look"],
        ["bright",   "Brightness",     "Brightness",      -100, 100, 0, "Look"],
        ["glow",     "Glow",           "Glow",            0,   100, 0, "Look"],
        ["glowR",    "Glow radius",    "Glow Radius",     0,   200, 0, "Look"],
        ["tintAmt",  "Tint amount",    "Tint Amount",     0,   100, 0, "Look"],
        ["grain",    "Grain",          "Grain",           0,   20,  1, "Look"],
        ["vig",      "Vignette",       "Vignette",        0,   100, 0, "Look"],
        ["flick",    "Flicker",        "Flicker",         0,   100, 0, "Look"],
        ["flickS",   "Flicker speed",  "Flicker Speed",   1,   30,  0, "Look"]
    ];

    var PRESETS = [
        { name: "Close-up angle (trading screen)",
          v: { size: 4, mesh: 86, curve: 0, lens: 50, orbit: -38, tilt: 6, roll: -2, dist: 55, drift: 1,
               blur: 60, focus: 0, contrast: 20, bright: -4, glow: 35, glowR: 40, tintAmt: 0, grain: 3,
               vig: 40, flick: 0, flickS: 12 }, tint: [0.75, 1, 0.9] },
        { name: "Straight on",
          v: { size: 3, mesh: 86, curve: 0.4, lens: 50, orbit: 0, tilt: 0, roll: 0, dist: 100, drift: 0,
               blur: 0, focus: 0, contrast: 10, bright: 0, glow: 20, glowR: 30, tintAmt: 0, grain: 2,
               vig: 20, flick: 0, flickS: 12 }, tint: [1, 1, 1] },
        { name: "Low hero angle",
          v: { size: 4, mesh: 86, curve: 0, lens: 35, orbit: 28, tilt: -22, roll: 4, dist: 60, drift: 1.5,
               blur: 45, focus: 0, contrast: 25, bright: -6, glow: 40, glowR: 50, tintAmt: 0, grain: 3,
               vig: 45, flick: 0, flickS: 12 }, tint: [1, 1, 1] },
        { name: "Macro pixels",
          v: { size: 6, mesh: 90, curve: 0, lens: 100, orbit: -25, tilt: 10, roll: 0, dist: 30, drift: 0.8,
               blur: 85, focus: 0, contrast: 25, bright: -4, glow: 45, glowR: 30, tintAmt: 0, grain: 4,
               vig: 35, flick: 0, flickS: 12 }, tint: [1, 1, 1] },
        { name: "Old monitor (flicker + tint)",
          v: { size: 5, mesh: 90, curve: 0.8, lens: 50, orbit: -15, tilt: 5, roll: 0, dist: 75, drift: 1,
               blur: 35, focus: 0, contrast: 30, bright: -5, glow: 55, glowR: 60, tintAmt: 45, grain: 8,
               vig: 60, flick: 35, flickS: 14 }, tint: [0.55, 1, 0.65] },
        { name: "Mono screen (grayscale)",
          v: { size: 4, mesh: 90, curve: 0, lens: 50, orbit: -32, tilt: 6, roll: -2, dist: 55, drift: 1,
               blur: 60, focus: 0, contrast: 25, bright: -4, glow: 30, glowR: 40, tintAmt: 0, grain: 3,
               vig: 40, flick: 0, flickS: 12, sat: 0, clipLo: 8, clipHi: 88, gamma: 1.1, lift: 3,
               subStr: 60 }, tint: [1, 1, 1] }
    ];

    // Full value set for preset i: DEFAULTS, then the preset's own values
    function presetValues(i) {
        var P = PRESETS[i], v = {}, k;
        for (k in DEFAULTS) v[k] = DEFAULTS[k];
        for (k in P.v) v[k] = P.v[k];
        return { v: v, tint: P.tint.slice(0), meshCol: (P.meshCol || DEFAULT_MESH_COL).slice(0) };
    }

    // ---------- helpers ----------
    function setV(g, mn, v) { var p = g.property(mn); if (p) p.setValue(v); return p; }
    function setE(g, mn, e) { var p = g.property(mn); if (p && p.canSetExpression) p.expression = e; return p; }
    function findLayer(comp, name) {
        for (var i = 1; i <= comp.numLayers; i++) if (comp.layer(i).name === name) return comp.layer(i);
        return null;
    }
    function uniqueItemName(base) {
        var n = base, k = 2, taken;
        do {
            taken = false;
            for (var i = 1; i <= app.project.numItems; i++) if (app.project.item(i).name === n) { taken = true; break; }
            if (taken) n = base + " " + (k++);
        } while (taken);
        return n;
    }

    function colourGrid(fx, label, rgb, k) {
        var g = fx.addProperty("ADBE Grid");
        g.name = label;
        setE(g, "ADBE Grid-0001", 'var s=' + C("Pixel Size") + ';[thisLayer.width/2 + s*' + k + '/3, thisLayer.height/2]');
        setV(g, "ADBE Grid-0002", 3);
        setE(g, "ADBE Grid-0004", C("Pixel Size"));
        setE(g, "ADBE Grid-0005", C("Pixel Size"));
        setE(g, "ADBE Grid-0006", C("Sub-pixel Gap"));
        setV(g, "ADBE Grid-0012", rgb);
        setE(g, "ADBE Grid-0013", C("Sub-pixel Strength"));
        setV(g, "ADBE Grid-0014", BLEND_SOFT_LIGHT);
    }

    function pickSource() {
        var a = app.project.activeItem;
        if (a && a instanceof CompItem) return a;
        var s = app.project.selection;
        for (var i = 0; i < s.length; i++) {
            if (s[i] instanceof CompItem) return s[i];
            if (s[i] instanceof FootageItem && s[i].hasVideo) return s[i];
        }
        return null;
    }

    // ---------- build ----------
    function build(o) {
        var src = pickSource();
        if (!src) { alert("Open a composition (or select one / a video or image in the Project panel) first."); return null; }
        if (src instanceof CompItem && findLayer(src, CTRL)) {
            alert("This comp is already a Pixel Screen 3D setup.\nUse \"Apply to current\" to change it.");
            return null;
        }
        var w = src.width, h = src.height, pa = src.pixelAspect || 1;
        var dur = COMP_SECONDS;                              // new comp is always 1 minute
        var fps = src.frameRate > 0 ? src.frameRate : 25;

        var comp = null;
        app.beginUndoGroup(NAME + " 3D");
        try {
            comp = app.project.items.addComp(uniqueItemName(src.name + " - Pixel Screen 3D"), w, h, pa, dur, fps);
            comp.bgColor = [0, 0, 0];
            try { comp.parentFolder = src.parentFolder; } catch (e1) {}

            // 1. Controls (first, so every expression can find it)
            var K = comp.layers.addNull(dur);
            K.name = CTRL; K.label = 9;
            var kfx = K.property("ADBE Effect Parade");
            for (var i = 0; i < FIELDS.length; i++) {
                var sl = kfx.addProperty("ADBE Slider Control");
                sl.name = FIELDS[i][2];
                sl.property(1).setValue(o.v[FIELDS[i][0]]);
            }
            var tc = kfx.addProperty("ADBE Color Control");
            tc.name = "Tint Colour";
            tc.property(1).setValue(o.tint);
            var mc = kfx.addProperty("ADBE Color Control");
            mc.name = "Mesh Colour";
            mc.property(1).setValue(o.meshCol || DEFAULT_MESH_COL);

            // 2. Screen: the source as a 3D layer with RGB sub-pixels + black mesh
            var S = comp.layers.add(src);
            S.name = SCREEN; S.label = 9;
            S.threeDLayer = true;
            S.quality = LayerQuality.BEST;
            var sfx = S.property("ADBE Effect Parade");
            colourGrid(sfx, "Pixel R", [1, 0, 0], 0);
            colourGrid(sfx, "Pixel G", [0, 1, 0], 1);
            colourGrid(sfx, "Pixel B", [0, 0, 1], 2);
            var m = sfx.addProperty("ADBE Grid");
            m.name = "Screen Mesh";
            setE(m, "ADBE Grid-0001", '[thisLayer.width/2, thisLayer.height/2]');
            setV(m, "ADBE Grid-0002", 3);
            setE(m, "ADBE Grid-0004", C("Pixel Size") + '*' + C("Mesh Scale") + '/100');
            setE(m, "ADBE Grid-0005", C("Pixel Size") + '*' + C("Mesh Scale") + '/100');
            setE(m, "ADBE Grid-0006", C("Mesh Width"));
            setE(m, "ADBE Grid-0012", C("Mesh Colour"));
            setE(m, "ADBE Grid-0013", C("Mesh Opacity"));
            setV(m, "ADBE Grid-0014", BLEND_DARKEN);

            // Saturation (0 = grayscale, incl. the sub-pixel colours) and levels clip
            var hls = sfx.addProperty("ADBE Color Balance (HLS)");
            hls.name = "Screen Saturation";
            setE(hls, "ADBE Color Balance (HLS)-0003", C("Screen Saturation") + ' - 100');
            var lv = sfx.addProperty("ADBE Pro Levels2");
            lv.name = "Screen Clip";
            setE(lv, "ADBE Pro Levels2-0004", C("Clip Low") + '/100');
            setE(lv, "ADBE Pro Levels2-0005", 'Math.max(' + C("Clip High") + '/100, ' + C("Clip Low") + '/100 + 0.01)');
            setE(lv, "ADBE Pro Levels2-0006", 'Math.max(0.05,' + C("Gamma") + ')');
            setE(lv, "ADBE Pro Levels2-0007", C("Black Lift") + '/100');
            var b = sfx.addProperty("ADBE Bulge");
            b.name = "Screen Curve";
            setV(b, "ADBE Bulge-0001", w * 1466 / 1920);
            setV(b, "ADBE Bulge-0002", h * 2157 / 1080);
            setV(b, "ADBE Bulge-0003", [w / 2, h / 2]);
            setE(b, "ADBE Bulge-0004", C("Screen Curve"));

            // 3. Focus point: lives on the screen surface
            var F = comp.layers.addNull(dur);
            F.name = FOCUS; F.label = 9;
            F.threeDLayer = true;
            F.parent = S;
            F.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([50, 50, 0]);
            F.property("ADBE Transform Group").property("ADBE Position").setValue([w / 2, h / 2, 0]);

            // 4. Rig: the camera orbits this point
            var R = comp.layers.addNull(dur);
            R.name = RIG; R.label = 9;
            R.threeDLayer = true;
            var rt = R.property("ADBE Transform Group");
            rt.property("ADBE Anchor Point").setValue([0, 0, 0]);
            rt.property("ADBE Position").setValue([w / 2, h / 2, 0]);
            var D = C("Camera Drift");
            setE(rt, "ADBE Rotate Y", C("Orbit") + ' + noise([time*0.21, 3])*' + D);
            setE(rt, "ADBE Rotate X", C("Tilt") + ' + noise([time*0.17, 7])*' + D + '*0.6');
            setE(rt, "ADBE Rotate Z", C("Roll") + ' + noise([time*0.13, 11])*' + D + '*0.3');

            // 5. Camera
            var cam = comp.layers.addCamera(CAM, [w / 2, h / 2]);
            cam.label = 9;
            cam.autoOrient = AutoOrientType.NO_AUTO_ORIENT;
            cam.parent = R;
            var ct = cam.property("ADBE Transform Group");
            setV(ct, "ADBE Orientation", [0, 0, 0]);
            setV(ct, "ADBE Rotate X", 0); setV(ct, "ADBE Rotate Y", 0); setV(ct, "ADBE Rotate Z", 0);
            setE(ct, "ADBE Position", '[0, 0, -cameraOption.zoom*' + C("Distance %") + '/100]');
            var co = cam.property("ADBE Camera Options Group");
            setE(co, "ADBE Camera Zoom", 'thisComp.width/36*' + C("Lens (mm)"));
            setV(co, "ADBE Camera Depth of Field", 1);
            setE(co, "ADBE Camera Focus Distance",
                'var F=thisComp.layer("' + FOCUS + '");\n' +
                'var p=F.toWorld(F.anchorPoint);\n' +
                'var c=toWorld([0,0,0]);\n' +
                'var z=normalize(toWorldVec([0,0,1]));\n' +
                'Math.max(1, dot(sub(p,c), z) + ' + C("Focus Offset") + ');');
            setE(co, "ADBE Camera Aperture", 'Math.max(0,' + C("Depth Blur") + ')*thisComp.width/400');
            setV(co, "ADBE Camera Blur Level", 100);

            // 6. Look (2D adjustment over the camera view)
            var A = comp.layers.addSolid([1, 1, 1], LOOK, w, h, pa, dur);
            A.adjustmentLayer = true; A.label = 9;
            var afx = A.property("ADBE Effect Parade");
            var bc = afx.addProperty("ADBE Brightness & Contrast 2");
            setE(bc, "ADBE Brightness & Contrast 2-0001", C("Brightness"));
            setE(bc, "ADBE Brightness & Contrast 2-0002", C("Contrast"));
            var t = afx.addProperty("ADBE Tint");
            setV(t, "ADBE Tint-0001", [0, 0, 0]);
            setE(t, "ADBE Tint-0002", 'thisComp.layer("' + CTRL + '").effect("Tint Colour")(1)');
            setE(t, "ADBE Tint-0003", C("Tint Amount"));
            var g = afx.addProperty("ADBE Glo2");
            setV(g, "ADBE Glo2-0002", 140);                                   // threshold ~55%
            setE(g, "ADBE Glo2-0003", C("Glow Radius"));
            setE(g, "ADBE Glo2-0004", C("Glow") + '/100');
            var ex = afx.addProperty("ADBE Exposure2");
            ex.name = "Flicker";
            setE(ex, "ADBE Exposure2-0003",
                'var a=' + C("Flicker") + '/100, s=Math.max(1,' + C("Flicker Speed") + ');\n' +
                'var v=0;\n' +
                'if (a>0) { posterizeTime(s); seedRandom(7,false); var r=random(); v=(r<0.1 ? -a*1.2 : 0) + random(-a,a)*0.25; }\n' +
                'v;');
            var n = afx.addProperty("ADBE Noise");
            n.name = "Grain";
            setE(n, "ADBE Noise-0001", C("Grain"));
            try {
                var vg = afx.addProperty("CC Vignette");
                setE(vg, "CS Vignette-0001", C("Vignette"));
            } catch (e2) {}

            // Black backdrop so the area outside the screen isn't transparent
            var BG = comp.layers.addSolid([0, 0, 0], "Pixel Screen Backdrop", w, h, pa, dur);
            BG.label = 9; BG.locked = false;
            BG.moveToEnd();

            // Order: Controls, Look, Camera, Rig, Focus, Screen, Backdrop
            K.moveToBeginning();
            comp.openInViewer();
        } catch (err) {
            alert(NAME + " error: " + err.toString() + (err.line ? " (line " + err.line + ")" : ""));
        }
        app.endUndoGroup();
        return comp;
    }

    // ---------- pushing values into an existing setup ----------
    var UNDO_CMD = 16;                                    // Edit > Undo

    function currentControls() {
        var comp = app.project.activeItem;
        return (comp && comp instanceof CompItem) ? findLayer(comp, CTRL) : null;
    }
    // setValue only when the value really changes (a same-value set still adds an undo step)
    function setIfChanged(prop, v) {
        var cur = prop.value;
        if (v instanceof Array) {
            if (Math.abs(cur[0] - v[0]) < 1e-6 && Math.abs(cur[1] - v[1]) < 1e-6 && Math.abs(cur[2] - v[2]) < 1e-6) return false;
        } else if (Math.abs(cur - v) < 1e-9) return false;
        prop.setValue(v);
        return true;
    }
    // sliders: { "Slider Name": value }, colours: { "Colour Name": [r,g,b] }.
    // One undo group; returns true if anything changed (an unchanged push leaves no undo step).
    function push(K, label, sliders, colours) {
        var fx = K.property("ADBE Effect Parade"), changed = false, n, e;
        app.beginUndoGroup(label);
        try {
            for (n in sliders) { e = fx.property(n); if (e && setIfChanged(e.property(1), sliders[n])) changed = true; }
            for (n in colours) { e = fx.property(n); if (e && setIfChanged(e.property(1), colours[n])) changed = true; }
        } catch (err) {}
        app.endUndoGroup();
        return changed;
    }
    function allSliders(o) {
        var s = {};
        for (var i = 0; i < FIELDS.length; i++) s[FIELDS[i][2]] = o.v[FIELDS[i][0]];
        return s;
    }
    function applyToCurrent(o, label) {
        var K = currentControls();
        if (!K) { alert("Open a Pixel Screen 3D comp first."); return; }
        push(K, label || ("Apply " + NAME), allSliders(o), { "Tint Colour": o.tint, "Mesh Colour": o.meshCol });
    }

    // Live preview. A slider drag fires many updates; each one first undoes the
    // previous update of the same drag, so the whole drag is ONE undo step.
    var live = { on: true, key: null, made: false };
    function liveUpdate(key, label, sliders, colours, finished) {
        if (!live.on) return;
        var K = currentControls();
        if (!K) { live.key = null; live.made = false; return; }
        if (live.key === key && live.made) app.executeCommand(UNDO_CMD);
        K = currentControls();
        live.made = K ? push(K, NAME + ": " + label, sliders, colours) : false;
        live.key = finished ? null : key;
        if (finished) live.made = false;
    }

    if ($.global.__PIXELSCREEN2_TEST__) {
        $.global.__PS2__ = { build: build, apply: applyToCurrent, liveUpdate: liveUpdate, live: live, PRESETS: PRESETS, FIELDS: FIELDS, presetValues: presetValues };
        return;
    }

    // ---------- UI ----------
    var win = (thisObj instanceof Panel) ? thisObj : new Window("palette", NAME + " v2", undefined, { resizeable: true });
    win.orientation = "column";
    win.alignChildren = ["fill", "top"];
    win.spacing = 6; win.margins = 10;

    var go = win.add("button", undefined, "Make Pixel Screen 3D");
    go.preferredSize.height = 36;

    var pg = win.add("group");
    pg.add("statictext", undefined, "Preset");
    var presetNames = [];
    for (var pi = 0; pi < PRESETS.length; pi++) presetNames.push(PRESETS[pi].name);
    var dd = pg.add("dropdownlist", undefined, presetNames);
    dd.alignment = ["fill", "center"];
    var liveCb = win.add("checkbox", undefined, "Live preview (updates the open Pixel Screen comp)");
    liveCb.value = true;

    var rows = {}, sections = {}, cols = {};
    var advPanel = null, advBtn = null;

    function setAdvanced(show) {
        if (!advPanel) return;
        advPanel.visible = show;
        advPanel.maximumSize.height = show ? 10000 : 0;
        advBtn.text = (show ? "\u25BE " : "\u25B8 ") + "Advanced mesh options";
        win.layout.layout(true);
        win.layout.resize();
    }
    function section(name) {
        if (!sections[name]) {
            if (name === ADV) {                        // twirl-down: toggle button + hidden panel
                advBtn = win.add("button", undefined, "");
                advBtn.alignment = ["left", "top"];
                advBtn.onClick = function () { setAdvanced(!advPanel.visible); };
            }
            var p = win.add("panel", undefined, name);
            p.alignChildren = ["fill", "top"]; p.spacing = 2;
            sections[name] = p;
            if (name === ADV) advPanel = p;
        }
        return sections[name];
    }
    function row(f) {
        var p = section(f[6]), dec = f[5], m = Math.pow(10, dec);
        var g = p.add("group");
        var t = g.add("statictext", undefined, f[1]); t.preferredSize.width = 88;
        var s = g.add("slider", undefined, f[3], f[3], f[4]); s.preferredSize.width = 110;
        var e = g.add("edittext", undefined, "0"); e.characters = 5;
        var fmt = function (x) { return Math.round(x * m) / m; };
        var one = function (x) { var o = {}; o[f[2]] = x; return o; };
        s.onChanging = function () { var x = fmt(s.value); e.text = x; liveUpdate(f[0], f[1], one(x), {}, false); };
        s.onChange = function () { var x = fmt(s.value); e.text = x; liveUpdate(f[0], f[1], one(x), {}, true); };
        e.onChange = function () {
            var x = parseFloat(e.text);
            if (isNaN(x)) return;
            s.value = x;
            liveUpdate(f[0], f[1], one(x), {}, true);
        };
        rows[f[0]] = {
            drag: function (x) { s.value = x; s.onChanging(); },    // used by tests
            release: function () { s.onChange(); },
            get: function () { var x = parseFloat(e.text); return isNaN(x) ? fmt(s.value) : x; },
            set: function (x) { s.value = x; e.text = fmt(x); }
        };
    }
    // Colour swatch + Pick... button
    function colourRow(key, sectionName, label, initial, ctlName) {
        var cg = section(sectionName).add("group");
        var cl = cg.add("statictext", undefined, label); cl.preferredSize.width = 88;
        var sw = cg.add("panel"); sw.preferredSize = [60, 18];
        var pick = cg.add("button", undefined, "Pick...");
        var c = { value: initial.slice(0) };
        c.paint = function () {
            try {
                sw.graphics.backgroundColor = sw.graphics.newBrush(sw.graphics.BrushType.SOLID_COLOR, [c.value[0], c.value[1], c.value[2], 1]);
                sw.hide(); sw.show();
            } catch (e) {}
        };
        c.set = function (v) { c.value = v.slice(0); c.paint(); };
        pick.onClick = function () {
            var v = c.value;
            var hex = (Math.round(v[0] * 255) << 16) | (Math.round(v[1] * 255) << 8) | Math.round(v[2] * 255);
            var r = $.colorPicker(hex);
            if (r < 0) return;
            c.set([((r >> 16) & 255) / 255, ((r >> 8) & 255) / 255, (r & 255) / 255]);
            c.pushLive();
        };
        c.pushLive = function () { var o = {}; o[ctlName] = c.value.slice(0); liveUpdate(key, label, {}, o, true); };
        cols[key] = c;
    }
    for (var fi = 0; fi < FIELDS.length; fi++) {
        row(FIELDS[fi]);
        if (FIELDS[fi][0] === "tintAmt") colourRow("tint", "Look", "Tint colour", [1, 1, 1], "Tint Colour");
        if (FIELDS[fi][0] === "meshScale") colourRow("meshCol", ADV, "Mesh colour", DEFAULT_MESH_COL, "Mesh Colour");
    }

    function loadPreset(i) {
        var o = presetValues(i);
        for (var k in o.v) if (rows[k]) rows[k].set(o.v[k]);
        cols.tint.set(o.tint);
        cols.meshCol.set(o.meshCol);
    }
    var loading = true;
    dd.onChange = function () {
        if (!dd.selection) return;
        loadPreset(dd.selection.index);
        if (loading) return;
        var o = values();
        liveUpdate("preset", "preset " + PRESETS[dd.selection.index].name, allSliders(o),
                   { "Tint Colour": o.tint, "Mesh Colour": o.meshCol }, true);
    };
    dd.selection = 0;
    loading = false;

    function values() {
        var v = {};
        for (var i = 0; i < FIELDS.length; i++) v[FIELDS[i][0]] = rows[FIELDS[i][0]].get();
        return { v: v, tint: cols.tint.value.slice(0), meshCol: cols.meshCol.value.slice(0) };
    }

    var bg = win.add("group");
    bg.alignChildren = ["fill", "center"];
    var ap = bg.add("button", undefined, "Apply to current");
    var tip = win.add("statictext", undefined, "Move 'Pixel Screen Focus' to set what's sharp.", { multiline: true });

    go.onClick = function () { build(values()); };
    ap.onClick = function () { applyToCurrent(values()); };
    liveCb.onClick = function () {
        live.on = liveCb.value;
        live.key = null; live.made = false;
        if (live.on && currentControls()) applyToCurrent(values(), NAME + ": sync panel");
    };

    win.onResizing = win.onResize = function () { this.layout.resize(); };
    setAdvanced(false);                                   // advanced options start folded
    if ($.global.__PIXELSCREEN2_UITEST__) {               // headless UI test hook
        $.global.__PS2UI__ = { win: win, values: values, setAdvanced: setAdvanced, dd: dd, rows: rows, cols: cols,
                               live: live, liveCb: liveCb,
                               advVisible: function () { return advPanel.visible; } };
        win.layout.layout(true);
        return;
    }
    if (win instanceof Window) { win.center(); win.show(); } else { win.layout.layout(true); }
})(this);
