
window.copyClubAccount = () => {
    if (window.copyToClipboard) {
        window.copyToClipboard('3333382146941');
    }
    if (window.showToast) {
        window.showToast('카카오뱅크 3333-38-2146941 (박인규) 계좌가 복사되었습니다!');
    }
};

window.scrollToNextWorkout = () => {
    const pendingEl = window.$('pending-vote-task-container');
    if (pendingEl && !pendingEl.classList.contains('hidden')) {
        pendingEl.scrollIntoView({ behavior: 'smooth' });
        return;
    }
    const el = window.$('workout-highlight-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
};

window.goToTeamVoteTab = () => {
    window.showTab('vote');
    if (window.switchVoteTab) window.switchVoteTab('team');
};

window.toggleDashboardUnvotedDrawer = () => {
    const el = window.$('dashboard-unvoted-drawer');
    if (el) el.classList.toggle('hidden');
};

// --- [5. 탭: 대시보드] ---
window.updateDashboardBirthdays = () => {
    const el = window.$('dashboard-birthdays');
    const list = window.$('birthday-list');
    if(!el || !list) return;
    
    const today = new Date();
    const cy = today.getFullYear();
    const cm = today.getMonth() + 1; // 1-12
    const cd = today.getDate();
    
    // 생일자 추출
    const excludeRoles = ['준회원', '파트너', '비회원', '게스트', '신입', '신입회원', '휴면', '초청선수', '용병'];
    let bdays = (members || []).filter(m => m.birth && !excludeRoles.includes(m.role)).map(m => {
        const parts = m.birth.split('-');
        const bMonth = parseInt(parts[1]);
        const bDay = parseInt(parts[2]);
        
        let targetSolarMonth, targetSolarDay;
        
        if (m.birthType === 'lunar' && typeof KoreanLunarCalendar !== 'undefined') {
            try {
                const calendar = new KoreanLunarCalendar();
                // 올해 연도 기준으로 음력 생일이 양력 며칠인지 계산
                calendar.setLunarDate(cy, bMonth, bDay, false);
                const sol = calendar.getSolarCalendar();
                targetSolarMonth = sol.month;
                targetSolarDay = sol.day;
            } catch (e) {
                console.warn("Lunar Calc Error for:", m.name, e);
                targetSolarMonth = bMonth; targetSolarDay = bDay;
            }
        } else {
            if (m.birthType === 'lunar') console.warn("KoreanLunarCalendar library missing for lunar birth:", m.name);
            targetSolarMonth = bMonth;
            targetSolarDay = bDay;
        }
        
        return { ...m, sMonth: targetSolarMonth, sDay: targetSolarDay };
    }).filter(m => m.sMonth === cm).sort((a,b) => a.sDay - b.sDay);

    if (bdays.length === 0) {
        el.classList.add('hidden');
        return;
    }

    el.classList.remove('hidden');
    list.innerHTML = bdays.map(m => {
        const isToday = m.sDay === cd;
        const typeLabel = m.birthType === 'lunar' ? '<span class="text-[8px] bg-amber-100/50 text-amber-700 px-1 rounded-sm border border-amber-200">음</span>' : '';
        const dateStr = `${m.sMonth}.${m.sDay}`;
        
        const cardClass = isToday 
            ? 'bg-gradient-to-br from-rose-50 to-white border-rose-300 ring-2 ring-rose-100 shadow-rose-100' 
            : 'bg-white border-slate-100 hover:border-rose-200 transition-all shadow-sm';
            
        return `
            <div class="flex items-center gap-3 px-4 py-3 rounded-[1.25rem] border ${cardClass}">
                <div class="flex flex-col">
                    <div class="flex items-center gap-1.5">
                        <span class="text-sm font-black ${isToday ? 'text-rose-700' : 'text-slate-800'}">${window.escapeHtml(m.name)}</span>
                        ${typeLabel}
                    </div>
                    <span class="text-[10px] font-black ${isToday ? 'text-rose-400' : 'text-slate-400'} uppercase tracking-tight">${dateStr} BIRTHDAY</span>
                </div>
                ${isToday ? `
                    <div class="relative flex items-center justify-center">
                        <div class="absolute w-8 h-8 bg-rose-200 rounded-full animate-ping opacity-20"></div>
                        <i data-lucide="cake" class="w-5 h-5 text-rose-500 relative z-10"></i>
                    </div>
                ` : '<i data-lucide="party-popper" class="w-4 h-4 text-slate-200 transition-colors group-hover:text-rose-300"></i>'}
            </div>`;
    }).join('');
    if(window.lucide) window.lucide.createIcons();
};

window.updateDashboardNotices = () => {
    const list = window.$('dashboard-notices');
    if(!list) return;

    // 공지사항(isEvent, isAnon 아님) 중 최신 3개만 필터링
    const notices = (posts || [])
        .filter(p => !p.isEvent && !p.isAnon)
        .sort((a,b) => String(b.date).localeCompare(String(a.date)))
        .slice(0, 3);

    if (notices.length === 0) {
        list.innerHTML = '<div class="text-slate-400 text-xs font-bold py-10 text-center bg-slate-50/50 rounded-[1.5rem] border-2 border-dashed border-slate-100 italic">현재 등록된 공지사항이 없습니다.</div>';
        return;
    }

    list.innerHTML = notices.map(p => {
        return `
            <div class="p-5 bg-white rounded-[1.5rem] border border-slate-100 shadow-sm hover:shadow-md hover:border-indigo-100 transition-all cursor-pointer group news-fade-in" onclick="window.showTab('board');">
                <div class="flex justify-between items-start mb-3">
                    <div class="flex items-center gap-2">
                        <span class="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse shadow-sm shadow-indigo-500/50"></span>
                        <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest">${p.date}</span>
                    </div>
                    <div class="bg-slate-50 p-1.5 rounded-xl group-hover:bg-indigo-50 transition-colors shadow-inner">
                        <i data-lucide="arrow-right" class="w-3.5 h-3.5 text-slate-300 group-hover:text-indigo-500 transition-colors"></i>
                    </div>
                </div>
                <div class="text-base font-black text-slate-800 leading-snug mb-1.5 group-hover:text-indigo-600 transition-colors">${window.escapeHtml(p.title)}</div>
                <div class="text-[11px] text-slate-400 font-bold line-clamp-1 leading-relaxed opacity-80">${window.escapeHtml(p.content || '').substring(0, 60)}</div>
            </div>`;
    }).join('');
    if(window.lucide) window.lucide.createIcons();
};

window.updateDashboardUpcomingEvents = () => {
    const list = window.$('dashboard-upcoming-events');
    if(!list) return;

    const td = window.getTodayString();
    let events = [];

    // 1. 일반 운동/일정 (teamEvents)
    (teamEvents || []).forEach(e => {
        const nextDate = window.getNextRecurringDate(e);
        if (nextDate && nextDate >= td) {
            events.push({
                type: 'workout',
                date: nextDate,
                title: e.title,
                location: e.location || '소나무 운동장',
                time: e.time,
                id: e.id,
                raw: e
            });
        }
    });

    // 2. 특별 행사/투표 (posts with isEvent)
    (posts || []).forEach(p => {
        if (p.isEvent) {
            const eDate = (p.eventDate || p.date || "").substring(0, 10);
            if (eDate >= td) {
                events.push({
                    type: 'event',
                    date: eDate,
                    title: p.title,
                    location: p.eventLocation || '공지사항 참조',
                    id: p.id,
                    raw: p
                });
            }
        }
    });

    // 중복 제거 및 날짜순 정렬
    const uniqueEvents = [];
    const seen = new Set();
    events.sort((a,b) => a.date.localeCompare(b.date)).forEach(e => {
        const key = e.date + e.title;
        if (!seen.has(key)) {
            uniqueEvents.push(e);
            seen.add(key);
        }
    });

    const displayEvents = uniqueEvents.slice(0, 3);

    if (displayEvents.length === 0) {
        list.innerHTML = '<div class="text-slate-400 text-xs font-bold py-10 text-center bg-slate-50/50 rounded-xl border border-dashed border-slate-100 uppercase tracking-tighter italic">예정된 일정이 없습니다.</div>';
        return;
    }

    list.innerHTML = displayEvents.map(e => {
        const isToday = e.date === td;
        const typeBadge = e.type === 'workout' 
            ? '<span class="text-[9px] font-black bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full border border-blue-100">정기운동</span>'
            : '<span class="text-[9px] font-black bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full border border-emerald-100">회원투표/행사</span>';
            
        return `
            <div class="flex items-center gap-4 p-4 bg-white rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-all group news-fade-in cursor-pointer" onclick="window.showTab('${e.type === 'workout' ? 'vote' : 'board'}');">
                <div class="flex flex-col items-center justify-center min-w-[50px] py-1 bg-slate-50 rounded-lg border border-slate-100 group-hover:bg-slate-900 group-hover:border-slate-800 transition-colors">
                    <span class="text-[9px] font-black ${isToday ? 'text-rose-500' : 'text-slate-400'} group-hover:text-slate-400 uppercase">${e.date.split('-')[1]}월</span>
                    <span class="text-xl font-black ${isToday ? 'text-rose-600' : 'text-slate-800'} group-hover:text-white">${e.date.split('-')[2]}</span>
                </div>
                <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-2 mb-1">
                        ${typeBadge}
                        ${isToday ? '<span class="text-[9px] font-black bg-rose-600 text-white px-2 py-0.5 rounded-full animate-pulse shadow-sm shadow-rose-500/50">D-Day</span>' : ''}
                    </div>
                    <div class="text-sm font-black text-slate-800 truncate group-hover:text-blue-600 transition-colors">${window.escapeHtml(e.title)}</div>
                    <div class="text-[10px] text-slate-400 font-bold flex items-center gap-1.5 mt-0.5">
                        <i data-lucide="map-pin" class="w-3 h-3"></i>
                        <span class="truncate">${window.escapeHtml(e.location)}${e.time ? ' @'+window.escapeHtml(e.time) : ''}</span>
                    </div>
                </div>
                <div class="bg-slate-50 p-2 rounded-lg text-slate-300 group-hover:bg-blue-50 group-hover:text-blue-500 transition-all border border-transparent group-hover:border-blue-100">
                    <i data-lucide="chevron-right" class="w-4 h-4"></i>
                </div>
            </div>`;
    }).join('');
    if(window.lucide) window.lucide.createIcons();
};

window.renderDashboardMyFeeStatus = (curUser, curUid, td) => {
    const wrap = window.$('dashboard-my-fee-wrap');
    const badge = window.$('dashboard-my-fee-badge');
    const detail = window.$('dashboard-my-fee-detail');
    if (!wrap || !badge || !detail) return;

    const mRole = curUser?.role || '';
    if (!curUid || curUid === 'master' || ['파트너', '준회원', '초청선수'].includes(mRole)) {
        wrap.classList.add('hidden');
        if (typeof window.renderDashboardMyUnpaidBanner === 'function') window.renderDashboardMyUnpaidBanner(curUser, curUid, td);
        return;
    }

    wrap.classList.remove('hidden');
    if (typeof window.renderDashboardMyUnpaidBanner === 'function') window.renderDashboardMyUnpaidBanner(curUser, curUid, td);
    const setBadge = (text, tone, desc) => {
        const tones = {
            emerald: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30',
            rose: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30',
            amber: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30',
            zinc: 'bg-slate-200 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 border border-slate-300/60 dark:border-white/10'
        };
        badge.className = `px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${tones[tone] || tones.zinc}`;
        badge.innerText = text;
        detail.innerText = desc;
    };

    if (mRole === '총무') {
        setBadge('면제', 'zinc', '총무 회비 면제');
        return;
    }

    const curYear = parseInt(String(td).slice(0, 4), 10);
    const curMonth = parseInt(String(td).slice(5, 7), 10);
    const mName = curUser?.name || '';
    const joinDate = curUser?.joinDate || '';
    const joinYear = joinDate ? parseInt(joinDate.slice(0, 4), 10) : 0;
    const joinMonth = joinDate ? parseInt(joinDate.slice(5, 7), 10) : 1;

    let annualFlag = null;
    const monthStatus = {};

    (transactions || []).forEach(f => {
        const txMember = String(f.name || f.member || '').trim();
        if (f.category !== 'income' || txMember !== mName) return;
        const tYear = f.targetYear ? parseInt(f.targetYear, 10) : (f.date ? parseInt(String(f.date).slice(0, 4), 10) : 0);
        if (tYear !== curYear) return;

        const sub = String(f.type || f.subType || '');
        if (sub.includes('총무년회비면제') || sub.includes('년회비+면제')) {
            annualFlag = 'E';
            return;
        }
        if (sub.includes('년회비') && !sub.includes('송년회비')) {
            if (annualFlag !== 'E') annualFlag = 'A';
            return;
        }
        if (!sub.includes('월회비') && !sub.includes('면제')) return;

        const statusChar = sub.includes('면제') ? 'E' : 'P';
        let targetMonths = [];
        if (Array.isArray(f.months) && f.months.length > 0) {
            targetMonths = f.months.map(x => parseInt(x, 10)).filter(x => x >= 1 && x <= 12);
        } else if (f.month) {
            const pm = parseInt(f.month, 10);
            if (pm >= 1 && pm <= 12) targetMonths = [pm];
        } else if (f.note || f.description) {
            const matches = String(f.note || f.description).match(/(\d{1,2})월/g);
            if (matches) targetMonths = matches.map(s => parseInt(s, 10)).filter(x => x >= 1 && x <= 12);
        }
        if (targetMonths.length === 0 && f.date) {
            const dm = parseInt(String(f.date).slice(5, 7), 10);
            if (dm >= 1 && dm <= 12) targetMonths = [dm];
        }
        targetMonths.forEach(mm => {
            if (monthStatus[mm] !== 'E') monthStatus[mm] = statusChar;
        });
    });

    const pastUnpaid = (typeof window._calcPastUnpaid === 'function') ? window._calcPastUnpaid(mName, joinDate) : 0;

    if (annualFlag === 'E') {
        if (pastUnpaid > 0) setBadge('미납', 'amber', `올해 면제 · 전년 ${pastUnpaid.toLocaleString()}원`);
        else setBadge('면제', 'zinc', `${curYear}년 회비 면제`);
        return;
    }
    if (annualFlag === 'A') {
        if (pastUnpaid > 0) setBadge('전년 미납', 'amber', `년회비 완납 · 전년 ${pastUnpaid.toLocaleString()}원`);
        else setBadge('완납', 'emerald', `${curYear}년 년회비 완납`);
        return;
    }

    const unpaidMonths = [];
    for (let m = 1; m <= curMonth; m++) {
        if (joinYear > curYear || (joinYear === curYear && m < joinMonth)) continue;
        if (monthStatus[m] !== 'P' && monthStatus[m] !== 'E') unpaidMonths.push(m);
    }

    const curUnpaidAmt = unpaidMonths.length * 20000;
    const totalUnpaidAmt = curUnpaidAmt + pastUnpaid;

    if (unpaidMonths.length === 0 && pastUnpaid === 0) {
        setBadge('완납', 'emerald', `${curYear}년 ${curMonth}월까지 납부 완료`);
    } else if (unpaidMonths.length > 0 && pastUnpaid === 0) {
        const label = unpaidMonths.length <= 3 ? unpaidMonths.map(m => `${m}월`).join(', ') : `${unpaidMonths.length}개월`;
        setBadge('미납', 'rose', `${label} (${curUnpaidAmt.toLocaleString()}원)`);
    } else if (unpaidMonths.length === 0 && pastUnpaid > 0) {
        setBadge('전년 미납', 'amber', `${curMonth}월까지 완납 · 전년 ${pastUnpaid.toLocaleString()}원`);
    } else {
        setBadge('미납', 'rose', `${unpaidMonths.length}개월+전년 (${totalUnpaidAmt.toLocaleString()}원)`);
    }
};

window.switchDashboardNewsTab = (tab = 'notice') => {
    const panels = {
        notice: window.$('dash-news-panel-notice'),
        schedule: window.$('dash-news-panel-schedule'),
        gallery: window.$('dash-news-panel-gallery')
    };
    const btns = {
        notice: window.$('dash-news-btn-notice'),
        schedule: window.$('dash-news-btn-schedule'),
        gallery: window.$('dash-news-btn-gallery')
    };
    const moreBtn = window.$('dash-news-more-btn');
    const activeCls = 'px-3 py-1.5 rounded-lg text-xs font-black transition-all bg-neutral-900 text-white dark:bg-red-600 shadow-sm';
    const idleCls = 'px-3 py-1.5 rounded-lg text-xs font-black transition-all text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white';

    Object.keys(panels).forEach(k => {
        if (panels[k]) panels[k].classList.toggle('hidden', k !== tab);
        if (btns[k]) {
            const extra = k === 'gallery' ? 'partner-hidden ' : '';
            btns[k].className = extra + (k === tab ? activeCls : idleCls);
        }
    });
    if (moreBtn) {
        if (tab === 'schedule') {
            moreBtn.innerText = '일정 →';
            moreBtn.setAttribute('onclick', "window.showTab('teams')");
        } else if (tab === 'gallery') {
            moreBtn.innerText = '사진첩 →';
            moreBtn.setAttribute('onclick', "window.showTab('gallery')");
        } else {
            moreBtn.innerText = '전체 →';
            moreBtn.setAttribute('onclick', "window.showTab('board')");
        }
    }
};

window.updateDashboard = () => {
    window.updateDashboardCapacity();
    window.updateDashboardMileageInfo();
    window.updateDashboardBirthdays(); 
    window.updateDashboardNotices();
    window.updateDashboardUpcomingEvents();
    const today = new Date(), cy = today.getFullYear(), cm = today.getMonth() + 1, cd = today.getDate(), td = window.getTodayString();
    const dateOptions = { year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' };
    window.setText('news-current-date', today.toLocaleDateString('ko-KR', dateOptions));
    window.setText('main-app-version-news', APP_VERSION);
    const mainAppVer = window.$('main-app-version'); if(mainAppVer) mainAppVer.innerText = APP_VERSION;

    const role = sessionStorage.getItem('sonamu_user_role');
    const luckBtnContainer = window.$('admin-luck-setting-btn-container');
    if (luckBtnContainer) {
        if (['회장', '감독', '총무', '프로그램 관리자', 'master'].includes(role)) {
            luckBtnContainer.classList.remove('hidden');
            // 입력 필드 초기화 (모달용)
            window.setVal('input-luck-mileage', typeof luckMileageAmount === 'number' ? luckMileageAmount : 10);
            window.setVal('input-luck-count', typeof luckMileageCount === 'number' ? luckMileageCount : 2);
            window.setVal('input-mileage-start-date', mileageStartDate || "2024-01-01");
        } else luckBtnContainer.classList.add('hidden');
    }


    
    // [재정 지표 보안] 파트너 및 준회원은 회비 면제 대상자이므로 통장 잔액 및 수입/지출 지표 비공개 처리
    const isPartnerOrTemp = role === '파트너' || role === '준회원';
    if (!isPartnerOrTemp) {
        const excludeRoles = ['준회원', '파트너', '비회원', '게스트', '신입', '신입회원', '휴면', '초청선수', '용병'];
        window.setText('summary-members', (members||[]).filter(m=>!excludeRoles.includes(m.role)).length+'명');
        const curYM=td.substring(0,7), ct=(transactions||[]).filter(t=>t.date && String(t.date).startsWith(curYM));
        window.setText('summary-income', ct.filter(t=>t.category==='income').reduce((s,t)=>s+(Number(t.amount)||0),0).toLocaleString()+'원');
        window.setText('summary-expense', ct.filter(t=>t.category==='expense').reduce((s,t)=>s+(Number(t.amount)||0),0).toLocaleString()+'원');
        const totalInc = (transactions||[]).filter(t=>t.category==='income').reduce((s,t)=>s+(Number(t.amount)||0),0);
        const totalExp = (transactions||[]).filter(t=>t.category==='expense').reduce((s,t)=>s+(Number(t.amount)||0),0);
        window.setText('summary-balance', (totalInc - totalExp).toLocaleString()+'원');
    } else {
        window.setText('summary-balance', '');
        window.setText('summary-income', '');
        window.setText('summary-expense', '');
        window.setText('summary-members', '');
    }

    let pendingVotes = [];
    const teamPosts = [...(teamEvents||[])].map(e=>({...e, dDate:window.getNextRecurringDate(e)})).sort((a,b)=>String(a.dDate||a.date).localeCompare(String(b.dDate||b.date)));
    
    // [수정] 모든 일정을 다 보여주는 대신, 가장 가까운 하나의 일정만 체크하여 표시합니다.
    const vTeam = teamPosts.find(e => (e.dDate || e.date) >= td);

    // [신규] 상단 웰컴 바 개인화 이름 & 등급 갱신
    const curUid = sessionStorage.getItem('sonamu_user_id');
    const curRole = sessionStorage.getItem('sonamu_user_role') || '정회원';
    const curUser = (members || []).find(m => m.id === curUid) || { name: sessionStorage.getItem('sonamu_user_name') || '회원', role: curRole };
    if (window.$('dashboard-user-name')) window.$('dashboard-user-name').innerText = curUser.name || '회원';
    if (window.$('dashboard-user-role')) window.$('dashboard-user-role').innerText = curUser.role || curRole;
    if (window.renderDashboardMyFeeStatus) window.renderDashboardMyFeeStatus(curUser, curUid, td);
    const treasurerBar = window.$('dashboard-treasurer-quick-bar');
    if (treasurerBar) {
        const isTreasurer = (curUser.role === '총무' || curRole === '총무');
        treasurerBar.classList.toggle('hidden', !isTreasurer);
    }

    if (vTeam) {
        const nextDateStr = vTeam.dDate || vTeam.date || '';
        let dDayText = '일정 예정';
        if (nextDateStr) {
            const nextD = new Date(nextDateStr + 'T00:00:00');
            const todayD = new Date(td + 'T00:00:00');
            const diffDays = Math.round((nextD - todayD) / (1000 * 60 * 60 * 24));
            const dayOfWeek = window.getDayOfWeek ? window.getDayOfWeek(nextDateStr) : '';
            if (diffDays === 0) dDayText = 'D-Day (오늘!)';
            else if (diffDays === 1) dDayText = 'D-1 (내일)';
            else if (diffDays > 1) dDayText = `D-${diffDays} (${dayOfWeek}요일)`;
            else dDayText = `종료됨 (${dayOfWeek}요일)`;
        }
        if (window.$('dashboard-next-dday')) window.$('dashboard-next-dday').innerText = dDayText;
        if (window.$('dashboard-next-title')) window.$('dashboard-next-title').innerText = vTeam.title || `${nextDateStr} 정기 운동`;
        if (window.$('dashboard-next-location')) window.$('dashboard-next-location').innerText = vTeam.location || '관악 제2체육공원 족구전용구장';

        // 투표 현황 및 미참여자 집계
        const curVotes = (vTeam.pastVotes && vTeam.pastVotes[nextDateStr]) ? vTeam.pastVotes[nextDateStr] : (vTeam.votes || {});
        let attendCount = 0, lateCount = 0, absentCount = 0;
        const unvotedList = [];
        const targetMembers = (members || []).filter(m => m.role !== '파트너' && m.role !== '초청선수');
        
        targetMembers.forEach(m => {
            let v = curVotes[m.id];
            const vd = (vTeam.vDate && vTeam.vDate[m.id]) ? vTeam.vDate[m.id] : ((vTeam.pastVDates && vTeam.pastVDates[nextDateStr] && vTeam.pastVDates[nextDateStr][m.id]) ? vTeam.pastVDates[nextDateStr][m.id] : (vTeam.dDate || vTeam.date));
            if (vd !== nextDateStr) v = null;
            const vClean = v ? String(v).replace('_p', '') : '';
            if (['참석', 'attend'].includes(vClean)) attendCount++;
            else if (['늦참', 'late', '지각'].includes(vClean)) lateCount++;
            else if (['불참', 'absent'].includes(vClean)) absentCount++;
            else unvotedList.push(m.name);
        });

        if (window.$('dashboard-count-attend')) window.$('dashboard-count-attend').innerText = `${attendCount}명`;
        if (window.$('dashboard-count-late')) window.$('dashboard-count-late').innerText = `${lateCount}명`;
        if (window.$('dashboard-count-absent')) window.$('dashboard-count-absent').innerText = `${absentCount}명`;
        if (window.$('dashboard-count-unvoted')) window.$('dashboard-count-unvoted').innerText = `${unvotedList.length}명`;

        if (window.$('dashboard-unvoted-names-list')) {
            window.$('dashboard-unvoted-names-list').innerHTML = unvotedList.length > 0
                ? unvotedList.map(name => `<span class="text-[10px] font-bold bg-slate-900/80 border border-slate-700 px-2 py-0.5 rounded-lg text-slate-300">${window.escapeHtml(name)}</span>`).join('')
                : '<span class="text-[10px] text-slate-400">모든 회원이 투표를 완료했습니다! 🎉</span>';
        }

        // 현재 사용자 투표 상태에 따른 상단 뱃지 렌더링 (운동 카드의 투표는 미참여 투표 안내함으로 일원화)
        let userVote = '';
        if (curUid) {
            let rawV = curVotes[curUid];
            const uvd = (vTeam.vDate && vTeam.vDate[curUid]) ? vTeam.vDate[curUid] : ((vTeam.pastVDates && vTeam.pastVDates[nextDateStr] && vTeam.pastVDates[nextDateStr][curUid]) ? vTeam.pastVDates[nextDateStr][curUid] : (vTeam.dDate || vTeam.date));
            if (uvd !== nextDateStr) rawV = null;
            if (rawV) userVote = String(rawV).replace('_p', '');
        }
        const isUserUnvoted = !userVote || userVote === 'pending' || userVote === '미정';
        const headerPill = window.$('dashboard-header-vote-pill');

        if (isUserUnvoted) {
            if (headerPill) {
                headerPill.className = "inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/80 text-rose-800 dark:text-rose-300 text-xs font-black shadow-sm self-start sm:self-auto cursor-pointer select-none animate-pulse";
                headerPill.innerHTML = '<span class="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span><span>⚠️ 운동 투표 대기 (미참여)</span>';
            }
        } else if (['참석', 'attend'].includes(userVote)) {
            if (headerPill) {
                headerPill.className = "inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 text-emerald-800 dark:text-emerald-300 text-xs font-black shadow-sm self-start sm:self-auto cursor-pointer select-none";
                headerPill.innerHTML = '<span class="w-2 h-2 rounded-full bg-emerald-500"></span><span>✅ 운동 참석 투표 완료 (+4PT)</span>';
            }
        } else if (['늦참', 'late', '지각'].includes(userVote)) {
            const myLateTime = window.getTeamLateTime ? window.getTeamLateTime(vTeam, curUid, nextDateStr) : '';
            const lateSuffix = myLateTime ? ` (${myLateTime} 도착)` : '';
            if (headerPill) {
                headerPill.className = "inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/80 text-amber-800 dark:text-amber-300 text-xs font-black shadow-sm self-start sm:self-auto cursor-pointer select-none";
                headerPill.innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-500"></span><span>⏱ 운동 늦참 투표 완료${lateSuffix} (+4PT)</span>`;
            }
        } else { // absent
            if (headerPill) {
                headerPill.className = "inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-black shadow-sm self-start sm:self-auto cursor-pointer select-none";
                headerPill.innerHTML = '<span class="w-2 h-2 rounded-full bg-slate-400"></span><span>🚫 운동 불참 투표 완료</span>';
            }
        }

        // 대시보드 다음 운동 카드 내 원터치 투표 버튼 렌더링
        const qVoteBox = window.$('dashboard-quick-vote-btns');
        if (qVoteBox) {
            if (curUid === 'master') {
                qVoteBox.innerHTML = '';
            } else {
                const myLateTimeQ = window.getTeamLateTime ? window.getTeamLateTime(vTeam, curUid, nextDateStr) : '';
                const choices = [
                    { key: 'attend', label: '참석', matches: ['attend', '참석'] },
                    { key: 'late', label: myLateTimeQ ? `늦참 (${myLateTimeQ})` : '늦참', matches: ['late', '늦참', '지각'] },
                    { key: 'absent', label: '불참', matches: ['absent', '불참'] },
                    { key: 'pending', label: '미정', matches: ['pending', '미정'] }
                ];
                qVoteBox.innerHTML = choices.map(ch => {
                    const isSelected = ch.matches.includes(userVote);
                    const cls = isSelected
                        ? 'bg-red-600 text-white border-red-600 shadow-md shadow-red-600/25'
                        : 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-zinc-700';
                    return `<button type="button" onclick="window.castVoteTeam('${ch.key}', '${vTeam.id}', '${nextDateStr}')" class="py-2.5 rounded-xl border text-xs font-black transition-all active:scale-95 ${cls}">${ch.label}</button>`;
                }).join('');
            }
        }
    } else {
        if (window.$('dashboard-next-title')) window.$('dashboard-next-title').innerText = '예정된 다음 운동 일정이 없습니다.';
        if (window.$('dashboard-next-dday')) window.$('dashboard-next-dday').innerText = '일정 없음';
        if (window.$('dashboard-quick-vote-btns')) window.$('dashboard-quick-vote-btns').innerHTML = '';
        if (window.$('dashboard-header-vote-pill')) {
            window.$('dashboard-header-vote-pill').className = "inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 text-xs font-black shadow-sm";
            window.$('dashboard-header-vote-pill').innerHTML = '<span>일정 없음</span>';
        }
    }

    if(vTeam) {
        let needsVoteTeam = false;
        const uidTeam = sessionStorage.getItem('sonamu_user_id');
        if (uidTeam && uidTeam !== 'master') {
            let v = vTeam.votes && vTeam.votes[uidTeam];
            if (!v && vTeam.pastVotes && vTeam.pastVotes[vTeam.dDate] && vTeam.pastVotes[vTeam.dDate][uidTeam]) {
                v = vTeam.pastVotes[vTeam.dDate][uidTeam];
            }
            const vd = (vTeam.vDate && vTeam.vDate[uidTeam]) ? vTeam.vDate[uidTeam] : (vTeam.dDate || vTeam.date);
            
            if (!v || v === 'pending' || v === '미정') {
                needsVoteTeam = true;
            } else if (vd && vd !== vTeam.dDate && vd !== vTeam.date) {
                needsVoteTeam = true;
            }
        }
        
        if (needsVoteTeam) {
            pendingVotes.push(`
                <div class="bg-white dark:bg-slate-900 border-2 border-rose-200 dark:border-rose-900/80 p-4 rounded-2xl shadow-sm flex flex-col gap-3 hover:border-rose-400 dark:hover:border-rose-700 transition-all cursor-pointer pending-card-alert" onclick="window.showTab('vote'); window.switchVoteTab('team'); setTimeout(()=>{window.setVal('vote-team-select','${vTeam.id}'); window.changeVoteTeam();},10);">
                    <div class="flex justify-between items-start">
                        <span class="text-[9px] font-black bg-rose-600 text-white px-2 py-0.5 rounded-full">⚽ 정기 운동 투표</span>
                        <span class="text-[10px] font-bold text-slate-400">${vTeam.dDate||vTeam.date}</span>
                    </div>
                    <div class="text-base font-black text-slate-800 dark:text-white leading-tight">${vTeam.title}</div>
                    <div class="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">참석 여부를 선택해주세요 (참석 시 마일리지 <span class="text-amber-500 font-bold">+4PT</span>)</div>
                    <div class="grid grid-cols-3 gap-2 mt-1">
                        <button onclick="event.stopPropagation(); window.castVoteTeam('attend', '${vTeam.id}', '${vTeam.dDate}');" class="bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-xl text-xs font-black shadow-md active:scale-95 transition-all flex items-center justify-center gap-1">
                            <i data-lucide="check" class="w-3.5 h-3.5"></i> 참석 (+4PT)
                        </button>
                        <button onclick="event.stopPropagation(); window.castVoteTeam('late', '${vTeam.id}', '${vTeam.dDate}');" class="bg-amber-600 hover:bg-amber-500 text-white py-2.5 rounded-xl text-xs font-black shadow-md active:scale-95 transition-all flex items-center justify-center gap-1">
                            <i data-lucide="clock" class="w-3.5 h-3.5"></i> 늦참 (+4PT)
                        </button>
                        <button onclick="event.stopPropagation(); window.castVoteTeam('absent', '${vTeam.id}', '${vTeam.dDate}');" class="bg-slate-600 hover:bg-slate-500 text-white py-2.5 rounded-xl text-xs font-black shadow-md active:scale-95 transition-all flex items-center justify-center gap-1">
                            <i data-lucide="x" class="w-3.5 h-3.5"></i> 불참
                        </button>
                    </div>
                </div>`);
        }
    }

    const activeEvents = [...(posts||[])].filter(p=>p.isEvent && (p.endDate ? p.endDate >= td : (p.date >= td || p.isEvent))).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    // [보완] 게시물 날짜가 오늘보다 이전이고 종료일도 지정되지 않았다면 대시보드에서는 제외 (일반 공지는 공지 섹션에서만 노출)
    const displayEvents = activeEvents.filter(p => (p.endDate ? p.endDate >= td : p.date >= td));
    if(displayEvents[0] && role !== '파트너') {
        const vEvt = displayEvents[0];
        let needsVoteEvt = false;
        const uidEvt = sessionStorage.getItem('sonamu_user_id');
        if (uidEvt && uidEvt !== 'master') {
            const v = vEvt.votes && vEvt.votes[uidEvt];
            const vArray = Array.isArray(v) ? v : (v ? [v] : []);
            if (vArray.length === 0 || (vArray.length === 1 && vArray[0] === '미정')) needsVoteEvt = true;
        }
        if (needsVoteEvt) {
            const opts = vEvt.eventOptions || ['참석', '불참', '미정'];
            // 복수 선택이 아닐 때만 대시보드 직접 투표 버튼 노출 (사용성 고려)
            const showButtons = !vEvt.allowMultiple && opts.length <= 4;
            
            let actionHtml = '';
            if (showButtons) {
                const colors = ['bg-emerald-600', 'bg-rose-500', 'bg-slate-600', 'bg-amber-500'];
                const filteredOpts = opts.filter(o => o !== '미정');
                actionHtml = `<div class="grid grid-cols-${Math.min(filteredOpts.length, 3)} gap-2 mt-1">` + 
                    filteredOpts.map((opt, i) => `
                        <button onclick="event.stopPropagation(); window.castVoteEvent('${window.escapeHtml(opt)}', '${vEvt.id}');" 
                                class="${colors[i % colors.length]} text-white py-2 rounded-xl text-xs font-black shadow-md active:scale-95 transition-transform">
                            ${opt}
                        </button>`).join('') + `</div>`;
            } else {
                actionHtml = `<div class="bg-emerald-50 text-emerald-600 py-2.5 rounded-xl text-xs font-black text-center shadow-sm active:scale-95 transition-transform"><i data-lucide="send" class="w-3.5 h-3.5 inline mr-1"></i> 설문 참여하기</div>`;
            }

            pendingVotes.push(`
                <div class="bg-white border-2 border-emerald-100 p-4 rounded-2xl shadow-sm flex flex-col gap-3 hover:border-emerald-300 transition-all cursor-pointer pending-card-alert" 
                     onclick="window.showTab('vote'); window.switchVoteTab('event'); setTimeout(()=>{window.setVal('vote-event-select','${vEvt.id}'); window.changeVoteEvent();},10);">
                    <div class="flex justify-between items-start">
                        <span class="text-[9px] font-black bg-emerald-600 text-white px-2 py-0.5 rounded-full uppercase">Pending: Survey</span>
                        <span class="text-[10px] font-bold text-slate-400">${vEvt.eventDate || vEvt.date}</span>
                    </div>
                    <div class="text-base font-black text-slate-800 leading-tight">${vEvt.title}</div>
                    ${actionHtml}
                </div>`);
        }
    }

    // 3. 무기명 투표 (Ballot)
    const activeAnons = [...(posts||[])].filter(p=>p.isAnon && (p.endDate ? p.endDate >= td : p.date >= td)).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    if(activeAnons[0] && role !== '파트너') {
        const vAnon = activeAnons[0];
        let needsVoteAnon = false;
        const uidAnon = sessionStorage.getItem('sonamu_user_id');
        if (uidAnon && uidAnon !== 'master') {
            const v = vAnon.votes && vAnon.votes[uidAnon];
            if (!v || v === '미정') needsVoteAnon = true;
        }
        if (needsVoteAnon) {
            const opts = (vAnon.anonOptions || ['찬성', '반대', '미정']).filter(o => o !== '미정');
            const buttons = opts.map(opt => `
                <button onclick="event.stopPropagation(); window.castVoteAnon('${window.escapeHtml(opt)}', '${vAnon.id}');" 
                        class="bg-purple-500 text-white py-2 rounded-xl text-xs font-black shadow-md active:scale-95 transition-transform hover:bg-purple-600">
                    <i data-lucide="lock" class="w-2.5 h-2.5 inline mr-1 opacity-70"></i> ${opt}
                </button>
            `).join('');

            pendingVotes.push(`
                <div class="bg-white border-2 border-purple-100 p-4 rounded-2xl shadow-sm flex flex-col gap-3 hover:border-purple-300 transition-all cursor-pointer pending-card-alert" 
                     onclick="window.showTab('vote'); window.switchVoteTab('anon'); setTimeout(()=>{window.setVal('vote-anon-select','${vAnon.id}'); window.changeVoteAnon();},10);">
                    <div class="flex justify-between items-start">
                        <span class="text-[9px] font-black bg-purple-600 text-white px-2 py-0.5 rounded-full uppercase">Pending: Ballot</span>
                        <span class="text-[10px] font-bold text-slate-400">${vAnon.date}</span>
                    </div>
                    <div class="text-base font-black text-slate-800 leading-tight">${vAnon.title}</div>
                    <div class="grid grid-cols-${Math.min(opts.length, 3)} gap-2 mt-1">
                        ${buttons}
                    </div>
                </div>`);
        }
    }
    // 2. 미참여 알림함 렌더링
    const pTaskDiv = window.$('pending-vote-task-container'), pListDiv = window.$('pending-vote-list'), pCountSpan = window.$('pending-vote-count');
    if (pendingVotes.length > 0) {
        if (pTaskDiv && pListDiv) {
            pTaskDiv.classList.remove('hidden');
            pListDiv.innerHTML = pendingVotes.join('');
            if (pCountSpan) pCountSpan.innerText = `${pendingVotes.length}건`;
            if (window.lucide) window.lucide.createIcons();
        }
    } else if (pTaskDiv) pTaskDiv.classList.add('hidden');
    window.$('hero-vote-container')?.classList.add('hidden');

    // Gallery
    try {
        const photos = window.galleryPhotos || galleryPhotos || [];
        const rg = [...photos].sort((a,b)=>(b.timestamp||0)-(a.timestamp||0)).slice(0, 12);
        const totalStorageBytes = photos.reduce((sum, p) => sum + (p.size || 314572.8), 0);
        const totalStorageMb = (totalStorageBytes / (1024 * 1024)).toFixed(1);
        const totalDbBytes = (dbSizes.members||0) + (dbSizes.finance||0) + (dbSizes.sports||0) + (dbSizes.board||0) + (dbSizes.gallery||0);
        const totalDbKb = (totalDbBytes / 1024).toFixed(1);

        window.setHtml('dashboard-gallery-stats', `클라우드 ${totalStorageMb}MB / 1,024MB (${photos.length}장) <span class="text-[10px] text-white/50 bg-white/10 px-1.5 py-0.5 rounded ml-2">DB: ${totalDbKb}KB</span>`);
        
        let itemsHtml = rg.map(p=>{
            const photoUrl = p.url || p.src || p.photoUrl || p.image || p.imageUrl || '';
            const photoId = p.id || ('photo_' + (p.timestamp || Math.random().toString(36).substring(2)));
            return `<div class="gallery-preview-item" onclick="window.showTab('gallery'); setTimeout(()=>window.openImageViewer('${photoId}'), 10);"><img src="${photoUrl}" class="w-full h-full object-cover" onerror="this.onerror=null; this.src='data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22100%22%20height%3D%22100%22%20viewBox%3D%220%200%20100%20100%22%20fill%3D%22%23f1f5f9%22%3E%3Crect%20width%3D%22100%22%20height%3D%22100%22%20fill%3D%22%23f8fafc%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2250%22%20r%3D%2216%22%20stroke%3D%22%23cbd5e1%22%20stroke-width%3D%223%22%20fill%3D%22none%22%2F%3E%3C%2Fsvg%3E';"></div>`;
        }).join('');
        window.setHtml('dashboard-gallery-preview', itemsHtml ? (itemsHtml + itemsHtml) : '<div class="col-span-3 text-center py-6 text-slate-400 border-2 border-dashed rounded-xl text-[11px] font-black bg-slate-50/50">등록된 추억이 없습니다.</div>');
    } catch (err) {
        console.error("Gallery Preview Rendering Error:", err);
    }
    
    // [고도화] 소나무 랭킹 계산 및 공유 순위 (Podium & Slider)
    try {
        const memberScores = [];
        // [수정] 활동내역 탭과 동일한 기본 정렬 조건(역할/이름순)을 사용하기 위해 getSortedMembers를 통해 필터링합니다.
        const excludeRoles = ['준회원', '파트너', '비회원', '게스트', '신입', '신입회원', '휴면', '초청선수', '용병'];
        const eligibleM = window.getSortedMembers(members).filter(m => !excludeRoles.includes(m.role));

        eligibleM.forEach(m => {
            // [수정] 실시간 계산 엔진(Source of Truth)을 사용하여 대시보드 점수 정확도 보장
            memberScores.push({ id: m.id, name: m.name, score: window.getMemberCalculatedScore(m, teamEvents, posts, null, true) });
        });

        // 점수 순 정렬 (공동 순위 그룹화)
        const sortedScores = memberScores.sort((a,b) => b.score - a.score);
        const rankBuckets = [];
        sortedScores.forEach(m => {
            let bucket = rankBuckets.find(b => b.score === m.score);
            if (!bucket) {
                bucket = { score: m.score, members: [] };
                rankBuckets.push(bucket);
            }
            bucket.members.push(m);
        });

        const now = Date.now();
        if (rankCache.timestamp < (now - 5000)) { // 5초 캐시
            let rankHtml = '<div class="rank-marquee-container"><div class="rank-marquee-content">';
            let itemsHtml = '';
            rankBuckets.forEach((bucket, bIdx) => {
                const rankNum = bIdx + 1;
                const medal = rankNum === 1 ? '🥇' : (rankNum === 2 ? '🥈' : (rankNum === 3 ? '🥉' : ''));
                
                bucket.members.forEach(m => {
                    itemsHtml += `
                        <div class="rank-compact-item group/rank">
                            <span class="rank-text">${medal || rankNum + '위'}</span>
                            <span class="name-text dark:text-slate-200">${window.escapeHtml(m.name)}</span>
                            <span class="score-text text-blue-400 group-hover/rank:text-blue-300 transition-colors">${m.score.toLocaleString()}pt</span>
                        </div>
                    `;
                });
            });
            // [수정] 끊김 없는 흐름(Infinite Loop)을 위해 리스트를 두 번 반복하여 렌더링합니다.
            rankHtml += itemsHtml + itemsHtml;
            rankHtml += '</div></div>';
            rankCache = { data: rankHtml, timestamp: now };
        }
        window.setHtml('dashboard-podium', rankCache.data);

        // [추가] 개인별 순위 팁 로직 (Shared Rank 기반)
        const myUid = sessionStorage.getItem('sonamu_user_id');
        const myName = sessionStorage.getItem('sonamu_user_name');
        const tipEl = window.$('dashboard-rank-tip');
        if (tipEl && myUid && myName) {
            const myData = sortedScores.find(r => r.name === myName);
            if (myData) {
                // 나보다 높은 점수의 바로 위 버킷 찾기
                const myBucketIdx = rankBuckets.findIndex(b => b.score === myData.score);
                if (myBucketIdx > 0) {
                    const betterBucket = rankBuckets[myBucketIdx - 1];
                    const gap = betterBucket.score - myData.score;
                    const representative = betterBucket.members[0].name;
                    const extra = betterBucket.members.length > 1 ? ` 외 ${betterBucket.members.length-1}명` : '';
                    tipEl.innerHTML = `<i data-lucide="zap" class="w-3 h-3 inline mr-1 text-yellow-400"></i> ${representative}${extra} 그룹까지 <b>${gap}점</b> 남음!`;
                    tipEl.classList.remove('hidden');
                } else if (myBucketIdx === 0) {
                    tipEl.innerHTML = `<i data-lucide="crown" class="w-3 h-3 inline mr-1 text-yellow-400"></i> 현재 실시간 1위! 자리를 지키세요!`;
                    tipEl.classList.remove('hidden');
                } else {
                    tipEl.classList.add('hidden');
                }
            } else {
                tipEl.classList.add('hidden');
            }
        }
    } catch (err) {
        console.error("Honors Rendering Error:", err);
    }

    if(window.lucide) window.lucide.createIcons();
};

window.switchVoteTab = t => {
    const vT=window.$('vote-team-view'), vE=window.$('vote-event-view'), vA=window.$('vote-anon-view');
    const bT=window.$('btn-vote-tab-team'), bE=window.$('btn-vote-tab-event'), bA=window.$('btn-vote-tab-anon');
    
    if(!vT || !vE || !vA || !bT || !bE || !bA) return;
    
    const btnInactive = "flex-1 py-2.5 px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-black transition-all text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white whitespace-nowrap";
    const btnActive = "flex-1 py-2.5 px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-black transition-all bg-neutral-900 text-white dark:bg-red-600 dark:text-white shadow-sm whitespace-nowrap";

    vT.classList.add('hidden'); vE.classList.add('hidden'); vA.classList.add('hidden');
    bT.className = btnInactive;
    bE.className = "partner-hidden " + btnInactive;
    bA.className = "partner-hidden " + btnInactive;

    if(t==='team') {
        vT.classList.remove('hidden');
        bT.className = btnActive;
        window.renderVoteTeam();
    } else if (t==='event') {
        vE.classList.remove('hidden');
        bE.className = "partner-hidden " + btnActive;
        window.renderVoteEvent();
    } else {
        vA.classList.remove('hidden');
        bA.className = "partner-hidden " + btnActive;
        window.renderVoteAnon();
    }
};

window.renderVote = () => { 
    const vE = window.$('vote-event-view');
    const vA = window.$('vote-anon-view');
    const bE = window.$('btn-vote-tab-event');
    const bA = window.$('btn-vote-tab-anon');
    const isPartner = sessionStorage.getItem('sonamu_user_role') === '파트너';
    
    if (isPartner) {
        if (bE) bE.classList.add('hidden');
        if (bA) bA.classList.add('hidden');
    }

    let t = 'team';
    if (vE && !vE.classList.contains('hidden')) t = 'event';
    if (vA && !vA.classList.contains('hidden')) t = 'anon';
    window.switchVoteTab(t); 
};

function resolveVoteForMember(e, m, targetDate) {
    let v = null;
    if (e.pastVotes && e.pastVotes[targetDate] && e.pastVotes[targetDate][m.id]) {
        v = e.pastVotes[targetDate][m.id];
    } else if (e.votes && e.votes[m.id]) {
        const vd = (e.vDate && e.vDate[m.id]) ? e.vDate[m.id] : (e.date || targetDate);
        if (vd === targetDate) v = e.votes[m.id];
    } else if (e.guestNames) {
        const matchedGid = Object.keys(e.guestNames).find(gid => e.guestNames[gid] === m.name && e.votes && e.votes[gid]);
        if (matchedGid) {
            const vd = (e.vDate && e.vDate[matchedGid]) ? e.vDate[matchedGid] : (e.date || targetDate);
            if (vd === targetDate) v = e.votes[matchedGid];
        }
    }
    return v;
}

function getUniqueVoteParticipants(e, targetDate) {
    const allM = [...window.getSortedMembers()];
    if (e.guestNames) {
        Object.keys(e.guestNames).forEach(gid => {
            if (!allM.find(x => x.id === gid || x.name === e.guestNames[gid])) {
                const isExt = gid.startsWith('ext_team_') || String(e.guestNames[gid]).includes('[외부팀]');
                allM.push({ id: gid, name: e.guestNames[gid], role: isExt ? '외부팀' : '초청선수', isGuest: true });
            }
        });
    }

    const seenIds = new Set();
    const byName = new Map();
    const voteRank = (val, mObj) => {
        const isDefinitive = val === 'attend' || val === 'late' || val === 'absent';
        const isSelf = !(e.proxyVotes && e.proxyVotes[mObj.id]);
        const isRegular = !mObj.isGuest && mObj.role !== '초청선수' && mObj.role !== '파트너';
        return (isDefinitive ? 100 : (val === 'pending' ? 10 : 0)) + (isSelf ? 20 : 0) + (isRegular ? 5 : 0);
    };

    allM.forEach(m => {
        if (!m || !m.name) return;
        if (seenIds.has(m.id)) return;
        seenIds.add(m.id);

        const v = resolveVoteForMember(e, m, targetDate);
        const isExt = String(m.id).startsWith('ext_team_') || String(m.name).includes('[외부팀]');
        const isGuest = m.isGuest || m.role === '초청선수' || isExt;
        if (isGuest && v !== 'attend' && v !== 'late') return;

        let dispName = m.name;
        if (isGuest && e.guestNames && e.guestNames[m.id]) dispName = e.guestNames[m.id];
        if (isExt) dispName = dispName.replace('[외부팀]', '').trim();
        const normKey = (isExt ? '__ext__:' : '') + String(dispName || '').trim();

        const existing = byName.get(normKey);
        if (!existing || voteRank(v, m) > voteRank(existing.v, existing.m)) {
            byName.set(normKey, { m, v, isExt, isGuest, dispName });
        }
    });

    return Array.from(byName.values());
}

window.renderVoteTeam = () => {
    const today = window.getTodayString();
    const l = (teamEvents||[])
        .filter(e => !e.isFinished)
        .map(e=>({...e, dDate:window.getNextRecurringDate(e), rL:window.getRepeatLabel(e)}))
        .filter(e => (e.dDate || e.date) >= today)
        .sort((a,b)=>String(a.dDate||a.date).localeCompare(String(b.dDate||b.date)));
    if(!l.length) {
        window.setHtml('vote-team-select','<option value="">운동 일정 없음</option>');
        window.setHtml('vote-team-action-container','');
        window.setHtml('vote-team-status-container','<div class="col-span-full py-6 text-center text-slate-600 font-black">경기관리에서 일정을 생성해주세요.</div>');
        const kbtn = window.$('btn-kakao-share-team'); if(kbtn) { kbtn.classList.add('hidden'); kbtn.classList.remove('flex'); }
        return;
    }
    window.setHtml('vote-team-select', l.map(e=> {
        const curLoc = (e.locationOverride && e.locationOverride[e.dDate || e.date]) ? e.locationOverride[e.dDate || e.date] : e.location;
        const curTime = (e.timeOverride && e.timeOverride[e.dDate || e.date]) ? e.timeOverride[e.dDate || e.date] : e.time;
        return `<option value="${e.id}">${e.isPinned?'📌 ':''}${e.dDate||e.date} | ${e.title}${curLoc ? ' ('+curLoc+')' : ''}${curTime ? ' @'+curTime : ''} ${e.rL}</option>`;
    }).join(''));
    if(!currentVoteTeamId || !l.some(e=>e.id===currentVoteTeamId)) { const td=window.getTodayString(), tEvt=l.find(e=>(e.dDate||e.date)===td); currentVoteTeamId = tEvt?tEvt.id:(l.find(e=>(e.dDate||e.date)>=td)?.id||l[0].id); }
    window.setVal('vote-team-select', currentVoteTeamId);
    
    const e = l.find(x=>x.id===currentVoteTeamId); if(!e) return; if(!e.votes) e.votes={};
    
    const kbtn = window.$('btn-kakao-share-team');
    if(kbtn) { if(window.isVotingAdmin()) { kbtn.classList.remove('hidden'); kbtn.classList.add('flex'); } else { kbtn.classList.add('hidden'); kbtn.classList.remove('flex'); } }

    const uid = sessionStorage.getItem('sonamu_user_id'), isA = window.isVotingAdmin();
    const targetDate = e.dDate || window.getNextRecurringDate(e);
    
    // 장소/시간 변경 컨테이너 표시 (관리자 전용)
    const editContainer = window.$('vote-team-edit-container');
    if (editContainer) {
        if (isA) {
            const curLoc = (e.locationOverride && e.locationOverride[targetDate]) ? e.locationOverride[targetDate] : (e.location || '');
            const curTime = (e.timeOverride && e.timeOverride[targetDate]) ? e.timeOverride[targetDate] : (e.time || '');
            editContainer.classList.remove('hidden');
            window.setVal('vote-team-edit-location', curLoc);
            window.setVal('vote-team-edit-time', curTime);
        } else {
            editContainer.classList.add('hidden');
        }
    }
    
    const btnAddExt = window.$('btn-add-external-team');
    if (btnAddExt) {
        if (isA) { btnAddExt.classList.remove('hidden'); btnAddExt.classList.add('flex'); }
        else { btnAddExt.classList.remove('flex'); btnAddExt.classList.add('hidden'); }
    }

    let myV = (e.pastVotes && e.pastVotes[targetDate] && e.pastVotes[targetDate][uid]) || null;
    if (!myV && e.votes && e.votes[uid]) {
        const myVDate = (e.vDate && e.vDate[uid]) ? e.vDate[uid] : (e.date || targetDate);
        if (myVDate === targetDate) myV = e.votes[uid];
    }

    let att=[], lat=[], abs=[], pen=[], nov=[];
    let attCnt=0, latCnt=0, absCnt=0, penCnt=0, novCnt=0;
    const posPriority = { '공격수': 1, '세터': 2, '좌수비': 3, '우수비': 4, '미정': 5 };

    const participants = getUniqueVoteParticipants(e, targetDate);
    participants.forEach(({ m, v, isExt, isGuest, dispName }) => {
        const gCnt = (e.guestCounts && e.guestCounts[m.id]) ? (parseInt(e.guestCounts[m.id]) || 1) : 1;
        
        let gText = '';
        if (isExt) {
            gText = ` <span class="text-[10px] text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-900/30 px-1.5 py-0.5 rounded-md border border-purple-200 dark:border-purple-700/50 ml-1 font-black">총 ${gCnt}명</span>`;
        } else if (gCnt > 1) {
            gText = ` <span class="text-[10px] text-emerald-600 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/30 px-1 rounded-md border border-emerald-200 dark:border-emerald-700/50 ml-1">외 ${gCnt - 1}명</span>`;
        }

        const guestBadge = isExt 
            ? `<span class="text-[9px] bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/50 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">외부팀</span>`
            : (m.role === '초청선수' ? `<span class="text-[9px] bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">초청선수</span>` : '');

        // 관리자용 외부팀/초청선수 삭제 버튼
        const delBtn = (isA && isGuest) ? `
            <button onclick="window.removeExternalTeamFromVote('${e.id}', '${m.id}')" class="text-rose-500 hover:text-rose-700 p-1 ml-1 btn-touch" title="삭제">
                <i data-lucide="trash-2" class="w-3.5 h-3.5 inline"></i>
            </button>
        ` : '';

        // 관리자용 인원수 조절 셀렉트 (외부팀 또는 초청선수)
        const countSel = (isA && isGuest) ? `
            <select class="text-[9px] bg-slate-100 border border-slate-200 rounded px-1 py-0.5 ml-1 outline-none font-bold text-slate-700" onchange="window.updateVoteTeamGuestCount('${e.id}', '${m.id}', this.value)">
                ${Array.from({length: 30}, (_, i) => `<option value="${i+1}" ${gCnt === (i+1) ? 'selected' : ''}>${i+1}명</option>`).join('')}
            </select>
        ` : '';

        const sel = (isA && m.id !== uid) ? `<select class="text-[9px] bg-slate-100 rounded px-1 ml-1 outline-none font-bold" onchange="window.castVoteForTeam('${m.id}',this.value,'${e.id}')"><option value="" ${!v ? 'selected' : ''}>미정</option><option value="attend" ${v === 'attend' ? 'selected' : ''}>참석</option><option value="late" ${v === 'late' ? 'selected' : ''}>늦참</option><option value="absent" ${v === 'absent' ? 'selected' : ''}>불참</option><option value="pending" ${v === 'pending' ? 'selected' : ''}>미정</option></select>` : '';
        const proxyVal = e.proxyVotes ? e.proxyVotes[m.id] : null;
        const proxyLabel = (proxyVal && typeof proxyVal === 'string') ? `대리(${proxyVal})` : '대리';
        const proxyBadge = (proxyVal && v && v !== 'pending') ? `<span class="text-[9px] bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-200 px-1 py-0.5 rounded-md border border-amber-200 dark:border-amber-800/50 ml-1 font-black">${proxyLabel}</span>` : '';
        
        let posBadge = '';
        if (!isExt && (v === 'attend' || v === 'late') && m.position) {
            const pos = m.position.trim();
            const themes = {
                '공격수': 'bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-800/50',
                '세터': 'bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-800/50',
                '좌수비': 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800/50',
                '우수비': 'bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800/50',
                '미정': 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-900/30 dark:text-slate-400 dark:border-slate-800/50'
            };
            const emojis = {
                '공격수': '🔥',
                '세터': '⚡',
                '좌수비': '🛡️',
                '우수비': '⚔️',
                '미정': '❓'
            };
            const cls = themes[pos] || 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-900/30 dark:text-slate-400 dark:border-slate-800/50';
            const emoji = emojis[pos] || '';
            posBadge = `<span class="text-[9px] border px-1 ml-1 rounded font-black ${cls}">${emoji}${pos}</span>`;
        }
        
        const lateTimeVal = (v === 'late' && window.getTeamLateTime) ? window.getTeamLateTime(e, m.id, targetDate) : '';
        const lateTimeBadge = (v === 'late' && lateTimeVal)
            ? (m.id === uid
                ? `<button type="button" onclick="event.stopPropagation(); window.castVoteTeam('late', '${e.id}', '${targetDate}')" title="도착시간 변경" class="text-[10px] bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700/60 px-1.5 py-0.5 rounded-md ml-1 font-black hover:bg-indigo-200 dark:hover:bg-indigo-800/70 transition-colors">🕐 ${window.escapeHtml(lateTimeVal)} 도착</button>`
                : `<span class="text-[10px] bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700/60 px-1.5 py-0.5 rounded-md ml-1 font-black">🕐 ${window.escapeHtml(lateTimeVal)} 도착</span>`)
            : '';
        const avatarHtml = (!isGuest && window.getMemberAvatarHtml) ? `<span class="mr-1.5 inline-flex shrink-0">${window.getMemberAvatarHtml(m, 'w-7 h-7')}</span>` : '';
        const str = `<div class="flex justify-between items-center w-full text-black dark:text-slate-100 py-0.5"><span class="font-black flex items-center flex-wrap">${guestBadge}${avatarHtml}<span class="text-black dark:text-slate-100 font-black">${window.escapeHtml(dispName)}</span>${gText}${m.role === '파트너' ? '<span class="text-[9px] text-slate-800 dark:text-slate-400 border border-slate-400 dark:border-slate-700 px-1 ml-1 rounded font-black">파트너</span>' : ''}${lateTimeBadge}${posBadge}${proxyBadge}</span><span class="flex items-center shrink-0">${countSel}${sel}${delBtn}</span></div>`;
        
        if (v === 'attend') {
            const pos = m.position ? m.position.trim() : '';
            const pOrder = isExt ? 0 : (posPriority[pos] || 99);
            att.push({ html: str, pOrder, name: dispName });
            attCnt += gCnt;
        }
        else if (v === 'late') {
            const pos = m.position ? m.position.trim() : '';
            const pOrder = isExt ? 0 : (posPriority[pos] || 99);
            lat.push({ html: str, pOrder, name: dispName });
            latCnt += gCnt;
        }
        else if (v === 'absent') { abs.push(str); absCnt += gCnt; }
        else if (v === 'pending') { pen.push(str); penCnt += gCnt; }
        else { nov.push(str); novCnt += gCnt; }
    });

    att.sort((a, b) => {
        if (a.pOrder !== b.pOrder) return a.pOrder - b.pOrder;
        return a.name.localeCompare(b.name, 'ko');
    });
    const attList = att.map(x => x.html);

    lat.sort((a, b) => {
        if (a.pOrder !== b.pOrder) return a.pOrder - b.pOrder;
        return a.name.localeCompare(b.name, 'ko');
    });
    const latList = lat.map(x => x.html);
    
    if(uid === 'master') {
        window.setHtml('vote-team-action-container', '<div class="col-span-full py-4 text-center text-slate-600 font-black bg-slate-100 rounded-xl border border-slate-300 mb-6">마스터 계정은 투표할 수 없습니다.</div>');
    } else {
        const btnBase = "py-4 md:py-5 rounded-2xl font-black transition-all duration-200 flex items-center justify-center gap-2.5 border-2 w-full text-base sm:text-lg btn-touch";
        const checkIcon = `<svg class="w-6 h-6 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg>`;
        const crossIcon = `<svg class="w-6 h-6 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M6 18L18 6M6 6l12 12"></path></svg>`;
        const qIcon = `<svg class="w-6 h-6 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke-width="3"></circle><path stroke-width="3" d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17" stroke-width="3"></line></svg>`;
        const clockIcon = `<svg class="w-6 h-6 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke-width="2.5"></circle><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 6v6l4 2"></path></svg>`;
        
        const btnAttend = `<button onclick="window.castVoteTeam('attend', '${e.id}', '${e.dDate}')" class="${btnBase} ${myV==='attend' ? 'bg-blue-600 border-blue-600 text-white shadow-[0_4px_15px_rgba(37,99,235,0.4)] transform scale-[1.02]' : 'bg-white dark:bg-slate-800 border-blue-200 dark:border-blue-800/60 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-700/60'}">${myV==='attend' ? checkIcon : '<div class="w-5 h-5 rounded-full border-[2.5px] border-blue-300 dark:border-blue-500/50 shrink-0"></div>'}<span>참석</span></button>`;
        const myLateDisp = (myV === 'late' && window.getTeamLateTime) ? window.getTeamLateTime(e, uid, targetDate) : '';
        const btnLate = `<button onclick="window.castVoteTeam('late', '${e.id}', '${e.dDate}')" class="${btnBase} ${myV==='late' ? 'bg-indigo-600 border-indigo-600 text-white shadow-[0_4px_15px_rgba(79,70,229,0.4)] transform scale-[1.02]' : 'bg-white dark:bg-slate-800 border-indigo-200 dark:border-indigo-800/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-slate-700/60'}">${myV==='late' ? clockIcon : '<div class="w-5 h-5 rounded-full border-[2.5px] border-indigo-300 dark:border-indigo-500/50 shrink-0"></div>'}<span>${myLateDisp ? `늦참 (${window.escapeHtml(myLateDisp)})` : '늦참'}</span></button>`;
        const btnAbsent = `<button onclick="window.castVoteTeam('absent', '${e.id}', '${e.dDate}')" class="${btnBase} ${myV==='absent' ? 'bg-red-500 border-red-500 text-white shadow-[0_4px_15px_rgba(239,68,68,0.4)] transform scale-[1.02]' : 'bg-white dark:bg-slate-800 border-red-200 dark:border-red-800/60 text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-slate-700/60'}">${myV==='absent' ? crossIcon : '<div class="w-5 h-5 rounded-full border-[2.5px] border-red-300 dark:border-red-500/50 shrink-0"></div>'}<span>불참</span></button>`;
        const btnPending = `<button onclick="window.castVoteTeam('pending', '${e.id}', '${e.dDate}')" class="${btnBase} ${myV==='pending' ? 'bg-amber-500 border-amber-500 text-white shadow-[0_4px_15px_rgba(245,158,11,0.4)] transform scale-[1.02]' : 'bg-white dark:bg-slate-800 border-amber-200 dark:border-amber-800/60 text-amber-500 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-slate-700/60'}">${myV==='pending' ? qIcon : '<div class="w-5 h-5 rounded-full border-[2.5px] border-amber-300 dark:border-amber-500/50 shrink-0"></div>'}<span>미정</span></button>`;
        
        window.setHtml('vote-team-action-container', `<div class="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-3">${btnAttend}${btnLate}${btnAbsent}${btnPending}</div>`);
    }
    const c = (col, n, arr, cnt) => {
        const isAttendOrLate = n.includes('참석') || n.includes('늦참');
        const badgeText = isAttendOrLate ? `총 ${cnt}명 (${arr.length}건)` : `${cnt}명`;
        return `<div class="bg-${col}-50/50 dark:bg-${col}-900/20 p-4 rounded-xl border border-${col}-200 dark:border-${col}-800/30"><div class="text-${col}-900 dark:text-${col}-300 text-xs font-black mb-2 flex justify-between border-b border-${col}-300 dark:border-${col}-700/50 pb-2"><span>${n}</span><span class="bg-${col}-200 dark:bg-${col}-800/50 px-2 py-0.5 rounded-full font-black">${badgeText}</span></div><div class="text-sm font-black flex flex-col gap-1.5">${arr.length > 0 ? arr.join('') : '<span class="text-[10px] text-slate-600 font-bold">없음</span>'}</div></div>`;
    };
    
    let statusHtml = c('blue', '참석', attList, attCnt) + c('indigo', '늦참', latList, latCnt) + c('red', '불참', abs, absCnt) + c('amber', '미정/미투표', [...pen, ...nov], penCnt + novCnt);
    window.setHtml('vote-team-status-container', statusHtml);
};

window.shareKakaoVoteTeam = async () => {
    if(!currentVoteTeamId) return window.showAlert("선택된 일정이 없습니다.");
    const e = (teamEvents||[]).find(x => x.id === currentVoteTeamId);
    if(!e) return window.showAlert("선택된 일정이 없습니다.");
    
    const targetDate = window.getNextRecurringDate(e);
    let att = [], lat = [], abs = [], pen = [];
    let attCount = 0, latCount = 0;
    const participants = getUniqueVoteParticipants(e, targetDate);
    participants.forEach(({ m, v, isExt, dispName: cleanName }) => {
        // [수정] 정회원 외 파트너 등급은 운동투표 공유정보에서 완전 제외
        if (m.role === '파트너' || String(m.role || '').includes('파트너')) return;

        const gCnt = (e.guestCounts && e.guestCounts[m.id]) ? (parseInt(e.guestCounts[m.id]) || 1) : 1;
        let dispName = cleanName;
        if (isExt) {
            dispName = `[외부팀] ${cleanName} (총 ${gCnt}명)`;
        } else if (gCnt > 1) {
            dispName = `${cleanName} (외 ${gCnt - 1}명)`;
        }
        
        if(v === 'attend') { att.push(dispName); attCount += gCnt; }
        else if(v === 'late') {
            const lt = window.getTeamLateTime ? window.getTeamLateTime(e, m.id, targetDate) : '';
            lat.push(lt ? `${dispName}(${lt} 도착)` : dispName);
            latCount += gCnt;
        }
        else if(v === 'absent') abs.push(dispName);
        else if(v === 'pending' || !v) pen.push(dispName);
    });

    const curLoc = (e.locationOverride && e.locationOverride[targetDate]) ? e.locationOverride[targetDate] : (e.location || '');
    const curTime = (e.timeOverride && e.timeOverride[targetDate]) ? e.timeOverride[targetDate] : (e.time || '');

    const baseUrl = window.location.origin + window.location.pathname;
    const shareUrl = `${baseUrl}?tab=vote&teamId=${e.id}`;
    
    let resultItems = [`✅ 참석(총 ${attCount}명): ${att.length ? att.join(', ') : '없음'}`];
    if(lat.length) resultItems.push(`⏰ 늦참(총 ${latCount}명): ${lat.join(', ')}`);
    if(abs.length) resultItems.push(`❌ 불참(${abs.length}명): ${abs.join(', ')}`);
    if(pen.length) resultItems.push(`❓ 미정/미투표(${pen.length}명): ${pen.join(', ')}`);

    const shareText = `🏐 [소나무 족구참석 투표결과]\n\n📌 일정: ${targetDate}${curTime ? ' ' + curTime : ''}\n🏟️ 장소: ${curLoc || e.title}\n\n${resultItems.join('\n')}\n\n👇 상세 현황 확인 및 투표하기\n${shareUrl}`;

    if (navigator.share) {
        try {
            await navigator.share({ title: '소나무 족구단 투표 현황', text: shareText, url: shareUrl });
        } catch (err) {}
    } else {
        window.copyToClipboard(shareText);
        window.showAlert("투표 결과와 링크가 복사되었습니다!\n카카오톡 등에 '붙여넣기' 해주세요.");
    }
};

window.openExternalTeamModal = () => {
    if (!currentVoteTeamId) return window.showAlert("선택된 운동 일정이 없습니다.");
    window.setVal('input-ext-team-name', '');
    window.setVal('input-ext-team-count', '4');
    window.setVal('select-ext-team-status', 'attend');
    const modal = window.$('external-team-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        if (window.lucide) window.lucide.createIcons();
        window.$('input-ext-team-name')?.focus();
    }
};

window.closeExternalTeamModal = () => {
    const modal = window.$('external-team-modal');
    if (modal) {
        modal.classList.remove('flex');
        modal.classList.add('hidden');
    }
};

window.submitExternalTeam = async () => {
    const teamId = (typeof currentVoteTeamId !== 'undefined' && currentVoteTeamId) ? currentVoteTeamId : (window.$('vote-team-select') ? window.$('vote-team-select').value : null);
    if (!teamId) return window.showAlert("선택된 운동 일정이 없습니다. 일정을 먼저 선택해주세요.");
    
    const nameEl = window.$('input-ext-team-name');
    const teamName = nameEl ? nameEl.value.trim() : '';
    const countEl = window.$('input-ext-team-count');
    const count = countEl ? (parseInt(countEl.value) || 4) : 4;
    const statusEl = window.$('select-ext-team-status');
    const status = statusEl ? statusEl.value : 'attend';

    if (!teamName) {
        window.showAlert("외부팀 이름을 입력해주세요.");
        if (nameEl) nameEl.focus();
        return;
    }
    if (count < 1) {
        window.showAlert("참석 인원수는 1명 이상이어야 합니다.");
        return;
    }

    await window.addExternalTeamToVote(teamId, teamName, count, status);
    window.closeExternalTeamModal();
};

window.addExternalTeamToVote = async (teamId, teamName, count, status = 'attend') => {
    if (window.isSavingData) return;
    window.isSavingData = true;
    try {
        const extId = 'ext_team_' + Date.now();
        const fullName = '[외부팀] ' + teamName;
        const targetDate = window.getNextRecurringDate((teamEvents||[]).find(x=>x.id===teamId) || {});

        await db.runTransaction(async tx => {
            const docS = await tx.get(docSports);
            if (!docS.exists) throw "DB Error";
            const sD = docS.data();
            const evts = sD.teamEvents || [];
            const targetE = evts.find(x => x.id === teamId);
            if (!targetE) throw "일정을 찾을 수 없습니다.";

            const td = window.getTodayString();
            if (targetE.repeatMode && targetE.repeatMode !== 'none' && targetE.date && targetE.date < td && targetDate && targetDate >= td) {
                if (!targetE.pastVotes) targetE.pastVotes = {};
                if (!targetE.pastVDates) targetE.pastVDates = {};
                const oldVotes = {};
                const oldVDates = {};
                Object.keys(targetE.votes || {}).forEach(k => {
                    if (targetE.vDate && targetE.vDate[k] !== targetDate) {
                        oldVotes[k] = targetE.votes[k];
                        oldVDates[k] = targetE.vDate[k];
                        delete targetE.votes[k];
                        delete targetE.vDate[k];
                    }
                });
                if (Object.keys(oldVotes).length > 0) {
                    targetE.pastVotes[targetE.date] = oldVotes;
                    targetE.pastVDates[targetE.date] = oldVDates;
                }
                targetE.date = targetDate;
            }

            if (!targetE.votes) targetE.votes = {};
            if (!targetE.vDate) targetE.vDate = {};
            if (!targetE.guestNames) targetE.guestNames = {};
            if (!targetE.guestCounts) targetE.guestCounts = {};

            targetE.guestNames[extId] = fullName;
            targetE.guestCounts[extId] = count;
            targetE.votes[extId] = status;
            targetE.vDate[extId] = targetDate || targetE.date;

            tx.update(docSports, { teamEvents: evts, updatedAt: new Date().toISOString() });
        });

        const localE = (teamEvents||[]).find(x => x.id === teamId);
        if (localE) {
            if (!localE.votes) localE.votes = {};
            if (!localE.vDate) localE.vDate = {};
            if (!localE.guestNames) localE.guestNames = {};
            if (!localE.guestCounts) localE.guestCounts = {};
            localE.guestNames[extId] = fullName;
            localE.guestCounts[extId] = count;
            localE.votes[extId] = status;
            localE.vDate[extId] = targetDate || localE.date;
        }

        window.showToast(`[외부팀] ${teamName} (${count}명) 등록 완료!`);
        window.renderVoteTeam();
    } catch (err) {
        console.error("Add external team error:", err);
        window.showAlert(typeof err === 'string' ? err : "외부팀 등록 중 오류가 발생했습니다.");
    } finally {
        window.isSavingData = false;
    }
};

window.updateVoteTeamGuestCount = async (teamId, guestId, count) => {
    const num = parseInt(count) || 1;
    if (window.isSavingData) return;
    window.isSavingData = true;
    try {
        await db.runTransaction(async tx => {
            const docS = await tx.get(docSports);
            if (!docS.exists) throw "DB Error";
            const sD = docS.data();
            const evts = sD.teamEvents || [];
            const targetE = evts.find(x => x.id === teamId);
            if (!targetE) throw "일정을 찾을 수 없습니다.";

            if (!targetE.guestCounts) targetE.guestCounts = {};
            targetE.guestCounts[guestId] = num;

            tx.update(docSports, { teamEvents: evts, updatedAt: new Date().toISOString() });
        });

        const localE = (teamEvents||[]).find(x => x.id === teamId);
        if (localE) {
            if (!localE.guestCounts) localE.guestCounts = {};
            localE.guestCounts[guestId] = num;
        }

        window.showToast(`인원수가 ${num}명으로 변경되었습니다.`);
        window.renderVoteTeam();
    } catch (err) {
        console.error("Update guest count error:", err);
        window.showAlert("인원수 변경 중 오류가 발생했습니다.");
    } finally {
        window.isSavingData = false;
    }
};

window.removeExternalTeamFromVote = async (teamId, guestId) => {
    window.showConfirm("해당 외부팀/초청선수를 투표 목록에서 삭제하시겠습니까?", async () => {
        if (window.isSavingData) return;
        window.isSavingData = true;
        try {
            await db.runTransaction(async tx => {
                const docS = await tx.get(docSports);
                if (!docS.exists) throw "DB Error";
                const sD = docS.data();
                const evts = sD.teamEvents || [];
                const targetE = evts.find(x => x.id === teamId);
                if (!targetE) throw "일정을 찾을 수 없습니다.";

                if (targetE.guestNames) delete targetE.guestNames[guestId];
                if (targetE.guestCounts) delete targetE.guestCounts[guestId];
                if (targetE.votes) delete targetE.votes[guestId];
                if (targetE.vDate) delete targetE.vDate[guestId];

                tx.update(docSports, { teamEvents: evts, updatedAt: new Date().toISOString() });
            });

            const localE = (teamEvents||[]).find(x => x.id === teamId);
            if (localE) {
                if (localE.guestNames) delete localE.guestNames[guestId];
                if (localE.guestCounts) delete localE.guestCounts[guestId];
                if (localE.votes) delete localE.votes[guestId];
                if (localE.vDate) delete localE.vDate[guestId];
            }

            window.showToast("삭제되었습니다.");
            window.renderVoteTeam();
        } catch (err) {
            console.error("Remove external team error:", err);
            window.showAlert("삭제 처리 중 오류가 발생했습니다.");
        } finally {
            window.isSavingData = false;
        }
    });
};
window.changeVoteTeam = () => { currentVoteTeamId=window.$('vote-team-select').value; window.renderVoteTeam(); };

// [추가] 운동투표 탭에서 일정 장소/시간 바로 수정하기
window.saveVoteTeamEdit = async () => {
    if (!currentVoteTeamId) return;
    if (!window.isVotingAdmin()) return window.showAlert("수정 권한이 없습니다.");
    
    const loc = window.getVal('vote-team-edit-location').trim();
    const time = window.getVal('vote-team-edit-time').trim();
    
    if (window.isSavingData) return; window.isSavingData = true;
    try {
        await db.runTransaction(async tx => {
            const docS = await tx.get(docSports);
            if (!docS.exists) throw "DB Error";
            const d = docS.data();
            const evts = d.teamEvents || [];
            const targetE = evts.find(x => x.id === currentVoteTeamId);
            if (!targetE) throw "일정을 찾을 수 없습니다.";
            
            const targetDate = window.getNextRecurringDate(targetE);
            if (!targetE.locationOverride) targetE.locationOverride = {};
            if (!targetE.timeOverride) targetE.timeOverride = {};
            
            targetE.locationOverride[targetDate] = loc;
            targetE.timeOverride[targetDate] = time;
            
            tx.update(docSports, { teamEvents: evts, updatedAt: new Date().toISOString() });
            window.teamEvents = evts;
        });
        window.showToast("해당 날짜의 장소와 시간이 성공적으로 변경되었습니다.");
        window.renderVoteTeam(); // 화면 갱신
    } catch (err) {
        console.error(err);
        window.showAlert(typeof err === 'string' ? err : "수정 중 오류가 발생했습니다.");
    } finally {
        window.isSavingData = false;
    }
};

// [공통 헬퍼] 운동 일정 투표 변이 적용 (반복 일정 롤오버, 과거 투표 아카이빙/복원, 종료 스냅샷 부모 동기화)
window._applyTeamEventVoteMutation = (evts, { targetId, uid, choice, vDate, lateTime = null, isProxy = false, proxyName = '관리자' }) => {
    const targetE = (evts || []).find(x => x.id === targetId);
    if (!targetE) return null;

    if (!targetE.votes) targetE.votes = {};
    if (!targetE.vDate) targetE.vDate = {};
    if (!targetE.lateTimes) targetE.lateTimes = {};
    if (isProxy && !targetE.proxyVotes) targetE.proxyVotes = {};

    const td = window.getTodayString();
    const nxtDate = (vDate && vDate !== 'undefined') ? vDate : (targetE.dDate || window.getNextRecurringDate(targetE) || targetE.date);

    // 반복 일정이 이전 회차에 머물러 있거나 다른 날짜 투표가 남아있다면 과거 투표를 아카이빙하고 date를 nxtDate로 최신화
    const hasStaleVotes = Object.keys(targetE.votes).some(k => {
        const vd = (targetE.vDate && targetE.vDate[k]) ? targetE.vDate[k] : targetE.date;
        return vd !== nxtDate;
    });
    if ((targetE.repeatMode && targetE.repeatMode !== 'none' && targetE.date && targetE.date < td && nxtDate && nxtDate >= td) || hasStaleVotes) {
        if (!targetE.pastVotes) targetE.pastVotes = {};
        if (!targetE.pastVDates) targetE.pastVDates = {};
        if (!targetE.pastLateTimes) targetE.pastLateTimes = {};
        const oldVotesByDate = {};
        const oldVDatesByDate = {};
        const oldLateTimesByDate = {};
        Object.keys(targetE.votes).forEach(k => {
            const itemVDate = (targetE.vDate && targetE.vDate[k]) ? targetE.vDate[k] : targetE.date;
            if (itemVDate !== nxtDate) {
                if (!oldVotesByDate[itemVDate]) { oldVotesByDate[itemVDate] = {}; oldVDatesByDate[itemVDate] = {}; oldLateTimesByDate[itemVDate] = {}; }
                oldVotesByDate[itemVDate][k] = targetE.votes[k];
                oldVDatesByDate[itemVDate][k] = itemVDate;
                if (targetE.lateTimes && targetE.lateTimes[k]) {
                    oldLateTimesByDate[itemVDate][k] = targetE.lateTimes[k];
                    delete targetE.lateTimes[k];
                }
                delete targetE.votes[k];
                if (targetE.vDate) delete targetE.vDate[k];
            }
        });
        Object.keys(oldVotesByDate).forEach(dKey => {
            targetE.pastVotes[dKey] = { ...(targetE.pastVotes[dKey] || {}), ...oldVotesByDate[dKey] };
            targetE.pastVDates[dKey] = { ...(targetE.pastVDates[dKey] || {}), ...oldVDatesByDate[dKey] };
            if (Object.keys(oldLateTimesByDate[dKey] || {}).length > 0) {
                targetE.pastLateTimes[dKey] = { ...(targetE.pastLateTimes[dKey] || {}), ...oldLateTimesByDate[dKey] };
            }
        });
        if (targetE.pastVotes[nxtDate]) {
            Object.assign(targetE.votes, targetE.pastVotes[nxtDate]);
            if (targetE.pastVDates && targetE.pastVDates[nxtDate]) Object.assign(targetE.vDate, targetE.pastVDates[nxtDate]);
            if (targetE.pastLateTimes && targetE.pastLateTimes[nxtDate]) Object.assign(targetE.lateTimes, targetE.pastLateTimes[nxtDate]);
            delete targetE.pastVotes[nxtDate];
            if (targetE.pastVDates) delete targetE.pastVDates[nxtDate];
            if (targetE.pastLateTimes) delete targetE.pastLateTimes[nxtDate];
        }
        targetE.date = nxtDate;
    } else if (!targetE.isFinished && (targetE.date >= td || targetE.date === td)) {
        if (targetE.pastVotes && targetE.pastVotes[targetE.date]) {
            Object.assign(targetE.votes, targetE.pastVotes[targetE.date]);
            if (targetE.pastVDates && targetE.pastVDates[targetE.date]) Object.assign(targetE.vDate, targetE.pastVDates[targetE.date]);
            if (targetE.pastLateTimes && targetE.pastLateTimes[targetE.date]) Object.assign(targetE.lateTimes, targetE.pastLateTimes[targetE.date]);
        }
    }

    if (isProxy && !choice) {
        delete targetE.votes[uid];
        delete targetE.vDate[uid];
        if (targetE.lateTimes) delete targetE.lateTimes[uid];
        if (targetE.proxyVotes) delete targetE.proxyVotes[uid];
    } else {
        targetE.votes[uid] = choice;
        targetE.vDate[uid] = nxtDate;
        if (choice === 'late') {
            if (lateTime) targetE.lateTimes[uid] = lateTime;
            else if (lateTime === '') delete targetE.lateTimes[uid];
        } else if (targetE.lateTimes) {
            delete targetE.lateTimes[uid];
        }
        if (isProxy) {
            if (choice === 'pending') delete targetE.proxyVotes[uid];
            else targetE.proxyVotes[uid] = proxyName;
        } else if (targetE.proxyVotes) {
            delete targetE.proxyVotes[uid];
        }
    }

    // [마일리지 누락 수정] 종료된 복사본이라면 부모의 pastVotes에도 투표 내역 동기화
    if (targetE.isFinished && targetE.originalId) {
        const parent = evts.find(p => p.id === targetE.originalId);
        if (parent && parent.pastVotes && parent.pastVotes[targetE.date]) {
            if (isProxy && !choice) {
                delete parent.pastVotes[targetE.date][uid];
                if (parent.pastVDates && parent.pastVDates[targetE.date]) {
                    delete parent.pastVDates[targetE.date][uid];
                }
            } else {
                parent.pastVotes[targetE.date][uid] = choice;
                if (!parent.pastVDates) parent.pastVDates = {};
                if (!parent.pastVDates[targetE.date]) parent.pastVDates[targetE.date] = {};
                parent.pastVDates[targetE.date][uid] = targetE.vDate[uid];
            }
        }
    }
    return targetE;
};

window.getPendingVoteCount = () => {
    const uid = sessionStorage.getItem('sonamu_user_id');
    const role = sessionStorage.getItem('sonamu_user_role');
    if (!uid || uid === 'null' || uid === 'master' || role === 'guest') return 0;

    const td = window.getTodayString();
    let count = 0;

    // 1. 운동 참석 투표 (오늘 이후 예정 일정)
    const activeTeamEvents = (teamEvents || [])
        .map(e => ({ ...e, dDate: window.getNextRecurringDate(e) }))
        .filter(e => !e.isFinished && (e.dDate || e.date) >= td);
    activeTeamEvents.forEach(ev => {
        const curDate = ev.dDate || ev.date;
        let v = ev.votes && ev.votes[uid];
        if (!v && ev.pastVotes && ev.pastVotes[curDate]) v = ev.pastVotes[curDate][uid];
        const vd = (ev.vDate && ev.vDate[uid]) ? ev.vDate[uid] : ((ev.pastVDates && ev.pastVDates[curDate] && ev.pastVDates[curDate][uid]) ? ev.pastVDates[curDate][uid] : curDate);
        if (vd !== curDate) v = null;
        const vClean = v ? String(v).replace('_p', '') : '';
        if (!vClean || vClean === 'pending' || vClean === '미정') count++;
    });

    if (role !== '파트너') {
        // 2. 소나무 회원투표
        (posts || []).forEach(p => {
            if (p.isEvent && (p.endDate ? p.endDate >= td : p.date >= td)) {
                const v = p.votes && p.votes[uid];
                const vArr = Array.isArray(v) ? v : (v ? [v] : []);
                if (vArr.length === 0 || (vArr.length === 1 && vArr[0] === '미정')) count++;
            }
            // 3. 무기명 투표
            if (p.isAnon && (p.endDate ? p.endDate >= td : p.date >= td)) {
                const voted = (p.voters && p.voters[uid]) || (p.votes && p.votes[uid] && p.votes[uid] !== '미정');
                if (!voted) count++;
            }
        });
    }
    return count;
};

window.updatePendingVoteNavBadge = () => {
    const tabVote = document.getElementById('tab-vote');
    if (!tabVote) return;
    const pendingCount = window.getPendingVoteCount();
    if (pendingCount > 0) {
        tabVote.classList.add('vote-pending-blink');
        tabVote.setAttribute('title', `미참여 투표 ${pendingCount}건이 있습니다`);
    } else {
        tabVote.classList.remove('vote-pending-blink');
        tabVote.removeAttribute('title');
    }
};

// 현재 활성화된 탭/서브탭만 선별적으로 갱신하여 불필요한 백그라운드 DOM 재렌더링 방지
window._refreshActiveVoteTab = (preferredSubTab = null) => {
    if (typeof window.updatePendingVoteNavBadge === 'function') window.updatePendingVoteNavBadge();
    const activeTab = document.querySelector('.tab-content.active')?.id;
    if (!activeTab || activeTab === 'dashboard') {
        window.updateDashboard();
    } else if (activeTab === 'vote') {
        if (preferredSubTab === 'event' && typeof window.renderVoteEvent === 'function') {
            window.renderVoteEvent();
        } else if (preferredSubTab === 'anon' && typeof window.renderVoteAnon === 'function') {
            window.renderVoteAnon();
        } else if (typeof window.renderVote === 'function') {
            window.renderVote();
        }
    } else if (activeTab === 'member-mgmt') {
        if (window.$('member-activities-view') && !window.$('member-activities-view').classList.contains('hidden')) {
            if (typeof window.renderActivities === 'function') window.renderActivities();
        }
    }
    if (typeof window.scheduleLucideIcons === 'function') window.scheduleLucideIcons();
};

window._refreshTeamVoteUIs = () => {
    window._refreshActiveVoteTab('team');
};

window._voteTxQueue = Promise.resolve();

window._executeTeamVote = ({ targetId, uid, choice, vDate, lateTime = null, isProxy, proxyName, toastMsg, errorMsg }) => {
    // 1. 낙관적 UI 즉시 반영 (클릭 즉시 화면 갱신, 실패 시 백업으로 롤백)
    const prevEventsSnapshot = JSON.parse(JSON.stringify(teamEvents || []));
    const optimisticTarget = window._applyTeamEventVoteMutation(teamEvents, { targetId, uid, choice, vDate, lateTime, isProxy, proxyName });
    if (optimisticTarget) {
        window.teamEvents = teamEvents;
        window.showToast(toastMsg);
        window._refreshTeamVoteUIs();
    }

    // 2. 서버 트랜잭션을 직렬 큐로 실행하여 빠른 연속 클릭 누락 및 동시 투표 충돌 방지
    const runTask = window._voteTxQueue.then(async () => {
        let updatedEvts = null;
        try {
            await db.runTransaction(async (tx) => {
                // docSports와 docMembers만 병렬 조회 (docBoard 불필요 조회 제거)
                const [docS, docM] = await Promise.all([tx.get(docSports), tx.get(docMembers)]);
                if (!docS.exists || !docM.exists) return;

                const sD = docS.data();
                const evts = sD.teamEvents || [];
                const targetE = window._applyTeamEventVoteMutation(evts, { targetId, uid, choice, vDate, lateTime, isProxy, proxyName });
                if (targetE) {
                    const nowIso = new Date().toISOString();
                    tx.update(docSports, { teamEvents: evts, updatedAt: nowIso });
                    updatedEvts = evts;

                    const mD = docM.data();
                    const membersList = mD.members || [];
                    const targetM = membersList.find(x => x.id === uid);
                    if (targetM) {
                        if (!isProxy) targetM.lastLogin = window.getTodayString();
                        targetM.score = window.getMemberCalculatedScore(targetM, evts, (typeof posts !== 'undefined' ? posts : []) || []);
                        tx.update(docMembers, { members: membersList, updatedAt: nowIso });
                    }
                }
            });
            if (updatedEvts) {
                teamEvents = updatedEvts;
                window.teamEvents = updatedEvts;
                window._refreshTeamVoteUIs();
            }
        } catch(e) {
            console.error(isProxy ? "Proxy Vote Error:" : "Vote Error:", e);
            teamEvents = prevEventsSnapshot;
            window.teamEvents = prevEventsSnapshot;
            window._refreshTeamVoteUIs();
            window.showAlert(errorMsg);
        }
    });
    window._voteTxQueue = runTask.catch(() => {});
    return runTask;
};

window.getTeamLateTime = (e, uid, targetDate) => {
    if (!e || !uid) return '';
    if (targetDate && e.pastLateTimes && e.pastLateTimes[targetDate] && e.pastLateTimes[targetDate][uid]) {
        return e.pastLateTimes[targetDate][uid];
    }
    if (e.lateTimes && e.lateTimes[uid]) {
        const vd = (e.vDate && e.vDate[uid]) ? e.vDate[uid] : (e.date || targetDate);
        if (!targetDate || vd === targetDate) return e.lateTimes[uid];
    }
    return '';
};

window._lateArrivalModalCtx = null;

window._parseStartTimeToMinutes = (timeStr) => {
    if (!timeStr) return null;
    const s = String(timeStr);
    const hm = s.match(/(\d{1,2})\s*:\s*(\d{2})/);
    if (hm) {
        let h = parseInt(hm[1], 10);
        const m = parseInt(hm[2], 10);
        if (s.includes('오후') && h < 12) h += 12;
        if (h >= 0 && h <= 23 && m >= 0 && m <= 59) return h * 60 + m;
    }
    const ko = s.match(/(오전|오후)?\s*(\d{1,2})\s*시(?:\s*(\d{1,2})\s*분)?/);
    if (ko) {
        let h = parseInt(ko[2], 10);
        const m = ko[3] ? parseInt(ko[3], 10) : 0;
        if (ko[1] === '오후' && h < 12) h += 12;
        if (h >= 0 && h <= 23 && m >= 0 && m <= 59) return h * 60 + m;
    }
    return null;
};

window._fmtMinutesToHHMM = (totalMins) => {
    const wrapped = ((totalMins % 1440) + 1440) % 1440;
    const hh = String(Math.floor(wrapped / 60)).padStart(2, '0');
    const mm = String(wrapped % 60).padStart(2, '0');
    return `${hh}:${mm}`;
};

window.openLateArrivalModal = ({ targetId, vDate, currentLateTime = '', subtitle = '', onConfirm }) => {
    const modal = window.$('late-arrival-modal');
    const quickBox = window.$('late-arrival-quick-btns');
    const input = window.$('late-arrival-time-input');
    const subEl = window.$('late-arrival-subtitle');
    if (!modal || !quickBox || !input) {
        if (typeof onConfirm === 'function') onConfirm('');
        return;
    }

    const evt = (teamEvents || []).find(x => x.id === targetId);
    const nxtDate = vDate || (evt ? (evt.dDate || window.getNextRecurringDate(evt) || evt.date) : '');
    const curTimeStr = evt ? ((evt.timeOverride && nxtDate && evt.timeOverride[nxtDate]) ? evt.timeOverride[nxtDate] : (evt.time || '')) : '';
    const startMins = window._parseStartTimeToMinutes(curTimeStr);

    const presets = startMins !== null
        ? [30, 60, 90, 120, 150, 180].map(offset => ({
            time: window._fmtMinutesToHHMM(startMins + offset),
            sub: `+${offset >= 60 ? (offset % 60 === 0 ? `${offset / 60}시간` : `${Math.floor(offset / 60)}시간30분`) : `${offset}분`}`
        }))
        : ['10:00', '10:30', '11:00', '20:00', '20:30', '21:00'].map(t => ({ time: t, sub: '도착' }));

    const initTime = currentLateTime || presets[0].time;
    input.value = initTime;
    if (subEl) subEl.innerText = subtitle || (curTimeStr ? `운동 시작(${curTimeStr}) 이후 도착시간을 선택하세요` : '늦참 시 예상 도착시간을 선택하세요');

    const renderPresets = () => {
        quickBox.innerHTML = presets.map(p => {
            const active = input.value === p.time;
            const cls = active
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                : 'bg-slate-50 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 border-slate-200 dark:border-white/10 hover:bg-indigo-50 dark:hover:bg-indigo-950/40';
            return `<button type="button" onclick="window._selectLateArrivalPreset('${p.time}')" class="py-2.5 px-2 rounded-xl border text-center transition-all active:scale-95 ${cls}">
                <div class="text-sm font-black">${p.time}</div>
                <div class="text-[10px] font-bold ${active ? 'text-indigo-100' : 'text-slate-400 dark:text-zinc-400'}">${p.sub}</div>
            </button>`;
        }).join('');
    };

    window._lateArrivalModalCtx = { onConfirm, renderPresets };
    input.oninput = renderPresets;
    renderPresets();

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (window.lucide) window.lucide.createIcons();
};

window._selectLateArrivalPreset = (timeStr) => {
    const input = window.$('late-arrival-time-input');
    if (input) input.value = timeStr;
    if (window._lateArrivalModalCtx && window._lateArrivalModalCtx.renderPresets) {
        window._lateArrivalModalCtx.renderPresets();
    }
};

window.closeLateArrivalModal = () => {
    const modal = window.$('late-arrival-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
    window._lateArrivalModalCtx = null;
};

window.confirmLateArrivalModal = (isUndecided = false) => {
    const ctx = window._lateArrivalModalCtx;
    const input = window.$('late-arrival-time-input');
    const selectedTime = isUndecided ? '' : ((input && input.value) ? input.value.trim() : '');
    window.closeLateArrivalModal();
    if (ctx && typeof ctx.onConfirm === 'function') {
        ctx.onConfirm(selectedTime);
    }
};

window.castVoteTeam = async (t, eid, vDate, lateTime = null) => { 
    const uid = sessionStorage.getItem('sonamu_user_id');
    if(!uid || uid === 'null') {
        return window.showAlert("로그인이 필요한 서비스입니다.\n먼저 로그인 후 투표해주세요.");
    }
    if(uid === 'master') return window.showAlert("마스터 계정은 투표할 수 없습니다."); 
    
    if (eid) window.currentVoteTeamId = eid;
    const targetId = eid || (typeof currentVoteTeamId !== 'undefined' ? currentVoteTeamId : null);
    if(!targetId) return;

    if (t === 'late' && lateTime === null) {
        const evt = (teamEvents || []).find(x => x.id === targetId);
        const nxtDate = (vDate && vDate !== 'undefined') ? vDate : (evt ? (evt.dDate || window.getNextRecurringDate(evt) || evt.date) : '');
        const existingLt = window.getTeamLateTime(evt, uid, nxtDate);
        return window.openLateArrivalModal({
            targetId,
            vDate: nxtDate,
            currentLateTime: existingLt,
            onConfirm: (pickedTime) => window.castVoteTeam('late', targetId, nxtDate, pickedTime)
        });
    }

    return window._executeTeamVote({
        targetId, uid, choice: t, vDate, lateTime, isProxy: false,
        toastMsg: t === 'late' && lateTime ? `투표 완료 (${lateTime} 도착)` : "투표 완료",
        errorMsg: "투표 처리 중 오류가 발생했습니다. 다시 시도해주세요."
    });
};

window.castVoteForTeam = async (u, t, eid, lateTime = null) => { 
    if(!window.isVotingAdmin()) { window.showAlert("권한이 없습니다."); return; }
    const targetId = eid || (typeof currentVoteTeamId !== 'undefined' ? currentVoteTeamId : null);
    if(!targetId) return;

    if (t === 'late' && lateTime === null) {
        const evt = (teamEvents || []).find(x => x.id === targetId);
        const nxtDate = evt ? (evt.dDate || window.getNextRecurringDate(evt) || evt.date) : '';
        const targetMember = (members || []).find(m => m.id === u);
        const existingLt = window.getTeamLateTime(evt, u, nxtDate);
        return window.openLateArrivalModal({
            targetId,
            vDate: nxtDate,
            currentLateTime: existingLt,
            subtitle: `${targetMember ? targetMember.name + ' 회원 ' : ''}예상 도착시간 선택`,
            onConfirm: (pickedTime) => window.castVoteForTeam(u, 'late', targetId, pickedTime)
        });
    }

    const proxyName = sessionStorage.getItem('sonamu_user_name') || '관리자';
    return window._executeTeamVote({
        targetId, uid: u, choice: t, lateTime, isProxy: true, proxyName,
        toastMsg: t === 'late' && lateTime ? `대리 투표 완료 (${lateTime} 도착)` : "대리 투표 완료",
        errorMsg: "대리 투표 처리 중 오류가 발생했습니다."
    });
};

window.renderVoteEvent = () => {
    const td = window.getTodayString();
    const l = (posts||[]).filter(p=>p.isEvent).sort((a,b)=>String(a.eventDate||a.date).localeCompare(String(b.eventDate||b.date)));
    if(!l.length) {
        window.setHtml('vote-event-select','<option value="">회원 투표 없음</option>');
        window.setHtml('vote-event-action-container','');
        window.setHtml('vote-event-status-container','<div class="col-span-full py-6 text-center text-slate-600 font-black">공지게시판에서 회원 투표를 생성해주세요.</div>');
        const kbtn = window.$('btn-kakao-share-event'); if(kbtn) { kbtn.classList.add('hidden'); kbtn.classList.remove('flex'); }
        const abtn = window.$('btn-add-event-guest'); if(abtn) { abtn.classList.add('hidden'); abtn.classList.remove('flex'); }
        return;
    }
    
    const endedPosts = l.filter(e => e.endDate ? e.endDate < td : (e.eventDate || e.date) < td);
    const activePosts = l.filter(e => !l.find(x => x.id === e.id && (x.endDate ? x.endDate < td : (x.eventDate || x.date) < td)) || e.id === currentVotePostId);

    window.setHtml('vote-event-select', activePosts.map(e=> {
        const isEnded = e.endDate && e.endDate < td;
        return `<option value="${e.id}">${isEnded ? '[종료] ' : ''}${e.eventDate||e.date} | ${window.escapeHtml(e.title)}</option>`;
    }).join(''));
    
    // [UI] 종료된 투표 리스트 렌더링
    window.setHtml('ended-vote-count', endedPosts.length);
    const endedListHtml = endedPosts.length ? [...endedPosts].reverse().slice(0, 15).map(e => `
        <div class="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-100 rounded-2xl hover:bg-slate-100 transition-all cursor-pointer group" onclick="currentVotePostId='${e.id}'; window.renderVoteEvent(); window.$('vote-event-view').scrollIntoView({behavior:'smooth', block:'start'});">
            <div class="flex flex-col gap-0.5">
                <span class="text-xs font-black text-slate-700 group-hover:text-indigo-700 transition-colors">${window.escapeHtml(e.title)}</span>
                <span class="text-[9px] text-slate-400 font-bold">${e.eventDate||e.date} 마감</span>
            </div>
            <div class="flex items-center gap-2">
                <span class="text-[9px] bg-white border border-slate-200 px-1.5 py-0.5 rounded-lg text-slate-500 font-bold">${Object.keys(e.votes||{}).length}명 투표</span>
                <i data-lucide="bar-chart-2" class="w-3.5 h-3.5 text-slate-300 group-hover:text-indigo-400"></i>
            </div>
        </div>
    `).join('') : '<div class="text-center py-6 text-slate-400 text-xs font-bold">이미 종료된 투표가 없습니다.</div>';
    window.setHtml('ended-vote-list-container', endedListHtml);

    if(!currentVotePostId || !l.some(e=>e.id===currentVotePostId)) { 
        const tEvt = activePosts.find(e=>(e.eventDate||e.date)>=td); 
        currentVotePostId = tEvt?tEvt.id:(activePosts.length ? activePosts[0].id : null); 
    }
    window.setVal('vote-event-select', currentVotePostId);
    
    const e = l.find(x=>x.id===currentVotePostId); if(!e) return; 
    if(!e.votes) e.votes={};
    if(!e.guestCounts) e.guestCounts={};
    if(!e.guestNames) e.guestNames={};
    
    const kbtn = window.$('btn-kakao-share-event');
    const abtn = window.$('btn-add-event-guest');
    if(kbtn) { if(window.isVotingAdmin()) { kbtn.classList.remove('hidden'); kbtn.classList.add('flex'); } else { kbtn.classList.add('hidden'); kbtn.classList.remove('flex'); } }
    if(abtn) { if(window.isVotingAdmin()) { abtn.classList.remove('hidden'); abtn.classList.add('flex'); } else { abtn.classList.add('hidden'); abtn.classList.remove('flex'); } }

    const uid = sessionStorage.getItem('sonamu_user_id'), isA = window.isVotingAdmin();
    const opts = e.eventOptions || ['참석', '불참', '미정'];
    const isEnded = e.endDate && e.endDate < td;
    
    let btnHtml = '';
    if (isEnded) {
        btnHtml = `<div class="col-span-full py-3.5 text-center text-slate-500 font-black bg-slate-100 rounded-2xl border border-slate-300 flex items-center justify-center gap-2">
            <i data-lucide="lock" class="w-4 h-4 text-slate-400"></i>
            <span>마감 기한이 지난 투표입니다. ${isA ? '<span class="text-indigo-600 ml-1 font-black">(관리자 수정 가능)</span>' : ''}</span>
        </div>`;
    } else if(uid === 'master') {
        btnHtml = '<div class="col-span-full py-4 text-center text-slate-400 font-black bg-slate-50 rounded-xl border border-slate-200">마스터 계정은 투표할 수 없습니다.</div>';
    } else {
        const myV = e.votes[uid] || [];
        const myVArray = Array.isArray(myV) ? myV : (myV ? [myV] : []);
        const myCount = (e.guestCounts && e.guestCounts[uid]) ? (parseInt(e.guestCounts[uid]) || 1) : 1;
        const hasVoted = myVArray.length > 0;

        const styles = [
            { sel: 'bg-green-500 border-green-500 text-white shadow-[0_4px_15px_rgba(34,197,94,0.4)] transform scale-[1.02]', unsel: 'bg-white border-green-200 text-green-600 hover:bg-green-50', cir: 'border-green-300' },
            { sel: 'bg-blue-500 border-blue-500 text-white shadow-[0_4px_15px_rgba(59,130,246,0.4)] transform scale-[1.02]', unsel: 'bg-white border-blue-200 text-blue-600 hover:bg-blue-50', cir: 'border-blue-300' },
            { sel: 'bg-amber-500 border-amber-500 text-white shadow-[0_4px_15px_rgba(245,158,11,0.4)] transform scale-[1.02]', unsel: 'bg-white border-amber-200 text-amber-600 hover:bg-amber-50', cir: 'border-amber-300' },
            { sel: 'bg-purple-500 border-purple-500 text-white shadow-[0_4px_15px_rgba(168,85,247,0.4)] transform scale-[1.02]', unsel: 'bg-white border-purple-200 text-purple-600 hover:bg-purple-50', cir: 'border-purple-300' },
            { sel: 'bg-rose-500 border-rose-500 text-white shadow-[0_4px_15px_rgba(244,63,94,0.4)] transform scale-[1.02]', unsel: 'bg-white border-rose-200 text-rose-600 hover:bg-rose-50', cir: 'border-rose-300' }
        ];
        const btnBase = "py-4 md:py-5 rounded-2xl font-black transition-all duration-200 flex items-center justify-center gap-2.5 border-2 w-full text-base sm:text-lg btn-touch whitespace-normal break-words";
        const checkIcon = `<svg class="w-6 h-6 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg>`;
        
        const optionButtons = opts.map((opt, idx) => {
            const isSel = myVArray.includes(opt);
            const st = styles[idx % styles.length];
            const iconHtml = isSel ? checkIcon : `<div class="w-5 h-5 rounded-full border-[2.5px] ${st.cir} shrink-0"></div>`;
            return `<button onclick="window.castVoteEvent('${window.escapeHtml(opt)}')" class="${btnBase} ${isSel ? st.sel : st.unsel}">${iconHtml}<span class="text-left leading-tight">${window.escapeHtml(opt)}</span></button>`;
        }).join('');

        // [NEW] 본인 포함 참석 인원 설정 UI (가족동반)
        const countControl = hasVoted ? `
            <div class="col-span-full bg-slate-50/80 border border-slate-200 p-4 rounded-2xl mt-2 flex flex-col sm:flex-row justify-between items-center gap-3">
                <div class="flex items-center gap-2">
                    <div class="p-2 rounded-xl bg-emerald-100 text-emerald-600"><i data-lucide="users" class="w-4 h-4"></i></div>
                    <div>
                        <div class="text-xs font-black text-slate-800">참석 인원수 설정 (가족/동반자 포함)</div>
                        <div class="text-[10px] font-bold text-slate-400">${myCount > 1 ? `본인 1명 + 동반 가족 ${myCount - 1}명` : '본인 1명 참석'}</div>
                    </div>
                </div>
                <div class="flex items-center gap-2">
                    <button onclick="window.updateMyEventGuestCount(-1)" class="w-9 h-9 rounded-xl bg-white border border-slate-300 font-black text-slate-700 btn-touch flex items-center justify-center hover:bg-slate-100 text-base shadow-sm">-</button>
                    <span class="text-sm font-black text-emerald-700 bg-white px-3.5 py-1.5 rounded-xl border border-emerald-200 min-w-[90px] text-center shadow-inner">총 ${myCount}명 ${myCount > 1 ? `<span class="text-[10px] text-emerald-500 font-bold block">(외 ${myCount-1}명)</span>` : ''}</span>
                    <button onclick="window.updateMyEventGuestCount(1)" class="w-9 h-9 rounded-xl bg-white border border-slate-300 font-black text-slate-700 btn-touch flex items-center justify-center hover:bg-slate-100 text-base shadow-sm">+</button>
                </div>
            </div>
        ` : '';

        btnHtml = `<div class="flex flex-col sm:grid sm:grid-cols-2 lg:grid-cols-${Math.min(opts.length, 4)} gap-3 md:gap-4 mb-3">${optionButtons}</div>${countControl}`;
    }
    window.setHtml('vote-event-action-container', btnHtml);
    
    const excludeRoles = ['준회원', '파트너', '비회원', '게스트', '신입', '신입회원', '휴면', '초청선수', '용병'];
    const targetMembers = window.getSortedMembers().filter(m=>!excludeRoles.includes(m.role));
    
    const allAttendees = [...targetMembers];
    if (e.guestNames) {
        Object.keys(e.guestNames).forEach(gid => {
            if (!allAttendees.find(x => x.id === gid)) {
                allAttendees.push({ id: gid, name: e.guestNames[gid], role: '비회원', isGuest: true });
            }
        });
    }

    const voteGroups = {};
    const voteCounts = {};
    opts.forEach(opt => { voteGroups[opt] = []; voteCounts[opt] = 0; });
    let noVotes = [];
    let noVoteCount = 0;
    
    allAttendees.forEach(m => {
        const v = e.votes[m.id];
        const vArray = Array.isArray(v) ? v : (v ? [v] : []);
        const baseVArray = vArray.map(val => String(val).replace('_p', ''));
        const gCnt = (e.guestCounts && e.guestCounts[m.id]) ? (parseInt(e.guestCounts[m.id]) || 1) : 1;
        const gText = gCnt > 1 ? `<span class="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200 ml-1 font-black">외 ${gCnt - 1}명</span>` : '';
        const guestBadge = m.isGuest ? `<span class="text-[9px] bg-purple-100 text-purple-700 border border-purple-200 px-1 py-0.5 rounded ml-1 font-black">비회원</span>` : '';
        
        // 관리자용 인원수 조절 셀렉트 (지난 투표에서도 관리자는 수정 가능)
        const countSel = isA ? `
            <select class="text-[9px] bg-slate-100 border border-slate-200 rounded px-1 py-0.5 ml-1 outline-none font-bold text-slate-700" onchange="window.updateVoteEventGuestCount('${currentVotePostId}', '${m.id}', this.value)" title="참석 총 인원수 변경">
                ${[1,2,3,4,5,6,7,8,9,10,12,15,20].map(num => `<option value="${num}" ${gCnt === num ? 'selected' : ''}>${num}명</option>`).join('')}
            </select>
        ` : '';

        // 관리자용 비회원 삭제 버튼
        const delBtn = (isA && m.isGuest) ? `
            <button onclick="window.removeGuestFromVoteEvent('${currentVotePostId}', '${m.id}')" class="text-rose-500 hover:text-rose-700 p-1 ml-1 btn-touch" title="비회원 삭제">
                <i data-lucide="trash-2" class="w-3.5 h-3.5 inline"></i>
            </button>
        ` : '';

        // 관리자용 투표 변경 셀렉트 (지난 투표에서도 관리자는 수정 가능)
        const optSel = (isA && (m.id !== uid || isEnded || m.isGuest)) ? `
            <select class="text-[9px] bg-slate-100 border border-slate-200 rounded px-1 py-0.5 ml-1 outline-none font-bold text-slate-700" onchange="window.castVoteForEvent('${m.id}',this.value); this.value='';">
                <option value="">대리/수정</option>
                <option value="CLEAR">초기화(비우기)</option>
                ${opts.map(o=>`<option value="${window.escapeHtml(o)}">${baseVArray.includes(o)?'✓ ':''}${window.escapeHtml(o)}</option>`).join('')}
            </select>
        ` : '';

        const str = `<div class="flex justify-between items-center w-full py-0.5">
            <span class="flex items-center flex-wrap"><span class="text-black dark:text-slate-100 font-black">${window.escapeHtml(m.name)}</span>${guestBadge}${gText}</span>
            <span class="flex items-center shrink-0">${countSel}${optSel}${delBtn}</span>
        </div>`;

        let voted = false;
        baseVArray.forEach(val => {
            if (opts.includes(val)) {
                voteGroups[val].push(str);
                voteCounts[val] += gCnt;
                voted = true;
            }
        });
        if (!voted) {
            if (!m.isGuest) {
                if (opts.includes('미정')) {
                    voteGroups['미정'].push(str);
                    voteCounts['미정'] += gCnt;
                } else {
                    noVotes.push(str);
                    noVoteCount += gCnt;
                }
            }
        }
    });

    const c = (col, n, arr, cnt) => {
        const isAttend = n.includes('참석');
        const badgeText = isAttend ? `총 ${cnt}명 (${arr.length}건)` : `${cnt}명`;
        return `<div class="bg-${col}-50 dark:bg-${col}-900/20 p-4 rounded-xl border border-${col}-100 dark:border-${col}-800/30"><div class="text-${col}-700 dark:text-${col}-300 text-xs font-black mb-2 flex justify-between border-b border-${col}-200 dark:border-${col}-800 pb-2"><span>${n}</span><span class="bg-${col}-200 dark:bg-${col}-800 px-2 py-0.5 rounded-full font-black">${badgeText}</span></div><div class="text-sm font-black flex flex-col gap-1.5">${arr.length ? arr.join('') : '<span class="text-[10px] text-slate-600 font-bold">없음</span>'}</div></div>`;
    };
    let statHtml = '';
    const colorClasses = ['green', 'blue', 'amber', 'purple', 'rose', 'cyan'];
    
    // [NEW] 종료된 투표를 위한 통계 요약 대시보드 (총 투표 참여수는 회원 기준)
    if(isEnded) {
        const totalMemberVoters = targetMembers.filter(m => e.votes && e.votes[m.id]).length;
        statHtml += `<div class="col-span-full bg-slate-900 p-6 rounded-[2rem] border border-slate-700 shadow-xl mb-6 flex flex-col gap-5">
            <div class="flex justify-between items-center border-b border-slate-700 pb-3">
                <h4 class="text-white text-sm font-black flex items-center gap-1.5"><i data-lucide="bar-chart-2" class="text-indigo-400"></i> 최종 투표 결과 요약</h4>
                <span class="text-xs text-amber-400 font-black">총 투표 참여 ${totalMemberVoters}명 <span class="text-slate-400 text-[10px]">(정규회원 기준)</span></span>
            </div>
            <div class="space-y-4">`;
        opts.forEach((opt, idx) => {
            const count = voteCounts[opt] || 0;
            const isAttend = opt === '참석';
            const colorHex = ['#22c55e', '#3b82f6', '#f59e0b', '#a855f7', '#f43f5e', '#06b6d4'];
            const pct = totalMemberVoters ? Math.round((voteGroups[opt].length / totalMemberVoters) * 100) : 0;
            statHtml += `
                <div class="flex flex-col gap-1.5">
                    <div class="flex justify-between text-[11px] font-black">
                        <span class="text-slate-300">${opt}</span>
                        <span class="text-white">${isAttend ? `총 ${count}명 (참석인원 합계)` : `${count}명`} <span class="text-slate-400 text-[10px]">(${voteGroups[opt].length}건 투표, ${pct}%)</span></span>
                    </div>
                    <div class="w-full bg-white/5 h-2.5 rounded-full overflow-hidden border border-white/5 shadow-inner">
                        <div class="h-full rounded-full transition-all duration-1000 shadow-[0_0_12px_rgba(255,255,255,0.1)]" style="width:${pct}%; background-color:${colorHex[idx % colorHex.length]}"></div>
                    </div>
                </div>
            `;
        });
        statHtml += `</div></div>`;
    }

    opts.forEach((opt, idx) => {
        const color = colorClasses[idx % colorClasses.length];
        const dispName = opt === '미정' ? '미정/미참여' : opt;
        statHtml += c(color, dispName, voteGroups[opt], voteCounts[opt] || 0);
    });
    if (noVotes.length > 0) statHtml += c('slate', '미참여', noVotes, noVoteCount);
    window.setHtml('vote-event-status-container', statHtml);
    if(window.lucide) window.lucide.createIcons();
};

window.shareKakaoVoteEvent = async () => {
    if(!currentVotePostId) return window.showAlert("선택된 투표가 없습니다.");
    const p = (posts||[]).find(x => x.id === currentVotePostId); if(!p) return window.showAlert("선택된 투표가 없습니다.");
    
    let voteTally = {}; 
    let voteCountTally = {};
    const opts = p.eventOptions || ['참석', '불참', '미정'];
    opts.forEach(opt => { voteTally[opt] = []; voteCountTally[opt] = 0; });
    
    const excludeRoles = ['준회원', '파트너', '비회원', '게스트', '신입', '신입회원', '휴면', '초청선수', '용병'];
    const targetMembers = window.getSortedMembers().filter(m=>!excludeRoles.includes(m.role));
    const allAttendees = [...targetMembers];
    if (p.guestNames) {
        Object.keys(p.guestNames).forEach(gid => {
            if (!allAttendees.find(x => x.id === gid)) {
                allAttendees.push({ id: gid, name: p.guestNames[gid], role: '비회원', isGuest: true });
            }
        });
    }

    allAttendees.forEach(m => {
        const v = p.votes && p.votes[m.id];
        const vArray = Array.isArray(v) ? v : (v ? [v] : []);
        const baseVArray = vArray.map(val => String(val).replace('_p', ''));
        const gCnt = (p.guestCounts && p.guestCounts[m.id]) ? (parseInt(p.guestCounts[m.id]) || 1) : 1;
        const gText = gCnt > 1 ? ` (외 ${gCnt - 1}명)` : '';
        const dispName = m.name + gText;
        
        let voted = false;
        baseVArray.forEach(val => { 
            if(voteTally[val]) { 
                voteTally[val].push(dispName); 
                voteCountTally[val] += gCnt;
                voted = true; 
            }
        });
        if (!voted && !m.isGuest && opts.includes('미정')) {
            voteTally['미정'].push(dispName);
            voteCountTally['미정'] += gCnt;
        }
    });

    const totalMemberVoters = targetMembers.filter(m => p.votes && p.votes[m.id]).length;
    const isEnded = p.endDate && p.endDate < window.getTodayString();
    const baseUrl = window.location.origin + window.location.pathname;
    const shareUrl = `${baseUrl}?tab=vote&eventId=${p.id}`;
    
    let resultItems = opts.map(opt => {
        const isAttend = opt === '참석';
        const label = isAttend ? `🔹 ${opt}(총 ${voteCountTally[opt]}명)` : `🔹 ${opt === '미정' ? '미정/미참여' : opt}(${voteTally[opt].length}명)`;
        return `${label}: ${voteTally[opt].join(', ') || '없음'}`;
    });
    
    const shareText = `📋 [소나무 회원투표 ${isEnded ? '결과' : '현황'}]\n\n제목: ${p.title}\n일정: ${p.eventDate || p.date}\n총 투표참여: ${totalMemberVoters}명 (회원 기준)\n\n${resultItems.join('\n')}\n\n👇 ${isEnded ? '상세 결과 보기' : '투표 참여 및 현황 보기'}\n${shareUrl}`;

    if (navigator.share) {
        try { await navigator.share({ title: `소나무 회원투표 ${isEnded ? '결과' : '공유'}`, text: shareText, url: shareUrl }); } catch (err) {}
    } else {
        window.copyToClipboard(shareText);
        window.showAlert("결과가 복사되었습니다!\n카카오톡 등에 '붙여넣기' 해주세요.");
    }
};

window.shareKakaoVoteAnon = async () => {
    if(!currentVoteAnonId) return window.showAlert("선택된 투표가 없습니다.");
    const p = (posts||[]).find(x => x.id === currentVoteAnonId); if(!p) return window.showAlert("선택된 투표가 없습니다.");
    const opts = p.anonOptions || ['찬성', '반대']; const totalVotes = Object.keys(p.votes||{}).length;
    let resultItems = opts.map(opt => {
        const count = Object.values(p.votes||{}).filter(v=>v===opt).length;
        const pct = totalVotes ? Math.round((count/totalVotes)*100) : 0;
        return `🔒 ${opt}: ${count}명 (${pct}%)`;
    });
    const baseUrl = window.location.origin + window.location.pathname;
    const isEnded = p.endDate && p.endDate < window.getTodayString();
    const shareUrl = `${baseUrl}?tab=vote&eventId=${p.id}`;
    const shareText = `🔒 [소나무 무기명투표 ${isEnded ? '결과' : '공유'}]\n\n제목: ${p.title}\n참여: 총 ${totalVotes}명\n\n${resultItems.join('\n')}\n\n👇 ${isEnded ? '상세 결과 보기' : '투표 참여 및 현황 보기'}\n${shareUrl}`;
    if (navigator.share) { try { await navigator.share({ title: '소나무 무기명투표 결과', text: shareText, url: shareUrl }); } catch (err) {} }
    else { window.copyToClipboard(shareText); window.showAlert("결과가 복사되었습니다!\n카카오톡 등에 '붙여넣기' 해주세요."); }
};

window.shareKakaoPost = async (id) => {
    const p = (posts||[]).find(x => x.id === id); if(!p) return;
    const baseUrl = window.location.origin + window.location.pathname;
    const shareUrl = `${baseUrl}?tab=board`;
    let typeIcon = '📢', typeName = '공지사항', extra = '';
    if(p.isEvent) { typeIcon = '📋'; typeName = '회원투표'; extra = `\n현재 ${Object.keys(p.votes||{}).length}명 투표 중`; } 
    else if(p.isAnon) { typeIcon = '🔒'; typeName = '무기명투표'; extra = `\n현재 ${Object.keys(p.votes||{}).length}명 투표 중`; }
    const shareText = `${typeIcon} [소나무 ${typeName}]\n\n제목: ${p.title}\n날짜: ${p.date}\n내용: ${p.content.substring(0, 100)}${p.content.length > 100 ? '...' : ''}${extra}\n\n👇 상세 내용 보기\n${shareUrl}`;
    if (navigator.share) { try { await navigator.share({ title: `소나무 ${typeName}`, text: shareText, url: shareUrl }); } catch (err) {} }
    else { window.copyToClipboard(shareText); window.showAlert("공지 내용이 복사되었습니다!\n카카오톡 등에 '붙여넣기' 해주세요."); }
};

window.changeVoteEvent = () => { currentVotePostId=window.$('vote-event-select').value; window.renderVoteEvent(); };

window._applyEventVoteMutation = (postsList, { cid, uid, choice }) => {
    const targetP = (postsList || []).find(x => x.id === cid);
    if (!targetP) return null;

    if (!targetP.votes) targetP.votes = {};
    if (!targetP.vDate) targetP.vDate = {};
    if (!targetP.guestCounts) targetP.guestCounts = {};
    if (!targetP.guestCounts[uid]) targetP.guestCounts[uid] = 1;

    const ym = window.getTodayString().substring(0, 7);
    if (targetP.allowMultiple) {
        let cv = targetP.votes[uid];
        let arr = Array.isArray(cv) ? [...cv] : (cv ? [cv] : []);
        if (arr.includes(choice)) arr = arr.filter(x => x !== choice);
        else arr.push(choice);
        if (arr.length) {
            targetP.votes[uid] = arr;
            targetP.vDate[uid] = ym;
        } else {
            delete targetP.votes[uid];
            delete targetP.vDate[uid];
            delete targetP.guestCounts[uid];
        }
    } else {
        targetP.votes[uid] = choice;
        targetP.vDate[uid] = ym;
    }
    return targetP;
};

window.castVoteEvent = async (t, eid) => { 
    const uid = sessionStorage.getItem('sonamu_user_id');
    if(!uid || uid === 'null') {
        return window.showAlert("로그인이 필요한 서비스입니다.\n먼저 로그인 후 투표해주세요.");
    }
    if(uid === 'master') return window.showAlert("마스터 계정은 투표할 수 없습니다.");
    
    const cid = eid || currentVotePostId;
    if(!cid) return;

    const prevPostsSnapshot = JSON.parse(JSON.stringify(posts || []));
    if (window._applyEventVoteMutation(posts, { cid, uid, choice: t })) {
        window.posts = posts;
        window.showToast("투표가 성공적으로 저장되었습니다.");
        window._refreshActiveVoteTab('event');
    }

    const runTask = window._voteTxQueue.then(async () => {
        let updatedPosts = null;
        try {
            await db.runTransaction(async (tx) => {
                const [docB, docM] = await Promise.all([tx.get(docBoard), tx.get(docMembers)]);
                if (!docB.exists) throw new Error("게시판 문서가 존재하지 않습니다.");
                if (!docM.exists) throw new Error("회원 문서가 존재하지 않습니다.");

                const bD = docB.data();
                const postsList = bD.posts || [];
                const targetP = window._applyEventVoteMutation(postsList, { cid, uid, choice: t });
                if (!targetP) throw new Error("해당 투표 항목을 찾을 수 없습니다.");

                const nowIso = new Date().toISOString();
                tx.update(docBoard, { posts: postsList, updatedAt: nowIso });
                updatedPosts = postsList;

                const mD = docM.data();
                const membersList = mD.members || [];
                const targetM = membersList.find(x => x.id === uid);
                if (targetM) {
                    targetM.lastLogin = window.getTodayString();
                    targetM.score = window.getMemberCalculatedScore(targetM, (typeof teamEvents !== 'undefined' ? teamEvents : []) || [], postsList);
                    tx.update(docMembers, { members: membersList, updatedAt: nowIso });
                }
            });
            if (updatedPosts) {
                posts = updatedPosts;
                window.posts = updatedPosts;
                window._refreshActiveVoteTab('event');
            }
        } catch(e) {
            console.error("Selection Save Error:", e);
            posts = prevPostsSnapshot;
            window.posts = prevPostsSnapshot;
            window._refreshActiveVoteTab('event');
            window.showAlert("서버 저장 중 오류가 발생했습니다: " + e.message);
        }
    });
    window._voteTxQueue = runTask.catch(() => {});
    return runTask;
};

// [NEW] 본인 참석 인원수 변경
window.updateMyEventGuestCount = async (delta) => {
    if(!currentVotePostId) return;
    const uid = sessionStorage.getItem('sonamu_user_id');
    if(!uid || uid === 'master') return;
    if(window.isSavingData) return; window.isSavingData = true;

    try {
        await db.runTransaction(async (tx) => {
            const docB = await tx.get(docBoard); if(!docB.exists) return;
            const bD = docB.data(); const postsList = bD.posts || [];
            const targetP = postsList.find(x => x.id === currentVotePostId);
            if(!targetP) return;

            if(!targetP.guestCounts) targetP.guestCounts = {};
            const curCnt = parseInt(targetP.guestCounts[uid]) || 1;
            const newCnt = Math.max(1, Math.min(99, curCnt + delta));
            targetP.guestCounts[uid] = newCnt;

            tx.update(docBoard, { posts: postsList, updatedAt: new Date().toISOString() });
        });

        const localP = (posts||[]).find(x => x.id === currentVotePostId);
        if(localP) {
            if(!localP.guestCounts) localP.guestCounts = {};
            const curCnt = parseInt(localP.guestCounts[uid]) || 1;
            localP.guestCounts[uid] = Math.max(1, Math.min(99, curCnt + delta));
        }

        window.renderVoteEvent();
        window.showToast("참석 인원수가 수정되었습니다.");
    } catch(e) {
        console.error("Guest Count Update Error:", e);
    }
    window.isSavingData = false;
};

// [NEW] 관리자 - 회원/비회원 인원수 직접 수정
window.updateVoteEventGuestCount = async (postId, targetId, count) => {
    if(!window.isVotingAdmin()) { window.showAlert("권한이 없습니다."); return; }
    let updatedEvts = null;
    if(window.isSavingData) return; window.isSavingData = true;
    const num = Math.max(1, parseInt(count) || 1);

    try {
        await db.runTransaction(async (tx) => {
            const docB = await tx.get(docBoard); if(!docB.exists) return;
            const bD = docB.data(); const postsList = bD.posts || [];
            const targetP = postsList.find(x => x.id === postId);
            if(!targetP) return;

            if(!targetP.guestCounts) targetP.guestCounts = {};
            targetP.guestCounts[targetId] = num;

            tx.update(docBoard, { posts: postsList, updatedAt: new Date().toISOString() });
        });

        const localP = (posts||[]).find(x => x.id === postId);
        if(localP) {
            if(!localP.guestCounts) localP.guestCounts = {};
            localP.guestCounts[targetId] = num;
        }

        window.renderVoteEvent();
        window.showToast(`인원수가 ${num}명으로 수정되었습니다.`);
    } catch(e) {
        console.error("Admin Guest Count Error:", e);
    }
    window.isSavingData = false;
};

// [NEW] 비회원/가족 참석자 추가 모달 제어
window.openEventAddGuestModal = () => {
    if(!window.isVotingAdmin()) return window.showAlert("관리자 권한이 필요합니다.");
    const p = (posts||[]).find(x => x.id === currentVotePostId);
    if(!p) return window.showAlert("선택된 투표가 없습니다.");

    const opts = p.eventOptions || ['참석', '불참', '미정'];
    const sel = window.$('select-event-guest-option');
    if(sel) {
        sel.innerHTML = opts.map(o => `<option value="${window.escapeHtml(o)}">${window.escapeHtml(o)}</option>`).join('');
    }
    window.setVal('input-event-guest-name', '');
    window.setVal('input-event-guest-count', 1);

    const m = window.$('event-add-guest-modal');
    if(m) {
        m.classList.remove('hidden');
        m.classList.add('flex');
    }
};

window.closeEventAddGuestModal = () => {
    const m = window.$('event-add-guest-modal');
    if(m) {
        m.classList.add('hidden');
        m.classList.remove('flex');
    }
};

window.submitEventAddGuest = async () => {
    const name = (window.$('input-event-guest-name')?.value || '').trim();
    const count = parseInt(window.$('input-event-guest-count')?.value || 1) || 1;
    const option = window.$('select-event-guest-option')?.value || '참석';

    if(!name) return window.showAlert("참석자 이름 또는 표기명을 입력해주세요.\n(예: 홍길동 가족, 김철수(비회원) 등)");
    if(count < 1) return window.showAlert("참여 인원수는 1명 이상이어야 합니다.");

    await window.addGuestToVoteEvent(currentVotePostId, name, count, option);
    window.closeEventAddGuestModal();
};

// [NEW] 비회원 참석자 Firestore 저장
window.addGuestToVoteEvent = async (postId, name, count, option) => {
    if(!window.isVotingAdmin()) return;
    if(window.isSavingData) return; window.isSavingData = true;
    const guestId = 'guest_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);

    try {
        await db.runTransaction(async (tx) => {
            const docB = await tx.get(docBoard); if(!docB.exists) return;
            const bD = docB.data(); const postsList = bD.posts || [];
            const targetP = postsList.find(x => x.id === postId);
            if(!targetP) return;

            if(!targetP.votes) targetP.votes = {};
            if(!targetP.vDate) targetP.vDate = {};
            if(!targetP.guestNames) targetP.guestNames = {};
            if(!targetP.guestCounts) targetP.guestCounts = {};

            targetP.guestNames[guestId] = name;
            targetP.guestCounts[guestId] = count;
            targetP.votes[guestId] = option;
            targetP.vDate[guestId] = window.getTodayString().substring(0, 7);

            tx.update(docBoard, { posts: postsList, updatedAt: new Date().toISOString() });
        });

        const localP = (posts||[]).find(x => x.id === postId);
        if(localP) {
            if(!localP.votes) localP.votes = {};
            if(!localP.vDate) localP.vDate = {};
            if(!localP.guestNames) localP.guestNames = {};
            if(!localP.guestCounts) localP.guestCounts = {};
            localP.guestNames[guestId] = name;
            localP.guestCounts[guestId] = count;
            localP.votes[guestId] = option;
            localP.vDate[guestId] = window.getTodayString().substring(0, 7);
        }

        window.renderVoteEvent();
        window.showToast(`${name} (${count}명) 참석자가 등록되었습니다.`);
    } catch(e) {
        console.error("Add Event Guest Error:", e);
        window.showAlert("비회원 추가 중 오류가 발생했습니다: " + e.message);
    }
    window.isSavingData = false;
};

// [NEW] 비회원 참석자 삭제
window.removeGuestFromVoteEvent = async (postId, guestId) => {
    if(!window.isVotingAdmin()) return;
    window.showConfirm("해당 비회원/가족 참석자를 삭제하시겠습니까?", async () => {
        if(window.isSavingData) return; window.isSavingData = true;

        try {
            await db.runTransaction(async (tx) => {
                const docB = await tx.get(docBoard); if(!docB.exists) return;
                const bD = docB.data(); const postsList = bD.posts || [];
                const targetP = postsList.find(x => x.id === postId);
                if(!targetP) return;

                if(targetP.guestNames) delete targetP.guestNames[guestId];
                if(targetP.guestCounts) delete targetP.guestCounts[guestId];
                if(targetP.votes) delete targetP.votes[guestId];
                if(targetP.vDate) delete targetP.vDate[guestId];

                tx.update(docBoard, { posts: postsList, updatedAt: new Date().toISOString() });
            });

            const localP = (posts||[]).find(x => x.id === postId);
            if(localP) {
                if(localP.guestNames) delete localP.guestNames[guestId];
                if(localP.guestCounts) delete localP.guestCounts[guestId];
                if(localP.votes) delete localP.votes[guestId];
                if(localP.vDate) delete localP.vDate[guestId];
            }

            window.renderVoteEvent();
            window.showToast("참석자가 삭제되었습니다.");
        } catch(e) {
            console.error("Remove Guest Error:", e);
        }
        window.isSavingData = false;
    });
};

window.castVoteForEvent = async (u,t) => { 
    const evts = window.teamEvents || []; 
    if(!window.isVotingAdmin()) { window.showAlert("권한이 없습니다."); return; }
    let updatedEvts = null;
    if(window.isSavingData) return; window.isSavingData = true;
    const localP=(posts||[]).find(x=>x.id===currentVotePostId); 
    if(localP) { 
        if(!localP.votes) localP.votes={}; 
        if(!localP.vDate) localP.vDate={};
        if (t === 'CLEAR' || !t) { delete localP.votes[u]; delete localP.vDate[u]; } else {
            const proxyVal = t + '_p';
            if (localP.allowMultiple) {
                let cv = localP.votes[u]; let arr = Array.isArray(cv) ? [...cv] : (cv ? [cv] : []);
                if (arr.some(v => v.replace('_p','') === t)) {
                    arr = arr.filter(x => x.replace('_p','') !== t);
                } else {
                    arr.push(proxyVal);
                }
                if (arr.length) { 
                    localP.votes[u] = arr; 
                    localP.vDate[u] = window.getTodayString().substring(0, 7);
                } else { delete localP.votes[u]; delete localP.vDate[u]; }
            } else { 
                localP.votes[u] = proxyVal; 
                localP.vDate[u] = window.getTodayString().substring(0, 7);
            }
        }
        window.renderVoteEvent();
        window.updateDashboard();
        window.renderActivities();
    }

    try {
        await db.runTransaction(async (tx) => {
            const docB = await tx.get(docBoard); if (!docB.exists) return;
            const docM = await tx.get(docMembers); if (!docM.exists) return;
            const bD = docB.data(); const postsList = bD.posts || [];
            const targetP = postsList.find(x => x.id === currentVotePostId);
            if(targetP) {
                if(!targetP.votes) targetP.votes={};
                if(!targetP.vDate) targetP.vDate={};
                
                const oldV = targetP.votes[u];
                const oldPts = window.getBoardPts(oldV);

                if (t === 'CLEAR' || !t) { delete targetP.votes[u]; delete targetP.vDate[u]; } else {
                    const proxyVal = t + '_p';
                    if (targetP.allowMultiple) {
                        let cv = targetP.votes[u]; let arr = Array.isArray(cv) ? [...cv] : (cv ? [cv] : []);
                        if (arr.some(v => v.replace('_p','') === t)) {
                            arr = arr.filter(x => x.replace('_p','') !== t);
                        } else {
                            arr.push(proxyVal);
                        }
                        if (arr.length) { 
                            targetP.votes[u] = arr; 
                            targetP.vDate[u] = window.getTodayString().substring(0, 7);
                        } else { delete targetP.votes[u]; delete targetP.vDate[u]; }
                    } else { 
                        targetP.votes[u] = proxyVal; 
                        targetP.vDate[u] = window.getTodayString().substring(0, 7);
                    }
                }
                
                const newPts = window.getBoardPts(targetP.votes[u]);
                const diff = newPts - oldPts;

                tx.update(docBoard, { posts: postsList, updatedAt: new Date().toISOString() });

                const mD = docM.data(); const membersList = mD.members || [];
                updatedEvts = evts;
                const targetM = membersList.find(x => x.id === u);
                if(targetM) {
                    targetM.score = (parseFloat(targetM.score)||0) + diff;
                    tx.update(docMembers, { members: membersList, updatedAt: new Date().toISOString() });
                }
            }
        });
        if (typeof updatedEvts !== 'undefined' && updatedEvts) window.teamEvents = updatedEvts;
        window.showToast("대리 투표 완료");
        if (typeof window.renderVote === 'function') window.renderVote();
        if (typeof window.renderVoteTeam === 'function') window.renderVoteTeam();
        window.updateDashboard();
        window.renderActivities();
    } catch(e) {
        console.error("Admin proxy vote error:", e);
    }
    window.isSavingData = false;
};

// [신규] 무기명 투표 보안 마스킹 키 생성 (UID와 PostID를 조합하여 식별 어렵게 함)
window.getAnonMask = (uid, pid) => {
    try { return btoa(pid + '_' + uid).replace(/=/g, '').substring(0, 24); } catch(e) { return uid; }
};

window.renderVoteAnon = () => {
    const td = window.getTodayString();
    const l = (posts||[]).filter(p=>p.isAnon).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    if(!l.length) {
        window.setHtml('vote-anon-select','<option value="">무기명 투표 없음</option>');
        window.setHtml('vote-anon-action-container','');
        window.setHtml('vote-anon-status-container','<div class="col-span-full py-6 text-center text-slate-600 font-black">공지게시판에서 무기명 투표를 생성해주세요.</div>');
        window.setHtml('ended-vote-anon-list-container', '<div class="text-center py-6 text-slate-400 text-xs font-bold">이미 종료된 투표가 없습니다.</div>');
        return;
    }
    
    // [보완] 활성/종료 분리 로직 강화
    const endedPosts = l.filter(e => e.endDate ? e.endDate < td : e.date < td);
    const activePosts = l.filter(e => !l.find(x => x.id === e.id && (x.endDate ? x.endDate < td : x.date < td)) || e.id === currentVoteAnonId);

    window.setHtml('vote-anon-select', activePosts.map(e=> {
        const isEnded = e.endDate ? e.endDate < td : e.date < td;
        return `<option value="${e.id}">${isEnded ? '[종료] ' : ''}${e.date} | ${window.escapeHtml(e.title)}</option>`;
    }).join(''));

    // [UI] 종료된 무기명 투표 리스트 렌더링
    window.setHtml('ended-vote-anon-count', endedPosts.length);
    const endedListHtml = endedPosts.length ? [...endedPosts].reverse().slice(0, 15).map(e => `
        <div class="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-100 rounded-2xl hover:bg-slate-100 transition-all cursor-pointer group" onclick="currentVoteAnonId='${e.id}'; window.renderVoteAnon(); window.$('vote-anon-view').scrollIntoView({behavior:'smooth', block:'start'});">
            <div class="flex flex-col gap-0.5">
                <span class="text-xs font-black text-slate-700 group-hover:text-rose-700 transition-colors">${window.escapeHtml(e.title)}</span>
                <span class="text-[9px] text-slate-400 font-bold">${e.date} 마감</span>
            </div>
            <div class="flex items-center gap-2">
                <span class="text-[9px] bg-white border border-slate-200 px-1.5 py-0.5 rounded-lg text-slate-500 font-bold">${Object.keys(e.votes||{}).length}명 참여</span>
                <i data-lucide="pie-chart" class="w-3.5 h-3.5 text-slate-300 group-hover:text-rose-400"></i>
            </div>
        </div>
    `).join('') : '<div class="text-center py-6 text-slate-400 text-xs font-bold">이미 종료된 투표가 없습니다.</div>';
    window.setHtml('ended-vote-anon-list-container', endedListHtml);

    if(!currentVoteAnonId || !l.some(e=>e.id===currentVoteAnonId)) {
        currentVoteAnonId = activePosts.length ? activePosts[0].id : null;
    }
    window.setVal('vote-anon-select', currentVoteAnonId);
    
    const e = l.find(x=>x.id===currentVoteAnonId); if(!e) return;
    const isEnded = e.endDate ? e.endDate < td : e.date < td;
    
    // [익명 보장] 마스킹 키를 사용하여 자신의 투표값 조회
    const uid = sessionStorage.getItem('sonamu_user_id');
    const mask = window.getAnonMask(uid, e.id);
    const myV = (e.anonVotes && e.anonVotes[mask]) ? e.anonVotes[mask] : null;
    
    let btnHtml = '';
    if (isEnded) {
        btnHtml = '<div class="col-span-full py-4 text-center text-slate-500 font-black bg-slate-100 rounded-xl border border-slate-300">마감 기한이 지나 종료된 투표입니다.</div>';
    } else if(uid === 'master') {
        btnHtml = '<div class="col-span-full py-4 text-center text-slate-400 font-black bg-slate-50 rounded-xl border border-slate-200">마스터 계정은 투표할 수 없습니다.</div>';
    } else {
        const opts = e.anonOptions || ['찬성','반대'];
        const btnBase = "py-4 md:py-5 rounded-2xl font-black transition-all duration-200 flex items-center justify-center gap-2.5 border-2 w-full text-base sm:text-lg btn-touch whitespace-normal break-words";
        const checkIcon = `<svg class="w-6 h-6 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg>`;
        
        btnHtml = opts.map(opt => {
            const isSel = myV===opt;
            const selCls = 'bg-rose-500 border-rose-500 text-white shadow-[0_4px_15px_rgba(244,63,94,0.4)] transform scale-[1.02]';
            const unselCls = 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50';
            const iconHtml = isSel ? checkIcon : `<div class="w-5 h-5 rounded-full border-[2.5px] border-slate-300 shrink-0"></div>`;
            return `<button onclick="window.castVoteAnon('${window.escapeHtml(opt)}')" class="${btnBase} ${isSel ? selCls : unselCls}">${iconHtml}<span class="text-left leading-tight">${window.escapeHtml(opt)}</span></button>`;
        }).join('');
    }
    window.setHtml('vote-anon-action-container', (isEnded || uid === 'master') ? btnHtml : `<div class="flex flex-col sm:grid sm:grid-cols-2 lg:grid-cols-${Math.min((e.anonOptions||['찬성','반대']).length, 4)} gap-3 md:gap-4 mb-6">${btnHtml}</div>`);
    
    let statHtml = '';
    const voters = e.voters || {};
    const results = e.anonResults || {};
    const totalVotes = Object.keys(voters).length;
    
    (e.anonOptions || ['찬성','반대','미정']).forEach(opt => {
        const count = results[opt] || 0;
        const pct = totalVotes ? Math.round((count/totalVotes)*100) : 0;
        statHtml += `<div class="bg-rose-50 dark:bg-rose-900/20 p-4 rounded-xl border border-rose-100 dark:border-rose-800/30"><div class="text-rose-700 dark:text-rose-300 text-sm font-black mb-2 flex justify-between items-end"><span>${window.escapeHtml(opt)}</span><span class="text-xl">${count}명 <span class="text-xs text-rose-400 dark:text-rose-500 font-bold ml-1">(${pct}%)</span></span></div><div class="w-full bg-rose-200 dark:bg-rose-800 h-2.5 rounded-full overflow-hidden"><div class="bg-rose-500 h-full rounded-full transition-all" style="width:${pct}%"></div></div></div>`;
    });
    window.setHtml('vote-anon-status-container', `<div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">${statHtml}</div><div class="flex justify-between items-center"><button onclick="window.shareKakaoVoteAnon()" class="bg-white border text-slate-600 px-4 py-2 rounded-xl text-xs font-black shadow-sm btn-touch flex items-center gap-2 hover:bg-slate-50 transition-colors"><i data-lucide="share-2" class="w-3.5 h-3.5"></i> 결과 공유</button><div class="text-right text-xs text-slate-400 font-bold bg-slate-50 p-2 rounded border border-slate-200 inline-block"><i data-lucide="lock" class="w-3 h-3 inline"></i> 총 ${totalVotes}명 참여 (익명성 보완 완료)</div></div><div class="clear-both"></div>`);
    if(window.lucide) window.lucide.createIcons();
};

window.changeVoteAnon = () => { currentVoteAnonId=window.$('vote-anon-select').value; window.renderVoteAnon(); };

window._applyAnonVoteMutation = (postsList, { cid, uid, choice }) => {
    const targetP = (postsList || []).find(x => x.id === cid);
    if (!targetP) return null;

    if (!targetP.voters) targetP.voters = {};
    if (!targetP.anonVotes) targetP.anonVotes = {};
    if (!targetP.anonResults) targetP.anonResults = {};

    const mask = window.getAnonMask(uid, cid);
    const oldV = targetP.anonVotes[mask];
    if (oldV && targetP.anonResults[oldV] > 0) {
        targetP.anonResults[oldV]--;
    }

    targetP.voters[uid] = window.getTodayString();
    targetP.anonVotes[mask] = choice;
    targetP.anonResults[choice] = (targetP.anonResults[choice] || 0) + 1;
    return targetP;
};

window.castVoteAnon = async (t, eid) => { 
    const uid = sessionStorage.getItem('sonamu_user_id');
    if(!uid || uid === 'null') {
        return window.showAlert("로그인이 필요한 서비스입니다.\n먼저 로그인 후 투표해주세요.");
    }
    if(uid === 'master') return window.showAlert("마스터 계정은 투표할 수 없습니다."); 
    
    const cid = eid || currentVoteAnonId;
    if(!cid) return;

    const prevPostsSnapshot = JSON.parse(JSON.stringify(posts || []));
    if (window._applyAnonVoteMutation(posts, { cid, uid, choice: t })) {
        window.posts = posts;
        window.showToast("익명 투표가 저장되었습니다 (수정 가능).");
        window._refreshActiveVoteTab('anon');
    }

    const runTask = window._voteTxQueue.then(async () => {
        let updatedPosts = null;
        try {
            await db.runTransaction(async (tx) => {
                const [docB, docM] = await Promise.all([tx.get(docBoard), tx.get(docMembers)]);
                if (!docB.exists) throw new Error("게시판 문서 없음");
                if (!docM.exists) throw new Error("회원 문서 없음");

                const bD = docB.data();
                const postsList = bD.posts || [];
                const targetP = window._applyAnonVoteMutation(postsList, { cid, uid, choice: t });
                if (!targetP) throw new Error("투표 항목 없음");

                const nowIso = new Date().toISOString();
                tx.update(docBoard, { posts: postsList, updatedAt: nowIso });
                updatedPosts = postsList;

                const mD = docM.data();
                const membersList = mD.members || [];
                const targetM = membersList.find(x => x.id === uid);
                if (targetM) {
                    targetM.lastLogin = window.getTodayString();
                    targetM.score = window.getMemberCalculatedScore(targetM, (typeof teamEvents !== 'undefined' ? teamEvents : []) || [], postsList);
                    tx.update(docMembers, { members: membersList, updatedAt: nowIso });
                }
            });
            if (updatedPosts) {
                posts = updatedPosts;
                window.posts = updatedPosts;
                window._refreshActiveVoteTab('anon');
            }
        } catch(e) {
            console.error("Anon Vote Error:", e);
            posts = prevPostsSnapshot;
            window.posts = prevPostsSnapshot;
            window._refreshActiveVoteTab('anon');
            window.showAlert(e.message || "서버 저장 실패");
        }
    });
    window._voteTxQueue = runTask.catch(() => {});
    return runTask;
};

window.goToFreeBoard = () => {
    window.showTab('gallery');
    window.switchActivitySubTab('free');
};



// ==============================================================
// [신규] 회원 로그인 웰컴 모달 로직 (1안 볼드 캡슐 42px 왕버튼 최적화)
// 회비 면제 회원(완납/파트너/준회원/임원면제)은 회비 카드 100% 완전 삭제
// 글자 벗어남·잘림(···) 0건, 스크롤 0% 완벽 보장
// ==============================================================

const _initTd = (typeof window.getTodayString === 'function') ? window.getTodayString() : new Date().toISOString().slice(0, 10);
let _initDismissed = false;
try {
    if (localStorage.getItem(`sonamu_welcome_dismiss_today_${_initTd}`) === '1') {
        _initDismissed = true;
    }
} catch(e) {}

window.welcomeModalState = {
    matchVoteChoice: null,
    surveyVoteChoice: null,
    dismissedToday: _initDismissed,
    dismissedUid: null
};

window.toggleWelcomeDismissToday = (checked) => {
    try {
        const uid = sessionStorage.getItem('sonamu_user_id') || (typeof localStorage !== 'undefined' ? localStorage.getItem('sonamu_user_id') : null);
        const td = (typeof window.getTodayString === 'function') ? window.getTodayString() : new Date().toISOString().slice(0, 10);

        if (window.welcomeModalState) {
            window.welcomeModalState.dismissedToday = !!checked;
            window.welcomeModalState.dismissedUid = uid;
        }

        const keys = [`sonamu_welcome_dismiss_today_${td}`];
        if (uid) keys.push(`sonamu_welcome_dismiss_${uid}_${td}`);

        try {
            const allMembers = (typeof members !== 'undefined' && members && members.length > 0) ? members : (window.members || []);
            const curUser = allMembers.find(m => m.id === uid);
            if (curUser && curUser.googleUid) {
                keys.push(`sonamu_welcome_dismiss_${curUser.googleUid}_${td}`);
            }
        } catch(e) {}

        keys.forEach(k => {
            try {
                if (checked) {
                    localStorage.setItem(k, '1');
                } else {
                    localStorage.removeItem(k);
                }
            } catch(e) {
                console.warn("Storage warning on welcome dismiss:", e);
                if (checked) {
                    try {
                        for (let i = localStorage.length - 1; i >= 0; i--) {
                            const lk = localStorage.key(i);
                            if (lk && lk.startsWith('sonamu_welcome_dismiss_') && !lk.endsWith(td)) {
                                localStorage.removeItem(lk);
                            }
                        }
                        localStorage.setItem(k, '1');
                    } catch(e2) {}
                }
            }
        });
    } catch(err) {
        console.warn("toggleWelcomeDismissToday error:", err);
    }
};

window.WELCOME_POPUP_DISABLED = true;

window.checkAndShowWelcomeModal = (force = false) => {
    // [삭제됨] 로그인 후 미참여 투표 · 회비현황 팝업 비활성화 (대시보드 '참여 대기 중인 투표' 카드는 유지)
    if (window.WELCOME_POPUP_DISABLED) {
        const modalEl = window.$ ? window.$('welcome-member-modal') : document.getElementById('welcome-member-modal');
        if (modalEl) { modalEl.classList.add('hidden'); modalEl.classList.remove('flex'); }
        return;
    }
    const uid = sessionStorage.getItem('sonamu_user_id') || (typeof localStorage !== 'undefined' ? localStorage.getItem('sonamu_user_id') : null);
    if (!uid || uid === 'master') return;

    const allMembers = (typeof members !== 'undefined' && members && members.length > 0) ? members : (window.members || []);
    const allTrans = (typeof transactions !== 'undefined' && transactions && transactions.length > 0) ? transactions : (window.transactions || []);
    const allEvents = (typeof teamEvents !== 'undefined' && teamEvents && teamEvents.length > 0) ? teamEvents : (window.teamEvents || []);
    const allPosts = (typeof posts !== 'undefined' && posts && posts.length > 0) ? posts : (window.posts || []);

    let curUser = allMembers.find(m => m.id === uid);
    if (!curUser) {
        curUser = {
            id: uid,
            name: sessionStorage.getItem('sonamu_user_name') || '회원',
            role: sessionStorage.getItem('sonamu_user_role') || '정회원'
        };
    }

    const td = (typeof window.getTodayString === 'function') ? window.getTodayString() : new Date().toISOString().slice(0, 10);
    const dismissKey = `sonamu_welcome_dismiss_${uid}_${td}`;
    const dismissTodayKey = `sonamu_welcome_dismiss_today_${td}`;
    
    let isDismissed = false;
    try {
        if (localStorage.getItem(dismissKey) === '1' || localStorage.getItem(dismissTodayKey) === '1') {
            isDismissed = true;
        }
        if (curUser.googleUid && localStorage.getItem(`sonamu_welcome_dismiss_${curUser.googleUid}_${td}`) === '1') {
            isDismissed = true;
        }
    } catch(e) {}
    
    if (window.welcomeModalState && window.welcomeModalState.dismissedToday && (window.welcomeModalState.dismissedUid === uid || !window.welcomeModalState.dismissedUid)) {
        isDismissed = true;
    }

    if (!force && isDismissed) {
        try {
            const modalEl = window.$('welcome-member-modal');
            if (modalEl) {
                modalEl.classList.add('hidden');
                modalEl.classList.remove('flex');
                modalEl.style.display = 'none';
            }
        } catch(e) {}
        return;
    }

    // 1. 회비 면제 여부 및 미납금 계산
    // [중요] 총무는 클럽 정관상 회비 면제 대상자이므로 직책/역할 기준 100% 면제 처리 (미납 팝업 차단)
    const exemptRoles = ['총무', '파트너', '준회원', '비회원', '게스트', '신입', '신입회원', '휴면', '초청선수', '용병'];
    const userRole = (curUser && curUser.role) || sessionStorage.getItem('sonamu_user_role') || '';
    const isRoleExempt = exemptRoles.includes(userRole) || userRole === '총무';
    
    const curYear = new Date().getFullYear();
    const curMonth = new Date().getMonth() + 1;
    
    let isFeeExempt = isRoleExempt;
    let unpaidAmount = 0;
    let unpaidMonthText = `${curMonth}월 미납`;

    if (!isRoleExempt) {
        let hasPaidYearly = false;
        let hasPaidCurrentMonth = false;
        let isOfficerExempt = false;

        allTrans.filter(t => t.category === 'income' && String(t.name || '').trim() === curUser.name).forEach(t => {
            const ty = String(t.type || '');
            const tYear = t.targetYear ? String(t.targetYear) : String(t.date || '').substring(0, 4);
            if (tYear === String(curYear)) {
                if (ty.includes('총무') || (ty.includes('년회비') && ty.includes('면제')) || ty.includes('면제')) {
                    isOfficerExempt = true;
                } else if (ty.includes('년회비') && !ty.includes('송년회비')) {
                    hasPaidYearly = true;
                } else if (ty.includes('월회비') || ty.includes('회비') || ty === '입급' || ty === '입금') {
                    const months = Array.isArray(t.months) ? t.months : [(t.date || '').split('-')[1]?.replace(/^0+/, '')];
                    if (months.map(Number).includes(curMonth)) {
                        hasPaidCurrentMonth = true;
                    }
                }
            }
        });

        if (isOfficerExempt) {
            isFeeExempt = true;
        } else if (hasPaidYearly || hasPaidCurrentMonth) {
            unpaidAmount = 0;
        } else {
            unpaidAmount = 20000;
        }
    }

    // 2. 미참여 운동 투표 확인
    const teamPosts = [...allEvents].map(e => ({ ...e, dDate: window.getNextRecurringDate(e) })).sort((a, b) => String(a.dDate || a.date).localeCompare(String(b.dDate || b.date)));
    const vTeam = teamPosts.find(e => (e.dDate || e.date) >= td);
    let pendingMatch = null;

    if (vTeam) {
        let v = vTeam.votes && vTeam.votes[uid];
        if (!v && vTeam.pastVotes && vTeam.pastVotes[vTeam.dDate] && vTeam.pastVotes[vTeam.dDate][uid]) {
            v = vTeam.pastVotes[vTeam.dDate][uid];
        }
        const vd = (vTeam.vDate && vTeam.vDate[uid]) ? vTeam.vDate[uid] : (vTeam.dDate || vTeam.date);
        const vClean = v ? String(v).replace('_p', '') : '';

        if (!vClean || vClean === 'pending' || vClean === '미정' || (vd && vd !== vTeam.dDate && vd !== vTeam.date)) {
            const targetDateStr = vTeam.dDate || vTeam.date;
            const curVotes = (vTeam.pastVotes && vTeam.pastVotes[targetDateStr]) ? vTeam.pastVotes[targetDateStr] : (vTeam.votes || {});
            let attendCount = 0;
            Object.keys(curVotes).forEach(mid => {
                const val = curVotes[mid];
                const mDate = (vTeam.vDate && vTeam.vDate[mid]) ? vTeam.vDate[mid] : ((vTeam.pastVDates && vTeam.pastVDates[targetDateStr] && vTeam.pastVDates[targetDateStr][mid]) ? vTeam.pastVDates[targetDateStr][mid] : targetDateStr);
                if (mDate === targetDateStr) {
                    const vc = String(val || '').replace('_p', '');
                    if (['참석', 'attend', '늦참', 'late'].includes(vc)) attendCount++;
                }
            });

            pendingMatch = {
                teamId: vTeam.id,
                dateStr: vTeam.dDate || vTeam.date,
                title: vTeam.title || '정기 운동',
                location: vTeam.location || '삼락생태공원 2코트',
                attendCount: attendCount
            };
        }
    }

    // 3. 미참여 회원 설문 투표 확인
    let pendingSurvey = null;
    if (curUser.role !== '파트너') {
        const activeEvents = [...allPosts].filter(p => p.isEvent && (p.endDate ? p.endDate >= td : (p.date >= td || p.isEvent))).sort((a, b) => String(b.date).localeCompare(String(a.date)));
        const displayEvents = activeEvents.filter(p => (p.endDate ? p.endDate >= td : p.date >= td));
        if (displayEvents[0]) {
            const vEvt = displayEvents[0];
            const v = vEvt.votes && vEvt.votes[uid];
            const vArray = Array.isArray(v) ? v : (v ? [v] : []);
            if (vArray.length === 0 || (vArray.length === 1 && vArray[0] === '미정')) {
                let attendCount = 0;
                let absentCount = 0;
                if (vEvt.votes) {
                    Object.values(vEvt.votes).forEach(val => {
                        const str = Array.isArray(val) ? val.join(',') : String(val || '');
                        if (str.includes('참석') || str.includes('참가')) attendCount++;
                        else if (str.includes('불참')) absentCount++;
                    });
                }
                pendingSurvey = {
                    eventId: vEvt.id,
                    title: vEvt.title || '회원 설문 투표',
                    dateStr: vEvt.eventDate || vEvt.date || '',
                    location: vEvt.eventLocation || vEvt.location || '소나무 족구단',
                    attendCount: attendCount,
                    absentCount: absentCount
                };
            }
        }
    }

    // 회비 미납이 있거나, 미참여 운동투표 또는 회원투표가 있을 때만 웰컴 모달 노출 (불필요한 방해 방지)
    const hasUnpaidFee = !isFeeExempt && unpaidAmount > 0;
    if (!hasUnpaidFee && !pendingMatch && !pendingSurvey && !force) {
        return;
    }

    // 렌더링 실행
    window.renderWelcomeModalContent(curUser, { isFeeExempt, unpaidAmount, unpaidMonthText }, pendingMatch, pendingSurvey);
    const modalEl = window.$('welcome-member-modal');
    if (modalEl) {
        modalEl.classList.remove('hidden');
        modalEl.classList.add('flex');
        modalEl.style.display = 'flex';
        if (window.lucide) window.lucide.createIcons();
    }
};

window.renderWelcomeModalContent = (user, feeInfo, pendingMatch, pendingSurvey) => {
    const container = window.$('welcome-member-modal-container');
    if (!container) return;

    // 등급 뱃지 색상
    let badgeCls = 'bg-blue-400 text-slate-950';
    if (user.role === '파트너') badgeCls = 'bg-pink-400 text-slate-950';
    else if (user.role === '준회원') badgeCls = 'bg-teal-400 text-slate-950';
    else if (['회장', '감독', '총무', '프로그램 관리자'].includes(user.role)) badgeCls = 'bg-purple-400 text-white';

    // 1. 회비 안내 섹션 (면제 또는 완납 시 100% 완전 삭제, 반투명 글래스 테마)
    let feeHtml = '';
    if (!feeInfo.isFeeExempt && feeInfo.unpaidAmount > 0) {
        feeHtml = `
            <div class="bg-gradient-to-r from-amber-600/85 to-orange-600/85 backdrop-blur-md text-white rounded-2xl p-2.5 shadow-md border border-amber-400/50">
                <div class="flex items-center justify-between mb-1.5">
                    <div class="flex items-center gap-1.5">
                        <span class="bg-black/35 text-white text-[10px] font-black px-1.5 py-0.5 rounded backdrop-blur-xs">💳 회비 안내</span>
                        <span class="bg-rose-600 text-white text-[10px] font-black px-1.5 py-0.5 rounded shadow-xs animate-pulse">${feeInfo.unpaidMonthText}</span>
                    </div>
                    <span class="text-xs font-black text-amber-200">${feeInfo.unpaidAmount.toLocaleString()}원</span>
                </div>
                <div class="bg-black/40 border border-amber-300/30 rounded-xl px-2.5 py-1.5 flex items-center justify-between shadow-xs">
                    <div class="flex items-center gap-1.5 min-w-0 flex-1 truncate pr-1">
                        <span class="text-[9px] text-amber-200 bg-amber-950/90 border border-amber-500/40 px-1.5 py-0.5 rounded font-black shrink-0">카카오</span>
                        <span class="font-black text-amber-100 text-xs font-mono tracking-tight shrink-0">3333-38-2146941</span>
                        <span class="text-[10px] text-slate-300 font-medium shrink-0">박인규</span>
                    </div>
                    <button onclick="window.copyWelcomeClubAccount()" class="h-6 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-black shrink-0 active:scale-95 shadow-xs flex items-center gap-1 cursor-pointer transition-all">
                        복사 📋
                    </button>
                </div>
            </div>`;
    }

    // 2. 운동 투표 섹션 (2안: 비비드 일렉트릭 블루 카드 - 모달 배경과 완벽 분리)
    let matchHtml = '';
    if (pendingMatch) {
        if (window.welcomeModalState.matchVoteChoice !== null) {
            matchHtml = `
                <div class="bg-gradient-to-r from-emerald-950/90 via-slate-900 to-slate-900 text-white rounded-2xl px-3 py-2.5 flex items-center justify-between text-xs shadow-md border border-emerald-500/50">
                    <div class="flex items-center gap-2 min-w-0 flex-1 truncate pr-1">
                        <span class="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center font-black text-xs shadow-xs shrink-0">✓</span>
                        <span class="text-xs font-bold text-slate-200 truncate">⚽ 운동투표: <strong class="font-black text-emerald-300 underline">${window.escapeHtml(window.welcomeModalState.matchVoteChoice)}</strong></span>
                    </div>
                    <button onclick="window.welcomeModalState.matchVoteChoice = null; window.checkAndShowWelcomeModal(true);" class="text-[11px] text-emerald-300 hover:text-white underline font-bold cursor-pointer shrink-0">변경</button>
                </div>`;
        } else {
            let dDayBadge = 'D-Day';
            try {
                const targetDateOnly = String(pendingMatch.dateStr || '').substring(0, 10);
                const targetT = new Date(targetDateOnly + 'T00:00:00');
                const todayT = new Date(new Date().toISOString().substring(0, 10) + 'T00:00:00');
                const diffDays = Math.round((targetT - todayT) / (1000 * 60 * 60 * 24));
                if (diffDays === 0) dDayBadge = 'D-Day 오늘';
                else if (diffDays === 1) dDayBadge = 'D-1 내일';
                else if (diffDays > 1) dDayBadge = `D-${diffDays} 이번주`;
            } catch(e) {}

            matchHtml = `
                <div class="bg-gradient-to-b from-[#1e40af] via-[#1d4ed8] to-[#1e3a8a] text-white rounded-2xl p-3 shadow-2xl border-2 border-blue-300/60 space-y-2.5">
                    <div class="flex items-center justify-between">
                        <div class="flex items-center gap-1.5 min-w-0 flex-1 truncate pr-1">
                            <span class="bg-black/35 text-white text-[11px] font-black px-2.5 py-0.5 rounded-lg shadow-sm shrink-0">⚽ 운동 투표</span>
                            <span class="bg-amber-300 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-lg shadow-sm shrink-0">${dDayBadge}</span>
                        </div>
                        <span class="text-[11px] font-black text-emerald-300 bg-black/40 border border-emerald-400/40 px-2 py-0.5 rounded-full shrink-0">
                            🔥 ${pendingMatch.attendCount}명 출석
                        </span>
                    </div>
                    
                    <div class="bg-black/35 rounded-xl p-2.5 border border-white/20 space-y-1">
                        <div class="text-xs sm:text-sm font-black text-white flex items-center gap-1.5 tracking-tight truncate">
                            <span class="text-blue-300 shrink-0 text-sm">📅</span>
                            <span class="truncate">${window.escapeHtml(pendingMatch.dateStr)}</span>
                        </div>
                        <div class="text-[11px] font-bold text-blue-100 flex items-center gap-1 truncate">
                            <span class="text-rose-300 shrink-0 text-sm">📍</span>
                            <span class="truncate">${window.escapeHtml(pendingMatch.location || pendingMatch.title)}</span>
                        </div>
                    </div>

                    <div class="grid grid-cols-3 gap-1.5 pt-0.5">
                        <button onclick="window.castWelcomeMatchVote('attend', '${pendingMatch.teamId}', '${pendingMatch.dateStr}')" class="min-h-[44px] h-[44px] rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 text-slate-950 font-black text-xs shadow-md flex flex-col items-center justify-center border border-emerald-300 active:scale-95 transition-all cursor-pointer">
                            <span class="text-xs font-black">✓ 참석</span>
                            <span class="text-[9px] bg-black/20 text-emerald-950 px-1 py-0.2 rounded font-extrabold mt-0.5">+4 PT</span>
                        </button>
                        <button onclick="window.castWelcomeMatchVote('late', '${pendingMatch.teamId}', '${pendingMatch.dateStr}')" class="min-h-[44px] h-[44px] rounded-xl bg-gradient-to-b from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-slate-950 font-black text-xs shadow-md flex flex-col items-center justify-center border border-amber-200 active:scale-95 transition-all cursor-pointer">
                            <span class="text-xs font-black">⏱ 늦참</span>
                            <span class="text-[9px] bg-black/20 text-amber-950 px-1 py-0.2 rounded font-extrabold mt-0.5">+4 PT</span>
                        </button>
                        <button onclick="window.castWelcomeMatchVote('absent', '${pendingMatch.teamId}', '${pendingMatch.dateStr}')" class="min-h-[44px] h-[44px] rounded-xl bg-black/40 hover:bg-black/50 text-white font-bold text-xs flex items-center justify-center border border-white/20 active:scale-95 transition-all cursor-pointer">
                            <span>✕ 불참</span>
                        </button>
                    </div>
                </div>`;
        }
    }

    // 3. 회원 투표 섹션 (1안 볼드 캡슐 42px 대형 왕버튼)
    let surveyHtml = '';
    if (pendingSurvey) {
        if (window.welcomeModalState.surveyVoteChoice !== null) {
            surveyHtml = `
                <div class="bg-gradient-to-r from-emerald-950/90 via-slate-900 to-slate-900 text-white rounded-2xl px-3 py-2.5 flex items-center justify-between text-xs shadow-md border border-emerald-500/60">
                    <div class="flex items-center gap-2">
                        <span class="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center font-black text-xs shadow-xs shrink-0">✓</span>
                        <span class="text-xs font-black">🏆 회원투표: <strong class="underline font-black text-emerald-200">${window.welcomeModalState.surveyVoteChoice}</strong></span>
                    </div>
                    <button onclick="window.welcomeModalState.surveyVoteChoice = null; window.checkAndShowWelcomeModal(true);" class="text-[11px] text-emerald-200 hover:text-white underline font-bold cursor-pointer shrink-0">변경</button>
                </div>`;
        } else {
            surveyHtml = `
                <div class="bg-gradient-to-r from-emerald-600 via-emerald-600 to-teal-700 text-white rounded-2xl p-2.5 shadow-md border border-emerald-500/70">
                    <div class="flex items-center justify-between mb-0.5">
                        <div class="flex items-center gap-1.5">
                            <span class="bg-black/25 text-white text-[10px] font-black px-1.5 py-0.5 rounded backdrop-blur-xs">🏆 회원투표</span>
                            <span class="text-xs font-black text-white">${window.escapeHtml(pendingSurvey.title)}</span>
                        </div>
                        <span class="text-[10px] font-bold text-emerald-100 bg-black/25 px-2 py-0.5 rounded-full shrink-0">👥 ${pendingSurvey.attendCount + pendingSurvey.absentCount}명 응답</span>
                    </div>
                    <div class="text-[11px] text-emerald-100/90 font-medium mb-1.5 flex items-center gap-1.5">
                        <span>📅 ${window.escapeHtml(pendingSurvey.dateStr || '일정 미정')}</span>
                        <span>·</span>
                        <span>📍 ${window.escapeHtml(pendingSurvey.location)}</span>
                    </div>
                    <div class="grid grid-cols-2 gap-2 pt-1">
                        <button onclick="window.castWelcomeSurveyVote('참가 희망', '${pendingSurvey.eventId}')" class="min-h-[42px] h-[42px] px-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-900 font-black text-xs shadow-md flex items-center justify-center gap-1.5 cursor-pointer ring-1 ring-black/5 active:scale-95 transition-all">
                            <span>✓ 참가 희망</span>
                            <span class="text-[10px] bg-emerald-100 text-emerald-900 px-1.5 py-0.2 rounded font-extrabold">${pendingSurvey.attendCount}명</span>
                        </button>
                        <button onclick="window.castWelcomeSurveyVote('불참', '${pendingSurvey.eventId}')" class="min-h-[42px] h-[42px] px-2 rounded-xl bg-teal-950/40 hover:bg-teal-950/60 text-white border border-teal-300/40 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer backdrop-blur-xs active:scale-95 transition-all">
                            <span>✕ 불참</span>
                            <span class="text-[10px] bg-white/20 text-white px-1.5 py-0.2 rounded font-bold">${pendingSurvey.absentCount}명</span>
                        </button>
                    </div>
                </div>`;
        }
    }

    const td = (typeof window.getTodayString === 'function') ? window.getTodayString() : new Date().toISOString().slice(0, 10);
    let isDismissedToday = false;
    try {
        if (localStorage.getItem(`sonamu_welcome_dismiss_today_${td}`) === '1' ||
            (user && user.id && localStorage.getItem(`sonamu_welcome_dismiss_${user.id}_${td}`) === '1') ||
            (user && user.googleUid && localStorage.getItem(`sonamu_welcome_dismiss_${user.googleUid}_${td}`) === '1') ||
            (window.welcomeModalState && window.welcomeModalState.dismissedToday)) {
            isDismissedToday = true;
        }
    } catch(e) {}

    container.innerHTML = `
        <!-- 반투명 네이비 헤더 -->
        <div class="bg-blue-950/70 px-4 py-3 text-white flex items-center justify-between border-b border-blue-500/30">
            <div class="flex items-center gap-1.5 min-w-0 flex-1 truncate pr-1">
                <span class="text-base shrink-0">🌲</span>
                <span class="text-xs font-black text-white truncate">${window.escapeHtml(user.name)}님, 환영합니다!</span>
                <span class="text-[9px] px-2 py-0.5 rounded-full ${badgeCls} font-black shrink-0">${user.role}</span>
            </div>
            <button type="button" onclick="window.closeWelcomeModal()" aria-label="닫기" class="w-8 h-8 rounded-full flex items-center justify-center text-blue-200 hover:text-white hover:bg-white/10 active:scale-90 text-sm font-bold cursor-pointer shrink-0 transition-all">✕</button>
        </div>

        <!-- 모달 콘텐츠 본문 (반투명 바탕) -->
        <div class="p-3 space-y-2.5 bg-transparent">
            ${feeHtml}
            ${matchHtml}
            ${surveyHtml}
        </div>

        <!-- 하단 반투명 푸터 (터치 영역 최적화 및 확실한 닫기 피드백) -->
        <div class="px-3.5 py-2.5 bg-blue-950/70 border-t border-blue-500/20 flex items-center justify-between gap-2">
            <label class="flex items-center gap-2 cursor-pointer text-xs text-blue-200 hover:text-white font-bold select-none py-1">
                <input type="checkbox" id="chk-welcome-dismiss-today" onchange="window.toggleWelcomeDismissToday(this.checked)" ${isDismissedToday ? 'checked' : ''} class="w-4 h-4 rounded text-blue-600 border-blue-400 focus:ring-0 cursor-pointer">
                <span>오늘 하루 보지 않기</span>
            </label>
            <button type="button" onclick="window.closeWelcomeModal()" class="min-h-[34px] h-[34px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs shadow-md active:scale-95 cursor-pointer shrink-0 flex items-center gap-1 transition-all">
                <span>대시보드 시작</span>
                <span class="text-blue-200">➔</span>
            </button>
        </div>
    `;
};

window.castWelcomeMatchVote = (choiceType, teamId, dateStr, lateTime = null) => {
    if (choiceType === 'late' && lateTime === null && window.openLateArrivalModal) {
        const evt = (teamEvents || []).find(x => x.id === teamId);
        const uid = sessionStorage.getItem('sonamu_user_id');
        const existingLt = (evt && uid && window.getTeamLateTime) ? window.getTeamLateTime(evt, uid, dateStr) : '';
        return window.openLateArrivalModal({
            targetId: teamId,
            vDate: dateStr,
            currentLateTime: existingLt,
            onConfirm: (pickedTime) => window.castWelcomeMatchVote('late', teamId, dateStr, pickedTime)
        });
    }

    let label = '참석 (+4PT)';
    if (choiceType === 'late') label = lateTime ? `늦참 ${lateTime} (+4PT)` : '늦참 (+4PT)';
    else if (choiceType === 'absent') label = '불참';

    window.welcomeModalState.matchVoteChoice = label;
    if (window.showToast) window.showToast(`운동투표 [${label}] 완료되었습니다!`);
    
    // 모달 상태 즉각 갱신 (낙관적 UI 반영 0.01초)
    window.checkAndShowWelcomeModal(true);

    // 실제 Firestore 투표 반영 (비동기 백그라운드)
    try {
        if (window.castVoteTeam) {
            window.castVoteTeam(choiceType, teamId, dateStr, choiceType === 'late' ? (lateTime ?? '') : null).catch(err => console.warn("Vote sync:", err));
        }
    } catch(e) {
        console.warn("Welcome match vote error:", e);
    }
};

window.castWelcomeSurveyVote = (choice, eventId) => {
    window.welcomeModalState.surveyVoteChoice = choice;
    if (window.showToast) window.showToast(`회원투표 [${choice}] 완료되었습니다!`);
    
    // 모달 상태 즉각 갱신 (낙관적 UI 반영 0.01초)
    window.checkAndShowWelcomeModal(true);

    // 실제 Firestore 투표 반영 (비동기 백그라운드)
    try {
        if (window.castVoteEvent) {
            window.castVoteEvent(choice, eventId).catch(err => console.warn("Vote survey sync:", err));
        }
    } catch(e) {
        console.warn("Welcome survey vote error:", e);
    }
};

window.copyWelcomeClubAccount = () => {
    if (navigator.clipboard) {
        navigator.clipboard.writeText('3333382146941').catch(() => {});
    }
    if (window.showToast) window.showToast('카카오뱅크 3333-38-2146941 (박인규) 계좌가 복사되었습니다!');
};

window.closeWelcomeModal = () => {
    try {
        const chk = document.getElementById('chk-welcome-dismiss-today');
        const isChecked = (chk && chk.checked) || (window.welcomeModalState && window.welcomeModalState.dismissedToday);
        if (isChecked) {
            window.toggleWelcomeDismissToday(true);
        }
    } catch(err) {
        console.warn("Error processing welcome modal close dismissal:", err);
    } finally {
        // Multi-layer guaranteed close: both class and inline style
        try {
            const modalEl = document.getElementById('welcome-member-modal');
            if (modalEl) {
                modalEl.classList.add('hidden');
                modalEl.classList.remove('flex');
                modalEl.style.display = 'none';
            }
        } catch(e) {
            console.error("Failed to hide welcome modal element:", e);
        }
    }
};
