/*  Pixel Screen — 1-click RGB pixel-screen effect for After Effects
    ----------------------------------------------------------------
    Recreates the Adobe Video tutorial "How To Make Pixel Screen Effect In
    After Effects" in one click:

      Adjustment layer "Pixel Screen" with
        Grid  (red)   3x3, border 2, Soft Light, anchor = comp centre
        Grid  (green) 3x3, border 2, Soft Light, anchor shifted +1/3 pixel
        Grid  (blue)  3x3, border 2, Soft Light, anchor shifted +2/3 pixel
        Grid  (black) 4x4, border 2, Darken, 86% opacity   (the screen mesh)
        Bulge         H radius 1466, V radius 2157, height 0.4 (scaled to comp)
      Null "Pixel Screen Bulge" drives the Bulge Center (animate it to move the lens)

    Every value is driven by sliders on the layer, so you can restyle it afterwards.

    Install: copy to  /Applications/Adobe After Effects <ver>/Scripts/ScriptUI Panels/
             restart AE, open from the Window menu.
    Or run:  File > Scripts > Run Script File...
*/
(function PixelScreen(thisObj) {
    var NAME = "Pixel Screen";

    // Grid "Blending Mode" menu values (separators count as items).
    // Verified in AE 2026 by sampling pixels: Soft Light = 9, Darken = 15.
    var BLEND_SOFT_LIGHT = 9;
    var BLEND_DARKEN = 15;

    function setV(fx, matchName, v) {
        var p = fx.property(matchName);
        if (p) p.setValue(v);
        return p;
    }
    function setE(fx, matchName, expr) {
        var p = fx.property(matchName);
        if (p && p.canSetExpression) p.expression = expr;
        return p;
    }
    function slider(fx, name, v) {
        var s = fx.addProperty("ADBE Slider Control");
        s.name = name;
        s.property(1).setValue(v);
        return s;
    }
    function uniqueLayerName(comp, base) {
        var n = base, i = 2;
        while (true) {
            var taken = false;
            for (var j = 1; j <= comp.numLayers; j++) if (comp.layer(j).name === n) { taken = true; break; }
            if (!taken) return n;
            n = base + " " + (i++);
        }
    }

    var SIZE = 'effect("Pixel Size")(1)';

    // One colour grid (sub-pixel). offsetThirds = 0, 1 or 2.
    function colourGrid(fx, label, rgb, offsetThirds) {
        var g = fx.addProperty("ADBE Grid");
        g.name = label;
        setE(g, "ADBE Grid-0001",                               // Anchor = centre + k/3 of a pixel
            'var s=' + SIZE + ';[thisComp.width/2 + s*' + offsetThirds + '/3, thisComp.height/2]');
        setV(g, "ADBE Grid-0002", 3);                           // Size From: Width & Height Sliders
        setE(g, "ADBE Grid-0004", SIZE);                        // Width
        setE(g, "ADBE Grid-0005", SIZE);                        // Height
        setE(g, "ADBE Grid-0006", 'effect("Border")(1)');       // Border
        setV(g, "ADBE Grid-0012", rgb);                         // Color
        setV(g, "ADBE Grid-0014", BLEND_SOFT_LIGHT);            // Blending Mode
        return g;
    }

    function build(o) {
        var comp = app.project.activeItem;
        if (!(comp && comp instanceof CompItem)) { alert("Open a composition first."); return; }

        app.beginUndoGroup(NAME);
        try {
            var sel = comp.selectedLayers, top = null;
            for (var i = 0; i < sel.length; i++) if (!top || sel[i].index < top.index) top = sel[i];

            var L = comp.layers.addSolid([1, 1, 1], uniqueLayerName(comp, NAME), comp.width, comp.height,
                                         comp.pixelAspect, comp.duration);
            L.adjustmentLayer = true;
            L.label = 9;
            if (top) L.moveBefore(top);
            var fx = L.property("ADBE Effect Parade");

            // Controls
            slider(fx, "Pixel Size", o.size);
            slider(fx, "Border", 2);
            slider(fx, "Mesh Opacity", o.mesh);
            if (o.bulge) slider(fx, "Bulge Height", o.bulgeHeight);

            // RGB sub-pixels
            colourGrid(fx, "Pixel R", [1, 0, 0], 0);
            colourGrid(fx, "Pixel G", [0, 1, 0], 1);
            colourGrid(fx, "Pixel B", [0, 0, 1], 2);

            // Black screen mesh (4x4 at size 3)
            var m = fx.addProperty("ADBE Grid");
            m.name = "Screen Mesh";
            setV(m, "ADBE Grid-0001", [comp.width / 2, comp.height / 2]);
            setV(m, "ADBE Grid-0002", 3);
            setE(m, "ADBE Grid-0004", SIZE + '*4/3');
            setE(m, "ADBE Grid-0005", SIZE + '*4/3');
            setE(m, "ADBE Grid-0006", 'effect("Border")(1)');
            setV(m, "ADBE Grid-0012", [0, 0, 0]);
            setE(m, "ADBE Grid-0013", 'effect("Mesh Opacity")(1)');
            setV(m, "ADBE Grid-0014", BLEND_DARKEN);

            if (o.bulge) {
                var b = fx.addProperty("ADBE Bulge");
                setV(b, "ADBE Bulge-0001", comp.width * 1466 / 1920);   // Horizontal Radius
                setV(b, "ADBE Bulge-0002", comp.height * 2157 / 1080);  // Vertical Radius
                setE(b, "ADBE Bulge-0004", 'effect("Bulge Height")(1)');
                if (o.nullCtrl) {
                    var n = comp.layers.addNull(comp.duration);
                    n.name = uniqueLayerName(comp, NAME + " Bulge");
                    n.label = 9;
                    n.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([50, 50]);
                    n.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width / 2, comp.height / 2]);
                    n.moveBefore(L);
                    setE(b, "ADBE Bulge-0003",
                        'thisComp.layer("' + n.name.replace(/"/g, '\\"') + '").toComp(thisComp.layer("' +
                        n.name.replace(/"/g, '\\"') + '").anchorPoint)');
                } else {
                    setV(b, "ADBE Bulge-0003", [comp.width / 2, comp.height / 2]);
                }
            }
            L.selected = true;
        } catch (err) {
            alert(NAME + " error: " + err.toString() + (err.line ? " (line " + err.line + ")" : ""));
        }
        app.endUndoGroup();
    }

    function removeAll() {
        var comp = app.project.activeItem;
        if (!(comp && comp instanceof CompItem)) return;
        app.beginUndoGroup("Remove " + NAME);
        for (var i = comp.numLayers; i >= 1; i--) {
            if (comp.layer(i).name.indexOf(NAME) === 0) comp.layer(i).remove();
        }
        app.endUndoGroup();
    }

    if ($.global.__PIXELSCREEN_TEST__) { $.global.__PixelScreenBuild__ = build; $.global.__PixelScreenRemove__ = removeAll; return; }

    // ---------- UI ----------
    var win = (thisObj instanceof Panel) ? thisObj : new Window("palette", NAME, undefined, { resizeable: true });
    win.orientation = "column";
    win.alignChildren = ["fill", "top"];
    win.spacing = 6; win.margins = 10;

    var go = win.add("button", undefined, "Make Pixel Screen");
    go.preferredSize.height = 40;

    var p = win.add("panel", undefined, "Options");
    p.alignChildren = ["fill", "top"];

    function row(label, v, min, max, dec) {
        var g = p.add("group");
        var t = g.add("statictext", undefined, label); t.preferredSize.width = 78;
        var s = g.add("slider", undefined, v, min, max); s.preferredSize.width = 100;
        var e = g.add("edittext", undefined, String(v)); e.characters = 4;
        var f = function (x) { return dec ? Math.round(x * 10) / 10 : Math.round(x); };
        s.onChanging = function () { e.text = f(s.value); };
        e.onChange = function () { var x = parseFloat(e.text); if (!isNaN(x)) s.value = x; };
        return { get: function () { var x = parseFloat(e.text); return isNaN(x) ? f(s.value) : x; } };
    }
    var size = row("Pixel size", 3, 2, 30, false);
    var mesh = row("Mesh opacity", 86, 0, 100, false);
    var bh = row("Bulge height", 0.4, 0, 2, true);
    var bulge = p.add("checkbox", undefined, "Bulge (curved screen)"); bulge.value = true;
    var nul = p.add("checkbox", undefined, "Null to move the bulge"); nul.value = true;
    bulge.onClick = function () { nul.enabled = bulge.value; };

    var rm = win.add("button", undefined, "Remove Pixel Screen");

    go.onClick = function () {
        build({ size: size.get(), mesh: mesh.get(), bulge: bulge.value, bulgeHeight: bh.get(), nullCtrl: nul.value });
    };
    rm.onClick = removeAll;

    win.onResizing = win.onResize = function () { this.layout.resize(); };
    if (win instanceof Window) { win.center(); win.show(); } else { win.layout.layout(true); }
})(this);
