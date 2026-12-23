function goto(url) {
    console.log(url);
    htmx.ajax('GET', url, {
        target: '#app',
        swap: 'innerHTML',
        push: true,
        select: '#app'
    });
}

function rawGoto(url){
    window.location.assign(url);
}

function stripOrigin(src) {
    try {
        const u = new URL(src, location.origin);
        if (u.origin === location.origin) {
            return u.pathname + u.search + u.hash;
        }
        return src;
    } catch {
        return src;
    }
}    

function goBack() {
    try {
        const ref = document.referrer;
        if (ref) {
            const prev = new URL(ref, location.href);
            if (prev.origin === location.origin) {
                history.back();
                return;
            }
        }
    } catch (e) {
        /* ignore */
    }
    window.location.assign('/');
}

function checkSaveGoto(url) {
    const unsaved = window.__unsaved;
    if (unsaved){
        newToast("warning", "저장되지 않은 변경사항 (한 번 더 클릭해서 나가기)");
        window.__unsaved = false;
        return;
    }

    goto(url);
}

function checkSaveRawGoto(url) {
    const unsaved = window.__unsaved;
    if (unsaved){
        newToast("warning", "저장되지 않은 변경사항 (한 번 더 클릭해서 나가기)");
        window.__unsaved = false;
        return;
    }

    rawGoto(url);
}

