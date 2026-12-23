// --- [Obsolete] updateMileageStartDate removed ---

// [시스템] 마일리지 전수 조사 및 실시간 동기화 (Ongoing + Historical)
window.syncMileageHistory = async () => {
    if (sessionStorage.getItem('sonamu_user_id') !== 'master' && sessionStorage.getItem('sonamu_user_role') !== '프로그램 관리자') return window.showAlert("마스터/프로그램 관리자 계정만 접근 가능합니다.");
    
    window.showConfirm("전체 회원의 마일리지를 활동 이력 기반으로 정밀 재계산하시겠습니까?\n\n(참고: 시작일 이전의 데이터는 합계에서 제외됩니다)", async () => {
        if(window.isSavingData) return; window.isSavingData = true;
        
        try {
            await db.runTransaction(async (tx) => {
                const snapM = await tx.get(docMembers);
                const snapS = await tx.get(docSports);
                const snapB = await tx.get(docBoard);
                if(!snapM.exists || !snapS.exists || !snapB.exists) return;

                const membersList = snapM.data().members || [];
                const evts = snapS.data().teamEvents || [];
                const postsList = snapB.data().posts || [];

                membersList.forEach(m => {
                    if(m.role !== '파트너') {
                        // [중합] 모든 계산 경로를 단일 엔진으로 통일
                        m.score = window.getMemberCalculatedScore(m, evts, postsList);
                        if (m.scoreYear !== undefined) delete m.scoreYear; 
                    }
                });

                tx.update(docMembers, { members: membersList, updatedAt: new Date().toISOString() });
            });
            window.showToast("마일리지 전수 조사가 완료되었습니다.");
            window.updateDashboard();
            window.renderActivities();
        } catch (err) {
            console.error("Sync Error:", err);
            window.showAlert("동기화 중 오류가 발생했습니다.");
        } finally {
            window.isSavingData = false;
        }
    });
};

// --- Board / Posts ---
window.toggleEventFields = () => { const c = window.$('board-is-event')?.checked; window.$('event-fields')?.classList.toggle('hidden', !c); if(c) { window.$('board-is-anon').checked = false; window.toggleAnonFields(); window.$('end-date-container')?.classList.remove('hidden'); } else if(!window.$('board-is-anon')?.checked) { window.$('end-date-container')?.classList.add('hidden'); } };
window.toggleAnonFields = () => { const c = window.$('board-is-anon')?.checked; window.$('anon-fields')?.classList.toggle('hidden', !c); if(c) { window.$('board-is-event').checked = false; window.toggleEventFields(); window.$('end-date-container')?.classList.remove('hidden'); } else if(!window.$('board-is-event')?.checked) { window.$('end-date-container')?.classList.add('hidden'); } };
window.toggleEndedPosts = () => { isShowingEndedPosts = !isShowingEndedPosts; const b=window.$('btn-toggle-ended-posts'); if(b) b.innerText=isShowingEndedPosts?'진행중 공지/투표 보기':'종료된 투표 보기'; window.renderPosts(); };

window.resetBoardForm = () => {
    editingPostId = null;
    window.setVal('board-title'); window.setVal('board-content'); window.setVal('board-event-date'); window.setVal('board-event-location'); window.setVal('board-end-date');
    window.$('board-is-event').checked = false; window.$('board-is-anon').checked = false; window.$('board-event-allow-multiple').checked = false;
    window.setVal('board-event-options', '참석,불참,미정'); window.setVal('board-anon-options', '찬성,반대,미정');
    window.toggleEventFields(); window.toggleAnonFields();
    window.$('btn-board-submit').innerText = '등록'; window.$('btn-board-cancel').classList.add('hidden');
};

window.editPost = id => {
    const p = (posts||[]).find(x=>x.id===id); if(!p) return;
    const fc = window.$('board-form-container');
    if (fc) fc.classList.remove('hidden');
    editingPostId = id;
    window.setVal('board-title', p.title);
    window.setVal('board-content', p.content);
    window.setVal('board-end-date', p.endDate || '');
    
    window.$('board-is-event').checked = !!p.isEvent;
    window.$('board-is-anon').checked = !!p.isAnon;

    if(p.isEvent) {
        window.setVal('board-event-date', p.eventDate || '');
        window.setVal('board-event-location', p.eventLocation || '');
        window.$('board-event-allow-multiple').checked = !!p.allowMultiple;
        window.setVal('board-event-options', (p.eventOptions||['참석','불참','미정']).join(','));
    } else if(p.isAnon) {
        window.setVal('board-anon-options', (p.anonOptions||['찬성','반대','미정']).join(','));
    }

    window.toggleEventFields(); window.toggleAnonFields();
    
    window.$('btn-board-submit').innerText = '수정 완료';
    window.$('btn-board-cancel').classList.remove('hidden');
    window.scrollTo({top: window.$('board-form-container').offsetTop - 100, behavior: 'smooth'});
};

window.addPost = async () => {
    if(!window.isNoticeAdmin()) { window.showAlert("권한이 없습니다."); return; }
    if(window.isSavingData) return; window.isSavingData = true;
    
    const titleObj = window.$('board-title'), contentObj = window.$('board-content');
    const t = window.escapeHtml(titleObj ? titleObj.value.trim() : ""), c = window.escapeHtml(contentObj ? contentObj.value.trim() : "");
    
    if(!t) { window.isSavingData = false; return window.showAlert("게시글/투표의 제목을 입력하세요."); }
    
    const isEvent = window.$('board-is-event')?.checked || false;
    const isAnon = window.$('board-is-anon')?.checked || false;
    const endDate = window.$('board-end-date')?.value || "";

    if((isEvent || isAnon) && !endDate) { 
        window.isSavingData = false; 
        return window.showAlert("투표의 경우 반드시 종료일을 설정해야 등록이 가능합니다."); 
    }

    let p = { id: editingPostId || 'p_'+Date.now(), title: t, content: c, date: window.getTodayString(), isEvent: isEvent, isAnon: isAnon, endDate: endDate };
    
    // 기존 투표 데이터 보존 (수정 시)
    if(editingPostId) {
        const oldP = (posts||[]).find(x=>x.id===editingPostId);
        if(oldP && oldP.votes) p.votes = oldP.votes;
        else p.votes = {};
    } else {
        p.votes = {};
    }

    if(p.isEvent) {
        p.eventDate = window.$('board-event-date')?.value || "";
        p.eventLocation = window.$('board-event-location')?.value || "";
        p.allowMultiple = window.$('board-event-allow-multiple')?.checked || false;
        p.eventOptions = (window.$('board-event-options')?.value || "").split(',').map(x=>x.trim()).filter(Boolean);
        if(!p.eventOptions.length) p.eventOptions = ['참석','불참','미정'];
    } else if(p.isAnon) {
        p.anonOptions = (window.$('board-anon-options')?.value || "").split(',').map(x=>x.trim()).filter(Boolean);
        if(!p.anonOptions.length) p.anonOptions = ['찬성','반대','미정'];
    }
    
    if(!posts) posts = [];
    if(editingPostId) {
        posts = posts.map(x=>x.id===editingPostId ? p : x);
    } else {
        posts.push(p);
    }
    
    try {
        const snapshotPosts = JSON.parse(JSON.stringify(posts)); // 데이터 정합성을 위한 스냅샷
        window.resetBoardForm(); 
        window.updateUI(); 
        // [중요] force=true(세번째 인자)를 전달하여 saveData 내부 락을 통과시킴
        await window.saveData('board', true, true, snapshotPosts); 
    } catch(err) {
        console.error("Board Save Error:", err);
        window.showAlert("서버 저장 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
    } finally {
        window.isSavingData = false;
    }
};

window.deletePost = async id => {
    if(!window.isNoticeAdmin()) return;
    window.showConfirm("게시판 또는 무기명 투표를 삭제하시겠습니까?", async () => {
        if(window.isSavingData) return; window.isSavingData = true;
        
        if(!window._deletedPostIds) window._deletedPostIds = [];
        window._deletedPostIds.push(id);
        
        posts = (posts||[]).filter(x => x.id !== id);
        const snapshotPosts = JSON.parse(JSON.stringify(posts));
        window.updateUI(); 
        
        try {
            await window.saveData('board', true, true, snapshotPosts); 
        } catch(err) {
            console.error("Delete Fail:", err);
        }
        window.isSavingData = false;
    });
};

window.renderPosts = () => {
    const list = window.$('post-list'); if(!list) return;
    const td = window.getTodayString();
    
    let targetPosts = [...(posts||[])].filter(p => !p.isFreePost);
    if (isShowingEndedPosts) {
        targetPosts = targetPosts.filter(p => p.endDate && p.endDate < td);
    } else {
        targetPosts = targetPosts.filter(p => !p.endDate || p.endDate >= td);
    }
    
    targetPosts.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    
    list.innerHTML = targetPosts.length ? targetPosts.map(p => {
        const isEnded = p.endDate && p.endDate < td;
        let badge = '';
        if (isEnded) badge = '<span class="text-[10px] font-black bg-slate-500 text-white px-2 py-1 rounded-md shadow-sm mr-1.5">종료</span>';
        else if(p.isEvent) badge = '<span class="text-[10px] font-black bg-green-500 text-white px-2 py-1 rounded-md shadow-sm mr-1.5">회원투표</span>';
        else if(p.isAnon) badge = '<span class="text-[10px] font-black bg-rose-500 text-white px-2 py-1 rounded-md shadow-sm mr-1.5">무기명투표</span>';
        else badge = '<span class="text-[10px] font-black bg-slate-800 text-white px-2 py-1 rounded-md shadow-sm mr-1.5">공지</span>';
        
        let act = '';
        if(p.isEvent || p.isAnon) act = `<button onclick="window.showTab('vote'); window.switchVoteTab('${p.isEvent?'event':'anon'}'); setTimeout(()=>{window.setVal('vote-${p.isEvent?'event':'anon'}-select','${p.id}'); window.changeVote${p.isEvent?'Event':'Anon'}();},10);" class="mt-4 w-full sm:w-auto bg-blue-50 text-blue-700 border border-blue-200 px-5 py-3.5 rounded-xl text-sm font-black shadow-sm hover:shadow-md hover:bg-blue-100 btn-touch inline-flex justify-center items-center gap-2 transition-all"><i data-lucide="vote" class="w-4 h-4"></i> ${isEnded ? '투표 결과 확인' : '투표 참여하기'}</button>`;
        
        return `<div class="bg-slate-50 border border-slate-200 p-5 md:p-6 rounded-[1.5rem] relative group shadow-sm mb-4">
            <div class="absolute top-5 right-5 flex gap-2">
                <button onclick="window.shareKakaoPost('${p.id}')" class="text-slate-400 hover:text-green-500 bg-white border p-1.5 rounded-lg shadow-sm btn-touch transition-colors" title="공유하기"><i data-lucide="share-2" class="w-4 h-4"></i></button>
                ${window.isNoticeAdmin() ? `<button onclick="window.editPost('${p.id}')" class="text-slate-400 hover:text-blue-500 bg-white border p-1.5 rounded-lg shadow-sm btn-touch transition-colors"><i data-lucide="edit-2" class="w-4 h-4"></i></button><button onclick="window.deletePost('${p.id}')" class="text-slate-400 hover:text-red-500 bg-white border p-1.5 rounded-lg shadow-sm btn-touch transition-colors"><i data-lucide="trash-2" class="w-4 h-4"></i></button>` : ''}
            </div>
            <div class="mb-3 flex items-center">${badge} <span class="font-black text-slate-800 ml-1 text-lg leading-tight pr-20">${window.escapeHtml(p.title)}</span></div>
            <div class="text-[10px] text-slate-400 font-bold mb-4 flex flex-wrap gap-3 border-b border-slate-200 pb-3"><span>등록일: ${p.date}</span> ${p.endDate?`<span class="text-rose-500"><i data-lucide="alarm-clock" class="w-3 h-3 inline mr-0.5"></i> 투표마감: ${p.endDate}</span>`:''}</div>
            <div class="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap font-bold bg-white dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-inner leading-relaxed">${window.escapeHtml(p.content||'')}</div>
            ${p.isEvent && p.eventDate ? `<div class="mt-4 text-xs font-black text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800/50 px-4 py-3 rounded-xl inline-flex items-center gap-2 w-full sm:w-auto"><i data-lucide="calendar" class="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"></i> <span>행사 일정: ${p.eventDate} ${p.eventLocation?`<span class="text-emerald-300 mx-1">|</span> 장소: ${window.escapeHtml(p.eventLocation)}`:''}</span></div>` : ''}
            ${act}
        </div>`;
    }).join('') : `<div class="text-center py-16 text-slate-400 font-black border-2 border-dashed border-slate-200 bg-slate-50 rounded-[2rem] shadow-inner">게시물이 존재하지 않습니다.</div>`;
    if(window.lucide) window.lucide.createIcons();
};
