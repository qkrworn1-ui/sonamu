// --- [관리자 전용] 데이터 복구(Restore) 로직 ---
window.handleRestoreUpload = (input) => {
    const file = input.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            // 기본 구조 검증 (최소한의 필드 체크)
            if (!data.members && !data.transactions && !data.teamEvents) {
                return window.showAlert("올바른 백업 파일 형식이 아닙니다.");
            }

            window.showConfirm("⚠️ 주의: 업로드한 파일로 현재 모든 데이터를  덮어쓰시겠습니까?\n이 작업은 취소할 수 없으며 시스템이 즉시 재시작됩니다.", async () => {
                if(window.isSavingData) return; window.isSavingData = true;
                try {
                    // 데이터 전역 변수 동기화
                    if (data.members) members = data.members;
                    if (data.deletedMembers) deletedMembers = data.deletedMembers;
                    if (data.transactions) transactions = data.transactions;
                    if (data.deletedTransactions) deletedTransactions = data.deletedTransactions;
                    if (data.specialDues) specialDues = data.specialDues;
                    if (data.reportNotes) reportNotes = data.reportNotes;
                    if (data.reportAgendas) reportAgendas = data.reportAgendas;
                    if (data.teamEvents) teamEvents = data.teamEvents;
                    if (data.matchHistory) matchHistory = data.matchHistory;
                    if (data.luckyWinners) luckyWinners = data.luckyWinners;
                    if (data.posts) posts = data.posts;
                    const recPhotos = data.photos || data.galleryPhotos || data.gallery || (data.doc_gallery && (data.doc_gallery.photos || data.doc_gallery.galleryPhotos || data.doc_gallery.gallery));
                    if (recPhotos) {
                        galleryPhotos = Array.isArray(recPhotos) ? recPhotos : Object.values(recPhotos);
                        window.galleryPhotos = galleryPhotos;
                    }
                    if (typeof data.luckMileageAmount === 'number') luckMileageAmount = data.luckMileageAmount;
                    if (typeof data.luckMileageCount === 'number') luckMileageCount = data.luckMileageCount;
                    if (data.accessLog) accessLog = data.accessLog;

                    await window.saveData('all', true);
                    window.showAlert("✅ 데이터 복구가 완료되었습니다. 시스템을 다시 인식합니다.", () => {
                        window.location.reload();
                    });
                } catch (err) {
                    window.showAlert("복구 중 오류가 발생했습니다: " + err.message);
                } finally {
                    window.isSavingData = false;
                }
            });
        } catch (err) {
            window.showAlert("파일을 읽는 중 오류가 발생했습니다: " + err.message);
        }
        input.value = ""; // 초기화
    };
    reader.readAsText(file);
};


// --- [구글 간편 로그인 및 계정 연동 로직] ---

// [로그인 화면 탭 전환 및 선호 탭 관리]
window.switchLoginTab = (tab, savePreference = true) => {
    const btnGoogle = document.getElementById('tab-btn-google');
    const btnPw = document.getElementById('tab-btn-pw');
    const panelGoogle = document.getElementById('panel-login-google');
    const panelPw = document.getElementById('panel-login-pw');

    if (!btnGoogle || !btnPw || !panelGoogle || !panelPw) return;

    if (tab === 'pw') {
        btnGoogle.classList.remove('active');
        btnPw.classList.add('active');
        panelGoogle.classList.add('hidden');
        panelPw.classList.remove('hidden');

        // 데스크톱 환경에서는 ID 탭 전환 시 입력창 자동 포커스
        if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
            const idEl = document.getElementById('login-id');
            if (idEl && !idEl.value) {
                try { idEl.focus(); } catch (e) {}
            }
        }
    } else {
        btnGoogle.classList.add('active');
        btnPw.classList.remove('active');
        panelGoogle.classList.remove('hidden');
        panelPw.classList.add('hidden');
        // 구글 탭으로 전환 시 GIS 클라이언트 준비 상태 점검 및 초기화
        if (!window.gisTokenClient && typeof window.initGIS === 'function') {
            window.initGIS();
        }
    }

    if (savePreference && typeof localStorage !== 'undefined') {
        try {
            localStorage.setItem('sonamu_preferred_login_tab', tab);
        } catch (e) {}
    }

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        try { window.lucide.createIcons(); } catch(e) {}
    }
};

// [초기화] 이전 선호 탭 복원 (기본값은 'google' 간편인증 탭)
window.initLoginTabPreference = () => {
    try {
        const preferredTab = localStorage.getItem('sonamu_preferred_login_tab');
        const hasGoogleDevice = !!(localStorage.getItem('sonamu_last_google_uid') || localStorage.getItem('sonamu_last_google_email'));
        if (preferredTab === 'pw' && !hasGoogleDevice) {
            window.switchLoginTab('pw', false);
        } else {
            window.switchLoginTab('google', false);
        }
    } catch (e) {
        window.switchLoginTab('google', false);
    }
};
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.initLoginTabPreference);
} else {
    window.initLoginTabPreference();
}

window._pendingGoogleUser = null;

const GOOGLE_CLIENT_ID = '4409664943-ld7hsd1b1thbqv59af0utrhc2e2v68b1.apps.googleusercontent.com';
window.gisTokenClient = null;

// [구글 계정 선택 팝업 크기 최적화] Google GIS 기본 세로 760px 과대 팝업을 콤팩트 규격(480x580)으로 화면 중앙 자동 정렬
(function() {
    if (typeof window === 'undefined') return;
    const _origOpen = window.open;
    window.open = function(url, target, features) {
        const isGoogleAuth = (typeof target === 'string' && target.indexOf('g_auth_token_window') !== -1) || 
                             (typeof url === 'string' && url.indexOf('accounts.google.com') !== -1);
        if (isGoogleAuth) {
            const screenW = window.screen.availWidth || window.innerWidth || 1024;
            const screenH = window.screen.availHeight || window.innerHeight || 768;
            const w = Math.min(480, screenW - 20);
            const h = Math.min(580, screenH - 60);
            const left = Math.max(0, Math.round((screenW - w) / 2));
            const top = Math.max(0, Math.round((screenH - h) / 2));
            features = `toolbar=no,location=no,directories=no,status=no,menubar=no,scrollbars=yes,resizable=yes,width=${w},height=${h},top=${top},left=${left}`;
        }
        return _origOpen.call(this, url, target, features);
    };
})();

window.renderInlineGoogleSignInButton = () => {
    const wrap = document.getElementById('gis-inline-signin-wrap');
    if (!wrap || typeof google === 'undefined' || !google.accounts || !google.accounts.id) return;
    try {
        wrap.innerHTML = '';
        const parentW = wrap.parentElement ? wrap.parentElement.clientWidth : 320;
        const w = Math.max(240, Math.min(360, parentW || 320));
        google.accounts.id.renderButton(wrap, {
            theme: 'outline',
            size: 'large',
            shape: 'pill',
            text: 'continue_with',
            locale: 'ko',
            width: w
        });
    } catch (e) {
        console.warn("renderInlineGoogleSignInButton warning:", e);
    }
};

// [신규] Google Identity Services (GIS) 최신 공식 클라이언트 초기화 (승인된 도메인 연동)
window.initGIS = () => {
    if (typeof google !== 'undefined' && google.accounts && google.accounts.id && !window._gisIdInited) {
        try {
            window._gisIdInited = true;
            google.accounts.id.initialize({
                client_id: GOOGLE_CLIENT_ID,
                callback: async (response) => {
                    if (!response || !response.credential) return;
                    try {
                        const cred = firebase.auth.GoogleAuthProvider.credential(response.credential);
                        const authRes = await firebase.auth().signInWithCredential(cred);
                        if (authRes && authRes.user) {
                            await window.processGoogleUserLogin(authRes.user);
                        }
                    } catch (err) {
                        console.error("GIS ID credential login error:", err);
                        window.switchLoginTab('pw', false);
                        window.showAlert("구글 계정 인증 처리 중 오류가 발생하여 아이디/비밀번호 로그인으로 전환합니다:\n" + (err.message || err.code));
                    }
                },
                auto_select: false,
                cancel_on_tap_outside: true
            });
            window.renderInlineGoogleSignInButton();
        } catch (idErr) {
            console.warn("GIS id init warning:", idErr);
        }
    } else if (window._gisIdInited) {
        window.renderInlineGoogleSignInButton();
    }
    if (window.gisTokenClient) return true;
    if (typeof google !== 'undefined' && google.accounts && google.accounts.oauth2) {
        try {
            window.gisTokenClient = google.accounts.oauth2.initTokenClient({
                client_id: GOOGLE_CLIENT_ID,
                scope: 'email profile openid',
                callback: async (tokenResponse) => {
                    const btn = window.$('btn-google-login');
                    if (tokenResponse && tokenResponse.error) {
                        console.warn("GIS token response error:", tokenResponse.error);
                        if (window._gisSilentAttempt) {
                            window._gisSilentAttempt = false;
                            try {
                                window.gisTokenClient.requestAccessToken({ prompt: 'select_account' });
                                return;
                            } catch (fallbackErr) {
                                console.warn("GIS select_account fallback error:", fallbackErr);
                            }
                        }
                        if (btn) {
                            btn.disabled = false;
                            btn.classList.remove('opacity-70');
                        }
                        window.switchLoginTab('pw', false);
                        if (window.showToast) {
                            window.showToast("구글 로그인이 취소되어 아이디/비밀번호 로그인으로 전환되었습니다.");
                        }
                        return;
                    }
                    window._gisSilentAttempt = false;
                    if (tokenResponse && tokenResponse.access_token) {
                        try {
                            if (btn) {
                                btn.disabled = true;
                                btn.classList.add('opacity-70');
                                btn.innerHTML = `
                                    <div class="w-5 h-5 border-2 border-slate-400 border-t-blue-600 rounded-full animate-spin"></div>
                                    <span>Google 계정 확인 중...</span>
                                `;
                            }
                            const credential = firebase.auth.GoogleAuthProvider.credential(null, tokenResponse.access_token);
                            const authResult = await firebase.auth().signInWithCredential(credential);
                            if (authResult && authResult.user) {
                                await window.processGoogleUserLogin(authResult.user);
                            } else {
                                throw new Error("사용자 정보를 불러오지 못했습니다.");
                            }
                        } catch (err) {
                            console.error("GIS signInWithCredential error:", err);
                            window.switchLoginTab('pw', false);
                            window.showAlert("구글 계정 인증 처리 중 오류가 발생하여 아이디/비밀번호 로그인으로 전환합니다:\n" + (err.message || err.code));
                        } finally {
                            if (btn) {
                                btn.disabled = false;
                                btn.classList.remove('opacity-70');
                                btn.innerHTML = `
                <div class="flex items-center gap-3 min-w-0">
                    <svg class="w-6 h-6 shrink-0 drop-shadow-sm" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                    </svg>
                    <span class="btn-google-text text-sm sm:text-base font-black tracking-tight whitespace-nowrap" style="color: #0f172a !important;">Google 계정으로 로그인하기</span>
                </div>
                <span class="badge-recommend shrink-0 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-blue-600 text-white text-[10px] font-black shadow-md flex items-center gap-1">
                    <span>추천</span>
                    <span class="text-cyan-300">⚡</span>
                </span>
            `;
                            }
                        }
                    } else {
                        if (btn) {
                            btn.disabled = false;
                            btn.classList.remove('opacity-70');
                        }
                        window.switchLoginTab('pw', false);
                    }
                },
                error_callback: (err) => {
                    console.warn("GIS token client error:", err);
                    const btn = window.$('btn-google-login');
                    if (btn) {
                        btn.disabled = false;
                        btn.classList.remove('opacity-70');
                    }
                    // 구글 팝업 닫힘 또는 인증 오류 시 아이디/비밀번호 탭으로 자동 전환
                    window.switchLoginTab('pw', false);
                    if (window.showToast) {
                        window.showToast("구글 로그인이 취소되어 아이디/비밀번호 로그인으로 전환되었습니다.");
                    }
                }
            });
            console.log("✅ Google Identity Services (GIS) client ready!");
            return true;
        } catch(e) {
            console.warn("GIS init exception:", e);
        }
    }
    return false;
};

// [적극적 GIS 로딩 감지] 구글 클라이언트 라이브러리가 준비될 때까지 150ms마다 체크 (최대 10초)
let _gisCheckCount = 0;
window._ensureGIS = () => {
    if (window.initGIS()) return;
    if (_gisCheckCount++ < 60) {
        setTimeout(window._ensureGIS, 150);
    }
};
window._ensureGIS();

// [보안/환경 안내] 모바일 브라우저 쿠키/웹 저장소 제한 시 친절한 한글 안내 모달
window.showGoogleStorageGuidanceModal = (rawError = null) => {
    // 저장소 제한 시 아이디/비밀번호 탭으로 즉시 자동 전환
    window.switchLoginTab('pw', false);

    const msg = 
        "구글 로그인 브라우저 캐시 / 환경 안내\n\n" +
        "브라우저의 이전 버전 캐시 또는 구글 클라이언트 초기화 지연으로 인해 구글 로그인이 일시적으로 원활하지 않았습니다.\n\n" +
        "아이디/비밀번호 로그인으로 자동 전환되었습니다.\n\n" +
        "【구글 로그인을 원하시는 경우】\n" +
        "1. 잠시 후 상단 [Google 로그인] 탭을 다시 눌러 [시작하기]를 진행해 주세요.\n" +
        "2. 지속될 경우 아래 [캐시 초기화]를 누르시면 최신 코드로 즉시 자동 갱신됩니다.";
    
    if (window.showConfirm) {
        window.showConfirm(
            msg,
            () => {
                window.location.href = window.location.pathname + '?clear-cache=' + Date.now();
            },
            "구글 로그인 환경 안내",
            "지금 캐시 초기화 및 새로고침",
            "아이디/비밀번호로 계속하기"
        );
    } else {
        if (confirm(msg + "\n\n지금 캐시를 초기화하고 새로고침하시겠습니까?")) {
            window.location.href = window.location.pathname + '?clear-cache=' + Date.now();
        }
    }
};

// [공통 처리] 구글 사용자 계정 검증 및 매칭 로직 (팝업/리다이렉트 공통)
window.processGoogleUserLogin = async (gUser) => {
    if (!gUser) throw new Error("사용자 정보를 불러올 수 없습니다.");
    try {
        if (gUser.email) localStorage.setItem('sonamu_last_google_email', gUser.email);
        if (gUser.uid) localStorage.setItem('sonamu_last_google_uid', gUser.uid);
        if (window.updateGoogleAccountSwitchLink) window.updateGoogleAccountSwitchLink();
    } catch(e) {}

    // 회원 목록 로드 대기 (최대 3초)
    if (!members || members.length === 0) {
        try {
            const cachedM = localStorage.getItem('sonamu_cached_members');
            if (cachedM) members = JSON.parse(cachedM);
        } catch(e) {}
    }
    if (!members || members.length === 0) {
        for (let i = 0; i < 15; i++) {
            await new Promise(r => setTimeout(r, 200));
            if (typeof members !== 'undefined' && members && members.length > 0) break;
        }
    }

    // Case 1: 이미 구글 UID로 연동된 회원인 경우 즉시 입장
    const uidMatch = (members || []).find(m => m.googleUid === gUser.uid);
    if (uidMatch) {
        if (window.showToast) window.showToast(`${uidMatch.name}님, 환영합니다!`);
        window.finalizeMemberLogin(uidMatch, true);
        return;
    }

    // Case 2: 회원 DB에 이메일이 등록되어 있고 일치하는 경우 자동 매칭
    const emailMatch = (members || []).find(m => m.email && gUser.email && m.email.trim().toLowerCase() === gUser.email.trim().toLowerCase());
    if (emailMatch) {
        emailMatch.googleUid = gUser.uid;
        emailMatch.googleEmail = gUser.email;
        if (gUser.photoURL && !emailMatch.profilePhoto) emailMatch.googlePhoto = gUser.photoURL;
        await window.saveData('members', true);
        if (window.showToast) window.showToast(`이메일(${gUser.email}) 일치로 자동 연동되었습니다.`);
        window.finalizeMemberLogin(emailMatch, true);
        return;
    }

    // Case 3: 최초 구글 로그인 - 기존 회원 정보와 1회 매칭 모달 오픈
    window.openGoogleLinkModal(gUser);
};

// [리다이렉트 로그인 결과 자동 감지] 모바일 환경에서 페이지 복귀 시 처리
window.checkGoogleRedirectResult = async () => {
    if (typeof firebase === 'undefined' || !firebase.auth) return;
    const isRedirecting = sessionStorage.getItem('sonamu_google_redirecting') === '1';
    // [중요 가드] 리다이렉트 플래그가 없으면 절대 getRedirectResult를 호출하지 않음 (불필요한 iframe 호출 및 환경안내 팝업 원천 차단)
    if (!isRedirecting) return;
    const googleBtn = document.getElementById('btn-google-login');
    if (isRedirecting && googleBtn) {
        googleBtn.disabled = true;
        googleBtn.classList.add('opacity-70');
        googleBtn.innerHTML = `
            <div class="w-5 h-5 border-2 border-slate-400 border-t-blue-600 rounded-full animate-spin"></div>
            <span>Google 계정 확인 중...</span>
        `;
    }

    try {
        const result = await firebase.auth().getRedirectResult();
        if (result && result.user) {
            sessionStorage.removeItem('sonamu_google_redirecting');
            await window.processGoogleUserLogin(result.user);
        } else {
            sessionStorage.removeItem('sonamu_google_redirecting');
            if (googleBtn && isRedirecting) {
                googleBtn.disabled = false;
                googleBtn.classList.remove('opacity-70');
                googleBtn.innerHTML = `
                <div class="flex items-center gap-3 min-w-0">
                    <svg class="w-6 h-6 shrink-0 drop-shadow-sm" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                    </svg>
                    <span class="btn-google-text text-sm sm:text-base font-black tracking-tight whitespace-nowrap" style="color: #0f172a !important;">Google 계정으로 로그인하기</span>
                </div>
                <span class="badge-recommend shrink-0 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-blue-600 text-white text-[10px] font-black shadow-md flex items-center gap-1">
                    <span>추천</span>
                    <span class="text-cyan-300">⚡</span>
                </span>
            `;
            }
        }
    } catch (err) {
        sessionStorage.removeItem('sonamu_google_redirecting');
        const googleBtn = document.getElementById('btn-google-login');
        if (googleBtn) {
            googleBtn.disabled = false;
            googleBtn.classList.remove('opacity-70');
            googleBtn.innerHTML = `
                <div class="flex items-center gap-3 min-w-0">
                    <svg class="w-6 h-6 shrink-0 drop-shadow-sm" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                    </svg>
                    <span class="btn-google-text text-sm sm:text-base font-black tracking-tight whitespace-nowrap" style="color: #0f172a !important;">Google 계정으로 로그인하기</span>
                </div>
                <span class="badge-recommend shrink-0 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-blue-600 text-white text-[10px] font-black shadow-md flex items-center gap-1">
                    <span>추천</span>
                    <span class="text-cyan-300">⚡</span>
                </span>
            `;
        }
        console.error("Google redirect result error:", err);
        const errMsg = (err && (err.message || err.code || '')) + '';
        const isStorageIssue = 
            err.code === 'auth/operation-not-supported-in-this-environment' || 
            err.code === 'auth/web-storage-unsupported' ||
            errMsg.includes('web storage') ||
            errMsg.includes('location.protocol') ||
            errMsg.includes('operation-not-supported');

        // [자동 전환] 리다이렉트 로그인 실패 시 아이디/비밀번호 탭으로 자동 전환
        window.switchLoginTab('pw', false);

        if (isStorageIssue) {
            window.showGoogleStorageGuidanceModal(err);
        } else if (err.code && err.code !== 'auth/popup-closed-by-user' && err.code !== 'auth/cancelled-popup-request') {
            window.showAlert("구글 로그인 처리 중 오류가 발생하여 아이디/비밀번호 로그인으로 전환합니다:\n" + errMsg);
        } else {
            if (window.showToast) window.showToast("구글 로그인이 취소되어 아이디/비밀번호 로그인으로 전환되었습니다.");
        }
    }
};

window._getSavedGoogleEmail = () => {
    try { return localStorage.getItem('sonamu_last_google_email') || ''; } catch(e) { return ''; }
};

window.updateGoogleAccountSwitchLink = () => {
    const wrap = document.getElementById('google-switch-account-wrap');
    const lbl = document.getElementById('google-last-email-label');
    const btnText = document.querySelector('#btn-google-login .btn-google-text');
    const savedEmail = window._getSavedGoogleEmail();
    let savedName = '';
    try { savedName = localStorage.getItem('sonamu_last_google_name') || ''; } catch(e) {}
    if (btnText) {
        btnText.innerText = savedEmail
            ? (savedName ? `${savedName}님 바로 로그인` : `인증된 계정으로 바로 로그인`)
            : `Google 계정으로 로그인하기`;
    }
    if (!wrap) return;
    if (savedEmail) {
        if (lbl) lbl.innerText = savedEmail;
        wrap.classList.remove('hidden');
    } else {
        wrap.classList.add('hidden');
    }
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', window.updateGoogleAccountSwitchLink);
else setTimeout(window.updateGoogleAccountSwitchLink, 0);

window.handleGoogleLogin = async (forceSelect = false) => {
    // 0. 서버 연결 전 비활성화 가드
    const googleBtn = document.getElementById('btn-google-login');
    if (googleBtn && googleBtn.disabled) {
        window.switchLoginTab('pw', false);
        return window.showAlert("서버 연결 중이거나 오프라인 상태입니다.\n아이디/비밀번호 로그인으로 전환합니다.", "연결 확인");
    }

    // 0-1. 기존 Firebase Auth 세션 또는 이 기기에서 1회 인증 완료된 신뢰 구글 계정이 있으면 계정 선택 없이 즉시 로그인
    if (!forceSelect) {
        let mList = (typeof members !== 'undefined' && members && members.length > 0) ? members : [];
        if (mList.length === 0) {
            try {
                const cachedM = localStorage.getItem('sonamu_cached_members');
                if (cachedM) mList = JSON.parse(cachedM);
            } catch(e) {}
        }

        if (typeof firebase !== 'undefined' && firebase.auth) {
            const curGUser = firebase.auth().currentUser;
            if (curGUser && !curGUser.isAnonymous && mList.some(m => m && m.googleUid === curGUser.uid)) {
                try {
                    await window.processGoogleUserLogin(curGUser);
                    return;
                } catch (e) {
                    console.warn("Silent currentUser login fallback:", e);
                }
            }
        }

        let savedUid = '';
        try { savedUid = localStorage.getItem('sonamu_last_google_uid') || ''; } catch(e) {}
        if (savedUid) {
            const trustedMember = mList.find(m => m && m.googleUid === savedUid);
            if (trustedMember && typeof window.finalizeMemberLogin === 'function') {
                if (window.showToast) window.showToast(`${trustedMember.name}님, 바로 로그인합니다!`);
                window.finalizeMemberLogin(trustedMember, true);
                return;
            }
        }
    }

    // 1. 카카오톡 인앱 브라우저 체크 (구글 OAuth 차단 사전 방어)
    const ua = (navigator.userAgent || '').toLowerCase();
    if (ua.includes('kakaotalk')) {
        window.switchLoginTab('pw', false);
        return window.showAlert(
            "카카오톡 인앱 브라우저에서는 구글 보안 정책상 구글 로그인이 제한되어 아이디/비밀번호 로그인으로 자동 전환합니다.\n\n" +
            "기존 아이디/비밀번호로 로그인하시거나, 화면 우측 하단 (···)을 누르고 '다른 브라우저로 열기(Safari/Chrome)'를 이용해주세요.",
            "브라우저 안내"
        );
    }

    // 2. GIS 토큰 클라이언트 준비 확인 및 즉시 동기 실행 (사용자 제스처 유지)
    if (!window.gisTokenClient) {
        window.initGIS();
    }

    if (window.gisTokenClient) {
        try {
            // [최우선 & 단독 사용] 제3자 쿠키/iframe 제약 없는 구글 최신 공식 GIS 인증 실행
            // (동기 호출로 iOS Safari / Chrome 모바일 팝업 차단 원천 방지)
            const savedEmail = !forceSelect ? window._getSavedGoogleEmail() : '';
            window._gisSilentAttempt = !!savedEmail;
            window.gisTokenClient.requestAccessToken(savedEmail ? { prompt: '', hint: savedEmail } : { prompt: 'select_account' });
            return;
        } catch (gisErr) {
            console.error("GIS request error:", gisErr);
            window.switchLoginTab('pw', false);
            window.showAlert("구글 로그인 창을 여는 중 오류가 발생하여 아이디/비밀번호 로그인으로 전환합니다:\n" + (gisErr.message || gisErr));
            return;
        }
    }

    // 3. 만약 구글 스크립트가 아직 로딩 중인 극히 드문 경우 (최대 2초간 비동기 대기)
    const btn = window.$('btn-google-login');
    const origBtnHtml = btn ? btn.innerHTML : '';
    if (btn) {
        btn.disabled = true;
        btn.classList.add('opacity-70');
        btn.innerHTML = `
            <div class="w-5 h-5 border-2 border-slate-400 border-t-blue-600 rounded-full animate-spin"></div>
            <span>Google 연결 준비 중...</span>
        `;
    }

    let ready = false;
    for (let i = 0; i < 20; i++) {
        await new Promise(r => setTimeout(r, 100));
        if (window.initGIS()) {
            ready = true;
            break;
        }
    }

    if (btn) {
        btn.disabled = false;
        btn.classList.remove('opacity-70');
        btn.innerHTML = origBtnHtml;
    }

    if (ready && window.gisTokenClient) {
        try {
            const savedEmail = !forceSelect ? window._getSavedGoogleEmail() : '';
            window._gisSilentAttempt = !!savedEmail;
            window.gisTokenClient.requestAccessToken(savedEmail ? { prompt: '', hint: savedEmail } : { prompt: 'select_account' });
            return;
        } catch (gisErr) {
            console.error("GIS request error after wait:", gisErr);
        }
    }

    // 구글 스크립트가 차단(광고차단기 등)되었거나 로드 실패한 경우
    window.switchLoginTab('pw', false);
    return window.showAlert(
        "구글 인증 서비스에 일시적으로 연결할 수 없습니다.\n광고 차단기 설정을 확인하시거나, 아이디/비밀번호로 로그인해주세요.",
        "구글 연결 안내"
    );
};

window.openGoogleLinkModal = (gUser) => {
    window._pendingGoogleUser = gUser;

    const emailEl = window.$('google-link-email');
    if (emailEl) emailEl.innerText = gUser.email || '인증 완료';

    const avatarEl = window.$('google-link-avatar');
    if (avatarEl) {
        if (gUser.photoURL) {
            avatarEl.src = gUser.photoURL;
        } else {
            avatarEl.src = 'https://ui-avatars.com/api/?name=' + encodeURIComponent(gUser.displayName || 'G') + '&background=0284c7&color=fff';
        }
    }

    const nameInput = window.$('google-link-name');
    if (nameInput) {
        // 구글 표시명이 한글 2~5글자인 경우 실명으로 추정하여 자동 채움
        const dName = (gUser.displayName || '').trim();
        nameInput.value = (/^[가-힣]{2,5}$/.test(dName)) ? dName : '';
    }

    const phoneInput = window.$('google-link-phone');
    if (phoneInput) phoneInput.value = '';

    const modal = window.$('google-link-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        setTimeout(() => {
            if (nameInput && !nameInput.value) nameInput.focus();
            else if (phoneInput) phoneInput.focus();
        }, 100);
    }
};

window.closeGoogleLinkModal = () => {
    const modal = window.$('google-link-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
    window._pendingGoogleUser = null;
    // 구글 계정 연동을 취소하거나 닫은 경우, 바로 아이디/패스워드로 로그인할 수 있도록 자동 전환
    window.switchLoginTab('pw', false);
    if (window.showToast) {
        window.showToast("아이디/비밀번호 로그인으로 전환되었습니다.");
    }
};

window.confirmGoogleAccountLink = async () => {
    if (!window._pendingGoogleUser) {
        return window.showAlert("구글 인증 정보가 만료되었습니다. 다시 시도해주세요.");
    }

    const gUser = window._pendingGoogleUser;
    const inputName = (window.$('google-link-name')?.value || '').trim();
    const inputPhone = (window.$('google-link-phone')?.value || '').trim();

    if (!inputName || !inputPhone) {
        return window.showAlert("성함과 전화번호 뒷자리를 모두 입력해주세요.");
    }

    if (!members || members.length === 0) {
        return window.showAlert("회원 데이터 동기화 중입니다. 잠시 후 다시 시도해주세요.");
    }

    // 이름 및 전화번호 뒷 4자리(또는 loginPw) 매칭
    const cleanPhone = inputPhone.replace(/[^0-9]/g, '');
    let matchedMember = members.find(m => {
        if (m.name !== inputName) return false;
        const mPhoneLast4 = String(m.phone || '').replace(/[^0-9]/g, '').slice(-4);
        const mLoginId = String(m.loginId || '').replace(/[^0-9]/g, '').slice(-4);
        const mLoginPw = String(m.loginPw || '');
        return (cleanPhone && (mPhoneLast4 === cleanPhone || mLoginId === cleanPhone)) || (mLoginPw === inputPhone);
    });

    if (!matchedMember) {
        return window.showAlert(`'${inputName}' 회원 정보를 찾을 수 없거나 인증 정보가 일치하지 않습니다.\n등록된 성함과 전화번호 뒷 4자리를 다시 확인해주세요.\n(기존 아이디/비밀번호로 로그인하시려면 [취소]를 눌러주세요.)`);
    }

    // 다른 회원이 이미 이 구글 계정으로 연동되어 있는지 검사 (다중 계정 방지)
    const alreadyOwner = members.find(m => m.id !== matchedMember.id && m.googleUid === gUser.uid);
    if (alreadyOwner) {
        return window.showAlert(`이 구글 계정은 이미 '${alreadyOwner.name}' 회원님과 연동되어 있습니다.`);
    }

    // 기존 회원이 이미 다른 구글 계정과 연동되어 있던 경우 확인
    if (matchedMember.googleUid && matchedMember.googleUid !== gUser.uid) {
        const confirmed = await new Promise(res => {
            window.showConfirm(
                `'${matchedMember.name}' 회원님은 이미 다른 구글 계정(${matchedMember.googleEmail || '등록됨'})과 연동되어 있습니다.\n새로운 구글 계정(${gUser.email})으로 변경하시겠습니까?`,
                () => res(true),
                "계정 변경 확인"
            );
            const cancelBtn = window.$('dialog-btn-cancel');
            if (cancelBtn) {
                const origClick = cancelBtn.onclick;
                cancelBtn.onclick = () => { if (origClick) origClick(); res(false); };
            }
        });
        if (!confirmed) return;
    }

    try {
        if (window.isSavingData) return;
        window.isSavingData = true;

        matchedMember.googleUid = gUser.uid;
        matchedMember.googleEmail = gUser.email;
        if (gUser.photoURL && !matchedMember.profilePhoto) {
            matchedMember.googlePhoto = gUser.photoURL;
        }

        await window.saveData('members', true);

        window.closeGoogleLinkModal();
        if (window.showToast) {
            window.showToast(`✅ ${matchedMember.name}님 계정이 성공적으로 연동되었습니다!`);
        }

        // 로그인 완료 처리
        window.finalizeMemberLogin(matchedMember, true);

    } catch (err) {
        console.error("구글 연동 저장 실패:", err);
        window.showAlert("연동 저장 중 오류가 발생했습니다: " + err.message);
    } finally {
        window.isSavingData = false;
    }
};

window.unlinkGoogleFromMemberForm = () => {
    if (!editingMemberId) return;
    const m = (members || []).find(x => x.id === editingMemberId);
    if (!m || !m.googleUid) return;

    window.showConfirm(`'${m.name}' 회원님의 구글 계정(${m.googleEmail || ''}) 연동을 해제하시겠습니까?\n해제 후 다시 새로운 구글 계정으로 연동할 수 있습니다.`, async () => {
        if (window.isSavingData) return;
        window.isSavingData = true;
        try {
            delete m.googleUid;
            delete m.googleEmail;
            delete m.googlePhoto;
            await window.saveData('members', true);
            const statusEl = window.$('m-google-link-container');
            if (statusEl) statusEl.classList.add('hidden');
            if (window.showToast) window.showToast("구글 계정 연동이 해제되었습니다.");
        } catch(e) {
            console.error(e);
            window.showAlert("해제 중 오류가 발생했습니다: " + e.message);
        } finally {
            window.isSavingData = false;
        }
    });
};

// 리다이렉트 복귀 시 버튼 즉각 피드백 및 안전망 호출
try {
    if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('sonamu_google_redirecting') === '1') {
        const gBtn = document.getElementById('btn-google-login');
        if (gBtn) {
            gBtn.disabled = true;
            gBtn.classList.add('opacity-70');
            gBtn.innerHTML = `
                <div class="w-5 h-5 border-2 border-slate-400 border-t-blue-600 rounded-full animate-spin"></div>
                <span>Google 계정 확인 중...</span>
            `;
        }
        setTimeout(() => {
            if (sessionStorage.getItem('sonamu_google_redirecting') === '1' && window.checkGoogleRedirectResult && !sessionStorage.getItem('sonamu_user_role')) {
                window.checkGoogleRedirectResult();
            }
        }, 1500);
    }
} catch(e) {}

