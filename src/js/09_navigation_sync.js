// --- [회원 전용] 내 정보 수정(My Profile) 로직 ---
window.openMyProfile = () => {
    const mid = sessionStorage.getItem('sonamu_user_id');
    if (!mid || mid === 'master') return window.showAlert("관리자 계정은 회원 관리 탭을 이용해 주세요.");
    
    const m = members.find(x => x.id === mid);
    if (!m) return window.showAlert("회원 정보를 찾을 수 없습니다.");

    editingMemberId = m.id;
    window.$('member-form-title').innerText = "내 정보 수정";
    if (window.$('btn-member-submit')) window.$('btn-member-submit').innerText = "내 정보 저장";
    window.$('m-name').value = m.name || "";
    window.$('m-phone').value = m.phone || "";
    window.$('m-birth').value = m.birth || "";
    const bt = document.querySelector(`input[name="m-birthType"][value="${m.birthType || 'solar'}"]`);
    if (bt) bt.checked = true;
    window.$('m-joinDate').value = m.joinDate || "";
    window.$('m-address').value = m.address || "";
    window.$('m-loginId').value = m.loginId || "";
    window.$('m-loginPw').value = m.loginPw || "";
    window.$('m-role').value = m.role || "일반회원";
    window.$('m-position').value = m.position || "";
    if (window.$('m-division')) window.$('m-division').value = m.division || "";
    if (window.$('m-status')) window.$('m-status').value = m.status || "정상";
    window.$('m-backNo').value = m.backNo || "";
    window.$('m-topSize').value = m.topSize || "";
    window.$('m-bottomSize').value = m.bottomSize || "";
    const jCb = window.$('m-jokguAssocMember');
    if (jCb && window.isJokguAssocMember) jCb.checked = window.isJokguAssocMember(m);
    if (window.initMemberProfilePhotoFromMember) window.initMemberProfilePhotoFromMember(m);
    
    // 내 정보 수정 시에는 역할/이름/가입일/등번호/포지션/출전부만 관리자 제한 (사진/연락처/상태/사이즈/비밀번호 등은 본인 변경 가능)
    const isAdmin = window.isFullAdmin();
    window.$('m-role').disabled = !isAdmin;
    window.$('m-backNo').disabled = !isAdmin;
    window.$('m-position').disabled = !isAdmin;
    if (window.$('m-division')) window.$('m-division').disabled = !isAdmin;
    if (window.$('m-status')) window.$('m-status').disabled = false;
    window.$('m-joinDate').disabled = !isAdmin;
    window.$('m-name').disabled = !isAdmin;

    const gCont = window.$('m-google-link-container');
    const gText = window.$('m-google-email-text');
    if (gCont && gText) {
        if (m.googleUid) {
            gText.innerText = m.googleEmail || '구글 연동 완료';
            gCont.classList.remove('hidden');
        } else {
            gCont.classList.add('hidden');
        }
    }
    
    window.$('m-score-container')?.classList.add('hidden');
    window.$('m-bonus-container')?.classList.add('hidden');
    window.$('m-current-mileage-display')?.classList.add('hidden');
    window.$('m-bonus-mileage-display')?.classList.add('hidden');
    if (window.renderBackNoSuggestions) window.renderBackNoSuggestions();
    if (window.switchMemberFormTab) window.switchMemberFormTab('basic');

    const modal = window.$('member-form-container');
    modal.classList.replace('hidden', 'flex');
    setTimeout(() => {
        modal.classList.replace('opacity-0', 'opacity-100');
        window.$('member-form-card').classList.replace('scale-95', 'scale-100');
    }, 10);
};

// [로그인 폼 제어] 로그인 입력 필드는 언제나 자유롭게 입력 가능하도록 보장 (잠금 해제)
window.setLoginFormEnabled = (enabled = true) => {
    ['login-id', 'login-pw', 'login-remember', 'btn-login'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.disabled = false;
        if (el.dataset && el.dataset.placeholder) {
            el.placeholder = el.dataset.placeholder;
        }
    });
    const group = document.getElementById('login-id')?.closest('#panel-login-pw') || document.getElementById('login-id')?.closest('.w-full.space-y-4');
    if (group) group.classList.remove('login-form-locked');
    // 데스크톱(마우스) 환경에서는 연결 시 아이디 입력창에 자동 포커스 (아이디 탭이 활성화되어 있을 때만, 모바일은 키보드 팝업 방지)
    if (!window._loginFocusDone) {
        window._loginFocusDone = true;
        const idEl = document.getElementById('login-id');
        const loginVisible = !document.documentElement.classList.contains('app-loaded');
        const isPwTabVisible = document.getElementById('panel-login-pw') && !document.getElementById('panel-login-pw').classList.contains('hidden');
        if (idEl && loginVisible && isPwTabVisible && window.matchMedia && window.matchMedia('(pointer: fine)').matches && !idEl.value) {
            try { idEl.focus(); } catch (e) {}
        }
    }
};

// [구글 로그인 버튼 제어] 서버 연결 전에는 비활성화, 서버 연결 완료 시 활성화
window.setGoogleLoginEnabled = (enabled) => {
    const btn = document.getElementById('btn-google-login');
    if (!btn) return;
    btn.disabled = !enabled;
    if (enabled) {
        btn.classList.remove('opacity-40', 'opacity-70', 'opacity-75', 'cursor-not-allowed', 'cursor-wait', 'pointer-events-none');
        btn.classList.add('cursor-pointer');
        btn.removeAttribute('title');
    } else {
        btn.classList.add('opacity-75', 'cursor-wait');
        btn.classList.remove('cursor-pointer');
        btn.setAttribute('title', '서버 연결 확인 중입니다...');
    }
};

window._anonSignInPromise = null;
window.ensureAnonymousAuth = () => {
    if (auth.currentUser) return Promise.resolve(auth.currentUser);
    if (!window._anonSignInPromise) {
        window._anonSignInPromise = auth.signInAnonymously()
            .then(res => {
                user = res.user || auth.currentUser;
                return user;
            })
            .catch(err => {
                console.error("[Auth] Anonymous login failed:", err);
                throw err;
            })
            .finally(() => {
                window._anonSignInPromise = null;
            });
    }
    return window._anonSignInPromise;
};

// 초기 스냅샷 연쇄 수신 시 UI 재렌더링을 한 프레임으로 병합
window._updateUITimer = null;
window.scheduleUpdateUI = (immediate = false) => {
    if (immediate) {
        if (window._updateUITimer) {
            cancelAnimationFrame(window._updateUITimer);
            window._updateUITimer = null;
        }
        window.updateUI();
        return;
    }
    if (window._updateUITimer) return;
    window._updateUITimer = requestAnimationFrame(() => {
        window._updateUITimer = null;
        window.updateUI();
    });
};

// 대용량 JSON 직렬화(용량 계산 및 localStorage 캐싱)를 유휴 시간으로 지연
window._scheduleIdleTask = (fn) => {
    if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(fn, { timeout: 1000 });
    } else {
        setTimeout(fn, 50);
    }
};

window._syncPostProcess = (sizeKey, rawObj, cacheKey, cacheData) => {
    window._scheduleIdleTask(() => {
        try {
            if (sizeKey && rawObj) {
                dbSizes[sizeKey] = new Blob([JSON.stringify(rawObj)]).size;
            }
            if (cacheKey && cacheData !== undefined) {
                localStorage.setItem(cacheKey, JSON.stringify(cacheData));
            }
        } catch(e) {}
    });
};

window.startCloudSync = async () => {
    if (window._isCloudSyncStarted) return;
    window._isCloudSyncStarted = true;
    if (!Array.isArray(window._cloudUnsubs)) window._cloudUnsubs = [];
    const resetUnsubs = () => {
        window._cloudUnsubs.forEach(fn => { try { if (typeof fn === 'function') fn(); } catch(e) {} });
        window._cloudUnsubs = [];
    };
    resetUnsubs();

    const sUI = (t) => {
        const loginOv = window.$('login-overlay');
        if (loginOv) loginOv.classList.toggle('server-connected', t === 'success');
        const l=window.$('login-sync-status'), logo=window.$('login-logo-container'), mLogo=window.$('main-logo-container'), btn=window.$('btn-login');
        let icon='', text='', classes='status-badge inline-flex items-center rounded-full font-black shadow-lg backdrop-blur-xl border transition-all duration-700';
        let logoClasses='w-32 h-32 bg-white/5 rounded-full flex items-center justify-center border shadow-2xl relative overflow-hidden group transition-all duration-700';
        let mLogoClasses='mini-logo-container';
        
        if(t === 'loading') {
            icon = '<div class="relative flex items-center justify-center mr-2"><div class="absolute w-4 h-4 rounded-full border-2 border-blue-400/20"></div><i data-lucide="loader-2" class="w-3.5 h-3.5 animate-spin text-blue-400"></i></div>';
            text = '서버 연결 중...';
            classes += ' bg-blue-950/40 text-blue-100 border-blue-500/40 animate-pulse glow-blue';
            logoClasses += ' border-blue-500/50 animate-pulse shadow-[0_0_30px_rgba(59,130,246,0.3)]';
            mLogoClasses += ' border-blue-500/50 animate-pulse shadow-[0_0_15px_rgba(59,130,246,0.3)]';
            window.setLoginFormEnabled(true); // 입력 필드는 로딩 중에도 항상 입력 가능하게 유지
            window.setGoogleLoginEnabled(false); // [요청] 서버 연결 전 구글 로그인 비활성화
        } else if(t === 'success') {
            icon = '<div class="relative flex items-center justify-center mr-2"><div class="absolute w-5 h-5 rounded-full bg-emerald-500/20 animate-ping"></div><i data-lucide="shield-check" class="w-3.5 h-3.5 text-emerald-400 relative z-10"></i></div>';
            text = '서버 연결됨';
            classes += ' bg-emerald-950/40 text-emerald-100 border-emerald-500/40 glow-emerald';
            logoClasses += ' border-emerald-500/80 shadow-[0_0_40px_rgba(16,185,129,0.4)]';
            mLogoClasses += ' border-emerald-500/80 shadow-[0_0_15px_rgba(16,185,129,0.3)]';
            window.setLoginFormEnabled(true);
            window.setGoogleLoginEnabled(true); // [요청] 서버 연결 완료 시 구글 로그인 활성화
        } else {
            icon = '<div class="relative flex items-center justify-center mr-2"><i data-lucide="wifi-off" class="w-3.5 h-3.5 text-amber-400"></i></div>';
            let hasCache = false;
            try { hasCache = !!(localStorage.getItem('sonamu_cached_members') || (members && members.length > 0)); } catch(e) {}
            text = hasCache ? '오프라인 (캐시 이용)' : '오프라인 모드';
            classes += ' bg-amber-950/40 text-amber-100 border-amber-500/40';
            logoClasses += ' border-amber-500/80 shadow-[0_0_30px_rgba(245,158,11,0.3)]';
            mLogoClasses += ' border-amber-400/80 shadow-[0_0_15px_rgba(245,158,11,0.3)]';
            window.setLoginFormEnabled(true);
            window.setGoogleLoginEnabled(false); // 오프라인 시 구글 로그인 비활성화
            // 오프라인 상태에서는 구글 로그인이 불가능하므로 아이디/비밀번호 탭으로 자동 전환 (단, 구글 신뢰 기기/자동로그인 설정 시 유지)
            const isTrustedGoogle = localStorage.getItem('sonamu_google_auto_login') === '1' || !!localStorage.getItem('sonamu_last_google_uid');
            if (typeof window.switchLoginTab === 'function' && !isTrustedGoogle) {
                window.switchLoginTab('pw', false);
            }
        }

        const html = `${icon}<span class="tracking-tight">${text}</span>`;
        if(l) { l.className = `${classes} text-[10px] px-4 py-2 mt-6 uppercase tracking-widest`; l.innerHTML = html; }
        if(logo) { logo.className = logoClasses; }
        if(mLogo) { mLogo.className = mLogoClasses; }
        const credit = window.$('ai-credit-status'), creditText = window.$('ai-credit-text');
        if(credit && t === 'success') { 
            credit.classList.remove('hidden'); credit.classList.add('flex'); 
            if(creditText) creditText.innerText = '서버 연결됨';
        } else if(credit && t === 'loading') {
            credit.classList.remove('hidden'); credit.classList.add('flex'); 
            if(creditText) creditText.innerText = '서버 연결 중...';
        } else if(credit) {
            credit.classList.remove('hidden'); credit.classList.add('flex'); 
            if(creditText) creditText.innerText = '오프라인';
        }
        if(window.lucide) window.lucide.createIcons();
    };
    try {
        sUI('loading');
        user = auth.currentUser;
        if (!user) {
            // 익명 인증 완료를 기다리지 않고 Firestore 구독을 병렬 시작 (권한 에러 시 인증 후 자동 재시도)
            window.ensureAnonymousAuth().catch(() => {});
        }

        let initDocs = new Set();
        let isAppReady = false;
        let authRetryQueued = false;
        const handleSyncError = (label, err, onFallback) => {
            console.error(label + " sync error:", err);
            if (err && err.code === 'permission-denied' && !auth.currentUser && !authRetryQueued) {
                authRetryQueued = true;
                window.ensureAnonymousAuth().then(() => {
                    resetUnsubs();
                    window._isCloudSyncStarted = false;
                    window.startCloudSync();
                }).catch(() => {
                    if (onFallback) onFallback();
                    else sUI('offline');
                });
                return;
            }
            if (onFallback) onFallback();
        };

        const checkInitComplete = (docName) => {
            initDocs.add(docName);

            // [초고속 반응] members 데이터만 도착해도 즉시 '서버 연결됨' 표시하여 대기 체감 0
            if (initDocs.has('members')) {
                sUI('success');
            }

            if (isAppReady) {
                window.scheduleUpdateUI();
                return;
            }
            
            // 필수 코어 members 및 sports 준비 시 앱 완전 오픈
            const isCoreReady = initDocs.has('members') && initDocs.has('sports');
            
            if(isCoreReady) {
                isAppReady = true;
                sUI('success');
                window.scheduleUpdateUI(true);

                // [신규] 구글 리다이렉트 로그인 결과 자동 감지 및 처리
                if (window.checkGoogleRedirectResult && !sessionStorage.getItem('sonamu_user_role')) {
                    window.checkGoogleRedirectResult();
                }

                // [삭제됨] 로그인 후 미참여 투표 · 회비현황 웰컴 팝업 자동 표시 중단
                
                // [동기화 피드백] 최신 동기화 시간 표시
                const creditText = window.$('ai-credit-text');
                if(creditText) {
                    const now = new Date();
                    creditText.innerText = `서버 연결됨 (${now.getHours()}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')})`;
                }
                
                // [무결성 강화] 행운 마일리지 자동 추첨 실행
                setTimeout(() => { window.checkAndDrawLuckMileage(); }, 3000);

                // [무결성 강화] 접속 기록 (즉시 기록)
                const sid = sessionStorage.getItem('sonamu_user_id');
                setTimeout(() => {
                    if(sid && sid !== 'master') window.recordMemberAccess(sid);
                }, 300);

                // [테마 영속화] 저장된 테마 불러오기 및 아이콘 동기화
                if (typeof window.syncTheme === 'function') window.syncTheme();

                if (sessionStorage.getItem('sonamu_user_role')) {
                    document.documentElement.classList.add('app-loaded');
                    window.checkAndRouteFromUrl();
                } else if (
                    localStorage.getItem('sonamu_google_auto_login') !== '0' &&
                    localStorage.getItem('sonamu_google_auto_login') !== 'paused' &&
                    (localStorage.getItem('sonamu_last_google_uid') || (typeof auth !== 'undefined' && auth.currentUser && !auth.currentUser.isAnonymous))
                ) {
                    // [신뢰 기기 자동 로그인] 최초 1회 구글 인증된 기기면 회원 명부의 googleUid 연동 검증 후 자동 진입
                    const savedGoogleUid = localStorage.getItem('sonamu_last_google_uid') || (auth.currentUser ? auth.currentUser.uid : '');
                    const verifiedMember = (members || []).find(m => m && m.googleUid && m.googleUid === savedGoogleUid);
                    if (verifiedMember) {
                        window.finalizeMemberLogin(verifiedMember, true);
                    } else {
                        try { localStorage.removeItem('sonamu_google_auto_login'); } catch(e) {}
                    }
                } else if (localStorage.getItem('sonamu_rem') === '1') {
                    // [자동 복원 지원] localStorage에 세션 정보가 있으면 안전하게 세션 복원 후 라우팅
                    const cachedUid = localStorage.getItem('sonamu_user_id');
                    const cachedRole = localStorage.getItem('sonamu_user_role');
                    const cachedName = localStorage.getItem('sonamu_user_name');
                    if (cachedUid && cachedRole) {
                        try {
                            sessionStorage.setItem('sonamu_user_id', cachedUid);
                            sessionStorage.setItem('sonamu_user_role', cachedRole);
                            sessionStorage.setItem('sonamu_user_name', cachedName || '');
                        } catch(e) {}
                        window._sRole = btoa(encodeURIComponent(cachedRole));
                        document.documentElement.classList.add('app-loaded');
                        window.updateUI();
                        window.checkAndRouteFromUrl();
                    }
                }

                // [관리자 전용] 데이터 구조 자동 최적화
                if (window.isNoticeAdmin()) {
                    setTimeout(() => {
                        db.runTransaction(async tx => {
                            const snapM = await tx.get(docMembers);
                            const snapF = await tx.get(docFinance);
                            const snapS = await tx.get(docSports);
                            
                            let dM = snapM.exists ? snapM.data() : {members:[]};
                            let dF = snapF.exists ? snapF.data() : {transactions:[], specialDues:[]};
                            let dS = snapS.exists ? snapS.data() : {teamEvents:[]};
                            
                            let modM = false, modF = false, modS = false;
                            const td = window.getTodayString();

                            // [마일리지 시스템 통합] 총 마일리지 체제 확립
                            if (dM.members?.length > 0) {
                                dM.members.forEach(m => {
                                    if (['임시', '가입대기', '가입대기자', '신입', '신입회원'].includes(m.role)) {
                                        m.role = '준회원';
                                        modM = true;
                                    }
                                    if (m.role === '파트너') return;
                                    if (m.scoreYear !== undefined) delete m.scoreYear;
                                    if (m.lastResetY !== undefined) delete m.lastResetY;
                                });
                                if (dM.lastResetYm !== undefined) delete dM.lastResetYm;
                                if (dM.lastResetY !== undefined) delete dM.lastResetY;
                                if (dM.mileageStartDate !== undefined) delete dM.mileageStartDate; 
                                modM = true;
                            }

                            (dF.specialDues||[]).forEach(sd=>{
                                if(!sd.date) { sd.date=td; modF=true; }
                                (sd.paids||[]).forEach(tn=>{
                                    const txId='tx_'+sd.id+'_'+tn;
                                    const existingTx = (dF.transactions||[]).find(t=>t.id===txId);
                                    if(!existingTx){
                                        if(!dF.transactions) dF.transactions = [];
                                        dF.transactions.push({id:txId,category:'income',name:tn,type:'[특별청구] '+sd.title,amount:parseInt(sd.amount)||0,date:sd.date||td,months:null});
                                        modF=true;
                                    } else if (existingTx.amount !== (parseInt(sd.amount)||0) || existingTx.type !== '[특별청구] ' + sd.title) {
                                        existingTx.amount = parseInt(sd.amount)||0;
                                        existingTx.type = '[특별청구] ' + sd.title;
                                        modF=true;
                                    }
                                });
                            });

                            const ts = new Date().toISOString();
                            if(modM) { dM.updatedAt = ts; tx.update(docMembers, { members: dM.members, updatedAt: ts }); }
                            if(modF) { dF.updatedAt = ts; tx.update(docFinance, { transactions: dF.transactions, specialDues: dF.specialDues, updatedAt: ts }); }
                            if(modS) { dS.updatedAt = ts; tx.update(docSports, { teamEvents: dS.teamEvents, luckyWinners: dS.luckyWinners, updatedAt: ts }); }
                        }).catch(e => console.warn("Background Sync TX failed"));
                    }, 4000);
                }
            }
        };

        // [초고속 체감 보장] 네트워크 지연 시에도 캐시가 있으면 1.8초 내에 '서버 연결됨'으로 전환
        setTimeout(() => {
            if (!isAppReady) {
                try {
                    const cachedM = localStorage.getItem('sonamu_cached_members');
                    if (cachedM && (!members || members.length === 0)) {
                        members = JSON.parse(cachedM);
                        window.members = members;
                    }
                    if (members && members.length > 0) {
                        sUI('success');
                    }
                } catch(e) {}
            }
        }, 1800);

        // [연결 판정 보강] 서버에 닿지 못해 캐시에서 온 '빈 문서' 스냅샷은 연결 성공/회원 초기화로 처리하지 않음
        // (오프라인에서 members=[] 로 덮어쓰이거나 '서버 연결됨'이 잘못 표시되던 문제 방지)
        const isOfflineEmpty = (s) => !!(s && s.metadata && s.metadata.fromCache && !s.exists);

        window._cloudUnsubs.push(docMembers.onSnapshot(snap => { 
            if (isOfflineEmpty(snap)) return;
            if(snap.exists) { 
                const d=snap.data(); 
                members=d.members||[]; 
                deletedMembers=d.deletedMembers||[]; 
                mileageStartDate = d.mileageStartDate || "2024-01-01";
                luckMileageAmount = typeof d.luckMileageAmount === 'number' ? d.luckMileageAmount : 10;
                luckMileageCount = typeof d.luckMileageCount === 'number' ? d.luckMileageCount : 2;
                accessLog = d.accessLog || {};
                
                // Ensure all members have up-to-date scores using the integrated engine
                let needsScoreSync = false;
                members.forEach(m => {
                    if (m.role === '파트너') return;
                    const freshScore = window.calculateMemberPoints(m);
                    if (Math.abs((m.score || 0) - freshScore) > 0.1) {
                        m.score = freshScore;
                        needsScoreSync = true;
                    }
                });
                
                if (needsScoreSync && window.isNoticeAdmin() && !window._isSyncingInit) {
                    window._isSyncingInit = true;
                    window.saveData('members', false);
                }

                window.updateDashboardMileageInfo();
                // 로컬 스토리지 캐시 백업 및 용량 계산을 유휴 시간으로 지연
                window._syncPostProcess('members', d, 'sonamu_cached_members', members);
            } else { 
                members=[]; deletedMembers=[]; dbSizes.members=0;
            } 
            const sid=sessionStorage.getItem('sonamu_user_id'), sr=sessionStorage.getItem('sonamu_user_role'); 
            if(sid && sid!=='master') { 
                const fm=members.find(x=>x.id===sid); 
                if(!fm) return window.logout(); 
                if(fm.role!==sr) { sessionStorage.setItem('sonamu_user_role', fm.role); return window.location.reload(); } 
            } 
            checkInitComplete('members'); 
            if(document.documentElement.classList.contains('app-loaded')) {
                window.scheduleUpdateUI();
            }
        }, err => handleSyncError("docMembers", err, () => sUI('offline'))));
        window._cloudUnsubs.push(docFinance.onSnapshot(snap => { 
            if (isOfflineEmpty(snap)) return;
            if(snap.exists) { 
                const d=snap.data(); 
                transactions=d.transactions||[]; 
                deletedTransactions=d.deletedTransactions||[]; 
                specialDues=d.specialDues||[]; 
                reportNotes=d.reportNotes||{}; 
                reportAgendas=d.reportAgendas||{}; 
                reportExcludedUnpaid=d.reportExcludedUnpaid||{};
                reportCategoryFees=d.reportCategoryFees||{};
                unpaidNotices=d.unpaidNotices||{};
                window._syncPostProcess('finance', d, 'sonamu_cached_finance', transactions);
            } else { 
                transactions=[]; deletedTransactions=[]; specialDues=[]; reportNotes={}; reportAgendas={}; reportExcludedUnpaid={}; reportCategoryFees={}; unpaidNotices={}; dbSizes.finance=0; 
            } 
            checkInitComplete('finance'); 
            if(document.documentElement.classList.contains('app-loaded')) {
                window.scheduleUpdateUI();
                if (typeof window.checkUnpaidNoticePopup === 'function') window.checkUnpaidNoticePopup();
            } 
        }, err => handleSyncError("docFinance", err)));
        window._cloudUnsubs.push(docSports.onSnapshot(async snap => {
            if (isOfflineEmpty(snap)) return;
            if(snap.exists) {
                const d = snap.data();
                let evts = d.teamEvents || [];
                matchHistory = d.matchHistory || [];
                luckyWinners = d.luckyWinners || {};
                calendarEvents = d.calendarEvents || [];
                window.calendarEvents = calendarEvents;

                const td = window.getTodayString();
                const purgeDate = new Date(); 
                purgeDate.setDate(purgeDate.getDate() - 7);
                const purgeDateStr = new Date(purgeDate.getTime() - purgeDate.getTimezoneOffset()*60000).toISOString().substring(0,10);

                let needsRollover = false;
                let needsPurgeSettlement = false;
                let updatedMembers = [...(members || [])];

                // 1. [자동 롤오버 & 투표 복구] 날짜가 지난 반복 일정 처리 및 유실 투표 자동 복원
                evts.forEach(e => {
                    if (e.repeatMode && e.repeatMode !== 'none' && e.date && e.date < td) {
                        const nxt = window.getNextRecurringDate(e);
                        if (nxt && nxt >= td && e.date !== nxt) {
                            const pastVotes = {};
                            const pastVDates = {};
                            const upcomingVotes = {};
                            const upcomingVDates = {};
                            const upcomingProxy = {};

                            if (e.votes) {
                                Object.keys(e.votes).forEach(uid => {
                                    const vDate = (e.vDate && e.vDate[uid]) ? e.vDate[uid] : e.date;
                                    if (vDate === nxt) {
                                        // 이번 회차(새 일정 nxt)에 미리 투표한 내역은 보존!
                                        upcomingVotes[uid] = e.votes[uid];
                                        upcomingVDates[uid] = nxt;
                                        if (e.proxyVotes && e.proxyVotes[uid]) upcomingProxy[uid] = e.proxyVotes[uid];
                                    } else {
                                        // 이전 회차(지나간 날짜 e.date)에 투표된 내역은 과거 기록으로 분류!
                                        pastVotes[uid] = e.votes[uid];
                                        pastVDates[uid] = vDate;
                                    }
                                });
                            }

                            if (!e.pastVotes) e.pastVotes = {};
                            if (!e.pastVDates) e.pastVDates = {};
                            if (Object.keys(pastVotes).length > 0) {
                                e.pastVotes[e.date] = { ...(e.pastVotes[e.date] || {}), ...pastVotes };
                                e.pastVDates[e.date] = { ...(e.pastVDates[e.date] || {}), ...pastVDates };
                            }

                            // 만약 이미 pastVotes[nxt]에 이번 회차 투표가 보관되어 있었다면 upcomingVotes로 복원
                            if (e.pastVotes[nxt]) {
                                Object.assign(upcomingVotes, e.pastVotes[nxt]);
                                if (e.pastVDates && e.pastVDates[nxt]) Object.assign(upcomingVDates, e.pastVDates[nxt]);
                                delete e.pastVotes[nxt];
                                if (e.pastVDates) delete e.pastVDates[nxt];
                            }

                            // 기존 회차를 'isFinished' 스냅샷으로 복제하여 보관
                            if (Object.keys(pastVotes).length > 0) {
                                const finishedSnapshot = {
                                    ...JSON.parse(JSON.stringify(e)),
                                    id: e.id + '_' + e.date,
                                    originalId: e.id,
                                    date: e.date,
                                    isFinished: true,
                                    repeatMode: 'none', // 스냅샷은 반복 안 함
                                    votes: pastVotes,
                                    vDate: pastVDates,
                                    pastVotes: null, 
                                    pastVDates: null
                                };
                                evts.push(finishedSnapshot);
                            }

                            // 원본 일정은 다음 날짜(nxt)로 갱신하고, 미리 투표된 내역(upcomingVotes)을 온전히 유지!
                            e.date = nxt;
                            e.votes = upcomingVotes;
                            e.vDate = upcomingVDates;
                            e.proxyVotes = upcomingProxy;
                            e.bracketMatches = [];
                            if (e.teams) e.teams.forEach(t => { ['spiker','setter','leftDef','rightDef','sub1','sub2'].forEach(p => t[p] = ''); });
                            needsRollover = true;
                        }
                    } else if (!e.isFinished && (e.date >= td || e.date === td)) {
                        // [자동 복원] 오늘자 또는 활성 일정의 투표가 pastVotes에 묶여있다면 즉시 복원
                        if (e.pastVotes && e.pastVotes[e.date]) {
                            if (!e.votes) e.votes = {};
                            if (!e.vDate) e.vDate = {};
                            Object.assign(e.votes, e.pastVotes[e.date]);
                            if (e.pastVDates && e.pastVDates[e.date]) Object.assign(e.vDate, e.pastVDates[e.date]);
                        }
                        if (e.pastVotes && e.pastVotes[td] && e.date === td) {
                            if (!e.votes) e.votes = {};
                            if (!e.vDate) e.vDate = {};
                            Object.assign(e.votes, e.pastVotes[td]);
                            if (e.pastVDates && e.pastVDates[td]) Object.assign(e.vDate, e.pastVDates[td]);
                        }

                        // [과거 투표 정리] 활성 일정의 e.votes에 다른 날짜(과거 날짜)의 투표가 남아있다면 pastVotes로 격리
                        if (e.votes && Object.keys(e.votes).length > 0) {
                            let prunedAny = false;
                            Object.keys(e.votes).forEach(uid => {
                                const vd = (e.vDate && e.vDate[uid]) ? e.vDate[uid] : null;
                                if (vd && vd !== e.date) {
                                    if (!e.pastVotes) e.pastVotes = {};
                                    if (!e.pastVDates) e.pastVDates = {};
                                    if (!e.pastVotes[vd]) e.pastVotes[vd] = {};
                                    if (!e.pastVDates[vd]) e.pastVDates[vd] = {};
                                    e.pastVotes[vd][uid] = e.votes[uid];
                                    e.pastVDates[vd][uid] = vd;
                                    delete e.votes[uid];
                                    if (e.vDate) delete e.vDate[uid];
                                    if (e.proxyVotes) delete e.proxyVotes[uid];
                                    prunedAny = true;
                                }
                            });
                            if (prunedAny) needsRollover = true;
                        }
                    }
                });

                teamEvents = evts;
                window._syncPostProcess('sports', d, 'sonamu_cached_sports', teamEvents);

                // DB 업데이트 (관리자 권한 시에만 조용히 처리하여 일반 유저 접속 시 동시 쓰기 경합 방지)
                const curAuthUser = auth.currentUser || user;
                if ((needsRollover || needsPurgeSettlement) && curAuthUser && window.isNoticeAdmin()) {
                    if (needsPurgeSettlement) {
                        members = updatedMembers;
                        await window.saveData('members', false); // No prompt
                    }
                    await window.saveData('sports', false); // No prompt
                }
            } else {
                teamEvents = []; matchHistory = []; calendarEvents = []; window.calendarEvents = calendarEvents; dbSizes.sports = 0;
            }
            checkInitComplete('sports');
            if(document.documentElement.classList.contains('app-loaded')) window.scheduleUpdateUI();
        }, err => handleSyncError("docSports", err, () => {
            if (initDocs.has('members')) sUI('success'); else sUI('offline');
        })));
        window._cloudUnsubs.push(docBoard.onSnapshot(async snap => {
            if (isOfflineEmpty(snap)) return;
            if(snap.exists) {
                const d = snap.data();
                let ptsArray = d.posts || [];
                posts = ptsArray;
                window._syncPostProcess('board', d, 'sonamu_cached_board', posts);
            } else {
                posts = []; dbSizes.board = 0;
            }
            checkInitComplete('board');
            if(document.documentElement.classList.contains('app-loaded')) window.scheduleUpdateUI();
        }, err => handleSyncError("docBoard", err)));
        window._cloudUnsubs.push(docGallery.onSnapshot(snap => { 
            if (isOfflineEmpty(snap)) return;
            if(snap.exists) { 
                const d=snap.data(); 
                // [강화] 필드명 혼용 방지 (레거시/백업 필드명 포괄 대응)
                let rawPhotos = d.photos || d.galleryPhotos || d.gallery || d.images || d.items || [];
                if (!Array.isArray(rawPhotos)) rawPhotos = Object.values(rawPhotos || {});
                galleryPhotos = rawPhotos;
                window.galleryPhotos = galleryPhotos;
                window._syncPostProcess('gallery', d);
                
                // [중요] 최신 사진 수신 시 페이지 범위 검증 및 리셋
                const isMobile = window.innerWidth <= 768;
                const maxItems = isMobile ? 20 : 40;
                const totalPages = Math.ceil(galleryPhotos.length / maxItems) || 1;
                if(currentGalleryPage > totalPages) currentGalleryPage = 1;

                if(document.documentElement.classList.contains('app-loaded')) {
                    window.renderGallery();
                    if(window.updateDashboard) window.updateDashboard();
                }
            } else { 
                galleryPhotos=[]; 
                window.galleryPhotos = galleryPhotos;
                dbSizes.gallery=0; 
            } 
            checkInitComplete('gallery'); 
        }, err => handleSyncError("docGallery", err)));

    } catch(e) { sUI('error'); window._isCloudSyncStarted = false; setTimeout(window.startCloudSync, 5000); }
};

window.cleanupOldData = () => {
    if (sessionStorage.getItem('sonamu_user_id') !== 'master' && sessionStorage.getItem('sonamu_user_role') !== '프로그램 관리자') return window.showAlert("마스터/프로그램 관리자 권한이 필요합니다.");
    const yr=new Date().getFullYear()-3, cut=`${yr}-12-31`;
    window.showConfirm(`${yr}년 이전 데이터 정리?`, async ()=>{
        const ot=[], kt=[]; let oi=0, oe=0;
        (transactions||[]).forEach(t=>{ if((t.date||'')<=cut) ot.push(t); else kt.push(t); });
        ot.forEach(t=>{ 
            if(t.category==='income') oi+=Number(t.amount)||0; 
            else if(t.category==='expense') oe+=Number(t.amount)||0; 
        });
        if(oi>0) kt.push({ id:'tx_old_in_'+Date.now(), category:'income', name:'시스템', type:'이월금액', amount:oi, date:cut, note:'과거 압축' });
        if(oe>0) kt.push({ id:'tx_old_ex_'+Date.now(), category:'expense', name:'시스템', type:'식대', amount:oe, date:cut, note:'과거 압축' });
        let oldEvts = (teamEvents||[]).filter(e => (window.getNextRecurringDate(e)||e.date) <= cut);
        let oldPosts = (posts||[]).filter(p => (p.date||'') <= cut);

        (members || []).forEach(m => {
            if (m.role === '파트너') return;
            let carryoverPoints = 0;
            // 1. Team Events Points Calculation
            oldEvts.forEach(e => {
                const v = e.votes?.[m.id];
                if (v) {
                    const baseV = String(v).replace('_p', '');
                    if (baseV !== '미정' && baseV !== 'pending') carryoverPoints += 2;
                    if (baseV === '참석' || baseV === 'attend' || baseV === 'late' || baseV === '늦참') carryoverPoints += 3;
                }
                if (e.pastVotes) {
                    Object.values(e.pastVotes).forEach(pvMap => {
                        const pv = pvMap[m.id];
                        if (pv) {
                            const baseV = String(pv).replace('_p', '');
                            if (baseV !== '미정' && baseV !== 'pending') carryoverPoints += 2;
                            if (baseV === '참석' || baseV === 'attend' || baseV === 'late' || baseV === '늦참') carryoverPoints += 3;
                        }
                    });
                }
            });
            // 2. Posts Points Calculation
            oldPosts.forEach(p => {
                if (p.isEvent || p.isAnon) {
                    const v = p.votes?.[m.id];
                    if (v) {
                        const vArray = Array.isArray(v) ? v : [v];
                        const baseVArray = vArray.map(val => String(val).replace('_p', ''));
                        if (baseVArray.length > 0 && !baseVArray.includes('미정')) carryoverPoints += 2;
                    }
                }
            });

            if (carryoverPoints > 0) {
                if (!m.bonuses) m.bonuses = [];
                m.bonuses.push({
                    id: 'cleanup_mileage_' + yr + '_' + Date.now() + '_' + m.id,
                    amount: carryoverPoints,
                    note: `[시스템] ${yr}년 이전 활동 마일리지 소급 정산 (데이터 정리)`,
                    timestamp: Date.now()
                });
                // score는 getMemberCalculatedScore로 다시 집계되므로 별도 합산 불필요하지만 무결성을 위해 갱신
            }
        });

        transactions = kt; 
        matchHistory = (matchHistory||[]).filter(m => (m.date||'') > cut); 
        posts = (posts||[]).filter(p => (p.date||'') > cut); 
        specialDues = (specialDues||[]).filter(s => (s.date||'') > cut);
        teamEvents = (teamEvents||[]).filter(e => (window.getNextRecurringDate(e)||e.date) > cut);

        // 3. 사진 메타데이터 정리 (3년 이상)
        galleryPhotos = (galleryPhotos||[]).filter(p => {
             const ts = p.timestamp || 0;
             if(ts === 0) return true;
             return new Date(ts).toISOString().substring(0,10) > cut;
        });

        // 4. 휴지통 데이터(Recycle Bin) 완전 삭제 (3년 이상)
        deletedTransactions = (deletedTransactions||[]).filter(t => (t.deletedAt || t.date || "") > cut);
        deletedMembers = (deletedMembers||[]).filter(m => !m.deletedAt || m.deletedAt > cut);

        // 5. 접속 로그(Access Logs) 기한 경과분 삭제 (2년 보존)
        const logCut = (new Date().getFullYear()-2) + "-12-31";
        const newAccessLog = {};
        Object.keys(accessLog||{}).forEach(mid => {
             const hist = accessLog[mid] || [];
             const filtered = Array.isArray(hist) ? hist.filter(d => d > logCut) : (hist > logCut ? [hist] : []);
             if(filtered.length > 0) newAccessLog[mid] = filtered;
        });
        accessLog = newAccessLog;

        // 6. 회계 결산 메모 정리 (3년 이상)
        for(let key in reportNotes) { if(key.substring(0,4) < yr) delete reportNotes[key]; }
        for(let key in reportAgendas) { if(key.substring(0,4) < yr) delete reportAgendas[key]; }

        // 업데이트된 멤버별 score 재계산 (데이터가 사라진 후의 총점 유지 확인)
        (members || []).forEach(m => {
            m.score = window.getMemberCalculatedScore(m, teamEvents, posts);
        });

        window.updateUI(); 
        await window.saveData('all', true); 
        window.showAlert("데이터베이스 최적화가 완료되었습니다.\n휴지통, 접속로그, 과거 메모 등을 모두 정리하여 안정성을 확보했습니다.");
    });
};

window.updateDashboardMileageInfo = () => {
    const el = window.$('dashboard-mileage-start-date');
    if(!el) return;
    const startD = mileageStartDate || '2024-01-01';
    let text = `${startD} 시행일 이후 마일리지 집계`;
    el.innerText = text;
    el.classList.remove('hidden');
};

window.updateMileageStartDate = (v) => {
    if(!v) return;
    window.showConfirm(`${v} 이후 데이터만 마일리지에 반영하도록 설정을 변경하시겠습니까?\n(모든 회원의 점수가 즉시 재계산됩니다)`, async () => {
        mileageStartDate = v;
        // 모든 멤버 점수 즉시 동기화
        members.forEach(m => {
            if(m.role !== '파트너') m.score = window.calculateMemberPoints(m);
        });
        await window.saveData('members', true);
        window.updateUI();
    });
};

// --- [초기화 실행부] ---
// Firebase 인증 상태 관찰 및 초기 데이터 동기화
auth.onAuthStateChanged(authUser => {
    console.log("[Auth] State changed:", authUser ? "Authenticated" : "Not Authenticated");
    if (authUser) {
        user = authUser;
        window.startCloudSync();
        // 세션 정보가 있을 경우 UI 즉시 전환 시도
        if (sessionStorage.getItem('sonamu_user_id')) {
            document.documentElement.classList.add('app-loaded');
            window.scheduleUpdateUI();
        } else if (
            !authUser.isAnonymous &&
            localStorage.getItem('sonamu_google_auto_login') !== '0' &&
            localStorage.getItem('sonamu_google_auto_login') !== 'paused'
        ) {
            // [재실행 자동 로그인] 앱 재실행으로 sessionStorage가 비었더라도 구글 인증 세션이 살아있으면 즉시 자동 로그인
            let mList = (typeof members !== 'undefined' && members && members.length > 0) ? members : [];
            if (mList.length === 0) {
                try {
                    const cachedM = localStorage.getItem('sonamu_cached_members');
                    if (cachedM) mList = JSON.parse(cachedM);
                } catch(e) {}
            }
            const verifiedMember = mList.find(m => m && m.googleUid === authUser.uid);
            if (verifiedMember && typeof window.finalizeMemberLogin === 'function') {
                window.finalizeMemberLogin(verifiedMember, true);
            }
        }
    } else {
        // 비인증 상태여도 즉시 클라우드 동기화 시작 (백그라운드 익명 로그인 병행)
        window.startCloudSync();
        window.ensureAnonymousAuth().catch(() => {
            if (window.sUI) window.sUI('offline');
        });
    }
});

// 페이지 로드 및 비상 탈출 로직
document.addEventListener('DOMContentLoaded', () => {
    console.log("[Init] DOMContentLoaded");
    if (window.setLoginFormEnabled) window.setLoginFormEnabled(true);

    // [즉시 자동 로그인] 서버 응답 대기 없이 캐시된 신뢰 기기 정보로 재실행 즉시 진입
    try {
        if (!sessionStorage.getItem('sonamu_user_id') && localStorage.getItem('sonamu_google_auto_login') === '1') {
            const savedUid = localStorage.getItem('sonamu_last_google_uid');
            const cachedM = localStorage.getItem('sonamu_cached_members');
            const mList = cachedM ? JSON.parse(cachedM) : ((typeof members !== 'undefined' && members) ? members : []);
            const verifiedMember = savedUid ? mList.find(m => m && m.googleUid === savedUid) : null;
            if (verifiedMember && typeof window.finalizeMemberLogin === 'function') {
                window.finalizeMemberLogin(verifiedMember, true);
            }
        }
    } catch (e) {}

    window.startCloudSync();
    
    // [비상 탈출] 인증 성공 후 5초가 지났는데도 오버레이가 안 사라지면 강제 제거
    setTimeout(() => {
        if (sessionStorage.getItem('sonamu_user_id')) {
            console.warn("[Init] Emergency overlay removal triggered");
            document.documentElement.classList.add('app-loaded');
            window.updateUI();
        }
    }, 5000);
});
