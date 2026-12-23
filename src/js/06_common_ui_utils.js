// --- [4. 라우팅 및 동기화 (탭 병합 로직)] ---
window.showTab = (id, skipHistory = false) => {
    const role = sessionStorage.getItem('sonamu_user_role');
    if (id === 'board' && role === '파트너') id = 'gallery';

    document.querySelectorAll('.tab-content').forEach(e => e.classList.remove('active'));
    document.querySelectorAll('nav > button').forEach(e => e.classList.remove('active-tab'));
    if(window.$(id)) window.$(id).classList.add('active');

    // 5개 핵심 탭 매핑 (소통: board/gallery, 관리: member-mgmt/finance/report)
    const navMap = {
        dashboard: 'tab-dashboard',
        vote: 'tab-vote',
        teams: 'tab-teams',
        board: 'tab-comm',
        gallery: 'tab-comm',
        'member-mgmt': 'tab-admin',
        finance: 'tab-admin',
        report: 'tab-admin'
    };
    const navBtnId = navMap[id] || ('tab-' + id);
    const tabBtn = window.$(navBtnId);
    if(tabBtn) {
        tabBtn.classList.add('active-tab');
    }

    // 통합 서브탭 바 제어
    const subComm = window.$('subnav-comm');
    const subAdmin = window.$('subnav-admin');
    if (subComm) subComm.classList.toggle('hidden', id !== 'board' && id !== 'gallery');
    if (subAdmin) subAdmin.classList.toggle('hidden', id !== 'member-mgmt' && id !== 'finance' && id !== 'report');

    const activeSubCls = 'flex-1 py-2.5 px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-black transition-all bg-neutral-900 text-white dark:bg-red-600 dark:text-white shadow-sm whitespace-nowrap text-center';
    const idleSubCls = 'flex-1 py-2.5 px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-black transition-all text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white whitespace-nowrap text-center';
    if (window.$('subbtn-board')) window.$('subbtn-board').className = (id === 'board' ? activeSubCls : idleSubCls) + ' partner-hidden';
    if (window.$('subbtn-gallery')) window.$('subbtn-gallery').className = id === 'gallery' ? activeSubCls : idleSubCls;
    if (window.$('subbtn-member-mgmt')) window.$('subbtn-member-mgmt').className = id === 'member-mgmt' ? activeSubCls : idleSubCls;
    if (window.$('subbtn-finance')) window.$('subbtn-finance').className = (id === 'finance' ? activeSubCls : idleSubCls) + ' partner-hidden temp-hidden';
    if (window.$('subbtn-report')) window.$('subbtn-report').className = (id === 'report' ? activeSubCls : idleSubCls) + ' partner-hidden temp-hidden';
    
    if(!skipHistory) {
        const u = new URL(window.location.href);
        u.searchParams.set('tab', id);
        history.pushState({ tab: id }, null, u.toString());
    }
    
    window.updateUI();
    if (id === 'finance' && typeof window.isFinanceAdmin === 'function' && !window.isFinanceAdmin() && typeof window.switchFinanceTab === 'function') {
        window.switchFinanceTab('status');
    }
};

window.switchFinanceTab = t => {
    const vI=window.$('income-view'), vE=window.$('expense-view'), vS=window.$('status-view');
    const bI=window.$('btn-finance-tab-income'), bE=window.$('btn-finance-tab-expense'), bS=window.$('btn-finance-tab-status');
    if(!vI || !vE || !vS || !bI || !bE || !bS) return;

    const btnInactive = "flex-1 py-2.5 px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-black transition-all text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white whitespace-nowrap";
    const btnActive = "flex-1 py-2.5 px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-black transition-all bg-neutral-900 text-white dark:bg-red-600 dark:text-white shadow-sm whitespace-nowrap";

    [vI, vE, vS].forEach(v => v.classList.add('hidden'));
    [bI, bE, bS].forEach(b => b.className = btnInactive);

    if(t==='income') {
        vI.classList.remove('hidden');
        bI.className = btnActive;
        window.renderTransactionLists();
        window.renderSpecialDues();
    } else if(t==='expense') {
        vE.classList.remove('hidden');
        bE.className = btnActive;
        window.renderTransactionLists();
    } else if(t==='status') {
        vS.classList.remove('hidden');
        bS.className = btnActive;
        if (typeof window.switchStatusSubTab === 'function') {
            window.switchStatusSubTab(window._currentStatusSubTab || 'unpaid');
        } else {
            window.renderPaymentStatus();
        }
    }
};

window.switchMemberTab = t => {
    const vL=window.$('member-list-view'), vA=window.$('member-activities-view'), vP=window.$('member-positions-view');
    const bL=window.$('btn-member-tab-list'), bA=window.$('btn-member-tab-activities'), bP=window.$('btn-member-tab-positions');
    if(!vL || !vA || !vP || !bL || !bA || !bP) return;

    const btnInactive = "flex-1 py-2.5 px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-black transition-all text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white whitespace-nowrap";
    const btnActive = "flex-1 py-2.5 px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-black transition-all bg-neutral-900 text-white dark:bg-red-600 dark:text-white shadow-sm whitespace-nowrap";

    [vL, vA, vP].forEach(v => v.classList.add('hidden'));
    [bL, bA, bP].forEach(b => b.className = btnInactive);

    if(t === 'list') {
        vL.classList.remove('hidden');
        bL.className = btnActive;
        window.renderMemberList();
    } else if(t === 'activities') {
        vA.classList.remove('hidden');
        bA.className = btnActive;
        window.renderActivities();
    } else if(t === 'positions') {
        vP.classList.remove('hidden');
        bP.className = btnActive;
        window.renderMemberPositions();
    }
};

window.switchActivitySubTab = t => {
    window.currentActivitySubTab = t;
    const vP = window.$('activity-photos-view');
    const vF = window.$('activity-free-view');
    const vR = window.$('activity-rules-view');
    const bP = window.$('btn-activity-tab-photos');
    const bF = window.$('btn-activity-tab-free');
    const bR = window.$('btn-activity-tab-rules');
    if (!vP || !vF || !bP || !bF) return;

    [vP, vF, vR].forEach(v => { if (v) v.classList.add('hidden'); });
    const btnInactive = "flex-1 py-2.5 px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-black transition-all text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white whitespace-nowrap";
    [bP, bF, bR].forEach(b => { if (b) b.className = btnInactive; });

    const btnActive = "flex-1 py-2.5 px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-black transition-all bg-neutral-900 text-white dark:bg-red-600 dark:text-white shadow-sm whitespace-nowrap";

    if (t === 'photos') {
        vP.classList.remove('hidden');
        bP.className = btnActive;
        window.renderGallery();
    } else if (t === 'free') {
        vF.classList.remove('hidden');
        bF.className = btnActive;
        window.renderFreeBoard();
    } else if (t === 'rules') {
        if (vR) vR.classList.remove('hidden');
        if (bR) bR.className = btnActive;
    }
};

window.switchTeamSubTab = t => {
    window.currentTeamSubTab = t;
    const vM = window.$('team-match-view'), vC = window.$('team-calendar-view');
    const bM = window.$('btn-team-tab-match'), bC = window.$('btn-team-tab-calendar');
    if(!vM || !vC || !bM || !bC) return;
    
    const btnInactive = "flex-1 py-2.5 px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-black transition-all text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white whitespace-nowrap";
    const btnActive = "flex-1 py-2.5 px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-black transition-all bg-neutral-900 text-white dark:bg-red-600 dark:text-white shadow-sm whitespace-nowrap";

    [vM, vC].forEach(v => v.classList.add('hidden'));
    [bM, bC].forEach(b => b.className = btnInactive);
    
    if(t === 'match') {
        vM.classList.remove('hidden');
        bM.className = btnActive;
        window.renderTeamManagement();
    } else {
        vC.classList.remove('hidden');
        bC.className = btnActive;
        window.renderCalendar();
    }
};

window._lucideTimer = null;
window.scheduleLucideIcons = () => {
    if (!window.lucide || typeof window.lucide.createIcons !== 'function') return;
    if (window._lucideTimer) return;
    window._lucideTimer = requestAnimationFrame(() => {
        window._lucideTimer = null;
        try { window.lucide.createIcons(); } catch(e) {}
    });
};

window.updateUI = () => {
    // [추가] 외부 스크립트 접근을 위한 글로벌 참조 동기화
    window.members = members;
    window.teamEvents = teamEvents;
    window.calendarEvents = calendarEvents;
    window.posts = posts;
    window.galleryPhotos = galleryPhotos;

    const activeEl = document.activeElement;
    const activeId = activeEl && activeEl.id ? activeEl.id : null;
    const activeOnInput = activeEl && activeEl.tagName === 'INPUT' && activeEl.getAttribute('oninput') ? activeEl.getAttribute('oninput') : null;

    // 버전 정보 표시 및 강제 업데이트 핸들러 (최초 1회만 바인딩)
    if (!window.forceAppUpdate) {
        window.forceAppUpdate = async () => {
            if(confirm(`[버전 정보]\n현재 버전: ${APP_VERSION}\n최종 수정: ${LAST_UPDATED}\n\n최신 코드로 캐시를 완전히 초기화하고 새로고침하시겠습니까?`)) {
                if ('caches' in window) {
                    try {
                        const keys = await caches.keys();
                        await Promise.all(keys.map(k => caches.delete(k)));
                    } catch(e) {}
                }
                if ('serviceWorker' in navigator) {
                    try {
                        const regs = await navigator.serviceWorker.getRegistrations();
                        for (let r of regs) await r.unregister();
                    } catch(e) {}
                }
                window.location.replace(window.location.pathname + (window.location.search && !window.location.search.includes('clear-cache') ? window.location.search : ''));
            }
        };
    }

    if (window._lastVersionBound !== APP_VERSION) {
        window._lastVersionBound = APP_VERSION;
        const vL = window.$('login-app-version'), vL_pc = window.$('login-app-version-pc'), vM = window.$('main-app-version');
        [vL, vL_pc, vM].forEach(el => {
            if (el) {
                el.innerText = APP_VERSION;
                el.title = `최종 수정: ${LAST_UPDATED}`;
                el.onclick = window.forceAppUpdate;
                el.style.cursor = 'pointer';
            }
        });
    }

    const r = sessionStorage.getItem('sonamu_user_role');
    if (window._lastUIRole !== r) {
        window._lastUIRole = r;
        document.body.className = 'antialiased text-slate-900';
        if(r) {
            if(r==='master' || r==='프로그램 관리자') document.body.classList.add('is-master'); 
            if(r==='파트너') document.body.classList.add('is-partner');
            if(r==='준회원') document.body.classList.add('is-temp');
            if(['master','프로그램 관리자','회장','총무','감독'].includes(r)) document.body.classList.add('is-admin', 'is-expense-admin');
            if(['master','프로그램 관리자','회장','총무'].includes(r)) document.body.classList.add('is-finance-admin');
            if(['master','프로그램 관리자','회장','총무','감독','코치','플레잉코치'].includes(r)) document.body.classList.add('is-team-admin');
            if(['master','프로그램 관리자','회장','총무','감독'].includes(r)) document.body.classList.add('is-notice-admin');
        }

        // [추가] 마스터/파트너/준회원 전용 요소 통합 관리
        document.querySelectorAll('.master-only').forEach(e => {
            if(r === 'master' || r === '프로그램 관리자') e.classList.remove('hidden');
            else e.classList.add('hidden');
        });
        document.querySelectorAll('.partner-hidden').forEach(e => {
            if(r === '파트너') e.classList.add('hidden');
            else if(!e.classList.contains('temp-hidden') || r !== '준회원') e.classList.remove('hidden');
        });
        document.querySelectorAll('.temp-hidden').forEach(e => {
            if(r === '준회원') e.classList.add('hidden');
            else if(!e.classList.contains('partner-hidden') || r !== '파트너') e.classList.remove('hidden');
        });
        const subBtnBoard = window.$('subbtn-board');
        if (subBtnBoard) {
            subBtnBoard.innerText = (typeof window.isNoticeAdmin === 'function' && window.isNoticeAdmin()) ? '공지 · 투표등록' : '공지사항';
        }

        const navButtons = document.querySelectorAll('nav > button');
        if (r === 'guest') {
            navButtons.forEach(btn => {
                if (btn.id !== 'tab-vote') btn.classList.add('hidden');
            });
            const headerProfile = document.querySelector('header .flex.items-center.gap-2.shrink-0');
            if (headerProfile) headerProfile.classList.add('hidden');
            const dProfile = document.querySelector('header .text-right.flex.items-center.gap-2');
            if (dProfile) dProfile.classList.add('hidden');
        } else {
            navButtons.forEach(btn => btn.classList.remove('hidden'));
        }
    }

    const uid = sessionStorage.getItem('sonamu_user_id');
    window.setText('header-account-name', `${sessionStorage.getItem('sonamu_user_name')||'방문객'} (${r==='master'?'마스터':r||'일반'})`);
    
    const td = window.getTodayString();
    const vs = (members || []).filter(m => {
        if (!m || !m.name) return false;
        if (m.lastLogin === td) return true;
        if (typeof accessLog !== 'undefined' && accessLog && accessLog[m.id] && Array.isArray(accessLog[m.id]) && accessLog[m.id].includes(td)) return true;
        return false;
    }).map(m => {
        let suffix = '';
        if(m.role === '파트너') suffix = '(파)';
        else if(m.role === '준회원') suffix = '(준)';
        else if(m.role === '회장') suffix = '(회)';
        else if(m.role === '감독') suffix = '(감)';
        else if(m.role === '총무') suffix = '(총)';
        else if(m.role === '프로그램 관리자') suffix = '(관)';
        else if(m.role === '감사') suffix = '(사)';
        else if(m.role === '코치') suffix = '(코)';
        else if(m.role === '플레잉코치') suffix = '(플)';
        else if(m.role === '고문') suffix = '(고)';
        return m.name + suffix;
    });
    window.setText('header-visitors-text', vs.length?vs.join(' · '):'없음');
    window.setText('dashboard-visitors-text', vs.length?vs.join(' · '):'상태 양호');
    
    // Master-only mileage settings visibility
    const masterSettings = window.$('master-mileage-settings');
    const masterRecovery = window.$('master-recovery-btn');
    if(masterSettings) {
        if(uid === 'master' || r === '프로그램 관리자') { masterSettings.classList.remove('hidden'); if(masterRecovery) masterRecovery.classList.remove('hidden'); }
        else { masterSettings.classList.add('hidden'); if(masterRecovery) masterRecovery.classList.add('hidden'); }
    }


    
    const at = document.querySelector('.tab-content.active')?.id;
    if (typeof window.updatePendingVoteNavBadge === 'function') window.updatePendingVoteNavBadge();
    if(!at) return;

    // 현재 탭과 관련된 렌더링 함수만 선별적 호출 (성능 최적화)
    switch(at) {
        case 'dashboard': 
            window.updateDashboard(); 
            if(window.initDashboardCharts) window.initDashboardCharts(); 
            break;
        case 'vote': window.renderVote(); break;
        case 'teams': 
            if(window.currentTeamSubTab === 'calendar') {
                window.renderCalendar();
            } else {
                window.renderTeamManagement(); 
            }
            break;
        case 'finance': 
            window.updateMemberSelect(); 
            if(!window.$('status-view').classList.contains('hidden')) {
                window.renderPaymentStatus();
            } else {
                window.renderTransactionLists(); 
                window.renderSpecialDues(); 
            }
            break;
        case 'member-mgmt': 
            if(window.$('member-list-view') && !window.$('member-list-view').classList.contains('hidden')) {
                window.renderMemberList(); 
            } else if(window.$('member-activities-view') && !window.$('member-activities-view').classList.contains('hidden')) {
                window.renderActivities(); 
            } else if(window.$('member-positions-view') && !window.$('member-positions-view').classList.contains('hidden')) {
                window.renderMemberPositions();
            }
            break;
        case 'board': window.renderPosts(); break;
        case 'gallery': 
            if (!window.currentActivitySubTab) window.currentActivitySubTab = 'photos';
            if (window.currentActivitySubTab === 'free') {
                window.renderFreeBoard();
            } else if (window.currentActivitySubTab === 'rules') {
                // Static view, no dynamic render required
            } else {
                window.renderGallery();
            }
            break;
        case 'report': window.renderReport(); break;
    }

    if (activeOnInput) {
        const safeAttr = activeOnInput.replace(/"/g, '\\"');
        const newEl = document.querySelector(`input[oninput="${safeAttr}"]`);
        if(newEl) { newEl.focus(); try { newEl.setSelectionRange(newEl.value.length, newEl.value.length); } catch(e){} }
    } else if (activeId) {
        const el = document.getElementById(activeId);
        if (el) el.focus();
    }
};

window._hasRouted = false;
window.checkAndRouteFromUrl = () => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab');
    const teamId = params.get('teamId');
    const eventId = params.get('eventId');

    if (tab) {
        if (teamId) window.currentVoteTeamId = teamId;
        if (eventId) window.currentVotePostId = eventId;
        window.showTab(tab, true);
        if (tab === 'vote') {
            if (teamId) {
                window.currentVoteTeamId = teamId;
                window.switchVoteTab('team');
                const sel = window.$('vote-team-select');
                if (sel) sel.value = teamId;
                if (typeof window.renderVoteTeam === 'function') window.renderVoteTeam();
            } else if (eventId) {
                window.currentVotePostId = eventId;
                window.switchVoteTab('event');
                const sel = window.$('vote-event-select');
                if (sel) sel.value = eventId;
                if (typeof window.renderVoteEvent === 'function') window.renderVoteEvent();
            }
        }
    } else {
        window.showTab('dashboard', true);
    }
};

window.toggleLoginPasswordVisibility = () => {
    const pwInput = window.$ ? window.$('login-pw') : document.getElementById('login-pw');
    const toggleBtn = window.$ ? window.$('login-pw-toggle-btn') : document.getElementById('login-pw-toggle-btn');
    if (!pwInput) return;

    const isPassword = pwInput.type === 'password';
    pwInput.type = isPassword ? 'text' : 'password';

    if (toggleBtn) {
        if (isPassword) {
            toggleBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 text-cyan-400"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>';
            toggleBtn.setAttribute('title', '비밀번호 숨기기');
            toggleBtn.setAttribute('aria-label', '비밀번호 숨기기');
        } else {
            toggleBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 text-slate-400"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
            toggleBtn.setAttribute('title', '비밀번호 표시');
            toggleBtn.setAttribute('aria-label', '비밀번호 표시');
        }
    }
};

window.handleLogin = async () => {
    const id = window.$('login-id')?.value.trim() || '', pw = window.$('login-pw')?.value.trim() || '';
    if (!id || !pw) return window.showAlert("아이디와 비밀번호를 입력해주세요.");
    
    const lockTime = parseInt(localStorage.getItem('sonamu_lock')||'0');
    if(Date.now() < lockTime) {
        return window.showAlert(`비정상적인 로그인 시도가 감지되었습니다.\n안전을 위해 ${Math.ceil((lockTime-Date.now())/1000)}초 후에 다시 시도해주세요.`, "보안 잠금");
    }

    const rem = !!window.$('login-remember')?.checked;
    const salt = "snm_"; 
    const saveLogin = (targetM = null, targetRole = '일반회원', targetName = '') => { 
        try {
            if(rem) {
                localStorage.setItem('sonamu_id', btoa(encodeURIComponent(salt+id)));
                localStorage.setItem('sonamu_pw', btoa(encodeURIComponent(salt+pw)));
                localStorage.setItem('sonamu_rem', '1');
                localStorage.setItem('sonamu_user_id', targetM ? targetM.id : (id === 'master' ? 'master' : ''));
                localStorage.setItem('sonamu_user_name', targetM ? (targetM.name || '') : (id === 'master' ? '마스터' : targetName));
                localStorage.setItem('sonamu_user_role', targetM ? (targetM.role || '') : (id === 'master' ? 'master' : targetRole));
            } else {
                localStorage.removeItem('sonamu_id');
                localStorage.removeItem('sonamu_pw');
                localStorage.removeItem('sonamu_rem');
                localStorage.removeItem('sonamu_user_id');
                localStorage.removeItem('sonamu_user_name');
                localStorage.removeItem('sonamu_user_role');
            } 
        } catch(e) {
            console.warn("Storage save failed:", e);
        }
    };
    
    const masterPw = String(new Date().getDate() * 2);
    if(id === 'master' && pw === masterPw) { 
        try {
            localStorage.removeItem('sonamu_fail'); 
            localStorage.removeItem('sonamu_lock'); 
        } catch(e) {}
        saveLogin(null, 'master', '마스터'); 
        try {
            sessionStorage.setItem('sonamu_user_role','master'); 
            sessionStorage.setItem('sonamu_user_name','마스터'); 
            sessionStorage.setItem('sonamu_user_id','master'); 
        } catch(e) {}
        window._sRole = btoa(encodeURIComponent('master')); 
        document.documentElement.classList.add('app-loaded'); 
        window.updateUI(); 
        window.checkAndRouteFromUrl(); 
        return; 
    }
    
    if (!members || members.length === 0) {
        try {
            const cachedM = localStorage.getItem('sonamu_cached_members');
            if (cachedM) members = JSON.parse(cachedM);
        } catch(e) {}
    }
    // [동기화 대기 보장] 첫 방문 등으로 회원이 아직 로드되지 않았다면 최대 6초간 부드럽게 비동기 대기
    if (!members || members.length === 0) {
        const btn = window.$('btn-login');
        const origBtnText = btn ? btn.innerHTML : '';
        if (btn) btn.innerHTML = '<span>서버 연결 중...</span>';
        if (window.showToast) window.showToast("서버와 동기화 중입니다. 1~2초 후 자동으로 로그인됩니다.");
        
        for (let i = 0; i < 30; i++) {
            await new Promise(r => setTimeout(r, 200));
            if (typeof members !== 'undefined' && members && members.length > 0) break;
            try {
                const cachedM = localStorage.getItem('sonamu_cached_members');
                if (cachedM) { members = JSON.parse(cachedM); break; }
            } catch(e) {}
        }
        if (btn && origBtnText) btn.innerHTML = origBtnText;
    }
    if (!members || members.length === 0) {
        return window.showAlert("서버 연결이 지연되고 있습니다. 화면 상단의 버전(v) 뱃지를 눌러 캐시를 초기화하시거나 네트워크 상태를 확인해주세요.", "연결 확인");
    }

    let hashedPw = pw;
    try { hashedPw = await window.hashString(pw); } catch(e) {}

    const cleanInputId = id.replace(/[^0-9]/g, '');
    const m = (members || []).find(x => {
        const mId = (x.loginId || String(x.phone || '').replace(/[^0-9]/g, '').slice(-4));
        const mPw = (x.loginPw || String(x.phone || '').replace(/[^0-9]/g, '').slice(-4));
        const mPhoneFull = String(x.phone || '').replace(/[^0-9]/g, '');
        const idMatches = (mId === id) || (cleanInputId && mPhoneFull && cleanInputId === mPhoneFull) || (x.loginId && x.loginId === id);
        return idMatches && (mPw === pw || mPw === hashedPw);
    });

    if(m) { 
        saveLogin(m); 
        window.finalizeMemberLogin(m, false);
    } 
    else {
        let fails = parseInt(localStorage.getItem('sonamu_fail')||'0') + 1;
        try { localStorage.setItem('sonamu_fail', fails); } catch(e) {}
        if(fails >= 5) {
            try { localStorage.setItem('sonamu_lock', Date.now() + (3 * 60 * 1000)); } catch(e) {}
            window.showAlert("5회 연속 로그인에 실패하여 보안을 위해 3분간 접속이 차단됩니다.", "경고");
        } else {
            window.showAlert(`아이디 또는 비밀번호가 일치하지 않습니다.\n(실패: ${fails}/5회)`);
        }
    }
};
window.logout = () => { 
    try {
        const currentTheme = localStorage.getItem('sonamu_theme') || (document.documentElement.classList.contains('dark') ? 'dark' : 'light');
        const wasGoogleAuto = localStorage.getItem('sonamu_google_auto_login') === '1';
        sessionStorage.clear(); 
        localStorage.removeItem('sonamu_rem');
        localStorage.removeItem('sonamu_id');
        localStorage.removeItem('sonamu_pw');
        localStorage.removeItem('sonamu_user_id');
        localStorage.removeItem('sonamu_user_name');
        localStorage.removeItem('sonamu_user_role');
        localStorage.removeItem('sonamu_fail');
        localStorage.removeItem('sonamu_lock');
        if (wasGoogleAuto) {
            localStorage.setItem('sonamu_google_auto_login', 'paused');
        }
        // [테마 영속화] 로그아웃 후에도 사용자가 선택한 테마 완벽 보존
        if (currentTheme) {
            localStorage.setItem('sonamu_theme', currentTheme);
            localStorage.setItem('theme', currentTheme);
        }
    } catch(e) {}
    location.reload(); 
};

window.downloadBackup = () => {
    window.showConfirm("현재 시스템의 모든 데이터를 JSON 파일로 다운로드 하시겠습니까?\n(중요 데이터 복구용으로 안전한 곳에 보관하세요)", () => {
        try {
            const backupData = { 
                doc_members: { members, deletedMembers },
                doc_finance: { transactions, deletedTransactions, specialDues, reportNotes, reportAgendas: (typeof reportAgendas !== 'undefined' ? reportAgendas : {}), reportExcludedUnpaid: (typeof reportExcludedUnpaid !== 'undefined' ? reportExcludedUnpaid : {}), reportCategoryFees: (typeof reportCategoryFees !== 'undefined' ? reportCategoryFees : {}), unpaidNotices: (typeof unpaidNotices !== 'undefined' ? unpaidNotices : {}) },
                doc_sports: { teamEvents },
                doc_board: { posts },
                doc_gallery: { galleryPhotos: galleryPhotos||[] },
                backupDate: new Date().toISOString() 
            };
            const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `sonamu_backup_4box_${window.getTodayString().replace(/-/g, '')}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            window.showToast("4분할 데이터 백업이 완료되었습니다.");
        } catch (e) {
            window.showAlert("백업 중 오류가 발생했습니다.");
            console.error(e);
        }
    });
};

let inactivityTimer;
const resetInactivityTimer = () => {
    clearTimeout(inactivityTimer);
    const uid = sessionStorage.getItem('sonamu_user_id');
    const isAutoKeep = localStorage.getItem('sonamu_google_auto_login') === '1' || localStorage.getItem('sonamu_rem') === '1';
    // 자동로그인이 활성화된 일반/임원 기기는 백그라운드 대기 후 복귀 시 자동로그인이 풀리지 않도록 비활동 강제 로그아웃 제외 (마스터 계정 제외)
    if (uid && (uid === 'master' || !isAutoKeep)) {
        inactivityTimer = setTimeout(() => {
            window.showAlert("장시간 활동이 없어 안전을 위해 자동 로그아웃 되었습니다.", "보안 알림");
            setTimeout(window.logout, 2000);
        }, 1800000); 
    }
};
['mousedown', 'touchstart', 'scroll', 'keydown'].forEach(evt => document.addEventListener(evt, resetInactivityTimer, { passive: true }));

window.updateDashboardCapacity = () => {
    const sizes = [
        { id: 'members', name: '회원/로그', size: dbSizes.members || 0, icon: 'users' },
        { id: 'finance', name: '회계/결산', size: dbSizes.finance || 0, icon: 'coins' },
        { id: 'sports', name: '운동/일정', size: dbSizes.sports || 0, icon: 'trophy' },
        { id: 'board', name: '게시판/투표', size: dbSizes.board || 0, icon: 'message-square' },
        { id: 'gallery', name: '사진첩 정보', size: dbSizes.gallery || 0, icon: 'image' }
    ];

    const capacityLimit = 1024 * 1024; // 1MB per document
    let worstDoc = null;
    let worstP = 0;

    let html = `<div class="grid grid-cols-1 md:grid-cols-5 gap-3 sm:gap-4 mb-2">` + sizes.map(doc => {
        let p = (doc.size / capacityLimit) * 100;
        if (p > 100) p = 100;
        if (p > worstP) { worstP = p; worstDoc = doc; }
        
        const colorClass = p > 90 ? 'bg-rose-500 scale-y-110' : (p > 70 ? 'bg-amber-400' : 'bg-blue-400');
        const textClass = p > 90 ? 'text-rose-600 font-black animate-pulse' : (p > 70 ? 'text-amber-600' : 'text-slate-500');

        return `
            <div class="bg-white/50 p-3 rounded-2xl border border-slate-100 flex flex-col gap-2">
                <div class="flex justify-between items-start">
                    <div class="flex items-center gap-1.5">
                        <i data-lucide="${doc.icon}" class="w-3 h-3 text-slate-400"></i>
                        <span class="text-[10px] font-black text-slate-700">${doc.name}</span>
                    </div>
                </div>
                <div class="bg-slate-100 h-1.5 rounded-full overflow-hidden border border-slate-200/50">
                    <div class="${colorClass} h-full transition-all duration-1000" style="width: ${p}%"></div>
                </div>
                <div class="flex justify-between items-center text-[9px] font-bold">
                    <span class="text-slate-400">${(doc.size / 1024).toFixed(1)} KB</span>
                    <span class="${textClass}">${p.toFixed(1)}%</span>
                </div>
            </div>`;
    }).join('') + `</div>`;

    // 사진 Storage 별도 표시
    const avgPhotoMB = 0.25;
    const usedStorageMB = (galleryPhotos || []).length * avgPhotoMB;
    const limitStorageMB = 5120; // 5GB
    let sPct = (usedStorageMB / limitStorageMB) * 100;
    if (sPct > 100) sPct = 100;
    
    html += `
        <div class="mt-4 p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100/50 flex flex-col gap-3">
            <div class="flex justify-between items-center">
                <div class="flex items-center gap-2">
                    <i data-lucide="cloud" class="w-4 h-4 text-indigo-500"></i>
                    <span class="text-xs font-black text-slate-800">클라우드 사진 저장소 (5GB 전용)</span>
                </div>
                <span class="text-[11px] font-black text-indigo-600">추정 ${usedStorageMB.toFixed(1)}MB / 5,120MB (${sPct.toFixed(1)}%)</span>
            </div>
            <div class="bg-white h-2 rounded-full overflow-hidden border border-indigo-200/30">
                <div class="bg-indigo-500 h-full transition-all duration-1000" style="width: ${sPct}%"></div>
            </div>
        </div>`;

    // 종합 상태 및 수명 예측
    const healthText = worstP < 60 ? "최상 (공간 넉넉함)" : (worstP < 85 ? "보통 (정기 확인 필요)" : "위험 (데이터 정리 권장)");
    const healthColor = worstP < 60 ? "text-emerald-600" : (worstP < 85 ? "text-amber-600" : "text-rose-600");

    window.setHtml('db-usage-container', html);
    window.setHtml('db-health-status', `<span class="${healthColor} font-black">${healthText}</span>`);
    
    // 로컬 저장소 상시 모니터링
    const localUsageKb = (JSON.stringify(localStorage).length / 1024).toFixed(1);
    const lSu = window.$('local-storage-usage'); if(lSu) lSu.innerText = `${localUsageKb} KB`;
    
    if(window.lucide) window.lucide.createIcons();
};

window.updateAppResourceCapacity = async () => {
    const resources = [
        { name: 'Core Entry (index.html)', path: './index.html', est: 102045 },
        { name: 'Main Logic (main.js)', path: './main.js', est: 280000 },
        { name: 'Charts Engine (charts.js)', path: './dashboard-charts.js', est: 8000 },
        { name: 'Design System (style.css)', path: './style.css', est: 9000 },
        { name: 'PWA Manifest (manifest.json)', path: './manifest.json', est: 1642 },
        { name: 'Service Worker (sw.js)', path: './sw.js', est: 500 },
        { name: 'Firebase Cloud (config.js)', path: './firebase-config.js', est: 1200 }
    ];

    // [신분] 외부 CDN 자산 (Firebase, Tailwind, Lucide 등) - HEAD 요청 불가 시 추정치 사용
    const externalRes = [
        { name: 'Firebase JS SDK (v8)', est: 460000 },
        { name: 'Tailwind CSS CDN', est: 105000 },
        { name: 'Lucide Icons Library', est: 22000 },
        { name: 'Chart.js Visual Engine', est: 155000 }
    ];
    const totalExtSize = externalRes.reduce((acc, r) => acc + r.est, 0);
    window.setHtml('external-resource-size', `Total ${(totalExtSize/(1024*1024)).toFixed(2)} MB`);
    
    let totalSize = 0;
    let html = '';
    
    for (const res of resources) {
        try {
            // [개선] HEAD 대신 GET을 사용하고 타임아웃을 적용하여 안정성 확보
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 2000);
            
            const resp = await fetch(res.path, { method: 'GET', signal: controller.signal });
            clearTimeout(timeoutId);
            
            let size = parseInt(resp.headers.get('content-length') || '0');
            
            // 만약 서버에서 크기를 주지 않으면 blob으로 직접 측정
            if (size === 0 && resp.ok) {
                const blob = await resp.blob();
                size = blob.size;
            }
            
            // 여전히 0이라면 미리 정의한 추정치 사용
            if (size === 0) size = res.est;
            
            totalSize += size;
            const sizeKb = (size / 1024).toFixed(1);
            
            html += `
                <div class="flex flex-col gap-1">
                    <div class="flex justify-between text-[9px] text-slate-400 font-bold">
                        <span>${res.name}</span>
                        <span>${sizeKb} KB</span>
                    </div>
                    <div class="bg-white/5 h-1 rounded-full overflow-hidden">
                        <div class="bg-indigo-500/40 h-full" style="width: ${Math.min(100, (size/400000)*100)}%"></div>
                    </div>
                </div>`;
        } catch (e) {
            console.warn(`Resource check failed for ${res.name}:`, e);
            totalSize += res.est; // 실패 시 추정치라도 합산
        }
    }
    
    const totalMb = (totalSize / (1024 * 1024)).toFixed(2);
    window.setHtml('app-resource-container', html || '<p class="text-[10px] text-slate-500 italic">정보를 가져올 수 없음</p>');
    window.setHtml('total-app-size-badge', `Total ${totalMb} MB`);
};





window._isCloudSaving = false;
window.saveData = async (type = 'all', msg = false, force = false, forceData = null) => {
    // [보안/무결성] 저장 중 중복 호출 방지. 내부 락과 강제 플래그 분리.
    if(!user || (window._isCloudSaving && !force && !forceData)) return;
    window._isCloudSaving = true;
    window.isSavingData = true;
    const creditText = window.$('ai-credit-text');
    const oldText = creditText ? creditText.innerText : '서버 연결됨';
    if(creditText) creditText.innerText = '서버 저장 중...';
    
    try {
        await db.runTransaction(async tx => {
            const ts = new Date().toISOString();
            
            // 공통 병합 로직: ID 기반으로 로컬의 변경사항만 서버 데이터에 반영
            const mergeData = (localArr, serverArr, deepFields = [], deletedIds = []) => {
                if (!localArr && !deletedIds.length) return serverArr || [];
                const safeLocal = localArr || [];
                const safeServer = serverArr || [];
                
                const serverMap = new Map(safeServer.map(item => [item.id, item]));
                const merged = [];
                
                // 삭제된 ID 목록을 Set으로 변환하여 조회 성능 향상
                const deletedSet = new Set(deletedIds);
                
                safeLocal.forEach(localItem => {
                    if (deletedSet.has(localItem.id)) return; // 로컬에서 이미 삭제표시된 것은 제외
                    
                    const serverItem = serverMap.get(localItem.id);
                    if (!serverItem) {
                        merged.push(localItem);
                    } else {
                        const mergedItem = (serverItem.updatedAt && localItem.updatedAt && serverItem.updatedAt > localItem.updatedAt)
                            ? { ...localItem, ...serverItem }
                            : { ...serverItem, ...localItem };
                        // 회계 수정 감사 이력(editHistory)은 유실 없이 병합
                        if (Array.isArray(serverItem.editHistory) || Array.isArray(localItem.editHistory)) {
                            const hMap = new Map();
                            [...(serverItem.editHistory || []), ...(localItem.editHistory || [])].forEach(h => {
                                if (h) hMap.set(`${h.at || ''}_${h.by || ''}`, h);
                            });
                            mergedItem.editHistory = Array.from(hMap.values()).sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')));
                        }
                        // 서버의 날짜가 로컬 캐시 날짜보다 최신(미래)인 경우 롤오버된 최신 서버 날짜 유지
                        if (serverItem.date && localItem.date && serverItem.date > localItem.date) {
                            mergedItem.date = serverItem.date;
                        }
                        // 최근 접속일(lastLogin)의 최신값 보존 (로컬 빈값이나 과거 날짜로 덮어쓰기 방지)
                        if (serverItem.lastLogin || localItem.lastLogin) {
                            if (serverItem.lastLogin && localItem.lastLogin) {
                                mergedItem.lastLogin = serverItem.lastLogin > localItem.lastLogin ? serverItem.lastLogin : localItem.lastLogin;
                            } else {
                                mergedItem.lastLogin = serverItem.lastLogin || localItem.lastLogin;
                            }
                        }
                        // [안전 보장] 운동 일정 등 날짜가 있는 이벤트의 투표 내역 병합 시
                        // 1) 로컬이 새 날짜로 롤오버되었는데 서버가 이전 날짜인 경우: 서버의 지난 투표를 새 날짜 votes로 병합하지 않고 pastVotes로 아카이브
                        if (localItem.date && serverItem.date && localItem.date > serverItem.date) {
                            if (!mergedItem.pastVotes) mergedItem.pastVotes = {};
                            if (!mergedItem.pastVDates) mergedItem.pastVDates = {};
                            if (serverItem.votes && Object.keys(serverItem.votes).length > 0) {
                                mergedItem.pastVotes[serverItem.date] = { ...(mergedItem.pastVotes[serverItem.date] || {}), ...serverItem.votes };
                            }
                            if (serverItem.vDate && Object.keys(serverItem.vDate).length > 0) {
                                mergedItem.pastVDates[serverItem.date] = { ...(mergedItem.pastVDates[serverItem.date] || {}), ...serverItem.vDate };
                            }
                            mergedItem.votes = { ...(localItem.votes || {}) };
                            mergedItem.vDate = { ...(localItem.vDate || {}) };
                            mergedItem.proxyVotes = { ...(localItem.proxyVotes || {}) };
                            mergedItem.guestCounts = { ...(localItem.guestCounts || {}) };
                            mergedItem.guestNames = { ...(localItem.guestNames || {}) };
                            // pastVotes, pastVDates는 양쪽 모두 보존 병합
                            ['pastVotes', 'pastVDates'].forEach(f => {
                                const s = serverItem[f], l = localItem[f];
                                if (s || l) {
                                    mergedItem[f] = { ...(l || {}) };
                                    if (s) Object.keys(s).forEach(k => { mergedItem[f][k] = { ...((l && l[k]) || {}), ...s[k] }; });
                                }
                            });
                        } else {
                            deepFields.forEach(field => {
                                const sVal = serverItem[field];
                                const lVal = localItem[field];
                                if (sVal && typeof sVal === 'object' && !Array.isArray(sVal)) {
                                    // [중요] 투표/게스트 내역은 실시간 서버 상태(sVal)가 항상 최우선! (로컬의 오래된 캐시로 서버 투표가 덮어씌워지는 현상 방지)
                                    mergedItem[field] = { ...(lVal || {}) };
                                    // 서버의 최신 키-값들을 우선 반영
                                    Object.keys(sVal).forEach(k => {
                                        if (sVal[k] && typeof sVal[k] === 'object' && !Array.isArray(sVal[k])) {
                                            mergedItem[field][k] = { ...((lVal && lVal[k]) || {}), ...sVal[k] };
                                        } else {
                                            mergedItem[field][k] = sVal[k];
                                        }
                                    });
                                } else if (sVal !== undefined) {
                                    mergedItem[field] = sVal;
                                } else if (lVal !== undefined) {
                                    mergedItem[field] = lVal;
                                }
                            });
                        }

                        // 2) mergedItem.votes 내에 현재 일정 날짜(mergedItem.date)와 일치하지 않는 과거 투표가 있다면 pastVotes로 격리
                        if (mergedItem.date && mergedItem.votes && mergedItem.vDate) {
                            Object.keys(mergedItem.votes).forEach(k => {
                                const vd = mergedItem.vDate[k];
                                if (vd && vd !== mergedItem.date) {
                                    if (!mergedItem.pastVotes) mergedItem.pastVotes = {};
                                    if (!mergedItem.pastVDates) mergedItem.pastVDates = {};
                                    if (!mergedItem.pastVotes[vd]) mergedItem.pastVotes[vd] = {};
                                    if (!mergedItem.pastVDates[vd]) mergedItem.pastVDates[vd] = {};
                                    mergedItem.pastVotes[vd][k] = mergedItem.votes[k];
                                    mergedItem.pastVDates[vd][k] = vd;
                                    delete mergedItem.votes[k];
                                    delete mergedItem.vDate[k];
                                    if (mergedItem.proxyVotes) delete mergedItem.proxyVotes[k];
                                }
                            });
                        }
                        merged.push(mergedItem);
                    }
                    serverMap.delete(localItem.id);
                });
                
                // 서버에는 있지만 로컬에는 없는 것들 (삭제되지 않은 것만 push)
                serverMap.forEach(item => {
                    if (!deletedSet.has(item.id)) merged.push(item);
                });
                return merged;
            };

            // 삭제 휴지통 등 ID 배열 합집합 병합 (영구 삭제/복구된 ID는 제외)
            const mergeDeletedLists = (localDel, serverDel, excludedIds = []) => {
                const exSet = new Set(excludedIds || []);
                const map = new Map();
                [...(serverDel || []), ...(localDel || [])].forEach(item => {
                    if (item && item.id && !exSet.has(item.id)) map.set(item.id, item);
                });
                return Array.from(map.values());
            };

            const needM = type === 'members' || type === 'all';
            const needF = type === 'finance' || type === 'all';
            const needS = type === 'sports' || type === 'all';
            const needB = type === 'board' || type === 'all';
            const needG = type === 'gallery' || type === 'all';

            const [snapM, snapF, snapS, snapB, snapG] = await Promise.all([
                needM ? tx.get(docMembers) : Promise.resolve(null),
                needF ? tx.get(docFinance) : Promise.resolve(null),
                needS ? tx.get(docSports) : Promise.resolve(null),
                needB ? tx.get(docBoard) : Promise.resolve(null),
                needG ? tx.get(docGallery) : Promise.resolve(null)
            ]);

            if(needM) {
                const snap = snapM;
                let curD = snap.exists ? snap.data() : {};
                
                // 데이터 스냅샷 주입 지원
                const currentMembers = (type === 'members' && forceData) ? forceData : members;
                const mergedDeletedMembers = mergeDeletedLists(deletedMembers, curD.deletedMembers, window._purgedMemberIds || []);
                const mergedMembers = mergeData(currentMembers, curD.members, [], mergedDeletedMembers.map(m => m.id));
                
                const updateD = { 
                    members: mergedMembers,
                    deletedMembers: mergedDeletedMembers, 
                    mileageStartDate: mileageStartDate || curD.mileageStartDate || "2024-01-01",
                    luckMileageAmount: typeof luckMileageAmount === 'number' ? luckMileageAmount : (typeof curD.luckMileageAmount === 'number' ? curD.luckMileageAmount : 10),
                    luckMileageCount: typeof luckMileageCount === 'number' ? luckMileageCount : (typeof curD.luckMileageCount === 'number' ? curD.luckMileageCount : 2),
                    // 접속 로그 지능형 병합
                    accessLog: (() => {
                        const mergedLog = { ...(curD.accessLog || {}) };
                        Object.keys(accessLog || {}).forEach(mid => {
                            const localL = accessLog[mid] || [];
                            const serverL = mergedLog[mid] || [];
                            mergedLog[mid] = [...new Set([...serverL, ...localL])];
                        });
                        return mergedLog;
                    })(),
                    updatedAt: ts 
                };
                tx.set(docMembers, updateD, { merge: true });
                dbSizes.members = new Blob([JSON.stringify(updateD)]).size;
            }

            if(needF) {
                const snap = snapF;
                let curD = snap.exists ? snap.data() : {};
                
                const mergedDeletedTxs = mergeDeletedLists(deletedTransactions, curD.deletedTransactions);
                const mergedTxs = mergeData(transactions, curD.transactions, [], mergedDeletedTxs.map(t => t.id));
                
                const updateD = { 
                    transactions: mergedTxs,
                    deletedTransactions: mergedDeletedTxs, 
                    specialDues: mergeData(specialDues, curD.specialDues, []),
                    reportNotes: { ...(curD.reportNotes || {}), ...(reportNotes || {}) },
                    reportAgendas: { ...(curD.reportAgendas || {}), ...(typeof reportAgendas !== 'undefined' ? reportAgendas : {}) },
                    reportExcludedUnpaid: { ...(curD.reportExcludedUnpaid || {}), ...(typeof reportExcludedUnpaid !== 'undefined' ? reportExcludedUnpaid : {}) },
                    reportCategoryFees: { ...(curD.reportCategoryFees || {}), ...(typeof reportCategoryFees !== 'undefined' ? reportCategoryFees : {}) },
                    unpaidNotices: { ...(curD.unpaidNotices || {}), ...(typeof unpaidNotices !== 'undefined' ? unpaidNotices : {}) },
                    updatedAt: ts 
                };
                tx.set(docFinance, updateD, { merge: true });
                dbSizes.finance = new Blob([JSON.stringify(updateD)]).size;
            }

            if(needS) {
                const snap = snapS;
                let curD = snap.exists ? snap.data() : {};
                
                // 운동 일정 병합 (중요: 투표 내역 votes, vDate, guestCounts, guestNames 등 깊은 병합)
                const mergedEvents = mergeData(teamEvents, curD.teamEvents, ['votes', 'vDate', 'proxyVotes', 'pastVotes', 'pastVDates', 'guestCounts', 'guestNames']);
                const localCalEvents = (typeof window.calendarEvents !== 'undefined' && Array.isArray(window.calendarEvents)) ? window.calendarEvents : (calendarEvents || []);
                const mergedCalendarEvents = mergeData(localCalEvents, curD.calendarEvents, [], window._deletedCalendarEventIds || []);
                calendarEvents = mergedCalendarEvents;
                window.calendarEvents = mergedCalendarEvents;
                
                const updateD = { 
                    teamEvents: mergedEvents,
                    luckyWinners: { ...(curD.luckyWinners || {}), ...(luckyWinners || {}) },
                    calendarEvents: mergedCalendarEvents,
                    updatedAt: ts 
                };
                tx.set(docSports, updateD, { merge: true });
                dbSizes.sports = new Blob([JSON.stringify(updateD)]).size;
            }


            if(needB) {
                const snap = snapB;
                let curD = snap.exists ? snap.data() : {};
                
                // [수정] 무기명 투표 및 회원투표 데이터(votes, vDate, guestCounts, guestNames)의 깊은 병합 지원
                const currentPosts = (type === 'board' && forceData) ? forceData : posts;
                const mergedPosts = mergeData(currentPosts, curD.posts, ['votes', 'vDate', 'guestCounts', 'guestNames'], window._deletedPostIds || []);
                
                const updateD = { 
                    posts: mergedPosts,
                    updatedAt: ts 
                };
                tx.set(docBoard, updateD, { merge: true });
                dbSizes.board = new Blob([JSON.stringify(updateD)]).size;
                // 저장 성공 후 삭제 큐 비우기
                if (type === 'board') window._deletedPostIds = [];
            }

            if(needG) {
                const snap = snapG;
                let curD = snap.exists ? snap.data() : {};
                const curPhotos = curD.photos || curD.galleryPhotos || curD.gallery || curD.images || curD.items || [];
                const localPhotos = window.galleryPhotos || galleryPhotos || [];
                const mergedPhotos = mergeData(localPhotos, Array.isArray(curPhotos) ? curPhotos : Object.values(curPhotos || {}), [], window._deletedPhotoIds || []);
                const updateD = { 
                    photos: mergedPhotos, 
                    galleryPhotos: mergedPhotos,
                    updatedAt: ts 
                };
                tx.set(docGallery, updateD, { merge: true });
                dbSizes.gallery = new Blob([JSON.stringify(updateD)]).size;
                if (type === 'gallery') window._deletedPhotoIds = [];
            }
        });

        window.updateDashboardCapacity();
        if(msg) window.showToast("데이터가 서버와 안전하게 동기화되었습니다.");
    } catch(e) { 
        console.error("Concurrency Sync Error:", e);
        window.showAlert("저장 중 동시성 충돌이 발생했습니다. 다른 관리자가 동시에 편집 중일 수 있습니다. 잠시 후 명단이 자동 갱신됩니다."); 
        // 데이터 강제 동기화 유도
    } finally {
        window._isCloudSaving = false;
        window.isSavingData = false;
        const cT = window.$('ai-credit-text');
        if(cT && typeof oldText !== 'undefined') cT.innerText = oldText;
    }
};

window.openUserManualModal = () => {
    const modal = window.$('user-manual-modal');
    if (modal) {
        modal.classList.remove('hidden');
        setTimeout(() => modal.classList.remove('opacity-0'), 50);
    }
};

window.closeUserManualModal = () => {
    const modal = window.$('user-manual-modal');
    if (modal) {
        modal.classList.add('opacity-0');
        setTimeout(() => modal.classList.add('hidden'), 300);
    }
};

window.shareUserManual = async () => {
    const baseUrl = location.origin + location.pathname;
    const shareText = `🌲 [소나무 족구단 통합 관리 시스템 사용설명서]

구리시 최고의 명문 족구단, 소나무족구단 통합 관리 프로그램 사용 설명서입니다.

📍 전체 시스템 메뉴 트리
1. 홈: 랭킹 명예의 전당, 미참여 과제 알림, 행운 추첨 보드
2. 투표: 운동 및 찬반 안건 투표 참여
3. 일정: 경기 대진/팀 드래프트 매칭, 소나무 일정 달력(🏐), 회원 생일(음력 양력 자동 환산) 알림
4. 공지: 주요 공지사항 공유
5. 활동: 추억 사진첩 단체 사진 아카이브, 자유게시판, 족구규칙(대한족구협회 공식 룰 수록)
6. 수지: 수입/지출 회계 내역 조회 및 청구
7. 회원: 명단 수정, 활동 점수 관리, 포지션 자원 분포 차트
8. 결산: 결산 보고서 생성, 데이터 백업 및 복구

💡 마일리지 점수 적립
- 정기 운동 참석: +4 PT (투표 후 실제 참석 시)
- 안건 투표 참여: +2 PT
- 전일 활동자 대상 매일 행운의 추첨 당첨 보너스 지급

아래 링크를 눌러 접속하신 뒤 로그인하여 간편하게 관리해 보세요!
🔗 ${baseUrl}`;

    if (navigator.share) {
        try {
            await navigator.share({
                title: '소나무 족구단 사용설명서',
                text: shareText,
                url: baseUrl
            });
        } catch (err) {
            console.error("Manual share error:", err);
        }
    } else {
        window.copyToClipboard(shareText, "📋 사용설명서 요약본이 클립보드에 복사되었습니다!");
        window.showAlert("📋 사용설명서 요약본이 클립보드에 복사되었습니다!\n카카오톡 대화방 등에 '붙여넣기' 하셔서 멤버들에게 공유해 보세요.");
    }
};

window.shareApp = async () => {
    const baseUrl = location.origin + location.pathname;
    const shareTitle = '소나무 족구단 통합 관리 시스템';
    const shareText = `🌲 [구리시 명문 소나무 족구단 통합 관리 시스템]

소나무 족구단 회원 여러분을 위한 전용 클럽 스마트 앱입니다!

⚽ 주요 기능:
- 실시간 정기 운동 참석 투표 & 경기 대진표
- 투명한 수입/지출 회계 장부 & 결산 리포트
- 회원 명단 & 활동 마일리지 랭킹
- 클럽 앨범, 일정 달력 및 공지사항

아래 링크를 눌러 접속하신 뒤 함께 참여해 보세요!
🔗 접속 주소: ${baseUrl}`;

    // 1. 스마트폰/모바일 환경 및 Web Share API 지원 브라우저
    if (navigator.share) {
        try {
            await navigator.share({
                title: shareTitle,
                text: shareText,
                url: baseUrl
            });
            return;
        } catch (err) {
            if (err.name === 'AbortError') return; // 사용자가 공유창 닫은 경우
            console.warn("navigator.share error:", err);
        }
    }

    // 2. PC 환경 또는 Web Share API 미지원 브라우저 (클립보드 복사 + 안내)
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(shareText);
        } else {
            window.copyToClipboard(shareText, "프로그램 접속 링크가 복사되었습니다.");
        }
        window.showAlert(
            `📋 소나무 족구단 프로그램 링크가 클립보드에 복사되었습니다!\n\n카카오톡, 밴드, 문자 메시지 대화방에 '붙여넣기(Ctrl+V)'하시면 회원들에게 바로 공유하실 수 있습니다.\n\n🔗 접속 주소:\n${baseUrl}`,
            "프로그램 공유하기"
        );
    } catch (e) {
        window.prompt("아래 주소를 복사하여 회원들에게 공유하세요:", baseUrl);
    }
};




window.finalizeMemberLogin = (m, isGoogle = false) => {
    try {
        localStorage.removeItem('sonamu_fail');
        localStorage.removeItem('sonamu_lock');
        localStorage.setItem('sonamu_preferred_login_tab', isGoogle ? 'google' : 'pw');
    } catch(e) {}

    const autoGoogleChk = window.$('google-auto-login-chk');
    const keepGoogleAuto = isGoogle && (!autoGoogleChk || autoGoogleChk.checked);
    const rem = isGoogle ? keepGoogleAuto : !!window.$('login-remember')?.checked;
    try {
        if (isGoogle) {
            localStorage.setItem('sonamu_google_auto_login', keepGoogleAuto ? '1' : '0');
            if (m.googleUid) localStorage.setItem('sonamu_last_google_uid', m.googleUid);
            if (m.googleEmail) localStorage.setItem('sonamu_last_google_email', m.googleEmail);
            if (m.name) localStorage.setItem('sonamu_last_google_name', m.name);
        }
        if(rem) {
            localStorage.setItem('sonamu_rem', '1');
            localStorage.setItem('sonamu_user_id', m.id);
            localStorage.setItem('sonamu_user_name', m.name || '');
            localStorage.setItem('sonamu_user_role', m.role || '');
            if (isGoogle) {
                localStorage.setItem('sonamu_auth_provider', 'google');
            }
        }
    } catch(e) { console.warn("Storage save warning:", e); }

    try {
        sessionStorage.setItem('sonamu_user_role', m.role);
        sessionStorage.setItem('sonamu_user_name', m.name);
        sessionStorage.setItem('sonamu_user_id', m.id);
        if (isGoogle) {
            sessionStorage.setItem('sonamu_auth_provider', 'google');
        }
    } catch(e) {}

    window._sRole = btoa(encodeURIComponent(m.role));

    // [즉시 전환] 화면 먼저 0.01초만에 전환
    document.documentElement.classList.add('app-loaded');
    if (m.role === '총무') {
        try {
            const u = new URL(window.location.href);
            if (!u.searchParams.get('teamId') && !u.searchParams.get('eventId') && u.searchParams.has('tab')) {
                u.searchParams.set('tab', 'dashboard');
                history.replaceState({ tab: 'dashboard' }, null, u.toString());
            }
        } catch(e) {}
    }
    window.updateUI();
    window.checkAndRouteFromUrl();

    // 접속 기록은 백그라운드에서 비동기 처리
    setTimeout(() => {
        if (window.recordMemberAccess) window.recordMemberAccess(m.id);
    }, 500);

    // [삭제됨] 로그인 후 미참여 투표 · 회비현황 웰컴 팝업 자동 표시 중단
};


// --- [구글 계정 연동 뱃지 생성 함수] ---
window.getMemberRoleBadgeHtml = (role, extraCls = 'text-[11px] px-1.5 py-0.5 rounded font-black text-white shadow-sm leading-none') => {
    const r = String(role || '').trim();
    if (!r || r === '일반회원') return '';
    const color = (typeof roleColors !== 'undefined' && roleColors[r]) ? roleColors[r] : '#334155';
    return `<span class="inline-block ${extraCls}" style="background-color:${color}">${window.escapeHtml(r)}</span>`;
};
window.getGoogleBadgeHtml = (m) => {
    if (!m || !m.googleUid) return '';
    const emailTip = m.googleEmail ? ` (${window.escapeHtml(m.googleEmail)})` : '';
    return `<span class="inline-flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded-full text-[9px] font-black shadow-sm shrink-0 select-none align-middle" title="구글 계정 연동됨${emailTip}">` +
        `<svg class="w-2.5 h-2.5 shrink-0" viewBox="0 0 24 24">` +
            `<path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>` +
            `<path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>` +
            `<path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>` +
            `<path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>` +
        `</svg>` +
        `<span class="leading-none text-[9px] font-extrabold text-blue-600 dark:text-blue-400">구글</span>` +
    `</span>`;
};

// --- [스마트폰 전용 년·월·일 간편 선택 모달 & 월 이동] ---
window._smartDateTarget = null;
window._smartDateMode = 'date';

window.stepReportMonth = (delta) => {
    const inp = window.$('report-month');
    if (!inp) return;
    const cur = inp.value || (window.getTodayString ? window.getTodayString().substring(0, 7) : new Date().toISOString().substring(0, 7));
    const [y0, m0] = cur.split('-').map(Number);
    let y = y0 || new Date().getFullYear();
    let m = (m0 || 1) + delta;
    while (m > 12) { m -= 12; y++; }
    while (m < 1) { m += 12; y--; }
    inp.value = `${y}-${String(m).padStart(2, '0')}`;
    if (typeof window.renderReport === 'function') window.renderReport();
};

function populateSmartDateDays(y, m, selectedDay) {
    const daySel = window.$('smart-dp-day');
    if (!daySel) return;
    const maxDay = new Date(y, m, 0).getDate();
    const safeDay = Math.min(selectedDay || 1, maxDay);
    daySel.innerHTML = Array.from({ length: maxDay }, (_, i) => {
        const d = i + 1;
        return `<option value="${d}" ${d === safeDay ? 'selected' : ''}>${d}일</option>`;
    }).join('');
}

window.updateSmartDatePreview = () => {
    const y = parseInt(window.$('smart-dp-year')?.value, 10);
    const m = parseInt(window.$('smart-dp-month')?.value, 10);
    const d = parseInt(window.$('smart-dp-day')?.value, 10);
    const preview = window.$('smart-date-preview');
    if (!preview || !y || !m) return;
    if (window._smartDateMode === 'month') {
        preview.textContent = `${y}년 ${String(m).padStart(2, '0')}월`;
    } else {
        const dow = ['일', '월', '화', '수', '목', '금', '토'][new Date(y, m - 1, d || 1).getDay()];
        preview.textContent = `${y}년 ${String(m).padStart(2, '0')}월 ${String(d || 1).padStart(2, '0')}일 (${dow})`;
    }
};

window.onSmartDatePartChange = () => {
    const y = parseInt(window.$('smart-dp-year')?.value, 10) || new Date().getFullYear();
    const m = parseInt(window.$('smart-dp-month')?.value, 10) || 1;
    const d = parseInt(window.$('smart-dp-day')?.value, 10) || 1;
    if (window._smartDateMode === 'date') populateSmartDateDays(y, m, d);
    window.updateSmartDatePreview();
};

window.setSmartDateQuick = (type) => {
    const now = new Date();
    let dt = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (type === 'yesterday') dt.setDate(dt.getDate() - 1);
    else if (type === 'tomorrow') dt.setDate(dt.getDate() + 1);
    else if (type === 'prevMonth') dt = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    else if (type === 'thisMonth') dt = new Date(now.getFullYear(), now.getMonth(), 1);
    else if (type === 'sat' || type === 'sun') {
        const targetDow = type === 'sat' ? 6 : 0;
        const diff = (targetDow - dt.getDay() + 7) % 7;
        dt.setDate(dt.getDate() + diff);
    }
    const ySel = window.$('smart-dp-year');
    const mSel = window.$('smart-dp-month');
    if (ySel) ySel.value = String(dt.getFullYear());
    if (mSel) mSel.value = String(dt.getMonth() + 1);
    if (window._smartDateMode === 'date') populateSmartDateDays(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
    window.updateSmartDatePreview();
};

window.openSmartDatePicker = (inputEl) => {
    if (!inputEl || inputEl.disabled || inputEl.readOnly) return;
    const modal = window.$('smart-date-picker-modal');
    if (!modal) return;

    window._smartDateTarget = inputEl;
    window._smartDateMode = inputEl.type === 'month' ? 'month' : 'date';
    const isBirth = inputEl.id === 'm-birth';
    const nowYear = new Date().getFullYear();

    const titleEl = window.$('smart-date-title');
    if (titleEl) {
        titleEl.textContent = isBirth ? '생년월일 선택' : (window._smartDateMode === 'month' ? '결산 월 선택' : '날짜 선택');
    }

    const minY = isBirth ? 1945 : (inputEl.id === 'm-joinDate' || inputEl.id === 'input-mileage-start-date' ? 2015 : 2020);
    const maxY = isBirth ? nowYear : nowYear + 3;

    let initStr = String(inputEl.value || '').trim();
    if (!initStr) {
        initStr = isBirth ? '1980-01-01' : (window.getTodayString ? window.getTodayString() : new Date().toISOString().slice(0, 10));
    }
    const parts = initStr.split('-').map(Number);
    const initY = Math.min(maxY, Math.max(minY, parts[0] || (isBirth ? 1980 : nowYear)));
    const initM = Math.min(12, Math.max(1, parts[1] || 1));
    const initD = Math.min(31, Math.max(1, parts[2] || 1));

    const ySel = window.$('smart-dp-year');
    const mSel = window.$('smart-dp-month');
    if (ySel) {
        const years = [];
        for (let y = maxY; y >= minY; y--) years.push(`<option value="${y}" ${y === initY ? 'selected' : ''}>${y}년</option>`);
        ySel.innerHTML = years.join('');
    }
    if (mSel) {
        mSel.innerHTML = Array.from({ length: 12 }, (_, i) => {
            const m = i + 1;
            return `<option value="${m}" ${m === initM ? 'selected' : ''}>${m}월</option>`;
        }).join('');
    }

    const dayCol = window.$('smart-dp-day-col');
    const grid = window.$('smart-date-select-grid');
    if (window._smartDateMode === 'month') {
        if (dayCol) dayCol.classList.add('hidden');
        if (grid) { grid.classList.remove('grid-cols-3'); grid.classList.add('grid-cols-2'); }
    } else {
        if (dayCol) dayCol.classList.remove('hidden');
        if (grid) { grid.classList.remove('grid-cols-2'); grid.classList.add('grid-cols-3'); }
        populateSmartDateDays(initY, initM, initD);
    }

    const quickBar = window.$('smart-date-quick-bar');
    if (quickBar) {
        const chipCls = "px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-zinc-800 border border-slate-200/80 dark:border-white/10 text-[11px] font-black text-slate-700 dark:text-zinc-200 btn-touch";
        if (window._smartDateMode === 'month') {
            quickBar.innerHTML = `<button type="button" onclick="window.setSmartDateQuick('thisMonth')" class="${chipCls}">이번 달</button><button type="button" onclick="window.setSmartDateQuick('prevMonth')" class="${chipCls}">지난 달</button>`;
        } else if (isBirth) {
            quickBar.innerHTML = `<span class="text-[10px] font-bold text-slate-400 dark:text-zinc-400">년도·월·일을 각각 터치해 빠르게 선택하세요</span>`;
        } else {
            quickBar.innerHTML = `<button type="button" onclick="window.setSmartDateQuick('yesterday')" class="${chipCls}">어제</button><button type="button" onclick="window.setSmartDateQuick('today')" class="${chipCls}">오늘</button><button type="button" onclick="window.setSmartDateQuick('tomorrow')" class="${chipCls}">내일</button><button type="button" onclick="window.setSmartDateQuick('sat')" class="${chipCls}">이번 토</button><button type="button" onclick="window.setSmartDateQuick('sun')" class="${chipCls}">이번 일</button>`;
        }
    }

    window.updateSmartDatePreview();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (window.scheduleLucideIcons) window.scheduleLucideIcons();
};

window.closeSmartDatePicker = () => {
    const modal = window.$('smart-date-picker-modal');
    if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
    window._smartDateTarget = null;
};

window.clearSmartDatePicker = () => {
    const el = window._smartDateTarget;
    if (el) {
        el.value = '';
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    window.closeSmartDatePicker();
};

window.applySmartDatePicker = () => {
    const el = window._smartDateTarget;
    if (el) {
        const y = parseInt(window.$('smart-dp-year')?.value, 10);
        const m = String(parseInt(window.$('smart-dp-month')?.value, 10) || 1).padStart(2, '0');
        const d = String(parseInt(window.$('smart-dp-day')?.value, 10) || 1).padStart(2, '0');
        el.value = window._smartDateMode === 'month' ? `${y}-${m}` : `${y}-${m}-${d}`;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    window.closeSmartDatePicker();
};

document.addEventListener('click', (ev) => {
    const target = ev.target;
    if (!target || target.tagName !== 'INPUT') return;
    if (target.type !== 'date' && target.type !== 'month') return;
    const isMobileTouch = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || window.innerWidth <= 768;
    if (!isMobileTouch || target.disabled || target.readOnly) return;
    ev.preventDefault();
    target.blur();
    window.openSmartDatePicker(target);
});