/* place_single_plate.jsx — один клип + позиция/масштаб через эффект Transform (время в СЕКУНДАХ) */
(function () {
    if (!app.project || !app.project.activeSequence) { alert("Открой проект и активную секвенцию."); return; }

    // === ПАРАМЕТРЫ СЕКВЕНЦИИ/ШАГА ===
    var fps = 25;
    var itemFrames = 126;                 // длительность одного шага (как в markers_only)
    var totalSec = 0;

    // === ЦЕЛЕВЫЕ ВЕЛИЧИНЫ (как на твоём эталоне) ===
    var POS_X = 1920;                     // позиция X
    var POS_Y = 1732;                     // позиция Y
    var SCALE = 287.1;                    // масштаб %
    var ANCHOR_X = 550;                   // якорь X
    var ANCHOR_Y = 149.5;                 // якорь Y

    // === УТИЛИТЫ ===
    function countMarkersSeconds(seq, stepFrames, fps){
        var n = 0;
        try {
            var ms = seq.markers, m = ms.getFirstMarker();
            while (m) { n++; m = ms.getNextMarker(m); }
        } catch(_){}
        return (n * stepFrames) / fps; // секунды
    }

    function findItemRecursive(bin, names){
        for (var i=0; i<bin.children.numItems; i++){
            var it = bin.children[i];
            if (!it) continue;
            for (var j=0; j<names.length; j++){
                if (it.name === names[j]) return it;
            }
            if (it.type === 2){ var sub = findItemRecursive(it, names); if (sub) return sub; }
        }
        return null;
    }

    // универсальный сеттер свойства (пробуем разные сигнатуры и языки UI)
    function setPropSafe(comp, dispNames, value){
        var p = null, ok = false, k;
        if (comp && comp.properties && comp.properties.getParamForDisplayName){
            for (k=0; k<dispNames.length; k++){
                p = comp.properties.getParamForDisplayName(dispNames[k]);
                if (p){
                    try { p.setValue(value, 1); ok = true; break; } catch(e){}
                    try { p.setValue(value); ok = true; break; } catch(e){}
                }
            }
        }
        return ok;
    }

    // добавляем эффект Transform и задаём значения
    function addOrConfigureTransform(clip){
        try {
            var comps = clip.components;
            var t = null, c, comp;

            // 1) попробуем найти уже добавленный Transform
            for (c=0; c<comps.numItems; c++){
                comp = comps[c];
                if (!comp) continue;
                if (comp.matchName === "ADBE Transform" || comp.displayName === "Transform" || comp.displayName === "Преобразование"){
                    t = comp; break;
                }
            }
            // 2) если нет — добавим
            if (!t){
                if (typeof comps.addVideoEffect === "function"){
                    t = comps.addVideoEffect("ADBE Transform");
                } else if (typeof comps.addComponent === "function"){
                    t = comps.addComponent("ADBE Transform");
                }
            }
            if (!t){ return false; }

            // включим Uniform Scale (если есть)
            setPropSafe(t, ["Uniform Scale", "Сохранять пропорции"], 1);

            // задаём позицию/масштаб/якорь
            setPropSafe(t, ["Position", "Положение"], [POS_X, POS_Y]);
            setPropSafe(t, ["Scale", "Масштаб"], SCALE);
            setPropSafe(t, ["Anchor Point", "Точка опоры"], [ANCHOR_X, ANCHOR_Y]);

            // чтобы Transform не размывал при движении — отключим shutter, если есть такой параметр
            setPropSafe(t, ["Use Composition's Shutter Angle", "Использовать угол затвора композиции"], 0);
            setPropSafe(t, ["Shutter Angle", "Угол затвора"], 0);

            return true;
        } catch(e){ return false; }
    }

    // === ОСНОВНОЙ ХОД ===
    var seq = app.project.activeSequence;

    totalSec = countMarkersSeconds(seq, itemFrames, fps);
    if (totalSec <= 0){
        alert("Сначала запусти markers_only.jsx (маркеров нет).");
        return;
    }

    // клип плашки уже должен быть в Project
    var plateItem = findItemRecursive(app.project.rootItem, ["PLATE", "PLATE.png"]);
    if (!plateItem){
        alert('Не найден Project Item "PLATE" или "PLATE.png". Импортируй плашку вручную.');
        return;
    }

    // вставим ОДИН клип на V1
    var V1 = seq.videoTracks[0];
    V1.insertClip(plateItem, 0.0);
    var clip = V1.clips[V1.clips.numItems-1];
    clip.end = totalSec;

    // НЕ трогаем Motion (чтобы не ловить 32767),
    // вся геометрия — через Transform.
    var ok = addOrConfigureTransform(clip);

    alert("Готово. Длительность: " + totalSec.toFixed(2) + " c. Transform применён: " + (ok ? "да" : "нет"));
})();
