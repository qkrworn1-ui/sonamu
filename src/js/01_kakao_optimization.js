// --- [0. 환경별 최적화 - 카카오톡 브라우저 최적화 및 기본 외부 브라우저 전환] ---
(function() {
    const ua = (navigator.userAgent || '').toLowerCase();
    if (!ua.includes('kakaotalk')) return;

    const currentUrl = window.location.href;
    // 이미 한 번 외부 브라우저 전환을 시도했으면 무한 리디렉션 방지
    try {
        if (sessionStorage.getItem('sonamu_kakao_ext_tried') === '1') return;
        sessionStorage.setItem('sonamu_kakao_ext_tried', '1');
    } catch (e) {}

    if (ua.includes('android')) {
        // Android 카카오톡: 크롬·삼성인터넷 등 사용자가 설정한 기본 브라우저로 즉시 전환
        try {
            window.location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(currentUrl);
        } catch (e) {
            window.location.href = 'intent://' + currentUrl.replace(/https?:\/\//i, '') + '#Intent;scheme=https;package=com.android.chrome;end';
        }
    } else {
        // iOS 카카오톡: 외부 브라우저(Safari) 열기 안내 배너 표시
        const showIosBanner = () => {
            if (document.getElementById('kakao-ios-guide-banner')) return;
            const host = document.getElementById('login-overlay');
            if (!host) return;
            const bar = document.createElement('div');
            bar.id = 'kakao-ios-guide-banner';
            bar.className = 'fixed bottom-4 left-4 right-4 z-[1100] max-w-md mx-auto bg-slate-900/95 border border-cyan-500/40 text-white px-3.5 py-2.5 rounded-2xl shadow-2xl flex items-center justify-between gap-2 text-[11px] font-bold backdrop-blur-md';
            bar.innerHTML = '<span>카톡 내에서는 아이디/비번 1회 로그인 시 자동유지됩니다. (구글 로그인은 <b>··· → Safari로 열기</b>)</span><button type="button" onclick="this.parentElement.remove()" class="text-slate-400 hover:text-white px-1.5 py-0.5 shrink-0">✕</button>';
            document.body.appendChild(bar);
        };
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showIosBanner);
        else showIosBanner();
    }
})();
