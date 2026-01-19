/* generate_graphics_safemode.jsx — Premiere ExtendScript (без importFiles и insertGraphic) */
(function () {
    if (!app.project || !app.project.activeSequence) { alert("Открой проект и активную секвенцию."); return; }

    // === НАСТРОЙКИ ===
    var plateItemName = "PLATE"; // имя клипа плашки в Project (то, что в окне Project)
    var textFileStr   = "/Users/kkmac2/Documents/PremiereScript/text_script.txt";
    var fps = 25;
    var itemFrames = 126;                 // ≈5.04s @25fps
    var width = 3840, height = 2160;
    var plateScale = 287.091;
    var plateCenterX = 0, plateCenterY = 2.1806;

    // === УТИЛИТЫ (ES3) ===
    function trimRight(s){ return s.replace(/\s+$/, ""); }
    function timeToTicks(frames){ return (frames / fps) * 254016000000; } // Premiere ticks/sec

    function readLines(path){
        var f = new File(path);
        if (!f.exists){ throw new Error("Нет файла: " + path); }
        f.encoding = "UTF-8";
        if (!f.open("r")){ throw new Error("Не открыть файл: " + path); }
        var data = f.read(); f.close();
        if (data && data.charCodeAt(0) === 0xFEFF) data = data.substring(1);
        var raw = data.split(/\r\n|\n|\r/);
        var out = [], i, line;
        for (i=0; i<raw.length; i++){
            line = trimRight(raw[i]);
            if (line && line.length > 0) out.push(line);
        }
        return out;
    }

    function findItemRecursive(bin, name){
        var i, it;
        for (i=0; i<bin.children.numItems; i++){
            it = bin.children[i];
            if (!it) continue;
            if (it.name === name) return it;
            if (it.type === 2 /*Bin*/) {
                var sub = findItemRecursive(it, name);
                if (sub) return sub;
            }
        }
        return null;
    }

    function setMotion(clip, scale, cx, cy){
        try {
            var comps = clip.components;
            for (var c=0; c<comps.numItems; c++){
                var comp = comps[c];
                if (comp && (comp.matchName === "ADBE Motion" ||
                             comp.displayName === "Motion" ||
                             comp.displayName === "Движение")){
                    var props = comp.properties;
                    var scaleProp = props.getParamForDisplayName ? props.getParamForDisplayName("Scale") : null;
                    if (scaleProp) scaleProp.setValue(scale, 1);
                    var posProp = props.getParamForDisplayName ? props.getParamForDisplayName("Position") : null;
                    if (posProp) posProp.setValue([width/2 + cx, height/2 + cy], 1);
                    break;
                }
            }
        } catch(e){}
    }

    // === ДАННЫЕ ===
    var lines;
    try { lines = readLines(textFileStr); }
    catch(e){ alert(e.message); return; }
    if (!lines.length){ alert("В текстовом файле нет строк."); return; }

    var plateItem = findItemRecursive(app.project.rootItem, plateItemName);
    if (!plateItem){ alert('Не найден Project Item с именем "' + plateItemName + '". Импортируй плашку вручную и переименуй её в "'+plateItemName+'".'); return; }

    var seq = app.project.activeSequence;
    var vTracks = seq.videoTracks;
    if (vTracks.numTracks < 1){ alert("На секвенции нет видеодорожек."); return; }

    // гарантируем минимум 1 видео-дорожку
    var V1 = vTracks[0];

    // === РАССТАНОВКА ===
    var curFrame = 0;
    for (var i=0; i<lines.length; i++){
        var line = lines[i];
        var startTicks = timeToTicks(curFrame);
        var endTicks   = timeToTicks(curFrame + itemFrames);

        // V1: плашка
        V1.insertClip(plateItem, startTicks);
        var plateClip = V1.clips[V1.clips.numItems-1];
        plateClip.end = endTicks;
        setMotion(plateClip, plateScale, plateCenterX, plateCenterY);

        // Маркер с текстом (пока вместо графики — безопасно, без зависаний)
        try {
            var m = seq.markers.createMarker(startTicks);
            m.name = line;
            m.end = endTicks;
        } catch(_) {}

        curFrame += itemFrames;
    }

    alert("Готово: разложено " + lines.length + " клипов. Текст — в маркерах.");
})();
