/* markers_only.jsx — только маркеры (время в СЕКУНДАХ) */
(function () {
    if (!app.project || !app.project.activeSequence) { alert("Открой проект и активную секвенцию."); return; }

    var textFileStr = "/Users/kkmac2/Documents/PremiereScript/text_script.txt";
    var fps = 25;
    var itemFrames = 126; // ≈5.04 s @ 25 fps

    function trimRight(s){ return s.replace(/\s+$/, ""); }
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

    var lines;
    try { lines = readLines(textFileStr); }
    catch(e){ alert(e.message); return; }
    if (!lines.length){ alert("В текстовом файле нет строк."); return; }

    var seq = app.project.activeSequence;

    // очистим прежние маркеры секвенции
    try {
        var ms = seq.markers;
        var m = ms.getFirstMarker();
        while (m) { var next = ms.getNextMarker(m); ms.deleteMarker(m); m = next; }
    } catch (_){}

    var stepSec = itemFrames / fps;   // длительность одного маркера в секундах
    var curSec  = 0.0;

    for (var i=0; i<lines.length; i++){
        var mark = seq.markers.createMarker(curSec); // секунды!
        mark.name = lines[i];
        mark.end  = curSec + stepSec;               // секунды!
        curSec += stepSec;
    }

    alert("Готово: поставлено маркеров — " + lines.length);
})();
