/* cut_by_srt.jsx — вставляет/режет плашку по таймингам из SRT (ES3-safe) */
(function () {
    if (!app.project || !app.project.activeSequence) { alert("Открой проект и активную секвенцию."); return; }

    // === НАСТРОЙКИ (ИЗМЕНИ ПОД СЕБЯ) ===
    var SRT_PATH = "/Users/kkmac2/Documents/PremiereScript/text_script.srt"; // путь к .srt
    var PLATE_NAMES = ["PLATE", "PLATE.png"]; // как называется плашка в Project (любое из этих имён)

    // НЕ трогаем Motion/Transform (это отдельный вопрос), задача — нарезать по .srt

    // === УТИЛИТЫ ES3 ===
    function readTextFile(path){
        var f = new File(path);
        if (!f.exists){ throw new Error("Не найден файл: " + path); }
        f.encoding = "UTF-8";
        if (!f.open("r")){ throw new Error("Не открыть файл: " + path); }
        var data = f.read(); f.close();
        if (data && data.charCodeAt(0) === 0xFEFF) data = data.substring(1); // убрать BOM
        return data;
    }

    function trim(s){ return s.replace(/^\s+|\s+$/g, ""); }

    function hms_to_seconds(h, m, s, ms){
        return (parseInt(h,10)*3600) + (parseInt(m,10)*60) + (parseInt(s,10)) + (parseInt(ms,10)/1000.0);
    }

    // Простенький парсер SRT (без map/filter)
    function parseSRT(text){
        var lines = text.split(/\r\n|\n|\r/);
        var blocks = [];
        var i = 0, n = lines.length;

        while (i < n){
            // 1) номер (может быть пустой — скипаем всё пустое)
            while (i<n && trim(lines[i])==="") i++;
            if (i>=n) break;

            // возможно номер
            var maybeNum = trim(lines[i]);
            i++;

            // 2) строка времени
            while (i<n && trim(lines[i])==="") i++;
            if (i>=n) break;

            var timeLine = trim(lines[i]);
            i++;

            var m = timeLine.match(/^(\d{2}):(\d{2}):(\d{2}),(\d{3})\s+-->\s+(\d{2}):(\d{2}):(\d{2}),(\d{3})/);
            if (!m){
                // не похоже на таймлайн — пропустим этот блок
                continue;
            }
            var start = hms_to_seconds(m[1],m[2],m[3],m[4]);
            var end   = hms_to_seconds(m[5],m[6],m[7],m[8]);

            // 3) текстовые строки до пустой
            var textLines = [];
            while (i<n && trim(lines[i])!==""){
                textLines.push(lines[i]);
                i++;
            }
            // теперь i на пустой строке (или на конце), увеличим чтобы перескочить пустую
            while (i<n && trim(lines[i])==="") i++;

            // Соберём блок
            var textJoined = "";
            if (textLines.length>0){
                // первая строка — как имя клипа
                textJoined = trim(textLines[0]);
            }
            blocks.push({start:start, end:end, title:textJoined});
        }
        return blocks;
    }

    function findItemRecursive(bin, names){
        var i, it, j;
        for (i=0; i<bin.children.numItems; i++){
            it = bin.children[i];
            if (!it) continue;
            for (j=0; j<names.length; j++){
                if (it.name === names[j]) return it;
            }
            if (it.type === 2 /*Bin*/){
                var sub = findItemRecursive(it, names);
                if (sub) return sub;
            }
        }
        return null;
    }

    // === ЧИТАЕМ SRT → интервалы ===
    var raw = "";
    try { raw = readTextFile(SRT_PATH); }
    catch(e){ alert(e.message); return; }

    var cues = parseSRT(raw);
    if (!cues || cues.length===0){ alert("В SRT не найдено таймингов."); return; }

    // === ИЩЕМ ПЛАШКУ В PROJECT ===
    var plateItem = findItemRecursive(app.project.rootItem, PLATE_NAMES);
    if (!plateItem){
        alert('Не найден клип плашки в Project: ' + PLATE_NAMES.join(" / ") + '\nИмпортируй плашку и проверь имя.');
        return;
    }

    // === ВСТАВЛЯЕМ НАРЕЗКУ НА V1 ===
    var seq = app.project.activeSequence;
    var V1  = seq.videoTracks[0];

    // На всякий: уберём всё с V1 в диапазоне покрываемом SRT
    // (в старом API нет удобного удаления по диапазону; просто предупреждаем)
    // Рекомендуется: работай на пустой V1.

    // Вставляем по одному клипу на каждый интервал
    // (Вставка в секундах — insertClip(item, timeInSeconds))
    var i, c, startSec, endSec, clip;
    for (i=0; i<cues.length; i++){
        startSec = cues[i].start;
        endSec   = cues[i].end;

        // пропускаем нулевые/отрицательные/перевёрнутые интервалы
        if (!(endSec>startSec)) continue;

        V1.insertClip(plateItem, startSec);
        // последний клип в дорожке — только что вставленный
        c = V1.clips[V1.clips.numItems-1];
        // обрежем под конец интервала
        c.end = endSec;

        // подпишем клип (удобно ориентироваться)
        try { c.name = cues[i].title || "PLATE"; } catch(_){}
    }

    alert("Готово: вставлено клипов — " + cues.length + ".\nИсточник: " + SRT_PATH);
})();
