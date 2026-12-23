// --- [9. 탭: 수입/지출 및 특별회비] ---
window.updatePaidMonthsUI = () => {
    const n=window.$('income-member')?.value, y=window.$('income-target-year')?.value, a=window.$('income-account')?.value, cb=document.querySelectorAll('.income-month-cb');
    cb.forEach(c=>{ c.disabled=false; c.checked=false; c.parentElement.classList.remove('opacity-40'); });
    if(!n||!y||!(a==='월회비'||a==='면제')) return;
    
    // 가입일 이전 월 비활성화 처리
    const mem = (members || []).find(m => m.name === n);
    let joinYear = null, joinMonth = null;
    if (mem && mem.joinDate) {
        const parts = mem.joinDate.split('-');
        if (parts.length >= 2) {
            joinYear = parseInt(parts[0]);
            joinMonth = parseInt(parts[1]);
        }
    }

    let pm=new Set(), isY=false;
    (transactions||[]).filter(t=>t.category==='income'&&t.name===n).forEach(t=>{ const ty=t.targetYear?String(t.targetYear):String(t.date||'').substring(0,4); if(ty===String(y)){ const tp=String(t.type||''); if(tp.includes('년회비') && !tp.includes('송년회비')) isY=true; else if(Array.isArray(t.months)) t.months.forEach(m=>pm.add(parseInt(m))); } });
    
    cb.forEach((c,i)=>{
        const mVal = i + 1;
        // 이미 납부한 달인 경우
        if (isY || pm.has(mVal)) {
            c.checked = true;
            c.disabled = true;
            c.parentElement.classList.add('opacity-40');
        } 
        // 가입일 이전 연도/월인 경우 비활성화 (체크는 안 함)
        else if (joinYear !== null && joinMonth !== null) {
            const targetY = parseInt(y);
            if (targetY < joinYear || (targetY === joinYear && mVal < joinMonth)) {
                c.disabled = true;
                c.parentElement.classList.add('opacity-40');
            }
        }
    });
};
window._isIncomeTargetYearAccount = (a) => {
    const s = String(a || '').trim();
    if (!s) return false;
    return s === '월회비' || s === '년회비' || s.includes('면제') ||
        s.startsWith('야유회비') || s === '송년회비' || s === '유니폼비용(바람막이)' ||
        s === '대회참가비(시장기)' || s === '대회참가비(협회장기)' || s === '대회참가비(의장기)';
};

window.autoPrice = (forceRecalc = false) => {
    const a = window.$('income-account')?.value;
    const iF = window._isIncomeTargetYearAccount(a);
    const iM = a === '월회비' || a === '면제';
    window.$('month-selector-container')?.classList.toggle('hidden', !iM);
    window.$('year-selector-container')?.classList.toggle('hidden', !iF);
    
    // [중요] 수정 모드(editingTransactionId 존재)이거나 기존 금액이 입력되어 있을 때 forceRecalc이 아니면 기존 금액 보존!
    if (editingTransactionId && !forceRecalc) {
        const curAmt = window.$('income-amount')?.value;
        if (curAmt !== undefined && curAmt !== '' && curAmt !== null) {
            return;
        }
    }
    
    if (iM) {
        window.setVal('income-amount', a === '월회비' ? 20000 * Array.from(document.querySelectorAll('.income-month-cb:checked:not(:disabled)')).length : 0);
    } else if (a === '년회비') {
        window.setVal('income-amount', 200000);
    } else if (a?.includes('면제')) {
        window.setVal('income-amount', 0);
    } else if (iF) {
        const tYr = window.$('income-target-year')?.value || new Date().getFullYear();
        const feeMap = (typeof reportCategoryFees !== 'undefined' && reportCategoryFees) ? reportCategoryFees : {};
        const presetFee = feeMap[`${tYr}|${a}`];
        window.setVal('income-amount', (presetFee !== undefined && presetFee !== '') ? Number(presetFee) : '');
    } else {
        window.setVal('income-amount', '');
    }
};
window.updateMemberSelect = () => { window.setHtml('income-member', '<option value="">선택</option>'+(members||[]).filter(m=>m.role!=='파트너' && m.role!=='준회원' && m.role!=='초청선수').map(m=>`<option value="${m.name}">${m.name}</option>`).join('')); const mc=window.$('month-checkboxes'); if(mc&&!mc.innerHTML) window.setHtml('month-checkboxes', Array.from({length:12},(_,i)=>`<label class="flex flex-col items-center bg-white border p-1.5 rounded"><input type="checkbox" class="income-month-cb" value="${i+1}" onchange="window.autoPrice()"><span class="text-xs">${i+1}월</span></label>`).join('')); window.updatePaidMonthsUI(); };
window.resetTransactionForm = c => { 
    editingTransactionId = null; 
    window.setVal(c + '-member'); window.setVal(c + '-account'); window.$(c + '-account')?.classList.add('hidden'); 
    window.setVal(c + '-amount'); window.setVal(c + '-note'); window.$('btn-' + c + '-cancel')?.classList.add('hidden'); 
    const b = window.$('btn-' + c + '-submit');
    if (b) {
        b.innerText = '등록';
        b.className = "flex-1 bg-slate-900 hover:bg-slate-800 text-white p-3 rounded-xl font-black shadow-md transition-all";
    }
    const ad = window.$(`btn-${c}-account`)?.querySelector('span') || window.$(`${c}-account-display`);
    if (ad) {
        ad.innerText = '항목 선택';
        window.$(`btn-${c}-account`)?.classList.add('text-slate-400');
        window.$(`btn-${c}-account`)?.classList.remove('text-slate-800');
    }
    if (c === 'expense') window.clearReceipt();
    if (c === 'income') { 
        window.setVal('income-target-year', String(new Date().getFullYear()));
        const md = window.$('income-member-display'); 
        const mb = window.$('btn-income-member');
        if (md) { md.innerText = '회원 선택'; } 
        if (mb) { mb.classList.add('text-slate-400'); mb.classList.remove('text-slate-800', 'opacity-50', 'pointer-events-none', 'bg-slate-50'); }
        document.querySelectorAll('.income-month-cb').forEach(cb => { cb.checked = false; cb.disabled = false; cb.parentElement.classList.remove('opacity-40'); }); 
        window.$('income-note')?.classList.add('hidden');
        window.autoPrice(true);
    }
    // 신규 등록용 오늘 날짜로 재설정
    if (window.getTodayString) window.setVal(c + '-date', window.getTodayString());
    // 수정 모드 알림 배너 제거
    const banner = window.$('finance-edit-banner-' + c);
    if (banner) banner.remove();
};
window.addTransaction = async c => {
    if(c==='income' && !window.isFinanceAdmin()) { window.showAlert("권한이 없습니다."); return; }
    if(c==='expense' && !window.isExpenseAdmin()) { window.showAlert("권한이 없습니다."); return; }
    if(window.isSavingData) return; 
    const n=window.$(c+'-member')?.value, a=window.$(c+'-account')?.value, am=window.$(c+'-amount')?.value, d=window.$(c+'-date')?.value, no=window.$(c+'-note')?.value;
    if(c==='income' && (!a || !am || (!a.includes('특별찬조') && a !== '직접입력' && a !== '은행이자및캐쉬백' && a !== '상금/대체입금' && !n))) return window.showAlert("입력 부족 (항목, 금액, 회원을 확인해주세요)");
    if(c==='expense' && (!a || !am)) return window.showAlert("입력 부족");
    if(parseInt(am) < 0) return window.showAlert("금액은 0보다 커야 합니다.");
    window.isSavingData = true; let txName = n;
    // 회원 드롭다운이 남아있어도 공용 자금 성격인 경우 강제로 덮어쓰기
    if (c === 'income') {
        if (a === '은행이자및캐쉬백' || a === '상금/대체입금') {
            txName = '시스템';
        } else if (a.includes('특별찬조')) {
            txName = '비회원';
        } else if (!n && a === '직접입력') {
            txName = '비회원';
        }
    }
    const actorName = sessionStorage.getItem('sonamu_user_name') || sessionStorage.getItem('sonamu_user_id') || '관리자';
    const nowIso = new Date().toISOString();
    const oldTx = editingTransactionId ? (transactions||[]).find(x=>x.id===editingTransactionId) : null;
    const uniqueTxId = editingTransactionId || ('tx_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7));
    let tx={
        id: uniqueTxId,
        category: c,
        name: txName||'',
        type: a,
        amount: parseInt(am)||0,
        date: d||window.getTodayString(),
        note: no||'',
        createdAt: oldTx?.createdAt || Date.now(),
        createdBy: oldTx?.createdBy || actorName,
        updatedAt: nowIso,
        updatedBy: actorName,
        editHistory: Array.isArray(oldTx?.editHistory) ? [...oldTx.editHistory] : []
    };
    
    // [추가] 영수증 업로드 로직 (회계 불변 원칙: 수정 시 기존 영수증 파일은 즉시 삭제하지 않고 이력에 보존)
    if(c==='expense') {
        const fileInput = window.$('expense-receipt');
        if(fileInput && fileInput.files[0]) {
            try {
                const file = fileInput.files[0];
                const btn = window.$('btn-expense-submit');
                if(btn) btn.innerText = '업로드 중...';

                const blob = await window.resizeImage(file, 1200);
                const path = `receipts/${tx.id}_${Date.now()}.jpg`;
                const ref = storage.ref().child(path);
                await ref.put(blob);
                tx.receiptUrl = await ref.getDownloadURL();
                tx.receiptPath = path;
            } catch(e) {
                console.error("Receipt upload failed:", e);
                window.showAlert("영수증 업로드에 실패했습니다. (나중에 다시 시도하거나 사진 없이 등록 가능)");
            }
        } else if(oldTx && oldTx.receiptUrl) {
            // 수정 시 사진을 건드리지 않았다면 기존 정보 유지
            tx.receiptUrl = oldTx.receiptUrl;
            tx.receiptPath = oldTx.receiptPath;
        }
    }

    if(c==='income') { const iF=window._isIncomeTargetYearAccount(a), iM=a==='월회비'||a==='면제'; if(iF) tx.targetYear=window.$('income-target-year')?.value||new Date().getFullYear(); if(iM) { let m=Array.from(document.querySelectorAll('.income-month-cb:checked:not(:disabled)')).map(cb=>cb.value); if(!m.length) { window.isSavingData = false; return window.showAlert("월 선택 필요"); } tx.months=m; } }
    if (oldTx) {
        tx.editHistory.push({
            at: nowIso,
            by: actorName,
            before: { date: oldTx.date, name: oldTx.name, type: oldTx.type, amount: oldTx.amount, note: oldTx.note || '', months: oldTx.months || null, receiptUrl: oldTx.receiptUrl || null },
            after: { date: tx.date, name: tx.name, type: tx.type, amount: tx.amount, note: tx.note || '', months: tx.months || null }
        });
    }
    if(editingTransactionId) transactions=(transactions||[]).map(t=>t.id===editingTransactionId?tx:t); else transactions.unshift(tx);
    window.resetTransactionForm(c); window.updateUI(); await window.saveData('finance', true); window.isSavingData = false;
};
window.deleteTransaction = async id => { 
    const t=(transactions||[]).find(x=>x.id===id); 
    if(!t) return;
    if(t.category==='income' && !window.isFinanceAdmin()) { window.showAlert("권한이 없습니다."); return; }
    if(t.category==='expense' && !window.isExpenseAdmin()) { window.showAlert("권한이 없습니다."); return; }
    window.showConfirm("삭제하시겠습니까?\n(휴지통으로 이동되며 영수증 및 원장 이력은 보존됩니다)", async ()=>{ 
        if(window.isSavingData) return; window.isSavingData=true; 
        const t=(transactions||[]).find(x=>x.id===id); 
        if(t){
            const actorName = sessionStorage.getItem('sonamu_user_name') || sessionStorage.getItem('sonamu_user_id') || '관리자';
            // 회계 불변 원칙: 휴지통 이동 시 영수증 파일을 즉시 삭제하지 않고 복구 가능하도록 보존
            deletedTransactions.push({ ...t, deletedAt: new Date().toISOString(), deletedBy: actorName }); 
            transactions=(transactions||[]).filter(x=>x.id!==id); 
            if(id.startsWith('tx_sd_')) {
                const sdId = id.substring(3, id.lastIndexOf('_'));
                const mName = t.name;
                const sd = (specialDues||[]).find(x => x.id === sdId);
                if (sd && sd.paids) sd.paids = sd.paids.filter(x => x !== mName);
            }
            window.updateUI(); await window.saveData('finance', true);
        } 
        window.isSavingData=false; 
    }); 
};
window.editTransaction = id => {
    const t = (transactions || []).find(x => x.id === id);
    if (!t) return;

    const c = t.category;
    editingTransactionId = id;

    // 1. 탭 전환 및 입력 폼 자동 펼침
    if (typeof window.switchFinanceTab === 'function') window.switchFinanceTab(c);
    const fBox = window.$(c + '-form-box');
    if (fBox) fBox.classList.remove('hidden');

    // 2. 날짜 정규화 및 설정 (YYYY-MM-DD 형식 확실 보장)
    let formattedDate = '';
    if (t.date) {
        const m = String(t.date).match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
        if (m) {
            formattedDate = `${m[1]}-${String(m[2]).padStart(2, '0')}-${String(m[3]).padStart(2, '0')}`;
        } else {
            const parsed = new Date(t.date);
            if (!isNaN(parsed.getTime())) {
                formattedDate = parsed.toISOString().slice(0, 10);
            } else {
                formattedDate = window.getTodayString ? window.getTodayString() : '';
            }
        }
    } else {
        formattedDate = window.getTodayString ? window.getTodayString() : '';
    }
    window.setVal(c + '-date', formattedDate);

    // 3. 메모 및 공통 필드
    window.setVal(c + '-note', t.note || '');

    // 4. 항목(계정) 처리
    const accInput = window.$(c + '-account');
    const accDisplay = window.$(c + '-account-display');
    const accBtn = window.$(`btn-${c}-account`);
    
    if (accInput && accDisplay) {
        const incomeList = ['월회비', '년회비', '송년회비', '야유회비', '유니폼비용', '찬조금(회원)', '특별찬조(비회원)', '대회참가비', '행사참가비', '면제', '식대(개별납부)', '은행이자및캐쉬백', '상금/대체입금', '직접입력'];
        const expenseList = ['식대', '생수및간식', '용품', '유니폼비용', '대회참가비', '대한족구협회비', '구리시족구협회비', '찬조금', '경조사비', '행사준비비', '직접입력'];
        const list = c === 'income' ? incomeList : expenseList;
        
        if (list.includes(t.type) || String(t.type || '').startsWith('대회참가비(') || String(t.type || '').startsWith('야유회비(') || String(t.type || '').startsWith('유니폼비용(')) {
            accInput.value = t.type;
            accDisplay.innerText = t.type;
            accInput.classList.add('hidden');
        } else {
            accInput.value = t.type || '';
            accDisplay.innerText = t.type ? t.type : '직접입력';
            accInput.classList.remove('hidden');
        }
        if (accBtn) { accBtn.classList.remove('text-slate-400'); accBtn.classList.add('text-slate-800'); }
    }

    // 5. 수입/지출 전용 필드 처리
    if (c === 'income') {
        window.setVal('income-member', t.name || '');
        const memDisplay = window.$('income-member-display');
        const memBtn = window.$('btn-income-member');
        if (memDisplay) memDisplay.innerText = t.name || '회원 선택';
        
        if (String(t.type).includes('특별찬조') || t.type === '은행이자및캐쉬백' || t.type === '상금/대체입금') {
            if (memBtn) memBtn.classList.add('opacity-50', 'pointer-events-none', 'bg-slate-50');
        } else {
            if (memBtn) memBtn.classList.remove('opacity-50', 'pointer-events-none', 'bg-slate-50');
        }

        const fallbackYear = (t.date && String(t.date).length >= 4) ? String(t.date).slice(0, 4) : String(new Date().getFullYear());
        window.setVal('income-target-year', t.targetYear ? String(t.targetYear) : fallbackYear);
        
        // 월 선택 체크박스 처리
        document.querySelectorAll('.income-month-cb').forEach(cb => {
            cb.checked = (t.months || []).includes(cb.value);
            cb.disabled = false;
            cb.parentElement.classList.remove('opacity-40');
        });
        
        // UI 컨테이너 표시 여부 조정 (금액 덮어쓰기 방지: forceRecalc=false)
        window.autoPrice(false);
        
        const noteEl = window.$('income-note');
        if (noteEl) {
            if (String(t.type).includes('특별찬조') || String(t.type).includes('찬조금') || t.type === '직접입력' || String(t.type).includes('식대') || t.type === '은행이자및캐쉬백' || t.type === '상금/대체입금' || String(t.type).includes('참가비') || String(t.type).includes('송년회비') || String(t.type).includes('야유회비') || String(t.type).includes('유니폼비용') || t.note) {
                noteEl.classList.remove('hidden');
                noteEl.placeholder = String(t.type).includes('비회원') ? '비고 (성명, 내역 등 기재)' : (t.type === '상금/대체입금' ? '비고 (대회명, 입금자명, 내역 등 기재)' : (String(t.type).includes('대회') ? '비고 (대회명, 부서 등 기재)' : (String(t.type).includes('행사') ? '비고 (행사명, 내용 등 기재)' : (t.type === '은행이자및캐쉬백' ? '비고 (예금이자, 캐쉬백 등)' : '비고 (내용 등)'))));
            } else {
                noteEl.classList.add('hidden');
            }
        }
    } else if (c === 'expense') {
        if (t.receiptUrl) {
            const preview = window.$('receipt-preview-img');
            const container = window.$('receipt-preview-container');
            const filename = window.$('receipt-filename');
            const clearBtn = window.$('btn-receipt-clear');
            if (preview) preview.src = t.receiptUrl;
            if (container) container.classList.remove('hidden');
            if (filename) filename.innerText = '첨부된 영수증 있음';
            if (clearBtn) clearBtn.classList.remove('hidden');
        } else {
            window.clearReceipt();
        }
    }

    // 6. [핵심] 기존 금액 설정 (autoPrice() 뒤에서 기존 금액 100% 확실 보장!)
    if (t.amount !== undefined && t.amount !== null) {
        window.setVal(c + '-amount', t.amount);
    }

    // 7. 등록 버튼을 '수정 완료'로 전환 및 취소 버튼 활성화
    const submitBtn = window.$('btn-' + c + '-submit');
    if (submitBtn) {
        submitBtn.innerText = '수정 완료';
        submitBtn.className = "flex-1 bg-indigo-600 hover:bg-indigo-700 text-white p-3 rounded-xl font-black shadow-md transition-all";
    }
    const cancelBtn = window.$('btn-' + c + '-cancel');
    if (cancelBtn) {
        cancelBtn.classList.remove('hidden');
    }

    // 8. 상단 내역 수정 안내 배너 노출
    const editContainer = window.$(c + '-form-box') || window.$(c + '-view')?.querySelector('.bg-white');
    if (editContainer) {
        let banner = window.$('finance-edit-banner-' + c);
        if (!banner) {
            banner = document.createElement('div');
            banner.id = 'finance-edit-banner-' + c;
            editContainer.prepend(banner);
        }
        banner.className = "mb-4 p-3 bg-gradient-to-r from-indigo-50 to-blue-50 border-2 border-indigo-200 rounded-2xl flex items-center justify-between text-xs font-black text-indigo-900 shadow-sm animate-newsFadeIn";
        banner.innerHTML = `
            <div class="flex items-center gap-2 flex-wrap">
                <span class="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-black">수정 모드</span>
                <span>기존 날짜(<strong>${formattedDate}</strong>)와 금액(<strong>${(Number(t.amount)||0).toLocaleString()}원</strong>)이 자동 입력되었습니다. 항목 등을 수정한 후 [수정 완료]를 누르세요.</span>
            </div>
            <button type="button" onclick="window.resetTransactionForm('${c}')" class="text-[11px] text-slate-500 hover:text-rose-600 underline ml-2 font-black shrink-0">수정 취소</button>
        `;
    }

    // 9. 폼 영역으로 부드럽게 스크롤 이동
    const formView = window.$(c + '-view');
    if (formView) {
        formView.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (window.showToast) {
        window.showToast(`기존 내역(날짜: ${formattedDate}, 금액: ${(Number(t.amount)||0).toLocaleString()}원)을 불러왔습니다.`);
    }
};
window.restoreTransaction = async id => { 
    if(window.isSavingData) return; window.isSavingData=true; 
    const t=(deletedTransactions||[]).find(x=>x.id===id); 
    if(t){
        delete t.deletedAt; transactions.push(t); 
        deletedTransactions=(deletedTransactions||[]).filter(x=>x.id!==id); 
        if(id.startsWith('tx_sd_')) {
            const sdId = id.substring(3, id.lastIndexOf('_'));
            const mName = t.name;
            const sd = (specialDues||[]).find(x => x.id === sdId);
            if (sd) {
                if(!sd.paids) sd.paids = [];
                if(!sd.paids.includes(mName)) sd.paids.push(mName);
            }
        }
        window.updateUI(); await window.saveData('finance', true);
    } 
    window.isSavingData=false; 
};
window.toggleTrash = t => { isShowingTrash[t] = !isShowingTrash[t]; window.updateUI(); };
window.changeLedgerMonth = d => { let [y,m]=currentLedgerMonthStr.split('-').map(Number); m+=d; if(m>12){m=1;y++;} if(m<1){m=12;y--;} currentLedgerMonthStr=`${y}-${String(m).padStart(2,'0')}`; document.querySelectorAll('.ledger-month-display').forEach(el=>el.innerText=currentLedgerMonthStr); window.renderTransactionLists(); };
window.emptyTrash = async c => { 
    window.showConfirm("영구 삭제하시겠습니까?", async ()=>{ 
        if(window.isSavingData) return; window.isSavingData=true; 
        if(c === 'member') {
            if (!window._purgedMemberIds) window._purgedMemberIds = [];
            (deletedMembers || []).forEach(m => {
                if (m && m.id && !window._purgedMemberIds.includes(m.id)) window._purgedMemberIds.push(m.id);
            });
            deletedMembers = [];
            window.renderMemberList();
            await window.saveData('members', true);
        } else {
            deletedTransactions=(deletedTransactions||[]).filter(t=>t.category!==c); 
            window.renderTransactionLists(); 
            await window.saveData('finance'); 
        }
        window.isSavingData=false; 
    }); 
};

const PRESET_INCOME_ACCOUNTS = ['월회비', '년회비', '송년회비', '야유회비', '유니폼비용', '찬조금(회원)', '특별찬조(비회원)', '대회참가비', '행사참가비', '면제', '식대(개별납부)', '은행이자및캐쉬백', '상금/대체입금'];
const PRESET_EXPENSE_ACCOUNTS = ['식대', '생수및간식', '용품', '유니폼비용', '대회참가비', '대한족구협회비', '구리시족구협회비', '찬조금', '경조사비', '행사준비비'];

const customBadgeHtml = `<span class="text-[9px] bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300 border border-slate-200 dark:border-white/10 px-1.5 py-0.5 rounded font-black whitespace-nowrap">직접입력</span>`;

function isCustomFinanceAccount(category, typeStr) {
    const val = String(typeStr || '').trim();
    if (!val) return false;
    if (val.startsWith('대회참가비(') || val.startsWith('야유회비(') || val.startsWith('유니폼비용(') || val.startsWith('[특별청구]')) return false;
    const list = category === 'income' ? PRESET_INCOME_ACCOUNTS : PRESET_EXPENSE_ACCOUNTS;
    return !list.includes(val);
}

window.populateIncomeFilterOptions = () => {
    const mSel = window.$('income-filter-member');
    if (!mSel) return;

    const prevM = mSel.value;

    const memberNames = new Set();
    [...(members || [])]
        .filter(m => m && m.name)
        .sort((a, b) => String(a.name).localeCompare(String(b.name), 'ko'))
        .forEach(m => memberNames.add(String(m.name).trim()));

    (transactions || []).forEach(t => {
        if (t.category !== 'income') return;
        if (t.name) memberNames.add(String(t.name).trim());
    });

    const sortedMembers = Array.from(memberNames).filter(Boolean).sort((a, b) => a.localeCompare(b, 'ko'));
    mSel.innerHTML = `<option value="">전체 회원</option>` + sortedMembers.map(n => `<option value="${window.escapeHtml(n)}">${window.escapeHtml(n)}</option>`).join('');

    if (prevM && sortedMembers.includes(prevM)) mSel.value = prevM;
};

window.resetIncomeFilters = () => {
    if (window.$('income-filter-member')) window.$('income-filter-member').value = '';
    if (window.$('income-filter-period')) window.$('income-filter-period').value = 'month';
    window.renderTransactionLists();
};

window.renderTransactionLists = () => {
    if (typeof window.populateIncomeFilterOptions === 'function') window.populateIncomeFilterOptions();
    // [수정] 통장 잔고 및 장부 목록에서 파트너 필터링(isNP)을 제거하여 클럽의 모든 입출금 내역을 투명하게 공개함.
    const ti=(transactions||[]).filter(t=>t.category==='income').reduce((s,t)=>s+(Number(t.amount)||0),0), te=(transactions||[]).filter(t=>t.category==='expense').reduce((s,t)=>s+(Number(t.amount)||0),0), bb=ti-te;
    const iBal = window.$('income-bank-balance-display'), eBal = window.$('expense-bank-balance-display'), sBal = window.$('summary-balance');
    const sMem = window.$('summary-members'), sInc = window.$('summary-income'), sExp = window.$('summary-expense');
    const balanceStr = bb.toLocaleString() + '원';
    if(iBal) iBal.innerText = balanceStr; 
    if(eBal) eBal.innerText = balanceStr;
    if(sBal) sBal.innerText = balanceStr;
    
    // [추가] 대시보드 상단 요약 정보 업데이트
    if(sMem) sMem.innerText = (members||[]).length + '명';
    const cm = window.getTodayString().substring(0, 7);
    const mInc = (transactions||[]).filter(t=>t.category==='income'&&String(t.date||'').startsWith(cm)).reduce((s,t)=>s+(Number(t.amount)||0),0);
    const mExp = (transactions||[]).filter(t=>t.category==='expense'&&String(t.date||'').startsWith(cm)).reduce((s,t)=>s+(Number(t.amount)||0),0);
    if(sInc) sInc.innerText = mInc.toLocaleString() + '원';
    if(sExp) sExp.innerText = mExp.toLocaleString() + '원';
    document.querySelectorAll('.ledger-month-display').forEach(el=>el.innerText=currentLedgerMonthStr);

    let currentBal = 0;
    const sortedAll = [...(transactions||[])].filter(t => t.category === 'income' || t.category === 'expense').sort((a,b) => {
        const c1 = String(a.date||'').localeCompare(String(b.date||''));
        if (c1 !== 0) return c1;
        if (a.category !== b.category) return a.category === 'income' ? -1 : 1;
        return String(a.id||'').localeCompare(String(b.id||''));
    });
    const balanceMap = {};
    sortedAll.forEach(t => {
        if (t.category === 'income') currentBal += (Number(t.amount) || 0);
        else if (t.category === 'expense') currentBal -= (Number(t.amount) || 0);
        balanceMap[t.id] = currentBal;
    });

    const isMobile = window.innerWidth <= 640;
    ['income','expense'].forEach(c=>{
        const isE=c==='expense', cl=isE?'red':'blue';
        if(isShowingTrash[c]) {
            window.setHtml(c+'-thead', `<tr><th colspan="4" class="p-3 bg-red-50 text-red-500 font-black">휴지통 <button onclick="window.emptyTrash('${c}')" class="ml-2 bg-red-600 text-white px-2 py-1 rounded">비우기</button></th></tr>`);
            const d=(deletedTransactions||[]).filter(t=>t.category===c);
            window.setHtml(c+'-list-body', d.length?d.map(t=>`<tr class="bg-red-50 border-b"><td class="p-3 text-center">${t.date||'-'}</td><td class="p-3 text-center font-black">${isE?t.type:t.name}</td><td class="p-3 text-center text-xs">${isE?(t.note||'-'):t.type}</td><td class="p-3 text-center"><button onclick="window.restoreTransaction('${t.id}')" class="bg-blue-100 text-blue-700 px-3 rounded">복구</button></td></tr>`).join(''):`<tr><td colspan="4" class="p-10 text-center text-slate-400">비어 있음</td></tr>`);
        } else {
            if (isMobile) {
                window.setHtml(c+'-thead', `<tr><th class="p-3 bg-slate-800 text-white text-[11px] font-black tracking-widest uppercase">${isE?'지출':'수입'} 장부 (모바일 최적화)</th></tr>`);
            } else {
                window.setHtml(c+'-thead', `<tr><th class="p-3">날짜</th><th class="p-3">${isE?'항목':'성명'}</th><th class="p-3">${isE?'메모':'계정'}</th><th class="p-3 text-right">금액/잔액</th></tr>`);
            }
            const isFinAdmin = (typeof window.isFinanceAdmin === 'function' && window.isFinanceAdmin());
            const curUid = sessionStorage.getItem('sonamu_user_id');
            const curUserObj = (members || []).find(m => m.id === curUid);
            const curUserName = String(curUserObj?.name || sessionStorage.getItem('sonamu_user_name') || '').trim();
            const myOnlyBar = window.$('income-member-only-bar');
            const myOnlyChk = window.$('income-my-only-chk');
            const isMyOnly = !isFinAdmin && !!(curUid && curUid !== 'master' && curUserName && myOnlyChk?.checked);

            if (c === 'income' && myOnlyBar) {
                myOnlyBar.classList.toggle('hidden', isFinAdmin || !curUid || curUid === 'master' || !curUserName);
            }

            const matchPeriod = (t, period) => {
                if (period === 'month') return String(t.date||'').startsWith(currentLedgerMonthStr);
                if (period === 'year') return String(t.date||'').startsWith(String(currentLedgerMonthStr||'').slice(0, 4));
                return true;
            };

            let ls = (transactions||[]).filter(t => {
                if (t.category !== c) return false;
                if (c === 'income' && isFinAdmin) {
                    const fMember = window.$('income-filter-member')?.value || '';
                    const fPeriod = window.$('income-filter-period')?.value || 'month';
                    if (!matchPeriod(t, fPeriod)) return false;
                    if (fMember && String(t.name||'').trim() !== fMember) return false;
                    return true;
                }
                if (c === 'income' && isMyOnly) {
                    const myPeriod = window.$('income-my-period')?.value || 'month';
                    if (!matchPeriod(t, myPeriod)) return false;
                    return String(t.name||'').trim() === curUserName;
                }
                return String(t.date||'').startsWith(currentLedgerMonthStr);
            });
            const totalFilteredAmt = ls.reduce((s,t)=>s+(Number(t.amount)||0),0);
            if (c === 'income') {
                const renderAccountPills = (el, list, show) => {
                    if (!el) return;
                    if (!show) { el.classList.add('hidden'); el.innerHTML = ''; return; }
                    const byType = {};
                    list.forEach(t => {
                        const tp = String(t.type || '기타').trim();
                        if (!byType[tp]) byType[tp] = { count: 0, amount: 0 };
                        byType[tp].count += 1;
                        byType[tp].amount += (Number(t.amount) || 0);
                    });
                    const entries = Object.entries(byType);
                    if (entries.length > 0) {
                        el.classList.remove('hidden');
                        el.innerHTML = entries.map(([tp, info]) =>
                            `<span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/50">${window.escapeHtml(tp)} ${info.count}건 (${info.amount.toLocaleString()}원)</span>`
                        ).join('');
                    } else {
                        el.classList.add('hidden');
                        el.innerHTML = '';
                    }
                };

                const fSummary = window.$('income-filter-summary');
                const fMember = window.$('income-filter-member')?.value || '';
                const fPeriod = window.$('income-filter-period')?.value || 'month';
                if (fSummary) {
                    fSummary.innerText = (isFinAdmin && (fMember || fPeriod !== 'month')) ? `${ls.length}건 · ${totalFilteredAmt.toLocaleString()}원` : '';
                }
                renderAccountPills(window.$('income-filter-account-pills'), ls, isFinAdmin && !!fMember);

                const mySummary = window.$('income-my-summary');
                if (mySummary) {
                    mySummary.innerText = isMyOnly ? `${ls.length}건 · ${totalFilteredAmt.toLocaleString()}원` : '';
                }
                renderAccountPills(window.$('income-my-account-pills'), ls, isMyOnly);
            }
            window.setText(c+'-total-display', totalFilteredAmt.toLocaleString());
            window.setHtml(c+'-list-body', ls.length?ls.sort((a,b)=>{
                const dComp = String(b.date||'').localeCompare(String(a.date||''));
                if (dComp !== 0) return dComp;
                const aTime = a.createdAt || (a.id && a.id.startsWith('tx_') ? parseInt(a.id.replace(/[^0-9]/g, '').slice(0, 13)) : 0) || 0;
                const bTime = b.createdAt || (b.id && b.id.startsWith('tx_') ? parseInt(b.id.replace(/[^0-9]/g, '').slice(0, 13)) : 0) || 0;
                if (bTime !== aTime) return bTime - aTime;
                return String(b.id||'').localeCompare(String(a.id||''));
            }).map(t=>{
                let dt=window.escapeHtml(t.type||'');
                let rawDt = dt;
                if(dt.includes('특별찬조')) dt = `<span class="text-[9px] bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 px-1 rounded">${dt}</span>`;
                else if(dt.includes('찬조금')) dt = `<span class="text-[9px] bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 px-1 rounded">${dt}</span>`;
                else if(dt.includes('대회참가비')) dt = `<span class="text-[9px] bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 px-1 rounded font-black">${dt}</span>`;
                else if(dt.includes('행사참가비')) dt = `<span class="text-[9px] bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300 px-1 rounded font-black">${dt}</span>`;
                else if(dt.includes('송년회비')) dt = `<span class="text-[9px] bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300 px-1 rounded font-black">${dt}</span>`;
                else if(dt.includes('야유회비')) dt = `<span class="text-[9px] bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300 px-1 rounded font-black">${dt}</span>`;
                else if(dt.includes('유니폼비용')) dt = `<span class="text-[9px] bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300 px-1 rounded font-black">${dt}</span>`;
                else if(dt.includes('식대')) dt = `<span class="text-[9px] bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300 px-1 rounded">${dt}</span>`;
                else if(dt.includes('은행이자')) dt = `<span class="text-[9px] bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300 px-1 rounded">${dt}</span>`;
                
                // [NEW] 지난년도 회비 납부 건 처리 (해당년도 뱃지 표시)
                const txYear = String(t.date||'').substring(0, 4);
                const targetY = t.targetYear ? String(t.targetYear) : txYear;
                const isDiffYear = c === 'income' && targetY && targetY !== txYear;
                
                let monthInfo = '';
                if (c === 'income' && (t.months||[]).length) {
                    if (isDiffYear) {
                        monthInfo = ` <span class="text-[9px] bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200 border border-amber-300 px-1 py-0.5 rounded font-black">[${targetY}년] ${t.months.join(',')}월</span>`;
                    } else {
                        monthInfo = ` <span class="text-[9px] bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200 px-1 py-0.5 rounded font-bold">${t.months.join(',')}월</span>`;
                    }
                } else if (isDiffYear && (rawDt.includes('회비') || rawDt.includes('면제'))) {
                    monthInfo = ` <span class="text-[9px] bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200 border border-amber-300 px-1 py-0.5 rounded font-black">[${targetY}년도]</span>`;
                }

                const isCustom = isCustomFinanceAccount(c, t.type);
                const receiptBtn = t.receiptUrl ? `<button onclick="window.viewReceipt('${t.receiptUrl}')" class="text-indigo-500 hover:text-indigo-700 active:scale-95 transition-all p-1" title="영수증 보기"><i data-lucide="image" class="w-4 h-4"></i></button>` : '';
                if (isMobile) {
                    if (isCustom) {
                        const cleanName = String(t.name || '').trim();
                        const hasRealMember = !isE && cleanName && cleanName !== '비회원' && cleanName !== '시스템';
                        const mainTitle = hasRealMember ? `${cleanName} · ${t.type || '-'}` : (t.type || cleanName || '-');
                        const subNote = (t.note && String(t.note).trim() && String(t.note).trim() !== String(t.type || '').trim()) ? String(t.note).trim() : '';
                        return `<tr class="bg-white border-b">
                            <td class="px-3.5 py-3 flex flex-col gap-1.5">
                                <div class="flex justify-between items-center gap-2">
                                    <div class="min-w-0">
                                        <div class="text-[10px] font-bold text-slate-400">${t.date||'-'}</div>
                                        <div class="font-black text-[13px] ${isE?'text-rose-600':'text-slate-800'} flex items-center gap-1 flex-wrap">${window.escapeHtml(mainTitle)} ${customBadgeHtml} ${receiptBtn}</div>
                                        ${subNote ? `<div class="text-[10px] font-bold text-slate-500 truncate mt-0.5">${window.escapeHtml(subNote)}</div>` : ''}
                                    </div>
                                    <div class="text-right shrink-0">
                                        <div class="font-black text-sm text-${cl}-600">${(Number(t.amount)||0).toLocaleString()}원</div>
                                        <div class="text-[10px] font-bold text-slate-400">잔액 ${(balanceMap[t.id]||0).toLocaleString()}원</div>
                                    </div>
                                </div>
                                ${(isE?window.isExpenseAdmin():window.isFinanceAdmin()) ? `<div class="flex justify-end gap-1.5 pt-0.5">
                                    <button onclick="window.editTransaction('${t.id}')" class="bg-indigo-50 text-indigo-600 px-2.5 py-1 rounded-lg text-[10px] font-black btn-touch border border-indigo-100">수정</button>
                                    <button onclick="window.deleteTransaction('${t.id}')" class="bg-slate-100 text-slate-500 px-2.5 py-1 rounded-lg text-[10px] font-black btn-touch border border-slate-200">삭제</button>
                                </div>` : ''}
                            </td>
                        </tr>`;
                    }
                    return `<tr class="bg-white border-b">
                        <td class="p-4 flex flex-col gap-2">
                            <div class="flex justify-between items-start">
                                <div class="flex flex-col gap-1">
                                    <div class="text-[10px] font-black text-slate-700">${t.date||'-'}</div>
                                    <div class="font-black text-[13px] ${isE?'text-rose-600':'text-slate-800'} flex items-center gap-1.5">${isE?window.escapeHtml(t.type||'-'):window.escapeHtml(t.name||'-')} ${receiptBtn}</div>
                                </div>
                                <div class="text-right">
                                    <div class="font-black text-sm text-${cl}-600">${(Number(t.amount)||0).toLocaleString()}원</div>
                                    <div class="text-[10px] font-black text-slate-500 mt-0.5 tracking-tighter">잔액 ${(balanceMap[t.id]||0).toLocaleString()}원</div>
                                    <div class="text-[9px] font-bold text-slate-400 mt-0.5">${dt}${monthInfo}</div>
                                </div>
                            </div>
                            ${t.note ? `<div class="bg-slate-50 p-2 rounded-lg text-[11px] font-bold text-slate-600 border border-slate-100 mt-1"><i data-lucide="info" class="w-3 h-3 inline mr-1 opacity-50"></i> ${window.escapeHtml(t.note)}</div>` : ''}
                            ${(isE?window.isExpenseAdmin():window.isFinanceAdmin()) ? `<div class="flex justify-end gap-2 pt-1">
                                <button onclick="window.editTransaction('${t.id}')" class="bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-lg text-[10px] font-black btn-touch border border-indigo-100">내역 수정</button>
                                <button onclick="window.deleteTransaction('${t.id}')" class="bg-slate-100 text-slate-500 px-3 py-1.5 rounded-lg text-[10px] font-black btn-touch border border-slate-200">내역 삭제</button>
                            </div>` : ''}
                        </td>
                    </tr>`;
                }
                dt += monthInfo;
                if (c==='income' && t.note) dt += ` <div class="text-[10px] text-slate-400 mt-0.5">${window.escapeHtml(t.note)}</div>`;
                const hasAudit = Array.isArray(t.editHistory) && t.editHistory.length > 0;
                const auditBtn = hasAudit ? `<button onclick="window.showTxAuditHistory('${t.id}')" class="bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded text-[10px] font-black border border-amber-200 hover:bg-amber-100" title="회계 수정 이력 보기">이력 ${t.editHistory.length}</button>` : '';
                if (isCustom) {
                    const cleanName = String(t.name || '').trim();
                    const hasRealMember = !isE && cleanName && cleanName !== '비회원' && cleanName !== '시스템';
                    const col2Text = isE ? (t.type || '-') : (hasRealMember ? cleanName : (t.type || '-'));
                    const col3Text = isE ? (t.note || '-') : (hasRealMember ? `${t.type || '-'}${t.note ? ` (${t.note})` : ''}` : (t.note || '-'));
                    return `<tr class="bg-white border-b"><td class="p-3 text-center text-xs text-slate-500">${String(t.date||'-')}</td><td class="p-3 text-center font-black ${isE?'text-red-600':''} flex items-center justify-center gap-1.5 flex-wrap">${window.escapeHtml(col2Text)} ${isE ? customBadgeHtml : ''} ${receiptBtn} ${auditBtn}</td><td class="p-3 text-center text-xs text-slate-600">${window.escapeHtml(col3Text)} ${!isE ? customBadgeHtml : ''}</td><td class="p-3 text-right whitespace-nowrap"><div class="font-black text-${cl}-600">${(Number(t.amount)||0).toLocaleString()}원</div><div class="text-[11px] font-bold text-slate-500 mt-0.5 tracking-tighter">잔액 ${(balanceMap[t.id]||0).toLocaleString()}원</div>${(isE?window.isExpenseAdmin():window.isFinanceAdmin())?`<div class="mt-1 flex justify-end gap-1"><button onclick="window.editTransaction('${t.id}')" class="bg-indigo-50 text-indigo-600 px-2 py-1 rounded text-[10px] btn-touch border border-indigo-100">수정</button><button onclick="window.deleteTransaction('${t.id}')" class="bg-slate-100 text-slate-500 px-2 py-1 rounded text-[10px] btn-touch border border-slate-200">삭제</button></div>`:''}</td></tr>`;
                }
                return `<tr class="bg-white border-b"><td class="p-3 text-center text-xs text-slate-500">${String(t.date||'-')}</td><td class="p-3 text-center font-black ${isE?'text-red-600':''} flex items-center justify-center gap-1.5">${isE?window.escapeHtml(t.type||'-'):window.escapeHtml(t.name||'-')} ${receiptBtn} ${auditBtn}</td><td class="p-3 text-center text-xs text-slate-600">${isE?window.escapeHtml(t.note||'-'):dt}</td><td class="p-3 text-right whitespace-nowrap"><div class="font-black text-${cl}-600">${(Number(t.amount)||0).toLocaleString()}원</div><div class="text-[11px] font-bold text-slate-500 mt-0.5 tracking-tighter">잔액 ${(balanceMap[t.id]||0).toLocaleString()}원</div>${(isE?window.isExpenseAdmin():window.isFinanceAdmin())?`<div class="mt-1 flex justify-end gap-1"><button onclick="window.editTransaction('${t.id}')" class="bg-indigo-50 text-indigo-600 px-2 py-1 rounded text-[10px] btn-touch border border-indigo-100">수정</button><button onclick="window.deleteTransaction('${t.id}')" class="bg-slate-100 text-slate-500 px-2 py-1 rounded text-[10px] btn-touch border border-slate-200">삭제</button></div>`:''}</td></tr>`;
            }).join(''):`<tr><td colspan="4" class="p-10 text-center text-slate-700 font-black">내역 없음</td></tr>`);
        }
    });
    if(window.lucide) window.lucide.createIcons();
};

window.showTxAuditHistory = (id) => {
    const t = (transactions || []).find(x => x.id === id) || (deletedTransactions || []).find(x => x.id === id);
    if (!t || !Array.isArray(t.editHistory) || !t.editHistory.length) {
        return window.showAlert("변경 이력이 없습니다.");
    }
    const lines = t.editHistory.map((h, idx) => {
        const atStr = h.at ? new Date(h.at).toLocaleString('ko-KR') : '-';
        const b = h.before || {};
        const a = h.after || {};
        return `[${idx + 1}] ${atStr} (${h.by || '관리자'})\n- 변경 전: ${b.date || '-'} / ${b.type || '-'} / ${(Number(b.amount) || 0).toLocaleString()}원 (${b.name || '-'})\n- 변경 후: ${a.date || '-'} / ${a.type || '-'} / ${(Number(a.amount) || 0).toLocaleString()}원 (${a.name || '-'})`;
    }).join('\n\n');
    window.showAlert(`최초 등록: ${t.createdBy || '-'} (${t.createdAt ? new Date(t.createdAt).toLocaleString('ko-KR') : '-'})\n\n${lines}`, "회계 원장 수정 이력");
};

window.renderSpecialDues = () => {
    const list = window.$('special-dues-list');
    if(!list) return;
    const dues = (specialDues||[]).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
    const activeDues = dues.filter(d=>!d.isClosed);
    const closedDues = dues.filter(d=>d.isClosed);
    const targetDues = isShowingClosedDues ? closedDues : activeDues;
    
    list.innerHTML = targetDues.length ? targetDues.map(d=>{
        const paidCount = (d.paids||[]).length;
        const totalCount = (d.targets||[]).length;
        const pct = totalCount ? Math.round((paidCount/totalCount)*100) : 0;
        
        let targetsHtml = `<div class="mt-3 pt-3 border-t border-blue-200/60 flex flex-wrap gap-1.5">`;
        (d.targets||[]).forEach(tn => {
            const isPaid = (d.paids||[]).includes(tn);
            const btnClass = isPaid ? 'bg-blue-500 text-white border-blue-600 shadow-inner' : 'bg-white text-slate-600 border-slate-300 hover:border-blue-400 hover:text-blue-600';
            targetsHtml += `<button onclick="window.toggleSpecialDuesPaid('${d.id}', '${tn}')" class="text-[10px] px-2 py-1 rounded-lg border font-black transition-all btn-touch ${btnClass}" ${d.isClosed ? 'disabled' : ''}>${tn}</button>`;
        });
        targetsHtml += `</div>`;

        return `<div class="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/30 p-4 rounded-xl flex flex-col gap-2 shadow-sm mb-3">
            <div class="flex justify-between items-start">
                <div class="font-black text-blue-900 dark:text-blue-200">${d.title} <span class="text-xs text-blue-600 dark:text-blue-300 bg-blue-100 dark:bg-blue-800/40 px-1.5 rounded ml-1">${(Number(d.amount)||0).toLocaleString()}원</span></div>
                <div class="text-[10px] text-blue-800 font-black">${d.date||'-'}</div>
            </div>
            <div class="w-full bg-blue-200 dark:bg-blue-800 h-2.5 rounded-full overflow-hidden mb-1"><div class="bg-blue-600 h-full transition-all" style="width:${pct}%"></div></div>
            <div class="flex justify-between items-center">
                <div class="text-xs font-black text-blue-700 dark:text-blue-300">납부 ${paidCount}명 / 총 ${totalCount}명</div>
                <div class="flex gap-1.5">
                    ${!d.isClosed ? `<button onclick="window.openSpecialDuesModal('${d.id}')" class="text-[10px] bg-indigo-50 text-indigo-600 border border-indigo-200 px-2 py-1 rounded shadow-sm btn-touch">수정/인원추가</button>` : ''}
                    ${!d.isClosed ? `<button onclick="window.closeSpecialDues('${d.id}')" class="text-[10px] bg-slate-700 text-white px-2 py-1 rounded shadow-sm btn-touch">마감</button>` : `<button onclick="window.openSpecialDues('${d.id}')" class="text-[10px] bg-slate-500 text-white px-2 py-1 rounded shadow-sm btn-touch">재오픈</button>`}
                    <button onclick="window.deleteSpecialDues('${d.id}')" class="text-[10px] bg-red-100 text-red-600 px-2 py-1 rounded shadow-sm btn-touch">삭제</button>
                </div>
            </div>
            ${targetsHtml}
        </div>`;
    }).join('') : `<div class="text-center py-6 text-slate-400 font-bold border-2 border-dashed border-slate-200 rounded-xl">청구 내역 없음</div>`;
};

window.toggleSpecialDuesPaid = async (dueId, memberName) => {
    if (!window.isFinanceAdmin()) return window.showAlert("권한이 없습니다.");
    if(window.isSavingData) return; window.isSavingData = true;
    const actorName = sessionStorage.getItem('sonamu_user_name') || sessionStorage.getItem('sonamu_user_id') || '관리자';
    const txId = 'tx_' + dueId + '_' + memberName;

    try {
        await db.runTransaction(async (tx) => {
            const snapF = await tx.get(docFinance);
            if (!snapF.exists) return;
            const curF = snapF.data();
            const curDues = curF.specialDues || [];
            const curTxs = curF.transactions || [];
            const curDel = curF.deletedTransactions || [];

            const sd = curDues.find(x => x.id === dueId);
            if (!sd || sd.isClosed) return;
            if (!sd.paids) sd.paids = [];

            const nowIso = new Date().toISOString();
            let nextTxs = curTxs;
            let nextDel = curDel;
            if (sd.paids.includes(memberName)) {
                sd.paids = sd.paids.filter(x => x !== memberName);
                const txToDel = curTxs.find(x => x.id === txId);
                if (txToDel) {
                    nextDel = [...curDel, { ...txToDel, deletedAt: nowIso, deletedBy: actorName }];
                }
                nextTxs = curTxs.filter(x => x.id !== txId);
            } else {
                sd.paids.push(memberName);
                if (!curTxs.some(x => x.id === txId)) {
                    nextTxs = [{
                        id: txId,
                        category: 'income',
                        name: memberName,
                        type: '[특별청구] ' + sd.title,
                        amount: parseInt(sd.amount) || 0,
                        date: window.getTodayString(),
                        note: '',
                        createdAt: Date.now(),
                        createdBy: actorName,
                        updatedAt: nowIso,
                        updatedBy: actorName
                    }, ...curTxs];
                }
            }
            tx.update(docFinance, {
                specialDues: curDues,
                transactions: nextTxs,
                deletedTransactions: nextDel,
                updatedAt: nowIso
            });
            specialDues = curDues;
            transactions = nextTxs;
            deletedTransactions = nextDel;
        });
        window.updateUI();
        window.showToast("특별회비 납부 상태가 반영되었습니다.");
    } catch(e) {
        console.error("SpecialDues TX error:", e);
        window.showAlert("특별회비 처리 중 오류가 발생했습니다.");
    } finally {
        window.isSavingData = false;
    }
};

window.toggleClosedSpecialDues = () => { isShowingClosedDues = !isShowingClosedDues; const b=window.$('btn-toggle-closed-dues'); if(b) b.innerText=isShowingClosedDues?'진행 내역':'마감 내역'; window.renderSpecialDues(); };

window.openSpecialDuesModal = (editId = null) => {
    editingSpecialDueId = typeof editId === 'string' ? editId : null;
    const m = window.$('special-dues-modal');
    if(m) { m.classList.remove('hidden'); m.classList.add('flex'); setTimeout(() => m.classList.add('opacity-100'), 10); }
    
    let defaultTitle = '', defaultAmount = '';
    let targetMembers = [];
    
    if (editingSpecialDueId) {
        const sd = (specialDues||[]).find(x => x.id === editingSpecialDueId);
        if (sd) {
            defaultTitle = sd.title;
            defaultAmount = sd.amount;
            targetMembers = sd.targets || [];
        }
    }
    
    window.setVal('sd-title', defaultTitle); 
    window.setVal('sd-amount', defaultAmount);
    
    window.setHtml('sd-member-list', window.getSortedMembers().filter(x=>x.role!=='파트너' && x.role!=='준회원' && x.role!=='초청선수').map(x=>{
        const isChecked = targetMembers.includes(x.name) ? 'checked' : '';
        return `<label class="flex items-center gap-1.5 cursor-pointer bg-white border border-slate-200 shadow-sm p-2.5 rounded-lg text-[11px] font-black hover:border-blue-400 transition-colors"><input type="checkbox" class="sd-member-cb w-4 h-4 accent-blue-600" value="${x.name}" ${isChecked}> ${x.name}</label>`;
    }).join(''));
};

window.toggleAllSdMembers = () => {
    const cbs = document.querySelectorAll('.sd-member-cb');
    const allChecked = Array.from(cbs).every(c => c.checked);
    cbs.forEach(c => c.checked = !allChecked);
};

window.saveSpecialDues = async () => {
    if(!window.isFinanceAdmin() && !window.isNoticeAdmin()) { window.showAlert("권한이 없습니다."); return; }
    if(window.isSavingData) return; window.isSavingData = true;
    const t=window.$('sd-title').value.trim(), aRaw=window.$('sd-amount').value;
    const targets = Array.from(document.querySelectorAll('.sd-member-cb:checked')).map(c=>c.value);
    if(!t || !aRaw || !targets.length) { window.isSavingData=false; return window.showAlert("제목, 금액, 대상자를 모두 입력하세요."); }
    
    const a = parseInt(aRaw.replace(/[^0-9]/g, '')) || 0;

    if (editingSpecialDueId) {
        const sd = specialDues.find(x => x.id === editingSpecialDueId);
        if (sd) {
            const finalTargets = [...new Set([...targets, ...(sd.paids||[])])];
            sd.title = t;
            sd.amount = a;
            sd.targets = finalTargets;
            
            (sd.paids || []).forEach(tn => {
                const txId = 'tx_' + sd.id + '_' + tn;
                const tx = transactions.find(x => x.id === txId);
                if (tx) {
                    tx.amount = a;
                    tx.type = '[특별청구] ' + t;
                }
            });
        }
    } else {
        specialDues.push({ id:'sd_'+Date.now(), title:t, amount:a, targets:targets, paids:[], date:window.getTodayString(), isClosed:false });
    }
    
    window.closeSpecialDuesModal(); window.updateUI(); await window.saveData('finance', true); window.isSavingData = false;
};

window.closeSpecialDues = async id => { if(window.isSavingData) return; window.isSavingData=true; const d=(specialDues||[]).find(x=>x.id===id); if(d){d.isClosed=true; window.updateUI(); await window.saveData('finance');} window.isSavingData=false; };
window.openSpecialDues = async id => { if(window.isSavingData) return; window.isSavingData=true; const d=(specialDues||[]).find(x=>x.id===id); if(d){d.isClosed=false; window.updateUI(); await window.saveData('finance');} window.isSavingData=false; };
window.deleteSpecialDues = async id => { 
    window.showConfirm("청구 내역을 삭제하시겠습니까?\n(해당 청구서로 납부된 수입장부 내역도 모두 함께 삭제됩니다)", async ()=>{ 
        if(window.isSavingData) return; window.isSavingData=true; 
        const txsToDelete = (transactions||[]).filter(x => x.id.startsWith('tx_' + id + '_'));
        txsToDelete.forEach(t => deletedTransactions.push({...t, deletedAt: new Date().toLocaleString()}));
        transactions = (transactions||[]).filter(x => !x.id.startsWith('tx_' + id + '_'));
        specialDues=(specialDues||[]).filter(x=>x.id!==id); 
        window.updateUI(); await window.saveData('finance', true); window.isSavingData=false; 
    }); 
};


let currentReportType = 'month';
window.switchReportType = (type) => {
    currentReportType = type;
    const btnM = window.$('btn-report-type-month');
    const btnY = window.$('btn-report-type-year');
    const inpM = window.$('report-month');
    const inpY = window.$('report-year');
    
    const btnInactive = "flex-1 py-2.5 px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-black transition-all text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white whitespace-nowrap";
    const btnActive = "flex-1 py-2.5 px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-black transition-all bg-neutral-900 text-white dark:bg-red-600 dark:text-white shadow-sm whitespace-nowrap";

    if (type === 'month') {
        btnM.className = btnActive;
        btnY.className = btnInactive;
        inpM.classList.remove('hidden');
        inpY.classList.add('hidden');
    } else {
        btnY.className = btnActive;
        btnM.className = btnInactive;
        inpY.classList.remove('hidden');
        inpM.classList.add('hidden');
    }
    window.renderReport();
};

function isGroupableReportMember(name) {
    const n = String(name || '').trim();
    return Boolean(n && n !== '시스템' && n !== '비회원');
}

function groupReportCategoryItems(items) {
    const groups = [];
    const byMember = new Map();
    (items || []).forEach(it => {
        const mKey = isGroupableReportMember(it.memberName) ? it.memberName.trim() : null;
        if (!mKey) {
            groups.push({ ...it, count: 1, dates: it.date ? [it.date] : [], months: [...(it.months || [])], notes: it.note ? [it.note] : [] });
            return;
        }
        let g = byMember.get(mKey);
        if (!g) {
            g = { memberName: mKey, date: it.date, detail: it.detail, amount: 0, count: 0, dates: [], months: [], notes: [], yearTags: [] };
            byMember.set(mKey, g);
            groups.push(g);
        }
        g.amount += Number(it.amount) || 0;
        g.count += 1;
        if (it.date && !g.dates.includes(it.date)) g.dates.push(it.date);
        (it.months || []).forEach(m => { if (!g.months.includes(String(m))) g.months.push(String(m)); });
        if (it.note && !g.notes.includes(it.note)) g.notes.push(it.note);
        if (it.yearTag && !g.yearTags.includes(it.yearTag)) g.yearTags.push(it.yearTag);
    });
    return groups.map(g => {
        if (g.count <= 1) return g;
        const sortedDates = [...g.dates].sort();
        const fmtDate = d => d ? d.substring(5).replace('-', '/') : '';
        const dateLabel = sortedDates.length > 1 ? `${fmtDate(sortedDates[0])}~${fmtDate(sortedDates[sortedDates.length - 1])}` : fmtDate(sortedDates[0]);
        const sortedMonths = [...g.months].sort((a, b) => Number(a) - Number(b));
        const parts = [g.memberName];
        if (sortedMonths.length) parts.push(`(${g.yearTags.length === 1 ? g.yearTags[0] : ''}${sortedMonths.join(',')}월)`);
        else if (g.yearTags.length) parts.push(`[${g.yearTags.join(',')}]`);
        if (g.notes.length) parts.push(`[${g.notes.join(', ')}]`);
        return { dateLabel, detail: parts.join(' ').trim(), count: g.count, amount: g.amount };
    });
}

function groupMonthlyReportRows(list) {
    const groups = [];
    const map = new Map();
    (list || []).forEach(t => {
        const mName = String(t.name || '').trim();
        const cat = t.type || '기타';
        const key = isGroupableReportMember(mName) ? `${cat}::${mName}` : null;
        if (!key) {
            groups.push({ ...t, _count: 1, _dates: t.date ? [String(t.date)] : [], _notes: t.note ? [String(t.note).trim()] : [] });
            return;
        }
        let g = map.get(key);
        if (!g) {
            g = { ...t, amount: 0, months: [], _count: 0, _dates: [], _notes: [] };
            map.set(key, g);
            groups.push(g);
        }
        g.amount += Number(t.amount) || 0;
        g._count += 1;
        if (t.date) {
            const ds = String(t.date);
            if (!g._dates.includes(ds)) g._dates.push(ds);
        }
        if (Array.isArray(t.months)) {
            t.months.forEach(m => { if (!g.months.includes(m)) g.months.push(m); });
        }
        if (t.note && String(t.note).trim()) {
            const nt = String(t.note).trim();
            if (!g._notes.includes(nt)) g._notes.push(nt);
        }
    });
    groups.forEach(g => {
        if (g._count > 1) {
            g.months = [...g.months].sort((a, b) => Number(a) - Number(b));
            g.note = g._notes.join(', ');
        }
    });
    return groups;
}

function getTopEventWorkoutAttendees(targetPeriod, isYearly) {
    const targetYear = targetPeriod.substring(0, 4);
    const todayStr = window.getTodayString ? window.getTodayString() : new Date().toISOString().slice(0, 10);
    const eligible = (members || []).filter(m => m && m.role !== '파트너' && m.role !== '초청선수');
    const evts = typeof teamEvents !== 'undefined' ? teamEvents : [];
    const pList = typeof posts !== 'undefined' ? posts : [];

    const rows = eligible.map(m => {
        let workoutCnt = 0;
        if (typeof window.getMemberMileageItems === 'function') {
            const items = window.getMemberMileageItems(m, evts, pList, targetYear, true) || [];
            workoutCnt = items.filter(it =>
                it.icon === 'user-check' &&
                it.d &&
                String(it.d).startsWith(targetPeriod) &&
                String(it.d) <= todayStr
            ).length;
        }

        let eventCnt = 0;
        (pList || []).forEach(p => {
            if (!p || !p.isEvent) return;
            const ed = String(p.eventDate || p.date || '').substring(0, 10);
            if (!ed || !ed.startsWith(targetPeriod) || ed > todayStr) return;
            const v = p.votes ? p.votes[m.id] : null;
            if (!v) return;
            const vals = Array.isArray(v) ? v : [v];
            if (vals.some(val => String(val).includes('참석') || String(val) === 'attend')) {
                eventCnt += 1;
            }
        });

        return {
            member: m,
            workoutCnt,
            eventCnt,
            total: workoutCnt + eventCnt
        };
    }).filter(r => r.total > 0);

    rows.sort((a, b) => {
        if (b.total !== a.total) return b.total - a.total;
        if (b.workoutCnt !== a.workoutCnt) return b.workoutCnt - a.workoutCnt;
        return String(a.member.name || '').localeCompare(String(b.member.name || ''), 'ko');
    });

    return rows.slice(0, 5);
}

window.renderReport = () => {
    const isYearly = currentReportType === 'year';
    let ym = window.$('report-month')?.value; if(!ym) { ym=window.getTodayString().substring(0,7); window.setVal('report-month', ym); }
    let yy = window.$('report-year')?.value; if(!yy) { yy=window.getTodayString().substring(0,4); window.setVal('report-year', yy); }
    
    const targetPeriod = isYearly ? yy : ym;
    
    const rb=window.$('report-content-body'), rt=window.$('report-period-text'); if(!rb||!rt) return;
    rt.innerText=`[ ${targetPeriod}${isYearly?'년':'월'} ]`; window.setText('report-gen-date', `문서 생성 일시: ${new Date().toLocaleString()}`);
    
    let pi=0, pe=0, ci=0, ce=0;
    (transactions||[]).forEach(t=>{
        const tDate = String(t.date);
        const tPeriod = isYearly ? tDate.substring(0,4) : tDate.substring(0,7);
        const isInc = t.category==='income';
        const val = Number(t.amount)||0;

        if(tPeriod < targetPeriod) { 
            if(isInc) pi+=val; else pe+=val; 
        }
        else if(tPeriod === targetPeriod) { 
            if(isInc) ci+=val; else ce+=val; 
        }
    });
    
    const pBal = pi - pe;
    const cBal = pBal + ci - ce;
    
    // 신규 가입 회원 추출 (일반회원 이상 정회원만)
    const newMembers = (members || []).filter(m => {
        const excludeRoles = ['준회원', '파트너', '비회원', '게스트', '신입', '신입회원', '휴면', '초청선수', '용병'];
        if (!m.joinDate || excludeRoles.includes(m.role)) return false;
        if (isYearly) {
            return m.joinDate.substring(0, 4) === targetPeriod;
        } else {
            return m.joinDate.substring(0, 7) === targetPeriod;
        }
    }).sort((a, b) => a.joinDate.localeCompare(b.joinDate));

    let ih = `
        <div class="print:hidden mb-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div class="bg-slate-50 dark:bg-zinc-800/80 p-2.5 rounded-xl border border-slate-200/80 dark:border-white/10"><span class="text-[10px] font-black text-slate-400 block">${isYearly?'전년':'전월'} 이월</span><span class="text-sm font-black text-slate-800 dark:text-white">${pBal.toLocaleString()}원</span></div>
            <div class="bg-blue-50/80 dark:bg-blue-950/30 p-2.5 rounded-xl border border-blue-200/70 dark:border-blue-800/40"><span class="text-[10px] font-black text-blue-500 block">${isYearly?'당해':'당월'} 수입</span><span class="text-sm font-black text-blue-600 dark:text-blue-400">+${ci.toLocaleString()}원</span></div>
            <div class="bg-rose-50/80 dark:bg-rose-950/30 p-2.5 rounded-xl border border-rose-200/70 dark:border-rose-800/40"><span class="text-[10px] font-black text-rose-500 block">${isYearly?'당해':'당월'} 지출</span><span class="text-sm font-black text-rose-600 dark:text-rose-400">-${ce.toLocaleString()}원</span></div>
            <div class="bg-neutral-900 dark:bg-red-600/90 p-2.5 rounded-xl text-white"><span class="text-[10px] font-black text-white/75 block">현재 잔액</span><span class="text-sm font-black">${cBal.toLocaleString()}원</span></div>
        </div>
        <div id="report-seg-tabs" class="print:hidden mb-4 grid grid-cols-4 gap-1 bg-slate-100 dark:bg-zinc-800/90 p-1 rounded-xl border border-slate-200/80 dark:border-white/10">
            <button type="button" data-rseg="income" onclick="window.switchReportSegment('income')" class="py-2 rounded-lg text-[11px] sm:text-xs font-black transition-all">수입 내역</button>
            <button type="button" data-rseg="expense" onclick="window.switchReportSegment('expense')" class="py-2 rounded-lg text-[11px] sm:text-xs font-black transition-all">지출 내역</button>
            <button type="button" data-rseg="summary" onclick="window.switchReportSegment('summary')" class="py-2 rounded-lg text-[11px] sm:text-xs font-black transition-all">참석·안건</button>
            <button type="button" data-rseg="all" onclick="window.switchReportSegment('all')" class="py-2 rounded-lg text-[11px] sm:text-xs font-black transition-all">전체 보기</button>
        </div>
    `;
    
    if (newMembers.length > 0) {
        ih += `<div data-report-seg="summary" class="print:block mb-6 md:mb-8 bg-emerald-50 p-4 md:p-5 rounded-[1.5rem] border border-emerald-200 shadow-sm print:border-none print:shadow-none print:p-0">
            <h3 class="text-sm md:text-base font-black text-emerald-800 mb-3 flex items-center gap-2">
                <div class="bg-emerald-100 p-1.5 rounded-lg print:hidden"><i data-lucide="user-plus" class="w-4 h-4 text-emerald-600"></i></div>
                ${isYearly?'당해':'당월'} 신규 가입 회원 <span class="text-[10px] bg-emerald-200 text-emerald-800 px-2 py-0.5 rounded-full ml-1 print:border print:border-emerald-300">${newMembers.length}명</span>
            </h3>
            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 md:gap-3">`;
        newMembers.forEach(nm => {
            ih += `<div class="bg-white p-2.5 md:p-3 rounded-xl border border-emerald-100 shadow-sm flex flex-col items-center justify-center text-center print:border-emerald-200">
                <span class="font-black text-slate-800 text-xs md:text-sm mb-0.5">${window.escapeHtml(nm.name)}</span>
                <span class="text-[9px] md:text-[10px] text-slate-500 font-bold bg-slate-50 px-1.5 py-0.5 rounded print:bg-white">${nm.joinDate.substring(5).replace('-','/')} 가입</span>
            </div>`;
        });
        ih += `</div></div>`;
    }

    ih += `<div id="report-ledger-grid" class="grid grid-cols-1 gap-6 md:gap-8 print:grid-cols-2"><div data-report-seg="income" class="print:block space-y-3 md:space-y-4">
        <div class="flex items-center justify-between border-b-2 border-blue-200 pb-2">
            <h3 class="text-base md:text-lg font-black text-blue-800 flex items-center gap-2"><div class="bg-blue-100 p-1.5 rounded-lg"><i data-lucide="arrow-down-circle" class="w-4 h-4"></i></div> ${isYearly?'당해':'당월'} 수입 내역</h3>
            ${isYearly ? `<div class="print:hidden flex items-center gap-1.5 flex-wrap"><button type="button" onclick="window.openReportFeeModal('${targetPeriod}')" class="finance-admin-only text-[10px] md:text-xs bg-amber-50 hover:bg-amber-100 text-amber-700 font-black px-2.5 py-1 rounded-lg border border-amber-200 flex items-center gap-1 transition-all"><i data-lucide="coins" class="w-3.5 h-3.5"></i><span>참가금 설정</span></button><button type="button" onclick="window.openMemberAllPaidStatusModal('${targetPeriod}')" class="text-[10px] md:text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-black px-2.5 py-1 rounded-lg border border-emerald-200 flex items-center gap-1 transition-all"><i data-lucide="check-circle-2" class="w-3.5 h-3.5"></i><span>회원별 납부현황</span></button><button type="button" onclick="window.openMemberAllUnpaidModal('${targetPeriod}')" class="text-[10px] md:text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-black px-2.5 py-1 rounded-lg border border-indigo-200 flex items-center gap-1 transition-all"><i data-lucide="users" class="w-3.5 h-3.5"></i><span>회원별 미납내역</span></button><button type="button" onclick="window.toggleAllYearlyRows('inc')" class="text-[10px] md:text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold px-2.5 py-1 rounded-lg border border-blue-200 flex items-center gap-1 transition-all"><i data-lucide="chevrons-down" class="w-3.5 h-3.5"></i> <span id="txt-toggle-all-inc">세부내역 전체 펼치기</span></button></div>` : ''}
        </div>
        <div class="overflow-x-auto nav-scroll"><table class="w-full text-[11px] sm:text-xs border border-slate-200 shadow-sm min-w-[280px]"><thead class="bg-slate-100 text-slate-600"><tr><th class="p-2 sm:p-2.5 border-b font-black whitespace-nowrap">${isYearly?'순번':'일자'}</th><th class="p-2 sm:p-2.5 border-b font-black text-left">${isYearly?'항목 (터치 시 세부내역)':'내역'}</th><th class="p-2 sm:p-2.5 border-b font-black text-right whitespace-nowrap">금액</th></tr></thead><tbody class="divide-y divide-slate-100">`;
    
    const incs = (transactions||[]).filter(t=>t.category==='income' && !String(t.type||'').includes('면제') && (isYearly ? String(t.date).substring(0,4)===targetPeriod : String(t.date).substring(0,7)===targetPeriod)).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
    
    if(isYearly) {
        let catInc = {};
        let catItems = {};
        let catCounts = {};

        incs.forEach(t => { 
            let cat = t.type || '기타'; 
            if(!catInc[cat]) { catInc[cat] = 0; catItems[cat] = []; catCounts[cat] = 0; }
            catInc[cat] += Number(t.amount)||0; 
            catCounts[cat]++;

            let detailParts = [];
            if(t.name && t.name !== '시스템') detailParts.push(t.name);
            
            const txDateStr = String(t.date||'');
            const txYear = txDateStr.substring(0,4);
            const tYear = t.targetYear ? String(t.targetYear) : txYear;
            const isDiffYear = tYear && tYear !== targetPeriod;
            const yearPrefix = isDiffYear ? `[${tYear}년] ` : '';

            if(t.months && Array.isArray(t.months) && t.months.length > 0) detailParts.push(`(${yearPrefix}${t.months.join(',')}월)`);
            else if(isDiffYear && (cat.includes('회비') || cat.includes('면제'))) detailParts.push(`[${tYear}년도]`);

            if(t.note && t.note !== '과거 압축' && t.note.trim()) detailParts.push(`[${t.note.trim()}]`);
            
            let detail = detailParts.join(' ').trim();
            if(!detail) detail = t.type || cat || '수입';

            catItems[cat].push({
                memberName: (t.name && t.name !== '시스템' && t.name !== '비회원') ? t.name : '',
                date: txDateStr,
                detail: detail,
                months: (t.months && Array.isArray(t.months)) ? t.months : [],
                note: (t.note && t.note !== '과거 압축' && t.note.trim()) ? t.note.trim() : '',
                yearTag: isDiffYear ? `${tYear}년 ` : '',
                amount: Number(t.amount)||0
            });
        });

        const cKeys = Object.keys(catInc).sort((a,b)=>catInc[b]-catInc[a]);
        if(cKeys.length) {
            cKeys.forEach((c, idx) => { 
                let dispC = c;
                if(c.includes('특별찬조')) dispC = `<span class="text-[10px] bg-amber-100 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else if(c.includes('찬조금')) dispC = `<span class="text-[10px] bg-emerald-100 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else if(c.includes('[특별청구]')) dispC = `<span class="text-[10px] bg-indigo-100 text-indigo-700 border border-indigo-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else if(c.includes('대회참가비')) dispC = `<span class="text-[10px] bg-purple-100 text-purple-700 border border-purple-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else if(c.includes('유니폼비용')) dispC = `<span class="text-[10px] bg-violet-100 text-violet-700 border border-violet-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else if(c.includes('행사참가비')) dispC = `<span class="text-[10px] bg-pink-100 text-pink-700 border border-pink-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else if(c.includes('송년회비')) dispC = `<span class="text-[10px] bg-rose-100 text-rose-700 border border-rose-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else if(c.includes('야유회비')) dispC = `<span class="text-[10px] bg-cyan-100 text-cyan-700 border border-cyan-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else if(c.includes('유니폼비용')) dispC = `<span class="text-[10px] bg-violet-100 text-violet-700 border border-violet-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else if(c.includes('식대')) dispC = `<span class="text-[10px] bg-orange-100 text-orange-700 border border-orange-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else if(c.includes('은행이자')) dispC = `<span class="text-[10px] bg-teal-100 text-teal-700 border border-teal-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else if(c.includes('상금/대체입금')) dispC = `<span class="text-[10px] bg-sky-100 text-sky-700 border border-sky-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else dispC = `<span class="font-black text-slate-800">${window.escapeHtml(c)}</span>`;

                let statusHtml = '';
                if (c.includes('[특별청구]')) {
                    const titleMatch = c.replace('[특별청구] ', '').trim();
                    const sds = (typeof specialDues !== 'undefined' ? specialDues : []).filter(x => x.title === titleMatch).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
                    if (sds.length > 0) {
                        const sd = sds[0];
                        const paids = sd.paids || [];
                        const unpaids = (sd.targets||[]).filter(t => !paids.includes(t));
                        if (paids.length > 0) {
                            statusHtml += `<div class="text-[10px] text-emerald-700 font-bold mt-1.5 bg-emerald-50 p-2 rounded-lg border border-emerald-100 break-keep">납부자 (${paids.length}명): ${paids.join(', ')}</div>`;
                        }
                        if (unpaids.length > 0) {
                            statusHtml += `<div class="text-[10px] text-rose-600 font-bold mt-1 bg-rose-50 p-2 rounded-lg border border-rose-100 break-keep">미납자 (${unpaids.length}명): ${unpaids.join(', ')}</div>`;
                        }
                    }
                }

                const rowId = `yearly-inc-${idx}`;
                const itemsCount = catCounts[c] || 0;
                const hasThisYearTarget = (catItems[c] || []).some(it => !it.yearTag);
                const unpaidInfo = (hasThisYearTarget && window._calcReportCategoryUnpaid) ? window._calcReportCategoryUnpaid(c, targetPeriod) : { skip: true };
                const unitFee = (!unpaidInfo.skip && window._inferCategoryUnitAmount) ? window._inferCategoryUnitAmount(c, targetPeriod) : 0;
                const feeTagHtml = (!unpaidInfo.skip && unitFee > 0)
                    ? `<span class="print:hidden text-[10px] font-black bg-slate-100 text-slate-600 border border-slate-200 px-1.5 py-0.5 rounded-md">기본 ${unitFee.toLocaleString()}원</span>`
                    : '';
                const unpaidBtnHtml = unpaidInfo.skip
                    ? ''
                    : feeTagHtml + (unpaidInfo.unpaidMembers.length > 0
                        ? `<button type="button" onclick="event.stopPropagation(); window.openReportUnpaidModal('${encodeURIComponent(c)}', '${targetPeriod}')" class="print:hidden text-[10px] font-black bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 px-1.5 py-0.5 rounded-md transition-colors">미납 ${unpaidInfo.unpaidMembers.length}명</button><button type="button" onclick="event.stopPropagation(); window.shareReportUnpaidList('${encodeURIComponent(c)}', '${targetPeriod}')" title="미납 인원 공유" class="print:hidden text-[10px] font-black bg-indigo-50 hover:bg-indigo-100 text-indigo-600 border border-indigo-200 px-1.5 py-0.5 rounded-md inline-flex items-center gap-0.5 transition-colors"><i data-lucide="share-2" class="w-3 h-3"></i><span>공유</span></button>`
                        : `<span class="print:hidden text-[10px] font-black bg-emerald-50 text-emerald-600 border border-emerald-200 px-1.5 py-0.5 rounded-md">전원납부</span>`);
                
                const groupedItems = groupReportCategoryItems(catItems[c] || []);
                let itemsListHtml = groupedItems.map(item => {
                    const dStr = item.count > 1 ? item.dateLabel : (item.date ? item.date.substring(5).replace('-','/') : '');
                    const cntBadge = item.count > 1 ? `<span class="text-[9px] bg-blue-50 text-blue-600 border border-blue-100 px-1 py-0.5 rounded font-black ml-1">${item.count}건 합산</span>` : '';
                    return `
                    <div class="flex items-center justify-between py-1 border-b border-slate-100 last:border-b-0 text-[10px] sm:text-[11px]">
                        <div class="text-slate-700 font-bold leading-tight break-keep pr-2">
                            ${dStr ? `<span class="text-slate-400 font-normal mr-1">${dStr}</span>` : ''}
                            <span>${window.escapeHtml(item.detail)}</span>${cntBadge}
                        </div>
                        <div class="text-slate-900 font-black whitespace-nowrap text-right">
                            ${item.amount.toLocaleString()}원
                        </div>
                    </div>`;
                }).join('');

                ih += `
                <tr onclick="window.toggleYearlyRow('${rowId}')" class="cursor-pointer hover:bg-blue-50/50 transition-colors select-none">
                    <td class="p-2 sm:p-2.5 text-center text-slate-400 font-bold whitespace-nowrap text-[11px]">${idx + 1}</td>
                    <td class="p-2 sm:p-2.5 text-left leading-tight">
                        <div class="flex items-center justify-between gap-1">
                            <div class="flex items-center gap-1.5 flex-wrap">
                                ${dispC}
                                <span class="text-[10px] text-slate-400 font-bold">(${itemsCount}건)</span>
                                ${unpaidBtnHtml}
                            </div>
                            <span id="arrow-${rowId}" class="print:hidden text-[10px] text-slate-400 font-bold shrink-0 ml-1">▼</span>
                        </div>
                    </td>
                    <td class="p-2 sm:p-2.5 text-right font-black text-blue-600 whitespace-nowrap text-xs sm:text-sm">
                        ${catInc[c].toLocaleString()}원
                    </td>
                </tr>
                <tr id="detail-${rowId}" class="yearly-detail-row hidden print:table-row bg-slate-50/80 border-t border-slate-100">
                    <td colspan="3" class="p-2 sm:p-3">
                        <div class="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-xs space-y-1">
                            <div class="text-[10px] font-black text-slate-500 mb-1 flex items-center justify-between border-b border-slate-100 pb-1">
                                <span>${window.escapeHtml(c)} 세부 납부 내역</span>
                                <span class="text-blue-600 font-bold">총 ${itemsCount}건 / ${catInc[c].toLocaleString()}원</span>
                            </div>
                            ${itemsListHtml}
                            ${statusHtml}
                        </div>
                    </td>
                </tr>`;
            });
        } else {
            ih+=`<tr><td colspan="3" class="p-6 text-center text-slate-400 font-bold">당해 수입 내역이 없습니다.</td></tr>`;
        }
    } else {
        if(incs.length) {
            const groupedIncs = groupMonthlyReportRows(incs);
            groupedIncs.forEach(t=>{ 
                let dispType = t.type || '';
                const txYear = String(t.date||'').substring(0,4);
                const tYear = t.targetYear ? String(t.targetYear) : txYear;
                const isDiffYear = tYear && tYear !== txYear;
                const yearPrefix = isDiffYear ? `[${tYear}년] ` : '';

                if(dispType.includes('특별찬조')) dispType = `<span class="text-[9px] sm:text-[10px] bg-amber-100 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded font-black ml-1 shadow-sm whitespace-nowrap">${dispType}</span>`;
                else if(dispType.includes('찬조금')) dispType = `<span class="text-[9px] sm:text-[10px] bg-emerald-100 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded font-black ml-1 shadow-sm whitespace-nowrap">${dispType}</span>`;
                else if(dispType && dispType.includes('[특별청구]')) dispType = `<span class="text-[9px] sm:text-[10px] bg-indigo-100 text-indigo-700 border border-indigo-200 px-1.5 py-0.5 rounded font-black ml-1 shadow-sm whitespace-nowrap">${dispType}</span>`;
                else if(dispType.includes('대회참가비')) dispType = `<span class="text-[9px] sm:text-[10px] bg-purple-100 text-purple-700 border border-purple-200 px-1.5 py-0.5 rounded font-black ml-1 shadow-sm whitespace-nowrap">${dispType}</span>`;
                else if(dispType.includes('행사참가비')) dispType = `<span class="text-[9px] sm:text-[10px] bg-pink-100 text-pink-700 border border-pink-200 px-1.5 py-0.5 rounded font-black ml-1 shadow-sm whitespace-nowrap">${dispType}</span>`;
                else if(dispType.includes('송년회비')) dispType = `<span class="text-[9px] sm:text-[10px] bg-rose-100 text-rose-700 border border-rose-200 px-1.5 py-0.5 rounded font-black ml-1 shadow-sm whitespace-nowrap">${dispType}</span>`;
                else if(dispType.includes('야유회비')) dispType = `<span class="text-[9px] sm:text-[10px] bg-cyan-100 text-cyan-700 border border-cyan-200 px-1.5 py-0.5 rounded font-black ml-1 shadow-sm whitespace-nowrap">${dispType}</span>`;
                else if(dispType.includes('유니폼비용')) dispType = `<span class="text-[9px] sm:text-[10px] bg-violet-100 text-violet-700 border border-violet-200 px-1.5 py-0.5 rounded font-black ml-1 shadow-sm whitespace-nowrap">${dispType}</span>`;
                else if(dispType.includes('식대')) dispType = `<span class="text-[9px] sm:text-[10px] bg-orange-100 text-orange-700 border border-orange-200 px-1.5 py-0.5 rounded font-black ml-1 shadow-sm whitespace-nowrap">${dispType}</span>`;
                else if(dispType.includes('은행이자')) dispType = `<span class="text-[9px] sm:text-[10px] bg-teal-100 text-teal-700 border border-teal-200 px-1.5 py-0.5 rounded font-black ml-1 shadow-sm whitespace-nowrap">${dispType}</span>`;
                else if(dispType.includes('상금/대체입금')) dispType = `<span class="text-[9px] sm:text-[10px] bg-sky-100 text-sky-700 border border-sky-200 px-1.5 py-0.5 rounded font-black ml-1 shadow-sm whitespace-nowrap">${dispType}</span>`;
                else if(dispType) {
                    const yearBadge = isDiffYear ? `<span class="text-[9px] bg-amber-100 text-amber-800 border border-amber-300 px-1 py-0.5 rounded font-black ml-1">[${tYear}년도]</span>` : '';
                    dispType = `<span class="text-[10px] sm:text-xs text-slate-500 ml-1 font-normal break-keep">${dispType}${yearBadge}</span>`;
                }
                
                let noteHtml = t.note ? `<div class="text-[9px] text-slate-400 font-normal mt-0.5 leading-tight break-keep">${t.note}</div>` : '';
                const cntBadge = t._count > 1 ? `<span class="text-[9px] bg-blue-50 text-blue-600 border border-blue-100 px-1 py-0.5 rounded font-black ml-1">${t._count}건 합산</span>` : '';
                const dayLabel = (t._dates && t._dates.length > 1)
                    ? t._dates.map(d => String(d).substring(8) + '일').join(', ')
                    : `${String(t.date).substring(8)}일`;
                
                const mBadgeClass = isDiffYear ? 'text-amber-700 bg-amber-50 border border-amber-200 px-1 rounded font-black' : 'text-blue-500 font-black';
                const mStr = (t.months && Array.isArray(t.months) && t.months.length > 0) ? `<span class="text-[9px] ${mBadgeClass} ml-1">(${yearPrefix}${t.months.join(',')}월)</span>` : '';
                 ih+=`<tr><td class="p-2 sm:p-2.5 text-center text-slate-500 font-bold whitespace-nowrap">${dayLabel}</td><td class="p-2 sm:p-2.5 font-black text-slate-800 text-left leading-tight">${window.escapeHtml(t.name)} ${mStr} ${dispType}${cntBadge} ${noteHtml}</td><td class="p-2 sm:p-2.5 text-right font-black text-blue-600 whitespace-nowrap">${(Number(t.amount)||0).toLocaleString()}</td></tr>`; 
            });
            
            let catInc = {};
            incs.forEach(t => { let cat = t.type || '기타'; if(!catInc[cat]) catInc[cat] = 0; catInc[cat] += Number(t.amount)||0; });
            const cIncKeys = Object.keys(catInc).sort((a,b)=>catInc[b]-catInc[a]);
            let summaryHtml = cIncKeys.map(c => {
                let dispC = window.escapeHtml(c);
                if(c.includes('특별찬조')) dispC = `<span class="text-amber-600">${dispC}</span>`;
                else if(c.includes('찬조금')) dispC = `<span class="text-emerald-600">${dispC}</span>`;
                else if(c.includes('[특별청구]')) dispC = `<span class="text-indigo-600">${dispC}</span>`;
                else if(c.includes('대회참가비')) dispC = `<span class="text-purple-600 font-black">${dispC}</span>`;
                else if(c.includes('유니폼비용')) dispC = `<span class="text-violet-600 font-black">${dispC}</span>`;
                else if(c.includes('행사참가비')) dispC = `<span class="text-pink-600 font-black">${dispC}</span>`;
                else if(c.includes('송년회비')) dispC = `<span class="text-rose-600 font-black">${dispC}</span>`;
                else if(c.includes('야유회비')) dispC = `<span class="text-cyan-600 font-black">${dispC}</span>`;
                else if(c.includes('유니폼비용')) dispC = `<span class="text-violet-600 font-black">${dispC}</span>`;
                else if(c.includes('식대')) dispC = `<span class="text-orange-600">${dispC}</span>`;
                else if(c.includes('은행이자')) dispC = `<span class="text-teal-600">${dispC}</span>`;
                else if(c.includes('상금/대체입금')) dispC = `<span class="text-sky-600">${dispC}</span>`;
                return `<span class="whitespace-nowrap bg-white px-1.5 py-0.5 rounded border border-slate-100 shadow-sm">${dispC} <span class="text-slate-700 font-black">${catInc[c].toLocaleString()}</span>원</span>`;
            }).join('');
            
            let unpaidsHtml = '';
            Object.keys(catInc).filter(c => c.includes('[특별청구]')).forEach(c => {
                const titleMatch = c.replace('[특별청구] ', '').trim();
                const sds = (typeof specialDues !== 'undefined' ? specialDues : []).filter(x => x.title === titleMatch).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
                if (sds.length > 0) {
                    const sd = sds[0];
                    const paids = sd.paids || [];
                    const unpaids = (sd.targets||[]).filter(t => !paids.includes(t));
                    
                    let statusHtml = `<div class="font-black text-indigo-700 mb-1 text-[11px]">${window.escapeHtml(titleMatch)} 납부 현황</div>`;
                    if (paids.length > 0) {
                        statusHtml += `<div class="text-[10px] text-emerald-600 font-bold bg-emerald-50 inline-block px-1.5 py-0.5 rounded border border-emerald-100 shadow-sm mr-1 mb-1">납부자: ${paids.join(', ')}</div>`;
                    }
                    if (unpaids.length > 0) {
                        statusHtml += `<div class="text-[10px] text-rose-500 font-bold bg-rose-50 inline-block px-1.5 py-0.5 rounded border border-rose-100 shadow-sm mb-1">미납자: ${unpaids.join(', ')}</div>`;
                    }
                    unpaidsHtml += `<div class="mt-2.5 text-center bg-white p-2 rounded-xl border border-indigo-50 shadow-sm inline-block mx-1">${statusHtml}</div>`;
                }
            });
            
            ih+=`<tr class="bg-slate-50 border-t border-slate-200"><td colspan="3" class="p-2 sm:p-3 text-center text-[10px] text-slate-500 font-bold leading-relaxed">당월 수입 요약<div class="mt-1.5 flex flex-wrap justify-center gap-1.5">${summaryHtml}</div>${unpaidsHtml ? '<div class="mt-1 flex flex-wrap justify-center">' + unpaidsHtml + '</div>' : ''}</td></tr>`;
        }
        else ih+=`<tr><td colspan="3" class="p-6 text-center text-slate-400 font-bold">당월 수입 내역이 없습니다.</td></tr>`;
    }
    
    ih+=`<tr class="bg-blue-50 border-t-2 border-blue-200"><td colspan="2" class="p-2 sm:p-3 text-center font-black text-blue-900">${isYearly?'당해':'당월'} 수입 합계</td><td class="p-2 sm:p-3 text-right font-black text-blue-700 text-sm sm:text-base whitespace-nowrap">${ci.toLocaleString()}</td></tr></tbody></table></div></div>`;

    ih += `<div data-report-seg="expense" class="print:block space-y-3 md:space-y-4">
        <div class="flex items-center justify-between border-b-2 border-red-200 pb-2">
            <h3 class="text-base md:text-lg font-black text-red-800 flex items-center gap-2"><div class="bg-red-100 p-1.5 rounded-lg"><i data-lucide="arrow-up-circle" class="w-4 h-4"></i></div> ${isYearly?'당해':'당월'} 지출 내역</h3>
            ${isYearly ? `<button type="button" onclick="window.toggleAllYearlyRows('exp')" class="print:hidden text-[10px] md:text-xs bg-red-50 hover:bg-red-100 text-red-700 font-bold px-2.5 py-1 rounded-lg border border-red-200 flex items-center gap-1 transition-all"><i data-lucide="chevrons-down" class="w-3.5 h-3.5"></i> <span id="txt-toggle-all-exp">세부내역 전체 펼치기</span></button>` : ''}
        </div>
        <div class="overflow-x-auto nav-scroll"><table class="w-full text-[11px] sm:text-xs border border-slate-200 shadow-sm min-w-[280px]"><thead class="bg-slate-100 text-slate-600"><tr><th class="p-2 sm:p-2.5 border-b font-black whitespace-nowrap">${isYearly?'순번':'일자'}</th><th class="p-2 sm:p-2.5 border-b font-black text-left">${isYearly?'항목 (터치 시 세부내역)':'내역'}</th><th class="p-2 sm:p-2.5 border-b font-black text-right whitespace-nowrap">금액</th></tr></thead><tbody class="divide-y divide-slate-100">`;
    
    const exps = (transactions||[]).filter(t=>t.category==='expense' && (isYearly ? String(t.date).substring(0,4)===targetPeriod : String(t.date).substring(0,7)===targetPeriod)).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
    
    if(isYearly) {
        let catExp = {};
        let catExpItems = {};
        let catExpCounts = {};

        exps.forEach(t => { 
            let cat = t.type || '기타'; 
            if(!catExp[cat]) { catExp[cat] = 0; catExpItems[cat] = []; catExpCounts[cat] = 0; }
            catExp[cat] += Number(t.amount)||0; 
            catExpCounts[cat]++;

            const txDateStr = String(t.date || '');
            let detailParts = [];
            
            if(t.note && t.note !== '과거 압축' && t.note.trim()) {
                detailParts.push(t.note.trim());
            }
            if(t.name && t.name !== '비회원' && t.name !== '시스템' && t.name.trim()) {
                detailParts.push(`(${t.name.trim()})`);
            }
            
            let detail = detailParts.join(' ').trim();
            if(!detail) detail = t.type || cat || '지출';

            catExpItems[cat].push({
                memberName: (t.name && t.name !== '비회원' && t.name !== '시스템' && t.name.trim()) ? t.name.trim() : '',
                date: txDateStr,
                detail: detail,
                months: [],
                note: (t.note && t.note !== '과거 압축' && t.note.trim()) ? t.note.trim() : '',
                yearTag: '',
                amount: Number(t.amount)||0
            });
        });

        const cKeys = Object.keys(catExp).sort((a,b)=>catExp[b]-catExp[a]);
        if(cKeys.length) {
            cKeys.forEach((c, idx) => { 
                const rowId = `yearly-exp-${idx}`;
                const itemsCount = catExpCounts[c] || 0;

                let dispC = c;
                if(c.includes('식대')) dispC = `<span class="text-[10px] bg-orange-100 text-orange-700 border border-orange-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else if(c.includes('생수') || c.includes('간식')) dispC = `<span class="text-[10px] bg-teal-100 text-teal-700 border border-teal-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else if(c.includes('용품')) dispC = `<span class="text-[10px] bg-blue-100 text-blue-700 border border-blue-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else if(c.includes('대회참가비')) dispC = `<span class="text-[10px] bg-purple-100 text-purple-700 border border-purple-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else if(c.includes('유니폼비용')) dispC = `<span class="text-[10px] bg-violet-100 text-violet-700 border border-violet-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else if(c.includes('협회비')) dispC = `<span class="text-[10px] bg-indigo-100 text-indigo-700 border border-indigo-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else if(c.includes('찬조금')) dispC = `<span class="text-[10px] bg-emerald-100 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else if(c.includes('경조사비')) dispC = `<span class="text-[10px] bg-rose-100 text-rose-700 border border-rose-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else if(c.includes('행사')) dispC = `<span class="text-[10px] bg-pink-100 text-pink-700 border border-pink-200 px-1.5 py-0.5 rounded font-black mr-1 shadow-sm whitespace-nowrap">${c}</span>`;
                else dispC = `<span class="font-black text-slate-800">${window.escapeHtml(c)}</span>`;

                const groupedExpItems = groupReportCategoryItems(catExpItems[c] || []);
                let itemsListHtml = groupedExpItems.map(item => {
                    const dStr = item.count > 1 ? item.dateLabel : (item.date ? item.date.substring(5).replace('-','/') : '');
                    const cntBadge = item.count > 1 ? `<span class="text-[9px] bg-rose-50 text-rose-600 border border-rose-100 px-1 py-0.5 rounded font-black ml-1">${item.count}건 합산</span>` : '';
                    return `
                    <div class="flex items-center justify-between py-1 border-b border-slate-100 last:border-b-0 text-[10px] sm:text-[11px]">
                        <div class="text-slate-700 font-bold leading-tight break-keep pr-2">
                            ${dStr ? `<span class="text-slate-400 font-normal mr-1">${dStr}</span>` : ''}
                            <span>${window.escapeHtml(item.detail)}</span>${cntBadge}
                        </div>
                        <div class="text-slate-900 font-black whitespace-nowrap text-right">
                            ${item.amount.toLocaleString()}원
                        </div>
                    </div>`;
                }).join('');

                ih += `
                <tr onclick="window.toggleYearlyRow('${rowId}')" class="cursor-pointer hover:bg-red-50/50 transition-colors select-none">
                    <td class="p-2 sm:p-2.5 text-center text-slate-400 font-bold whitespace-nowrap text-[11px]">${idx + 1}</td>
                    <td class="p-2 sm:p-2.5 text-left leading-tight">
                        <div class="flex items-center justify-between gap-1">
                            <div class="flex items-center gap-1.5 flex-wrap">
                                ${dispC}
                                <span class="text-[10px] text-slate-400 font-bold">(${itemsCount}건)</span>
                            </div>
                            <span id="arrow-${rowId}" class="print:hidden text-[10px] text-slate-400 font-bold shrink-0 ml-1">▼</span>
                        </div>
                    </td>
                    <td class="p-2 sm:p-2.5 text-right font-black text-red-600 whitespace-nowrap text-xs sm:text-sm">
                        ${catExp[c].toLocaleString()}원
                    </td>
                </tr>
                <tr id="detail-${rowId}" class="yearly-detail-row hidden print:table-row bg-slate-50/80 border-t border-slate-100">
                    <td colspan="3" class="p-2 sm:p-3">
                        <div class="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-xs space-y-1">
                            <div class="text-[10px] font-black text-slate-500 mb-1 flex items-center justify-between border-b border-slate-100 pb-1">
                                <span>${window.escapeHtml(c)} 세부 지출 내역</span>
                                <span class="text-red-600 font-bold">총 ${itemsCount}건 / ${catExp[c].toLocaleString()}원</span>
                            </div>
                            ${itemsListHtml}
                        </div>
                    </td>
                </tr>`;
            });
        } else {
            ih+=`<tr><td colspan="3" class="p-6 text-center text-slate-400 font-bold">당해 지출 내역이 없습니다.</td></tr>`;
        }
    } else {
        if(exps.length) {
            const groupedExps = groupMonthlyReportRows(exps);
            groupedExps.forEach(t=>{
                const dayLabel = (t._dates && t._dates.length > 1)
                    ? t._dates.map(d => String(d).substring(8) + '일').join(', ')
                    : `${String(t.date).substring(8)}일`;
                const memTag = isGroupableReportMember(t.name) ? ` <span class="text-slate-500 font-bold">(${window.escapeHtml(t.name)})</span>` : '';
                const cntBadge = t._count > 1 ? `<span class="text-[9px] bg-rose-50 text-rose-600 border border-rose-100 px-1 py-0.5 rounded font-black ml-1">${t._count}건 합산</span>` : '';
                ih+=`<tr><td class="p-2 sm:p-2.5 text-center text-slate-500 font-bold whitespace-nowrap">${dayLabel}</td><td class="p-2 sm:p-2.5 font-black text-slate-800 text-left leading-tight">${window.escapeHtml(t.type)}${memTag}${cntBadge} ${t.note?`<span class="text-[9px] text-slate-400 font-normal block mt-0.5 leading-tight break-keep">${window.escapeHtml(t.note)}</span>`:''}</td><td class="p-2 sm:p-2.5 text-right font-black text-red-600 whitespace-nowrap">${(Number(t.amount)||0).toLocaleString()}</td></tr>`;
            });
            
            let catExp = {};
            exps.forEach(t => { 
                let cat = t.type || '기타'; 
                if(!catExp[cat]) catExp[cat] = 0; 
                catExp[cat] += Number(t.amount)||0; 
            });
            const cExpKeys = Object.keys(catExp).sort((a,b)=>catExp[b]-catExp[a]);
            let expSummaryHtml = cExpKeys.map(c => {
                let dispC = window.escapeHtml(c);
                if(c.includes('식대')) dispC = `<span class="text-orange-600 font-bold">${dispC}</span>`;
                else if(c.includes('생수') || c.includes('간식')) dispC = `<span class="text-teal-600 font-bold">${dispC}</span>`;
                else if(c.includes('용품')) dispC = `<span class="text-blue-600 font-black">${dispC}</span>`;
                else if(c.includes('대회참가비')) dispC = `<span class="text-purple-600 font-black">${dispC}</span>`;
                else if(c.includes('유니폼비용')) dispC = `<span class="text-violet-600 font-black">${dispC}</span>`;
                else if(c.includes('협회비')) dispC = `<span class="text-indigo-600 font-bold">${dispC}</span>`;
                else if(c.includes('찬조금')) dispC = `<span class="text-emerald-600 font-bold">${dispC}</span>`;
                else if(c.includes('경조사비')) dispC = `<span class="text-rose-600 font-black">${dispC}</span>`;
                else if(c.includes('행사')) dispC = `<span class="text-pink-600 font-black">${dispC}</span>`;
                return `<span class="whitespace-nowrap bg-white px-1.5 py-0.5 rounded border border-slate-100 shadow-sm">${dispC} <span class="text-slate-700 font-black">${catExp[c].toLocaleString()}</span>원</span>`;
            }).join('');
            
            ih+=`<tr class="bg-slate-50 border-t border-slate-200"><td colspan="3" class="p-2 sm:p-3 text-center text-[10px] text-slate-500 font-bold leading-relaxed">당월 지출 요약<div class="mt-1.5 flex flex-wrap justify-center gap-1.5">${expSummaryHtml}</div></td></tr>`;
        } else {
            ih+=`<tr><td colspan="3" class="p-6 text-center text-slate-400 font-bold">당월 지출 내역이 없습니다.</td></tr>`;
        }
    }
    
    ih+=`<tr class="bg-red-50 border-t-2 border-red-200"><td colspan="2" class="p-2 sm:p-3 text-center font-black text-red-900">${isYearly?'당해':'당월'} 지출 합계</td><td class="p-2 sm:p-3 text-right font-black text-red-700 text-sm sm:text-base whitespace-nowrap">${ce.toLocaleString()}</td></tr></tbody></table></div></div></div>`;
    
    ih += `<div data-report-seg="summary" class="print:block mt-8 md:mt-10 bg-slate-50 p-5 md:p-6 rounded-[2rem] border-2 border-slate-200 shadow-inner">
        <h3 class="text-lg md:text-xl font-black text-slate-800 mb-4 md:mb-5 flex items-center gap-2"><div class="bg-slate-200 p-2 rounded-xl"><i data-lucide="calculator" class="w-4 h-4 md:w-5 md:h-5 text-slate-600"></i></div> 결산 요약 (통장 잔고)</h3>
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 text-xs md:text-sm">
            <div class="bg-white p-3 md:p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between"><span class="text-slate-500 font-black mb-1 md:mb-2 text-[10px] md:text-xs">${isYearly?'전년':'전월'} 이월금</span><span class="text-base md:text-lg font-black text-slate-800 text-right whitespace-nowrap">${pBal.toLocaleString()}원</span></div>
            <div class="bg-blue-50 p-3 md:p-4 rounded-2xl border border-blue-100 shadow-sm flex flex-col justify-between"><span class="text-blue-600 font-black mb-1 md:mb-2 text-[10px] md:text-xs">${isYearly?'당해':'당월'} 수입</span><span class="text-base md:text-lg font-black text-blue-700 text-right whitespace-nowrap">+ ${ci.toLocaleString()}원</span></div>
            <div class="bg-red-50 p-3 md:p-4 rounded-2xl border border-red-100 shadow-sm flex flex-col justify-between"><span class="text-red-600 font-black mb-1 md:mb-2 text-[10px] md:text-xs">${isYearly?'당해':'당월'} 지출</span><span class="text-base md:text-lg font-black text-red-700 text-right whitespace-nowrap">- ${ce.toLocaleString()}원</span></div>
            <div class="bg-gradient-to-r from-indigo-600 to-blue-700 p-3 md:p-4 rounded-2xl border-indigo-800 flex flex-col justify-between shadow-lg relative overflow-hidden">
                <div class="absolute -right-3 -top-3 opacity-10 pointer-events-none"><i data-lucide="landmark" class="w-16 h-16 text-white"></i></div>
                <span class="text-indigo-100 font-black mb-1 md:mb-2 text-[10px] md:text-xs relative z-10">${isYearly?'당해':'당월'} 통장 잔액</span><span class="text-lg sm:text-xl md:text-2xl font-black text-white text-right relative z-10 drop-shadow-md whitespace-nowrap">${cBal.toLocaleString()}원</span>
            </div>
        </div>
    </div>`;

    const topAttendees = getTopEventWorkoutAttendees(targetPeriod, isYearly);
    const rankBadges = ['🥇', '🥈', '🥉', '4위', '5위'];
    const topAttendeesHtml = topAttendees.length
        ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            ${topAttendees.map((r, idx) => {
                const avatarHtml = window.getMemberAvatarHtml ? window.getMemberAvatarHtml(r.member, 'w-9 h-9', 'text-xs') : '';
                const rankCls = idx < 3
                    ? 'bg-amber-100 text-amber-800 border-amber-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200';
                return `<div class="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex sm:flex-col items-center justify-between sm:justify-center gap-2 text-left sm:text-center">
                    <div class="flex sm:flex-col items-center gap-2 min-w-0">
                        <span class="text-[11px] font-black px-2 py-0.5 rounded-full border ${rankCls} shrink-0">${rankBadges[idx] || `${idx + 1}위`}</span>
                        ${avatarHtml}
                        <div class="min-w-0">
                            <div class="text-xs sm:text-sm font-black text-slate-900 truncate">${window.escapeHtml(r.member.name || '')}</div>
                            ${(r.member.role && r.member.role !== '일반회원') ? `<div class="text-[10px] font-bold text-slate-400 truncate">${window.escapeHtml(r.member.role)}</div>` : ''}
                        </div>
                    </div>
                    <div class="text-right sm:text-center shrink-0">
                        <div class="text-sm font-black text-red-600">${r.total}회</div>
                        <div class="text-[10px] font-bold text-slate-400 whitespace-nowrap">운동 ${r.workoutCnt} · 행사 ${r.eventCnt}</div>
                    </div>
                </div>`;
            }).join('')}
        </div>`
        : `<div class="text-center py-4 text-xs font-bold text-slate-400">해당 기간 참석 기록이 없습니다.</div>`;

    ih += `<div data-report-seg="summary" class="print:block mt-6 md:mt-8 bg-slate-50 p-4 md:p-5 rounded-[1.5rem] border border-slate-200 shadow-sm print:border-slate-300 print:shadow-none">
        <h3 class="text-sm md:text-base font-black text-slate-800 mb-3 flex items-center gap-2">
            <div class="bg-amber-100 p-1.5 rounded-lg print:hidden"><i data-lucide="award" class="w-4 h-4 text-amber-600"></i></div>
            ${isYearly?'당해':'당월'} 운동 · 행사 우수 참석자 <span class="text-[10px] bg-neutral-900 text-white px-2 py-0.5 rounded-full ml-1">TOP 5</span>
        </h3>
        ${topAttendeesHtml}
    </div>`;

    ih += `<div data-report-seg="summary" class="print:block mt-6 md:mt-8 bg-white p-5 rounded-[1.5rem] border border-slate-200 shadow-sm print:border-none print:shadow-none print:p-0 print:mt-6">
        <div class="flex justify-between items-center mb-3 print:mb-2">
            <h3 class="text-sm md:text-base font-black text-slate-800 flex items-center gap-2"><div class="bg-slate-100 p-1.5 rounded-lg print:hidden"><i data-lucide="edit-3" class="w-4 h-4 text-slate-600"></i></div> 결산 비고 및 전달사항</h3>
            <button class="print:hidden text-[10px] md:text-xs bg-slate-800 text-white px-4 py-2 rounded-lg font-black shadow-sm btn-touch flex items-center gap-1" onclick="window.saveReportNote('${targetPeriod}')"><i data-lucide="save" class="w-3 h-3"></i> 메모 저장</button>
        </div>
        <textarea id="report-note-input" class="w-full border-2 border-slate-100 p-4 rounded-xl text-xs md:text-sm font-bold text-slate-700 outline-none focus:border-blue-400 focus:bg-blue-50 transition-colors print:hidden resize-none min-h-[100px]" placeholder="해당 결산 기간(${targetPeriod}${isYearly?'년':'월'})에 대한 추가 설명, 이월금 상세 내역이나 전달사항을 입력하세요. (우측 상단 '메모 저장' 버튼을 눌러야 반영됩니다)">${window.escapeHtml(reportNotes[targetPeriod] || '')}</textarea>
        <div class="hidden print:block text-xs text-slate-700 whitespace-pre-wrap font-bold bg-slate-50 p-4 rounded-xl border border-slate-100 min-h-[60px] mb-4">${window.escapeHtml(reportNotes[targetPeriod] || '특별한 전달사항이 없습니다.')}</div>`;

    if (isYearly) {
        const monthsWithNotes = Object.keys(reportNotes)
            .filter(k => k.startsWith(targetPeriod + '-') && reportNotes[k].trim())
            .sort();
        if (monthsWithNotes.length > 0) {
            ih += `<div class="mt-4 pt-4 border-t-2 border-dashed border-slate-100">
                <h4 class="text-xs font-black text-slate-600 mb-3 flex items-center gap-1.5"><i data-lucide="history" class="w-3 h-3"></i> 월별 결산 비고 모아보기</h4>
                <div class="space-y-2">`;
            monthsWithNotes.forEach(k => {
                const monthNum = parseInt(k.substring(5, 7));
                ih += `<div class="bg-slate-50 rounded-xl p-3 border border-slate-100 flex flex-col sm:flex-row sm:items-start gap-2 print:border-none print:p-1 print:bg-white print:mb-2">
                    <div class="text-[10px] font-black text-white bg-slate-400 px-2 py-0.5 rounded-lg whitespace-nowrap self-start print:text-slate-800 print:bg-transparent print:border print:border-slate-300">${monthNum}월</div>
                    <div class="text-[11px] sm:text-xs text-slate-700 whitespace-pre-wrap leading-relaxed font-bold break-all sm:break-words break-keep w-full overflow-hidden">${window.escapeHtml(reportNotes[k])}</div>
                </div>`;
            });
            ih += `</div></div>`;
        }
    }
    
    ih += `</div>`;

    ih += `<div data-report-seg="summary" class="print:block mt-6 md:mt-8 bg-white p-5 rounded-[1.5rem] border border-amber-200/80 shadow-sm print:border-none print:shadow-none print:p-0 print:mt-6">
        <div class="flex justify-between items-center mb-3 print:mb-2">
            <h3 class="text-sm md:text-base font-black text-amber-900 flex items-center gap-2"><div class="bg-amber-100 p-1.5 rounded-lg print:hidden"><i data-lucide="clipboard-list" class="w-4 h-4 text-amber-700"></i></div> ${isYearly?'당해':'당월'} 중요안건</h3>
            <button class="print:hidden text-[10px] md:text-xs bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg font-black shadow-sm btn-touch flex items-center gap-1" onclick="window.saveReportAgenda('${targetPeriod}')"><i data-lucide="save" class="w-3 h-3"></i> 안건 저장</button>
        </div>
        <textarea id="report-agenda-input" class="w-full border-2 border-slate-100 p-4 rounded-xl text-xs md:text-sm font-bold text-slate-700 outline-none focus:border-amber-400 focus:bg-amber-50/20 transition-colors print:hidden resize-none min-h-[100px]" placeholder="해당 결산 기간(${targetPeriod}${isYearly?'년':'월'})의 정기총회 의결사항, 규정 개정, 대회/행사 계획 등 클럽의 중요 안건을 입력하세요. (우측 '안건 저장' 버튼을 누르면 저장됩니다)">${window.escapeHtml((typeof reportAgendas !== 'undefined' && reportAgendas[targetPeriod]) || '')}</textarea>
        <div class="hidden print:block text-xs text-slate-700 whitespace-pre-wrap font-bold bg-amber-50/50 p-4 rounded-xl border border-amber-200 min-h-[60px] mb-4">${window.escapeHtml((typeof reportAgendas !== 'undefined' && reportAgendas[targetPeriod]) || '등록된 중요안건이 없습니다.')}</div>`;

    if (isYearly) {
        const curAgendas = typeof reportAgendas !== 'undefined' ? reportAgendas : {};
        const monthsWithAgendas = Object.keys(curAgendas)
            .filter(k => k.startsWith(targetPeriod + '-') && curAgendas[k] && curAgendas[k].trim())
            .sort();
        if (monthsWithAgendas.length > 0) {
            ih += `<div class="mt-4 pt-4 border-t-2 border-dashed border-slate-100">
                <h4 class="text-xs font-black text-amber-800 mb-3 flex items-center gap-1.5"><i data-lucide="history" class="w-3 h-3 text-amber-600"></i> 월별 중요안건 모아보기</h4>
                <div class="space-y-2">`;
            monthsWithAgendas.forEach(k => {
                const monthNum = parseInt(k.substring(5, 7));
                ih += `<div class="bg-amber-50/40 rounded-xl p-3 border border-amber-100 flex flex-col sm:flex-row sm:items-start gap-2 print:border-none print:p-1 print:bg-white print:mb-2">
                    <div class="text-[10px] font-black text-white bg-amber-600 px-2 py-0.5 rounded-lg whitespace-nowrap self-start print:text-amber-900 print:bg-transparent print:border print:border-amber-300">${monthNum}월</div>
                    <div class="text-[11px] sm:text-xs text-slate-700 whitespace-pre-wrap leading-relaxed font-bold break-all sm:break-words break-keep w-full overflow-hidden">${window.escapeHtml(curAgendas[k])}</div>
                </div>`;
            });
            ih += `</div></div>`;
        }
    }
    
    ih += `</div>`;

    rb.innerHTML = ih;
    if (window.switchReportSegment) window.switchReportSegment(window._currentReportSeg || 'income');
    if(window.lucide) window.lucide.createIcons();
};

window._isRegularDuesTarget = (m) => {
    if (!m || !m.name) return false;
    if (m.isDeleted || m.deleted || m.deletedAt) return false;
    const deletedList = (typeof deletedMembers !== 'undefined' && Array.isArray(deletedMembers)) ? deletedMembers : [];
    if (deletedList.some(d => d && ((m.id && d.id === m.id) || String(d.name || '').trim() === String(m.name || '').trim()))) {
        return false;
    }
    const role = String(m.role || '').trim();
    const status = String(m.status || '').trim();
    const excludeRoles = ['준회원', '파트너', '비회원', '게스트', '신입', '신입회원', '휴면', '초청선수', '용병', '임시', '가입대기', '가입대기자', '외부팀', '탈퇴', '제명', '삭제'];
    if (excludeRoles.some(r => role === r || role.includes(r))) return false;
    if (['탈퇴', '삭제', '휴면', '제명'].some(s => status.includes(s))) return false;
    return true;
};

window._calcReportCategoryUnpaid = (catName, yearStr) => {
    const c = String(catName || '').trim();
    const isAllowedUnpaidCat =
        c.startsWith('야유회비') ||
        c === '송년회비' ||
        c === '유니폼비용(바람막이)' ||
        c === '대회참가비(시장기)' ||
        c === '대회참가비(협회장기)' ||
        c === '대회참가비(의장기)' ||
        c.startsWith('[특별청구]');
    if (!isAllowedUnpaidCat) {
        return { skip: true, totalRegular: 0, paidCount: 0, exemptCount: 0, excludedMembers: [], unpaidMembers: [] };
    }

    const regularMembers = (members || []).filter(m => {
        if (!window._isRegularDuesTarget(m)) return false;
        if (m.joinDate && String(m.joinDate).slice(0, 4) > String(yearStr)) return false;
        return true;
    }).sort((a, b) => String(a.name).localeCompare(String(b.name), 'ko'));

    const paidNames = new Set();
    const exemptNames = new Set();
    const isDues = (c === '월회비' || c === '년회비');

    const excMap = (typeof reportExcludedUnpaid !== 'undefined' && reportExcludedUnpaid) ? reportExcludedUnpaid : {};
    const excKey = `${yearStr}|${c}`;
    const excludedSet = new Set(Array.isArray(excMap[excKey]) ? excMap[excKey].map(n => String(n).trim()) : []);

    if (c.includes('[특별청구]')) {
        const titleMatch = c.replace('[특별청구] ', '').trim();
        const sd = (typeof specialDues !== 'undefined' ? specialDues : [])
            .filter(x => x.title === titleMatch)
            .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))[0];
        if (sd) {
            (sd.paids || []).forEach(n => paidNames.add(String(n).trim()));
            const targetList = (sd.targets && sd.targets.length > 0)
                ? regularMembers.filter(m => sd.targets.includes(m.name))
                : regularMembers;
            const excludedMembers = targetList.filter(m => !paidNames.has(String(m.name).trim()) && excludedSet.has(String(m.name).trim()));
            const unpaid = targetList.filter(m => !paidNames.has(String(m.name).trim()) && !excludedSet.has(String(m.name).trim()));
            return { skip: false, totalRegular: targetList.length, paidCount: paidNames.size, exemptCount: 0, excludedMembers, unpaidMembers: unpaid };
        }
    }

    (transactions || []).forEach(t => {
        if (t.category !== 'income') return;
        const txYear = String(t.date || '').slice(0, 4);
        const tYear = t.targetYear ? String(t.targetYear) : txYear;
        if (tYear !== String(yearStr)) return;

        const tp = String(t.type || '').trim();
        const nm = String(t.name || '').trim();
        if (!nm || nm === '시스템' || nm === '비회원') return;

        if (tp === c) {
            paidNames.add(nm);
        } else if (isDues && tp === '년회비') {
            paidNames.add(nm);
        } else if (isDues && tp.includes('면제')) {
            exemptNames.add(nm);
        }
    });

    if (isDues) {
        regularMembers.forEach(m => {
            if (m.role === '총무') exemptNames.add(String(m.name).trim());
        });
    }

    const excludedMembers = regularMembers.filter(m => {
        const nm = String(m.name).trim();
        return !paidNames.has(nm) && !exemptNames.has(nm) && excludedSet.has(nm);
    });

    const unpaidMembers = regularMembers.filter(m => {
        const nm = String(m.name).trim();
        return !paidNames.has(nm) && !exemptNames.has(nm) && !excludedSet.has(nm);
    });

    return {
        skip: false,
        totalRegular: regularMembers.length,
        paidCount: regularMembers.filter(m => paidNames.has(String(m.name).trim())).length,
        exemptCount: regularMembers.filter(m => !paidNames.has(String(m.name).trim()) && exemptNames.has(String(m.name).trim())).length,
        excludedMembers,
        unpaidMembers
    };
};

window.toggleReportUnpaidExclude = async (encodedName, shouldExclude) => {
    const ctx = window._lastReportUnpaidCtx;
    if (!ctx || !window.isFinanceAdmin || !window.isFinanceAdmin()) return;
    const mName = decodeURIComponent(encodedName || '').trim();
    if (!mName) return;

    if (typeof reportExcludedUnpaid === 'undefined' || !reportExcludedUnpaid) window.reportExcludedUnpaid = {};
    const excKey = `${ctx.yearStr}|${ctx.catName}`;
    const curList = Array.isArray(reportExcludedUnpaid[excKey]) ? [...reportExcludedUnpaid[excKey]] : [];

    if (shouldExclude) {
        if (!curList.includes(mName)) curList.push(mName);
    } else {
        const idx = curList.indexOf(mName);
        if (idx !== -1) curList.splice(idx, 1);
    }
    reportExcludedUnpaid[excKey] = curList;

    window.openReportUnpaidModal(encodeURIComponent(ctx.catName), ctx.yearStr);
    if (window.renderReport) window.renderReport();
    if (window.showToast) window.showToast(shouldExclude ? `${mName} 회원을 불참 제외했습니다.` : `${mName} 회원을 미납 목록에 복원했습니다.`);
    await window.saveData('finance', true);
};

window.openReportUnpaidModal = (encodedCat, yearStr) => {
    const catName = decodeURIComponent(encodedCat || '');
    const modal = window.$('report-unpaid-modal');
    const titleEl = window.$('report-unpaid-title');
    const subEl = window.$('report-unpaid-subtitle');
    const statsEl = window.$('report-unpaid-stats');
    const listEl = window.$('report-unpaid-list');
    if (!modal || !listEl) return;

    const info = window._calcReportCategoryUnpaid(catName, yearStr);
    window._lastReportUnpaidCtx = { catName, yearStr, info };
    const canEdit = (typeof window.isFinanceAdmin === 'function' && window.isFinanceAdmin());
    const excCount = (info.excludedMembers || []).length;

    if (titleEl) titleEl.innerText = `${catName} · 미납 회원`;
    if (subEl) subEl.innerText = `${yearStr}년 정회원 이상 기준 미납 ${info.unpaidMembers.length}명${excCount ? ` (불참 제외 ${excCount}명)` : ''}`;

    if (statsEl) {
        statsEl.innerHTML = [
            `<span class="px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200">대상 정회원 ${info.totalRegular}명</span>`,
            `<span class="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">납부 ${info.paidCount}명</span>`,
            info.exemptCount > 0 ? `<span class="px-2 py-0.5 rounded-full bg-zinc-500/15 text-slate-500 dark:text-zinc-400">면제 ${info.exemptCount}명</span>` : '',
            excCount > 0 ? `<span class="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">불참제외 ${excCount}명</span>` : '',
            `<span class="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400">미납 ${info.unpaidMembers.length}명</span>`
        ].filter(Boolean).join('');
    }

    let bodyHtml = '';
    if (info.unpaidMembers.length === 0) {
        bodyHtml += '<div class="py-6 text-center text-xs font-black text-emerald-600">대상 정회원 전원 납부(또는 불참 면제) 완료되었습니다!</div>';
    } else {
        bodyHtml += info.unpaidMembers.map((m, i) => {
            const avatar = window.getMemberAvatarHtml ? window.getMemberAvatarHtml(m, 'w-8 h-8', 'text-[10px]') : '';
            const roleBadge = (m.role && m.role !== '일반회원') ? `<span class="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 font-black">${window.escapeHtml(m.role)}</span>` : '';
            const backNo = m.backNo ? `<span class="text-[10px] font-black text-slate-400">#${window.escapeHtml(String(m.backNo))}</span>` : '';
            const excludeBtn = canEdit
                ? `<button type="button" onclick="window.toggleReportUnpaidExclude('${encodeURIComponent(m.name)}', true)" class="text-[10px] font-black px-2 py-1 rounded-lg bg-slate-200/80 dark:bg-zinc-700 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-slate-700 dark:text-zinc-200 hover:text-amber-700 transition-colors">불참 제외</button>`
                : `<span class="text-[10px] font-black text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full border border-rose-200 dark:border-rose-800/40">미납</span>`;
            return `
            <div class="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/70 border border-slate-200/80 dark:border-white/10">
                <div class="flex items-center gap-2.5 min-w-0">
                    <span class="text-[10px] font-black text-slate-400 w-4 text-center shrink-0">${i + 1}</span>
                    ${avatar}
                    <span class="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">${window.escapeHtml(m.name)}</span>
                    ${roleBadge}
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    ${backNo}
                    ${excludeBtn}
                </div>
            </div>`;
        }).join('');
    }

    if (excCount > 0) {
        bodyHtml += `
        <div class="mt-4 pt-3 border-t border-slate-200 dark:border-white/10 space-y-2">
            <div class="text-[11px] font-black text-amber-600 dark:text-amber-400">행사 불참 면제 (제외됨 ${excCount}명)</div>
            <div class="flex flex-wrap gap-1.5">
                ${info.excludedMembers.map(m => {
                    const restoreBtn = canEdit
                        ? `<button type="button" onclick="window.toggleReportUnpaidExclude('${encodeURIComponent(m.name)}', false)" title="미납 목록으로 복원" class="ml-1 text-amber-700 dark:text-amber-300 hover:text-rose-600 font-black">✕</button>`
                        : '';
                    return `<span class="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-black bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/50">${window.escapeHtml(m.name)}${restoreBtn}</span>`;
                }).join('')}
            </div>
        </div>`;
    }

    listEl.innerHTML = bodyHtml;

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (window.lucide) window.lucide.createIcons();
};

window.closeReportUnpaidModal = () => {
    const modal = window.$('report-unpaid-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
};

window._buildReportUnpaidShareText = (catName, yearStr, info) => {
    const names = (info.unpaidMembers || []).map(m => m.name).join(', ');
    const excCount = (info.excludedMembers || []).length;
    const excLine = excCount > 0 ? `\n(행사 불참 제외: ${excCount}명)` : '';
    const unitFee = window._inferCategoryUnitAmount ? window._inferCategoryUnitAmount(catName, yearStr) : 0;
    const totalUnpaidAmt = unitFee * (info.unpaidMembers || []).length;
    const feeLine = unitFee > 0 ? ` (기본 ${unitFee.toLocaleString()}원 · 미납합계 ${totalUnpaidAmt.toLocaleString()}원)` : '';
    return `📢 [${yearStr}년 ${catName} 미납 안내]\n대상 정회원 ${info.totalRegular}명 중 미납 ${info.unpaidMembers.length}명${feeLine}${excLine}\n\n▶ 미납 회원: ${names || '없음'}`;
};

window.copyReportUnpaidList = () => {
    const ctx = window._lastReportUnpaidCtx;
    if (!ctx || !ctx.info) return;
    const txt = window._buildReportUnpaidShareText(ctx.catName, ctx.yearStr, ctx.info);
    if (window.copyToClipboard) window.copyToClipboard(txt, '미납 회원 명단이 복사되었습니다.');
};

window.shareReportUnpaidList = async (encodedCat = null, yearStr = null) => {
    let catName, yr, info;
    if (encodedCat && yearStr) {
        catName = decodeURIComponent(encodedCat);
        yr = yearStr;
        info = window._calcReportCategoryUnpaid(catName, yr);
    } else if (window._lastReportUnpaidCtx) {
        catName = window._lastReportUnpaidCtx.catName;
        yr = window._lastReportUnpaidCtx.yearStr;
        info = window._lastReportUnpaidCtx.info;
    } else {
        return;
    }
    const txt = window._buildReportUnpaidShareText(catName, yr, info);
    if (navigator.share) {
        try {
            await navigator.share({ title: `${yr}년 ${catName} 미납 안내`, text: txt });
            return;
        } catch (err) {
            if (err && err.name === 'AbortError') return;
        }
    }
    if (window.copyToClipboard) window.copyToClipboard(txt, '미납 회원 명단이 복사되었습니다.');
};

window._inferCategoryUnitAmount = (catName, yearStr) => {
    if (String(catName || '').startsWith('[특별청구]')) {
        const titleMatch = String(catName).replace('[특별청구] ', '').trim();
        const sd = (typeof specialDues !== 'undefined' ? specialDues : [])
            .filter(x => x && x.title === titleMatch && (!x.date || String(x.date).slice(0, 4) === String(yearStr)))
            .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))[0];
        if (sd && Number(sd.amount) > 0) return Number(sd.amount);
    }
    const feeMap = (typeof reportCategoryFees !== 'undefined' && reportCategoryFees) ? reportCategoryFees : {};
    const feeKey = `${yearStr}|${catName}`;
    if (feeMap[feeKey] !== undefined && feeMap[feeKey] !== '' && Number(feeMap[feeKey]) >= 0) {
        return Number(feeMap[feeKey]) || 0;
    }
    const freq = {};
    (transactions || []).forEach(t => {
        if (t.category !== 'income') return;
        const tYear = t.targetYear ? String(t.targetYear) : String(t.date || '').slice(0, 4);
        if (tYear !== String(yearStr)) return;
        if (String(t.type || '').trim() !== catName) return;
        const amt = Number(t.amount) || 0;
        if (amt > 0) freq[amt] = (freq[amt] || 0) + 1;
    });
    const entries = Object.entries(freq).sort((a, b) => b[1] - a[1] || Number(b[0]) - Number(a[0]));
    return entries.length > 0 ? Number(entries[0][0]) : 0;
};

window.openReportFeeModal = (yearStr, focusEncodedCat = null) => {
    if (!window.isFinanceAdmin || !window.isFinanceAdmin()) return window.showAlert('총무/회장만 설정할 수 있습니다.');
    const yr = String(yearStr || window.$('report-year')?.value || window.getTodayString().slice(0, 4));
    const modal = window.$('report-fee-modal');
    const titleEl = window.$('report-fee-modal-title');
    const bodyEl = window.$('report-fee-modal-body');
    if (!modal || !bodyEl) return;

    window._editingFeeYear = yr;
    if (titleEl) titleEl.innerText = `${yr}년 기본 참가비 설정`;

    const feeCats = [
        '야유회비(전반기)',
        '야유회비(후반기)',
        '송년회비',
        '유니폼비용(바람막이)',
        '대회참가비(시장기)',
        '대회참가비(협회장기)',
        '대회참가비(의장기)'
    ];
    const feeMap = (typeof reportCategoryFees !== 'undefined' && reportCategoryFees) ? reportCategoryFees : {};

    bodyEl.innerHTML = feeCats.map(cat => {
        const key = `${yr}|${cat}`;
        const hasSaved = feeMap[key] !== undefined && feeMap[key] !== '';
        const inferred = window._inferCategoryUnitAmount(cat, yr);
        const val = hasSaved ? Number(feeMap[key]) : (inferred > 0 ? inferred : '');
        const ph = '금액 입력 (예: 30000)';
        return `
        <div class="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/70 border border-slate-200/80 dark:border-white/10">
            <label class="text-xs font-black text-slate-800 dark:text-zinc-100 shrink-0">${window.escapeHtml(cat)}</label>
            <div class="flex items-center gap-1.5">
                <input type="number" min="0" step="1000" data-fee-cat="${window.escapeHtml(cat)}" value="${val}" placeholder="${ph}" class="report-fee-input w-32 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900 text-xs font-black text-right text-blue-600 dark:text-blue-400 outline-none focus:border-blue-500">
                <span class="text-xs font-black text-slate-400">원</span>
            </div>
        </div>`;
    }).join('');

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (window.lucide) window.lucide.createIcons();
    if (focusEncodedCat) {
        const targetCat = decodeURIComponent(focusEncodedCat);
        const targetInp = Array.from(bodyEl.querySelectorAll('.report-fee-input')).find(el => el.getAttribute('data-fee-cat') === targetCat);
        if (targetInp) setTimeout(() => { targetInp.focus(); targetInp.select(); }, 50);
    }
};

window.closeReportFeeModal = () => {
    const modal = window.$('report-fee-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
};

window.saveReportCategoryFees = async () => {
    if (!window.isFinanceAdmin || !window.isFinanceAdmin()) return;
    const yr = window._editingFeeYear || window.$('report-year')?.value || window.getTodayString().slice(0, 4);
    if (typeof reportCategoryFees === 'undefined' || !reportCategoryFees) window.reportCategoryFees = {};

    document.querySelectorAll('#report-fee-modal-body .report-fee-input').forEach(inp => {
        const cat = inp.getAttribute('data-fee-cat');
        const raw = String(inp.value || '').trim();
        const key = `${yr}|${cat}`;
        if (raw === '') delete reportCategoryFees[key];
        else reportCategoryFees[key] = Math.max(0, parseInt(raw, 10) || 0);
    });

    window.closeReportFeeModal();
    if (window.renderReport) window.renderReport();
    if (window.showToast) window.showToast(`${yr}년 기본 참가비가 저장되었습니다.`);
    await window.saveData('finance', true);
};

window._calcMemberMonthlyUnpaidForYear = (yearStr) => {
    const yr = String(yearStr);
    const yrNum = parseInt(yr, 10);
    const td = window.getTodayString ? window.getTodayString() : new Date().toISOString().slice(0, 10);
    const curYear = parseInt(td.slice(0, 4), 10);
    const curMonth = parseInt(td.slice(5, 7), 10);
    const maxMonth = (yrNum < curYear) ? 12 : (yrNum === curYear ? curMonth : 0);
    if (maxMonth <= 0) return [];

    const targetMembers = (members || []).filter(m => {
        if (!window._isRegularDuesTarget(m)) return false;
        if (String(m.role || '').trim() === '총무') return false;
        if (m.joinDate && String(m.joinDate).slice(0, 4) > yr) return false;
        return true;
    });

    const userMap = {};
    targetMembers.forEach(m => {
        userMap[String(m.name).trim()] = { member: m, annualFlag: null, months: {} };
    });

    (transactions || []).forEach(t => {
        if (t.category !== 'income') return;
        const nm = String(t.name || '').trim();
        const entry = userMap[nm];
        if (!entry) return;

        const tYear = t.targetYear ? String(t.targetYear) : String(t.date || '').slice(0, 4);
        if (tYear !== yr) return;

        const sub = String(t.type || '');
        if (sub.includes('총무년회비면제') || sub.includes('년회비+면제')) {
            entry.annualFlag = 'E';
            return;
        }
        if (sub.includes('년회비') && !sub.includes('송년회비')) {
            if (entry.annualFlag !== 'E') entry.annualFlag = 'A';
            return;
        }
        if (!sub.includes('월회비') && !sub.includes('면제')) return;

        const ch = sub.includes('면제') ? 'E' : 'P';
        let ms = [];
        if (Array.isArray(t.months) && t.months.length > 0) {
            ms = t.months.map(x => parseInt(x, 10)).filter(x => x >= 1 && x <= 12);
        } else if (t.month) {
            const pm = parseInt(t.month, 10);
            if (pm >= 1 && pm <= 12) ms = [pm];
        } else if (t.date) {
            const dm = parseInt(String(t.date).slice(5, 7), 10);
            if (dm >= 1 && dm <= 12) ms = [dm];
        }
        ms.forEach(mm => {
            if (entry.months[mm] !== 'E') entry.months[mm] = ch;
        });
    });

    const results = [];
    Object.values(userMap).forEach(({ member, annualFlag, months }) => {
        if (annualFlag === 'A' || annualFlag === 'E') return;
        const jd = member.joinDate || '';
        const jY = jd ? parseInt(jd.slice(0, 4), 10) : 0;
        const jM = jd ? parseInt(jd.slice(5, 7), 10) : 1;

        const unpaidMonths = [];
        for (let m = 1; m <= maxMonth; m++) {
            if (jY === yrNum && m < jM) continue;
            if (months[m] !== 'P' && months[m] !== 'E') unpaidMonths.push(m);
        }
        if (unpaidMonths.length > 0) {
            const label = unpaidMonths.length <= 3
                ? `월회비(${unpaidMonths.map(x => x + '월').join(',')})`
                : `월회비(${unpaidMonths.length}개월)`;
            results.push({ name: String(member.name).trim(), catName: label, amount: unpaidMonths.length * 20000 });
        }
    });
    return results;
};

window._buildMemberAllUnpaidSummary = (yearStr) => {
    const yr = String(yearStr || window.$('report-year')?.value || window.getTodayString().slice(0, 4));
    const endYrNum = parseInt(yr, 10) || new Date().getFullYear();
    const startYrNum = Math.min(2025, endYrNum);

    const memberMap = {};
    const addUnpaidItem = (mObj, nm, catName, amount) => {
        if (!nm) return;
        if (!memberMap[nm]) memberMap[nm] = { member: mObj || { name: nm }, name: nm, total: 0, items: [] };
        memberMap[nm].items.push({ catName, amount });
        memberMap[nm].total += amount;
    };

    for (let yNum = startYrNum; yNum <= endYrNum; yNum++) {
        const yStr = String(yNum);
        const yearPrefix = (yNum < endYrNum) ? `[${yStr}년] ` : '';

        // 1. 해당 연도(targetYear 기준) 발생한 대상 행사·대회·바람막이 계정 미납 합산 (2026년부터)
        if (yNum >= 2026) {
            const cats = new Set();
            (transactions || []).forEach(t => {
                if (t.category !== 'income') return;
                const tY = t.targetYear ? String(t.targetYear) : String(t.date || '').slice(0, 4);
                if (tY !== yStr) return;
                const tp = String(t.type || '').trim();
                if (tp) cats.add(tp);
            });
            Array.from(cats).forEach(catName => {
                if (catName.startsWith('[특별청구]')) return;
                const info = window._calcReportCategoryUnpaid(catName, yStr);
                if (info.skip || !info.unpaidMembers || info.unpaidMembers.length === 0) return;
                const unitAmt = window._inferCategoryUnitAmount(catName, yStr);
                info.unpaidMembers.forEach(m => addUnpaidItem(m, String(m.name || '').trim(), `${yearPrefix}${catName}`, unitAmt));
            });

            // 1-2. 해당 연도 진행 중인 특별청구(specialDues) 미납 합산 (마감된 청구 제외)
            const excMap = (typeof reportExcludedUnpaid !== 'undefined' && reportExcludedUnpaid) ? reportExcludedUnpaid : {};
            (typeof specialDues !== 'undefined' && Array.isArray(specialDues) ? specialDues : []).forEach(sd => {
                if (!sd || sd.isClosed || !sd.title) return;
                const sdYear = sd.date ? String(sd.date).slice(0, 4) : yStr;
                if (sdYear !== yStr) return;
                const catLabel = `[특별청구] ${sd.title}`;
                const excSet = new Set(Array.isArray(excMap[`${yStr}|${catLabel}`]) ? excMap[`${yStr}|${catLabel}`].map(n => String(n).trim()) : []);
                const paidSet = new Set((sd.paids || []).map(n => String(n).trim()));
                const amt = Number(sd.amount) || 0;
                (sd.targets || []).forEach(tName => {
                    const nm = String(tName || '').trim();
                    if (!nm || paidSet.has(nm) || excSet.has(nm)) return;
                    const mObj = (members || []).find(x => String(x?.name || '').trim() === nm);
                    if (mObj && window._isRegularDuesTarget && !window._isRegularDuesTarget(mObj)) return;
                    if (!mObj) return;
                    addUnpaidItem(mObj, nm, `${yearPrefix}${catLabel}`, amt);
                });
            });
        }

        // 2. 해당 연도 월회비 미납 합산
        window._calcMemberMonthlyUnpaidForYear(yStr).forEach(r => {
            const mObj = (members || []).find(x => String(x?.name || '').trim() === r.name);
            addUnpaidItem(mObj, r.name, `${yearPrefix}${r.catName}`, r.amount);
        });
    }

    const memberList = Object.values(memberMap).sort((a, b) => {
        if (b.total !== a.total) return b.total - a.total;
        if (b.items.length !== a.items.length) return b.items.length - a.items.length;
        return a.name.localeCompare(b.name, 'ko');
    });
    const grandTotal = memberList.reduce((s, x) => s + x.total, 0);
    return { yr, memberList, grandTotal };
};

window._formatMemberAllUnpaidShareText = ({ yr, memberList, grandTotal }) => {
    const lines = memberList.map((row, idx) => {
        const itemsText = [...row.items]
            .sort((a, b) => b.amount - a.amount || a.catName.localeCompare(b.catName, 'ko'))
            .map(it => it.amount > 0 ? `${it.catName} ${it.amount.toLocaleString()}원` : it.catName)
            .join(' · ');
        const totalLabel = row.total > 0 ? `총 ${row.total.toLocaleString()}원` : `${row.items.length}건`;
        return `${idx + 1}. ${row.name} — ${totalLabel}\n   └ ${itemsText}`;
    });
    const totalHeader = grandTotal > 0 ? ` · 총 미납합계 ${grandTotal.toLocaleString()}원` : '';
    return `📢 [${yr}년 회원별 미납 전체 안내] (${memberList.length}명${totalHeader})\n\n${lines.join('\n')}`;
};

window._renderMemberUnpaidCardsHtml = (memberList) => {
    return (memberList || []).map((row, idx) => {
        const avatar = window.getMemberAvatarHtml ? window.getMemberAvatarHtml(row.member, 'w-8 h-8', 'text-[10px]') : '';
        const roleBadge = (row.member?.role && row.member.role !== '일반회원')
            ? `<span class="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 font-black">${window.escapeHtml(row.member.role)}</span>`
            : '';
        const itemBadges = [...row.items]
            .sort((a, b) => b.amount - a.amount || a.catName.localeCompare(b.catName, 'ko'))
            .map(it => `<span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-200">${window.escapeHtml(it.catName)}${it.amount > 0 ? ` ${it.amount.toLocaleString()}원` : ''}</span>`)
            .join('');
        const canNotify = (typeof window.isFullAdmin === 'function' && window.isFullAdmin() && row.member?.id);
        const notifyBtn = canNotify
            ? `<button type="button" onclick="window.openSendUnpaidNoticeModal('${encodeURIComponent(row.member.id)}')" class="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-900/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/50 text-[10px] font-black shrink-0 transition-colors">📩 알림 발송</button>`
            : '';
        return `
        <div class="p-3 rounded-2xl bg-slate-50 dark:bg-zinc-800/70 border border-slate-200/80 dark:border-white/10 space-y-2">
            <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                    <span class="text-[10px] font-black text-slate-400 w-4 text-center shrink-0">${idx + 1}</span>
                    ${avatar}
                    <span class="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">${window.escapeHtml(row.name)}</span>
                    ${roleBadge}
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                    <span class="text-xs sm:text-sm font-black text-rose-600 dark:text-rose-400">${row.total > 0 ? `총 ${row.total.toLocaleString()}원` : `${row.items.length}건`}</span>
                    ${notifyBtn}
                </div>
            </div>
            <div class="flex flex-wrap gap-1.5 pl-6">${itemBadges}</div>
        </div>`;
    }).join('');
};

window.openMemberAllUnpaidModal = (yearStr) => {
    const modal = window.$('report-member-unpaid-modal');
    const titleEl = window.$('report-mem-unpaid-title');
    const subEl = window.$('report-mem-unpaid-subtitle');
    const statsEl = window.$('report-mem-unpaid-stats');
    const listEl = window.$('report-mem-unpaid-list');
    if (!modal || !listEl) return;

    const summary = window._buildMemberAllUnpaidSummary(yearStr);
    window._lastMemberAllUnpaidSummary = summary;

    if (titleEl) titleEl.innerText = `${summary.yr}년 회원별 미납내역`;
    if (subEl) subEl.innerText = `행사·대회비 · 바람막이 · 월회비 통합 기준`;

    if (statsEl) {
        statsEl.innerHTML = [
            `<span class="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">미납 인원 ${summary.memberList.length}명</span>`,
            `<span class="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400">총 미납합계 ${summary.grandTotal.toLocaleString()}원</span>`
        ].join('');
    }

    if (summary.memberList.length === 0) {
        listEl.innerHTML = '<div class="py-10 text-center text-xs font-black text-emerald-600">미납 내역이 있는 회원이 없습니다!</div>';
    } else {
        listEl.innerHTML = window._renderMemberUnpaidCardsHtml(summary.memberList);
    }

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (window.lucide) window.lucide.createIcons();
};

window.closeMemberAllUnpaidModal = () => {
    const modal = window.$('report-member-unpaid-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
};

window.copyMemberAllUnpaidList = () => {
    const summary = window._lastMemberAllUnpaidSummary || window._buildMemberAllUnpaidSummary();
    if (!summary.memberList.length) return window.showToast && window.showToast('미납 인원이 없습니다.');
    const txt = window._formatMemberAllUnpaidShareText(summary);
    if (window.copyToClipboard) window.copyToClipboard(txt, '회원별 미납 내역이 복사되었습니다.');
};

window.shareAllReportUnpaid = async (yearStr) => {
    const summary = yearStr
        ? window._buildMemberAllUnpaidSummary(yearStr)
        : (window._lastMemberAllUnpaidSummary || window._buildMemberAllUnpaidSummary());
    if (summary.memberList.length === 0) {
        if (window.showToast) window.showToast('미납 인원이 있는 항목이 없습니다.');
        return;
    }

    const txt = window._formatMemberAllUnpaidShareText(summary);
    if (navigator.share) {
        try {
            await navigator.share({ title: `${summary.yr}년 회원별 미납 전체 안내`, text: txt });
            return;
        } catch (err) {
            if (err && err.name === 'AbortError') return;
        }
    }
    if (window.copyToClipboard) window.copyToClipboard(txt, '회원별 미납 내역이 복사되었습니다.');
};

window._buildMemberAllPaidSummary = (yearStr) => {
    const yr = String(yearStr || window.$('report-year')?.value || window.getTodayString().slice(0, 4));
    const memberMap = {};

    const regularMembers = (members || []).filter(m => {
        if (!window._isRegularDuesTarget || !window._isRegularDuesTarget(m)) return false;
        if (m.joinDate && String(m.joinDate).slice(0, 4) > yr) return false;
        return true;
    });

    const ensureEntry = (nm, mObj) => {
        if (!memberMap[nm]) {
            const found = mObj || (members || []).find(x => String(x?.name || '').trim() === nm);
            memberMap[nm] = {
                member: found || { name: nm },
                name: nm,
                total: 0,
                catMap: {}
            };
        }
        return memberMap[nm];
    };

    regularMembers.forEach(m => {
        const nm = String(m.name || '').trim();
        if (nm) ensureEntry(nm, m);
    });

    (transactions || []).forEach(t => {
        if (t.category !== 'income') return;
        const tp = String(t.type || '').trim();
        if (!tp || tp.includes('면제')) return;
        const tYear = t.targetYear ? String(t.targetYear) : String(t.date || '').slice(0, 4);
        if (tYear !== yr) return;

        const nm = String(t.name || '').trim();
        if (!nm || nm === '시스템' || nm === '비회원') return;
        const amt = Number(t.amount) || 0;
        if (amt <= 0) return;

        const entry = ensureEntry(nm);
        if (!entry.catMap[tp]) entry.catMap[tp] = { catName: tp, amount: 0, months: new Set(), count: 0 };
        entry.catMap[tp].amount += amt;
        entry.catMap[tp].count += 1;
        if (Array.isArray(t.months)) {
            t.months.forEach(m => {
                const mn = parseInt(m, 10);
                if (mn >= 1 && mn <= 12) entry.catMap[tp].months.add(mn);
            });
        }
        entry.total += amt;
    });

    const allList = Object.values(memberMap).map(entry => {
        const items = Object.values(entry.catMap).map(it => {
            let label = it.catName;
            if (it.months.size > 0) {
                const sortedM = Array.from(it.months).sort((a, b) => a - b);
                label = `${it.catName}(${sortedM.map(m => `${m}월`).join(',')})`;
            } else if (it.count > 1) {
                label = `${it.catName}(${it.count}건)`;
            }
            return { catName: label, amount: it.amount };
        }).sort((a, b) => b.amount - a.amount || a.catName.localeCompare(b.catName, 'ko'));
        return { member: entry.member, name: entry.name, total: entry.total, items };
    }).sort((a, b) => {
        if (b.total !== a.total) return b.total - a.total;
        return a.name.localeCompare(b.name, 'ko');
    });

    const paidMembers = allList.filter(x => x.total > 0);
    const zeroMembers = allList.filter(x => x.total === 0);
    const grandTotal = paidMembers.reduce((s, x) => s + x.total, 0);
    return { yr, allList, paidMembers, zeroMembers, grandTotal };
};

window._formatMemberAllPaidShareText = ({ yr, paidMembers, grandTotal }) => {
    const lines = paidMembers.map((row, idx) => {
        const itemsText = row.items.map(it => `${it.catName} ${it.amount.toLocaleString()}원`).join(' · ');
        return `${idx + 1}. ${row.name} — 총 ${row.total.toLocaleString()}원\n   └ ${itemsText}`;
    });
    return `💳 [${yr}년 회원별 납부현황] (납부 ${paidMembers.length}명 · 총 납부합계 ${grandTotal.toLocaleString()}원)\n\n${lines.join('\n')}`;
};

window._renderMemberPaidCardsHtml = (memberList) => {
    return (memberList || []).map((row, idx) => {
        const avatar = window.getMemberAvatarHtml ? window.getMemberAvatarHtml(row.member, 'w-8 h-8', 'text-[10px]') : '';
        const roleBadge = (row.member?.role && row.member.role !== '일반회원')
            ? `<span class="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 font-black">${window.escapeHtml(row.member.role)}</span>`
            : '';
        const isPaid = row.total > 0;
        const itemBadges = isPaid
            ? row.items.map(it => `<span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white dark:bg-zinc-900 border border-emerald-200/80 dark:border-emerald-800/40 text-slate-700 dark:text-zinc-200">${window.escapeHtml(it.catName)} <b class="text-emerald-600 dark:text-emerald-400">${it.amount.toLocaleString()}원</b></span>`).join('')
            : `<span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-zinc-900 text-slate-400 dark:text-zinc-500">해당 연도 납부 내역 없음</span>`;
        return `
        <div class="p-3 rounded-2xl bg-slate-50 dark:bg-zinc-800/70 border border-slate-200/80 dark:border-white/10 space-y-2">
            <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                    <span class="text-[10px] font-black text-slate-400 w-4 text-center shrink-0">${idx + 1}</span>
                    ${avatar}
                    <span class="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">${window.escapeHtml(row.name)}</span>
                    ${roleBadge}
                </div>
                <span class="text-xs sm:text-sm font-black ${isPaid ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-zinc-500'} shrink-0">${row.total.toLocaleString()}원</span>
            </div>
            <div class="flex flex-wrap gap-1.5 pl-6">${itemBadges}</div>
        </div>`;
    }).join('');
};

window.renderMemberPaidStatusFilter = () => {
    const summary = window._lastMemberAllPaidSummary;
    const listEl = window.$('report-mem-paid-list');
    if (!summary || !listEl) return;
    const q = String(window.$('report-mem-paid-search')?.value || '').trim().toLowerCase();
    const onlyPaid = Boolean(window.$('report-mem-paid-only')?.checked);
    let rows = onlyPaid ? summary.paidMembers : summary.allList;
    if (q) rows = rows.filter(r => String(r.name || '').toLowerCase().includes(q));
    if (rows.length === 0) {
        listEl.innerHTML = '<div class="py-10 text-center text-xs font-black text-slate-400">조건에 해당하는 회원이 없습니다.</div>';
    } else {
        listEl.innerHTML = window._renderMemberPaidCardsHtml(rows);
    }
};

window.openMemberAllPaidStatusModal = (yearStr) => {
    const modal = window.$('report-member-paid-modal');
    const titleEl = window.$('report-mem-paid-title');
    const subEl = window.$('report-mem-paid-subtitle');
    const statsEl = window.$('report-mem-paid-stats');
    const searchEl = window.$('report-mem-paid-search');
    const onlyPaidEl = window.$('report-mem-paid-only');
    if (!modal) return;

    const summary = window._buildMemberAllPaidSummary(yearStr);
    window._lastMemberAllPaidSummary = summary;

    if (titleEl) titleEl.innerText = `${summary.yr}년 회원별 납부현황`;
    if (subEl) subEl.innerText = `해당 연도 귀속 수입 내역 회원별 합산`;
    if (searchEl) searchEl.value = '';
    if (onlyPaidEl) onlyPaidEl.checked = false;

    if (statsEl) {
        statsEl.innerHTML = [
            `<span class="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">납부 인원 ${summary.paidMembers.length}명</span>`,
            summary.zeroMembers.length > 0 ? `<span class="px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">미납(0원) ${summary.zeroMembers.length}명</span>` : '',
            `<span class="px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400">총 납부합계 ${summary.grandTotal.toLocaleString()}원</span>`
        ].filter(Boolean).join('');
    }

    window.renderMemberPaidStatusFilter();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (window.lucide) window.lucide.createIcons();
};

window.closeMemberAllPaidStatusModal = () => {
    const modal = window.$('report-member-paid-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
};

window.copyMemberAllPaidList = () => {
    const summary = window._lastMemberAllPaidSummary || window._buildMemberAllPaidSummary();
    if (!summary.paidMembers.length) return window.showToast && window.showToast('납부 내역이 있는 회원이 없습니다.');
    const txt = window._formatMemberAllPaidShareText(summary);
    if (window.copyToClipboard) window.copyToClipboard(txt, '회원별 납부현황이 복사되었습니다.');
};

window.shareAllReportPaid = async () => {
    const summary = window._lastMemberAllPaidSummary || window._buildMemberAllPaidSummary();
    if (!summary.paidMembers.length) return window.showToast && window.showToast('납부 내역이 있는 회원이 없습니다.');
    const txt = window._formatMemberAllPaidShareText(summary);
    if (navigator.share) {
        try {
            await navigator.share({ title: `${summary.yr}년 회원별 납부현황`, text: txt });
            return;
        } catch (err) {
            if (err && err.name === 'AbortError') return;
        }
    }
    if (window.copyToClipboard) window.copyToClipboard(txt, '회원별 납부현황이 복사되었습니다.');
};

window.switchStatusSubTab = (subTab = 'unpaid') => {
    window._currentStatusSubTab = subTab;
    const pUnpaid = window.$('status-unpaid-panel');
    const pDues = window.$('status-dues-panel');
    const bUnpaid = window.$('btn-status-sub-unpaid');
    const bDues = window.$('btn-status-sub-dues');
    const activeCls = 'flex-1 py-2 px-3 rounded-xl text-xs font-black transition-all bg-neutral-900 text-white dark:bg-red-600 shadow-sm whitespace-nowrap';
    const idleCls = 'flex-1 py-2 px-3 rounded-xl text-xs font-black transition-all text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white whitespace-nowrap';

    if (pUnpaid) pUnpaid.classList.toggle('hidden', subTab !== 'unpaid');
    if (pDues) pDues.classList.toggle('hidden', subTab !== 'dues');
    if (bUnpaid) bUnpaid.className = subTab === 'unpaid' ? activeCls : idleCls;
    if (bDues) bDues.className = subTab === 'dues' ? activeCls : idleCls;

    if (subTab === 'unpaid') {
        if (typeof window.renderStatusUnpaidPanel === 'function') window.renderStatusUnpaidPanel();
    } else {
        if (typeof window.renderPaymentStatus === 'function') window.renderPaymentStatus();
    }
};

window.renderStatusUnpaidPanel = () => {
    const listEl = window.$('status-unpaid-list');
    const sumEl = window.$('status-unpaid-summary');
    const descEl = window.$('status-unpaid-role-desc');
    const accBar = window.$('status-unpaid-account-bar');
    const memSel = window.$('status-unpaid-member-select');
    const yrSel = window.$('status-unpaid-year');
    if (!listEl) return;

    const yr = (yrSel && yrSel.value) ? yrSel.value : (window.getTodayString ? window.getTodayString().slice(0, 4) : String(new Date().getFullYear()));
    const isAdmin = (typeof window.isFullAdmin === 'function' && window.isFullAdmin());
    const curUid = sessionStorage.getItem('sonamu_user_id');
    const curUser = (members || []).find(m => m && m.id === curUid);
    const curName = String(curUser?.name || sessionStorage.getItem('sonamu_user_name') || '').trim();

    if (descEl) {
        descEl.innerText = isAdmin
            ? `${yr}년 기준 · 전체 또는 선택 회원의 계정별·월회비 누적 미납 내역`
            : `${curName || '본인'}님의 ${yr}년 기준 계정별·월회비 누적 미납 내역`;
    }
    if (accBar) accBar.classList.toggle('hidden', isAdmin || !curUid || curUid === 'master');

    if (isAdmin && memSel) {
        const prevVal = memSel.value;
        const sortedRegulars = (members || [])
            .filter(m => window._isRegularDuesTarget ? window._isRegularDuesTarget(m) : true)
            .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'ko'));
        memSel.innerHTML = `<option value="">전체 미납 회원 보기</option>` +
            sortedRegulars.map(m => `<option value="${window.escapeHtml(m.name)}">${window.escapeHtml(m.name)}${(m.role && m.role !== '일반회원') ? ` (${window.escapeHtml(m.role)})` : ''}</option>`).join('');
        if (prevVal && sortedRegulars.some(m => m.name === prevVal)) memSel.value = prevVal;
    }

    const summary = window._buildMemberAllUnpaidSummary(yr);
    let filteredList = summary.memberList;
    let emptyMsg = '미납 내역이 있는 회원이 없습니다!';

    if (!isAdmin) {
        if (!curUid || curUid === 'master' || !curName) {
            filteredList = [];
            emptyMsg = '조회 가능한 회원 정보가 없습니다.';
        } else {
            filteredList = summary.memberList.filter(r => r.name === curName);
            emptyMsg = `${curName}님은 현재 미납된 내역이 없습니다! (완납)`;
        }
    } else if (memSel && memSel.value) {
        const targetName = memSel.value;
        filteredList = summary.memberList.filter(r => r.name === targetName);
        emptyMsg = `${targetName}님은 현재 미납된 내역이 없습니다! (완납)`;
    }

    const filteredTotal = filteredList.reduce((s, r) => s + r.total, 0);
    window._lastStatusUnpaidView = { yr, memberList: filteredList, grandTotal: filteredTotal };

    if (sumEl) {
        sumEl.innerHTML = [
            `<span class="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">미납 인원 ${filteredList.length}명</span>`,
            `<span class="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400">총 미납합계 ${filteredTotal.toLocaleString()}원</span>`
        ].join('');
    }

    if (filteredList.length === 0) {
        listEl.innerHTML = `<div class="py-10 text-center text-xs font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-2xl border border-emerald-200/60 dark:border-emerald-800/30">${window.escapeHtml(emptyMsg)}</div>`;
    } else {
        listEl.innerHTML = window._renderMemberUnpaidCardsHtml(filteredList);
    }
    if (window.lucide) window.lucide.createIcons();
};

window.copyStatusUnpaidPanel = () => {
    const view = window._lastStatusUnpaidView;
    if (!view || !view.memberList || view.memberList.length === 0) {
        if (window.showToast) window.showToast('복사할 미납 내역이 없습니다.');
        return;
    }
    const txt = window._formatMemberAllUnpaidShareText(view);
    if (window.copyToClipboard) window.copyToClipboard(txt, '미납 내역이 복사되었습니다.');
};

window.shareStatusUnpaidPanel = async () => {
    const view = window._lastStatusUnpaidView;
    if (!view || !view.memberList || view.memberList.length === 0) {
        if (window.showToast) window.showToast('공유할 미납 내역이 없습니다.');
        return;
    }
    const txt = window._formatMemberAllUnpaidShareText(view);
    if (navigator.share) {
        try {
            await navigator.share({ title: `${view.yr}년 미납 내역 안내`, text: txt });
            return;
        } catch (err) {
            if (err && err.name === 'AbortError') return;
        }
    }
    if (window.copyToClipboard) window.copyToClipboard(txt, '미납 내역이 복사되었습니다.');
};

window.switchReportSegment = (seg = 'income') => {
    window._currentReportSeg = seg;
    const grid = window.$('report-ledger-grid');
    if (grid) {
        grid.classList.toggle('lg:grid-cols-2', seg === 'all');
    }
    document.querySelectorAll('[data-report-seg]').forEach(el => {
        const type = el.getAttribute('data-report-seg');
        const show = (seg === 'all' || type === seg);
        el.classList.toggle('hidden', !show);
    });
    document.querySelectorAll('#report-seg-tabs button[data-rseg]').forEach(btn => {
        const active = btn.getAttribute('data-rseg') === seg;
        btn.className = active
            ? 'py-2 rounded-lg text-[11px] sm:text-xs font-black transition-all bg-neutral-900 text-white dark:bg-red-600 shadow-sm'
            : 'py-2 rounded-lg text-[11px] sm:text-xs font-black transition-all text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white';
    });
};

window.toggleYearlyRow = (rowId) => {
    const detailRow = window.$('detail-' + rowId);
    const arrow = window.$('arrow-' + rowId);
    if (!detailRow) return;
    const isHidden = detailRow.classList.contains('hidden');
    if (isHidden) {
        detailRow.classList.remove('hidden');
        if (arrow) arrow.innerText = '▲';
    } else {
        detailRow.classList.add('hidden');
        if (arrow) arrow.innerText = '▼';
    }
};

window.toggleAllYearlyRows = (type) => {
    const btnText = window.$(`txt-toggle-all-${type}`);
    const rows = document.querySelectorAll(`[id^="detail-yearly-${type}-"]`);
    if (!rows.length) return;
    
    let hasHidden = false;
    rows.forEach(r => { if (r.classList.contains('hidden')) hasHidden = true; });

    rows.forEach(r => {
        const id = r.id.replace('detail-', '');
        const arrow = window.$('arrow-' + id);
        if (hasHidden) {
            r.classList.remove('hidden');
            if (arrow) arrow.innerText = '▲';
        } else {
            r.classList.add('hidden');
            if (arrow) arrow.innerText = '▼';
        }
    });

    if (btnText) {
        btnText.innerText = hasHidden ? '세부내역 전체 접기' : '세부내역 전체 펼치기';
    }
};

window.saveReportNote = async (period) => {
    if(window.isSavingData) return;
    window.isSavingData = true;
    const note = window.$('report-note-input')?.value.trim() || '';
    const agenda = window.$('report-agenda-input')?.value.trim() || '';
    if(typeof reportNotes === 'undefined') window.reportNotes = {};
    if(typeof reportAgendas === 'undefined') window.reportAgendas = {};
    reportNotes[period] = note;
    reportAgendas[period] = agenda;
    window.showToast("결산 비고가 안전하게 저장되었습니다.");
    window.renderReport();
    await window.saveData('finance');
    window.isSavingData = false;
};

window.saveReportAgenda = async (period) => {
    if(window.isSavingData) return;
    window.isSavingData = true;
    const note = window.$('report-note-input')?.value.trim() || '';
    const agenda = window.$('report-agenda-input')?.value.trim() || '';
    if(typeof reportNotes === 'undefined') window.reportNotes = {};
    if(typeof reportAgendas === 'undefined') window.reportAgendas = {};
    reportNotes[period] = note;
    reportAgendas[period] = agenda;
    window.showToast("중요안건이 안전하게 저장되었습니다.");
    window.renderReport();
    await window.saveData('finance');
    window.isSavingData = false;
};

window.installPWA = () => {
    if(window.deferredPrompt) {
        window.deferredPrompt.prompt();
        window.deferredPrompt.userChoice.then((choiceResult) => {
            if (choiceResult.outcome === 'accepted') {
                console.log('User accepted the PWA install prompt');
                const container = window.$('pwa-install-container');
                if(container) container.classList.add('hidden');
            } else {
                console.log('User dismissed the PWA install prompt');
            }
            window.deferredPrompt = null;
        });
    } else {
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
        const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
        
        if (isStandalone) {
            window.showAlert("이미 바탕화면에 앱이 설치되어 있습니다.", "알림");
        } else if (isIOS) {
            window.showAlert("아이폰(iOS) 사용자는 하단의 '공유' 아이콘(사각형에 위 화살표)을 클릭한 후, 메뉴를 아래로 내려 '홈 화면에 추가'를 선택하여 앱을 설치하실 수 있습니다.", "아이폰 앱 설치 방법");
        } else {
            window.showAlert("현재 브라우저에서는 스마트폰 홈 화면 추가 기능을 직접 지원하지 않거나, 기기에 이미 앱이 설치되어 있습니다.\n\n안드로이드 크롬은 우측 상단 메뉴(점 3개)에서 '앱 설치'를 클릭해 주세요.", "앱 설치 안내");
        }
    }
};

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    window.deferredPrompt = e;
    console.log('beforeinstallprompt event fired');
    
    const container = window.$('pwa-install-container');
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    
    if(container && !isStandalone) {
        container.classList.remove('hidden');
    }
});

// [신규] 월말 결산 보고서 공유 로직 (Web Share API 및 클립보드 복사 지원)
window.shareReport = async () => {
    const isYearly = currentReportType === 'year';
    let ym = window.$('report-month')?.value;
    let yy = window.$('report-year')?.value;
    const targetPeriod = isYearly ? yy : ym;
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

    // 1. 기간 내 금액 합계 재계산 (정확성 확보)
    let pi=0, pe=0, ci=0, ce=0;
    (transactions||[]).forEach(t=>{
        const tDate = String(t.date);
        const tPeriod = isYearly ? tDate.substring(0,4) : tDate.substring(0,7);
        const isInc = t.category==='income';
        const val = Number(t.amount)||0;
        if(tPeriod < targetPeriod) { if(isInc) pi+=val; else pe+=val; }
        else if(tPeriod === targetPeriod) { if(isInc) ci+=val; else ce+=val; }
    });
    const pBal = pi - pe;
    const cBal = pBal + ci - ce;
    const notes = (typeof reportNotes !== 'undefined' && reportNotes[targetPeriod]) || "특별한 전달사항이 없습니다.";
    const agendas = (typeof reportAgendas !== 'undefined' && reportAgendas[targetPeriod]) || "";
    const agendaSection = agendas ? `\n\n📌 중요안건:\n${agendas}` : '';
    
    // 2. 앱 접속 경로 링크 생성
    const baseUrl = window.location.origin + window.location.pathname;
    const appUrl = `${baseUrl}?tab=report`;

    // 3. 보고서 텍스트 메시지 구성
    const msg = `[소나무 족구단 ${isYearly?'연간':'월간'} 결산 보고서]

안녕하세요, 소나무 족구단 회원 여러분!
총무로서 우리 클럽의 투명한 운영을 위해 이번 달 결산 내역을 보고드립니다. 
항상 클럽 활동에 적극적으로 참여해 주셔서 감사합니다.

📅 대상 기간: ${targetPeriod}${isYearly?'년':'월'}

💰 전월 이월금: ${pBal.toLocaleString()}원
➕ 당월 총 수입: ${ci.toLocaleString()}원
➖ 당월 총 지출: ${ce.toLocaleString()}원
━━━━━━━━━━━━━━
🏦 현재 통장 잔액: ${cBal.toLocaleString()}원

📝 전달사항:
${notes}${agendaSection}

------------------------------
※ 자세한 내역은 아래 링크를 통해 클럽 프로그램에 접속하셔서 [회계/결산] 메뉴의 '결산 보고'를 확인해 주시기 바랍니다.

🔗 스마트폰 전용 링크: ${appUrl}

보고자: 소나무 족구단 총무 (인)`;

    // 4. 공유 시도
    if (navigator.share && isMobile) {
        try {
            await navigator.share({
                title: `소나무 족구단 ${isYearly?'연간':'월간'} 결산 보고`,
                text: msg,
            });
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.error("Share Error:", err);
                window.showAlert("공유 중 오류가 발생했습니다.");
            }
        }
    } else {
        // [Fallback] 클립보드 복사
        try {
            const textArea = document.createElement("textarea");
            textArea.value = msg;
            textArea.style.position = "fixed";
            textArea.style.left = "-9999px";
            textArea.style.top = "0";
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();
            const successful = document.execCommand('copy');
            document.body.removeChild(textArea);
            
            if (successful) {
                window.showToast("보고서 내용이 클립보드에 복사되었습니다! 카카오톡 등에 붙여넣어 공유하세요.");
            } else {
                throw new Error("Copy failed");
            }
        } catch (err) {
            console.error("Copy Error:", err);
            window.showAlert("클립보드 복사에 실패했습니다. 수동으로 복사해주세요.");
        }
    }
};

window.handleReceiptSelect = async (el) => {
    const file = el.files[0];
    if(!file) return;
    window.$('receipt-filename').innerText = file.name;
    window.$('btn-receipt-clear').classList.remove('hidden');
    const preview = window.$('receipt-preview-img');
    const container = window.$('receipt-preview-container');
    if(preview) preview.src = URL.createObjectURL(file);
    if(container) container.classList.remove('hidden');
};

window.clearReceipt = () => {
    const input = window.$('expense-receipt');
    if(input) input.value = '';
    const fn = window.$('receipt-filename');
    if(fn) fn.innerText = '첨부된 사진 없음';
    const bc = window.$('btn-receipt-clear');
    if(bc) bc.classList.add('hidden');
    const pc = window.$('receipt-preview-container');
    if(pc) pc.classList.add('hidden');
    const pi = window.$('receipt-preview-img');
    if(pi) pi.src = '';
};

window.viewReceipt = (url) => {
    if(!url) return;
    const img = window.$('image-viewer-img');
    if(img) img.src = url;
    window.setHtml('image-viewer-info', `영수증 확인`);
    const btnDel = window.$('btn-delete-photo');
    if(btnDel) btnDel.classList.add('hidden');
    const m = window.$('image-viewer-modal');
    if(m) { 
        m.classList.remove('hidden'); 
        m.classList.add('flex'); 
        setTimeout(() => m.classList.add('opacity-100'), 10); 
    }
};

// --- [미납 회원 메시지 발송 · 로그인 팝업 · 대시보드 자동 해제] ---
window._getMemberCurrentUnpaidRow = (uid, name) => {
    if (!uid || uid === 'master') return null;
    const td = window.getTodayString ? window.getTodayString() : new Date().toISOString().slice(0, 10);
    const curYr = td.slice(0, 4);
    const summary = window._buildMemberAllUnpaidSummary ? window._buildMemberAllUnpaidSummary(curYr) : null;
    if (!summary || !Array.isArray(summary.memberList)) return null;
    const nm = String(name || '').trim();
    return summary.memberList.find(r => (r.member?.id && r.member.id === uid) || (nm && r.name === nm)) || null;
};

window.openSendUnpaidNoticeModal = (encodedMemberId = '') => {
    if (!window.isFullAdmin || !window.isFullAdmin()) return window.showAlert && window.showAlert('회장·감독·총무만 발송할 수 있습니다.');
    const modal = window.$('unpaid-notice-send-modal');
    const targetEl = window.$('unpaid-send-target-label');
    const itemsEl = window.$('unpaid-send-items-preview');
    const msgEl = window.$('unpaid-send-message');
    if (!modal || !msgEl) return;

    const td = window.getTodayString ? window.getTodayString() : new Date().toISOString().slice(0, 10);
    const summary = window._buildMemberAllUnpaidSummary ? window._buildMemberAllUnpaidSummary(td.slice(0, 4)) : { memberList: [] };
    const mid = encodedMemberId ? decodeURIComponent(encodedMemberId) : '';

    if (mid) {
        const row = (summary.memberList || []).find(r => r.member?.id === mid);
        if (!row || !row.items.length) return window.showToast && window.showToast('해당 회원의 미납 내역이 없습니다.');
        window._unpaidNoticeTargets = [row];
        if (targetEl) targetEl.innerText = `${row.name} 회원 (총 ${row.total.toLocaleString()}원 · ${row.items.length}건)`;
        if (itemsEl) {
            itemsEl.innerHTML = row.items.map(it => `<span class="px-2 py-0.5 rounded-md bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-[10px] font-bold">${window.escapeHtml(it.catName)}${it.amount > 0 ? ` ${it.amount.toLocaleString()}원` : ''}</span>`).join('');
        }
        msgEl.value = `${row.name}님, 미납된 회비 및 행사비(총 ${row.total.toLocaleString()}원) 확인 후 구단 계좌로 입금 부탁드립니다.`;
    } else {
        const targets = (summary.memberList || []).filter(r => r.member?.id && r.items.length > 0);
        if (!targets.length) return window.showToast && window.showToast('미납 내역이 있는 회원이 없습니다.');
        window._unpaidNoticeTargets = targets;
        if (targetEl) targetEl.innerText = `미납 전체 회원 ${targets.length}명 (총 ${summary.grandTotal.toLocaleString()}원)`;
        if (itemsEl) itemsEl.innerHTML = `<span class="text-[11px] font-bold text-slate-500 dark:text-zinc-400">각 회원의 개별 미납 내역과 합계 금액이 자동으로 함께 표시됩니다.</span>`;
        msgEl.value = `미납된 회비 및 행사비 내역을 확인하시고 구단 계좌로 입금 부탁드립니다.`;
    }

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (window.lucide) window.lucide.createIcons();
};

window.closeSendUnpaidNoticeModal = () => {
    const modal = window.$('unpaid-notice-send-modal');
    if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
};

window.sendUnpaidNotice = async () => {
    if (!window.isFullAdmin || !window.isFullAdmin()) return;
    const targets = window._unpaidNoticeTargets || [];
    const msgEl = window.$('unpaid-send-message');
    const rawMsg = String(msgEl?.value || '').trim();
    if (!targets.length) return;
    if (!rawMsg) return window.showAlert && window.showAlert('발송할 메시지를 입력해주세요.');

    if (typeof unpaidNotices === 'undefined' || !unpaidNotices) window.unpaidNotices = {};
    const senderName = sessionStorage.getItem('sonamu_user_name') || '관리자';
    const senderRole = sessionStorage.getItem('sonamu_user_role') || '';
    const nowIso = new Date().toISOString();

    targets.forEach(row => {
        const uid = row.member?.id;
        if (!uid) return;
        unpaidNotices[uid] = {
            id: `un_${Date.now()}_${uid}`,
            memberId: uid,
            memberName: row.name,
            senderName,
            senderRole: senderRole === 'master' ? '관리자' : senderRole,
            message: rawMsg,
            sentAt: nowIso,
            readAt: null,
            snoozeDate: null
        };
    });

    window.closeSendUnpaidNoticeModal();
    if (window.showToast) window.showToast(`${targets.length}명에게 미납 안내 메시지를 발송했습니다.`);
    await window.saveData('finance', true);
};

window.renderDashboardMyUnpaidBanner = (curUser, curUid, td) => {
    const banner = window.$('dashboard-my-unpaid-banner');
    if (!banner) return;

    const mRole = curUser?.role || '';
    if (!curUid || curUid === 'master' || ['파트너', '준회원', '초청선수'].includes(mRole)) {
        banner.classList.add('hidden');
        banner.innerHTML = '';
        return;
    }

    const myRow = window._getMemberCurrentUnpaidRow(curUid, curUser?.name);
    // 해당 회원의 미납내역이 없으면 대시보드에서 자동으로 사라짐
    if (!myRow || !myRow.items || myRow.items.length === 0) {
        banner.classList.add('hidden');
        banner.innerHTML = '';
        return;
    }

    const notice = (typeof unpaidNotices !== 'undefined' && unpaidNotices) ? unpaidNotices[curUid] : null;
    const noticeHtml = (notice && notice.message)
        ? `<div class="p-2.5 rounded-xl bg-amber-50/90 dark:bg-black/40 border border-amber-200 dark:border-amber-500/30 text-[11px] font-bold text-amber-900 dark:text-amber-200 leading-snug">📩 [${window.escapeHtml(notice.senderRole || '')} ${window.escapeHtml(notice.senderName || '')}] ${window.escapeHtml(notice.message)}</div>`
        : '';
    const badgesHtml = myRow.items
        .slice().sort((a, b) => b.amount - a.amount)
        .map(it => `<span class="px-2 py-0.5 rounded-md bg-white dark:bg-zinc-900 border border-rose-200/80 dark:border-white/10 text-[10px] font-bold text-slate-700 dark:text-zinc-200">${window.escapeHtml(it.catName)}${it.amount > 0 ? ` ${it.amount.toLocaleString()}원` : ''}</span>`)
        .join('');

    banner.innerHTML = `
        <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white">미납 ${myRow.items.length}건</span>
                <span class="text-xs font-black text-rose-900 dark:text-white">미납 내역 확인</span>
            </div>
            <span class="text-sm font-black text-rose-600 dark:text-rose-400">${myRow.total > 0 ? `${myRow.total.toLocaleString()}원` : `${myRow.items.length}건`}</span>
        </div>
        ${noticeHtml}
        <div class="flex flex-wrap gap-1.5">${badgesHtml}</div>
        <div class="grid grid-cols-2 gap-2 pt-0.5">
            <button type="button" onclick="window.copyClubAccount()" class="py-2 rounded-xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-white/10 text-[11px] font-black text-indigo-600 dark:text-indigo-300">계좌 복사</button>
            <button type="button" onclick="window.showTab('finance'); if(window.switchFinanceTab) window.switchFinanceTab('status');" class="py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-[11px] font-black text-white">납부현황 자세히 →</button>
        </div>
    `;
    banner.classList.remove('hidden');
};

window.checkUnpaidNoticePopup = () => {
    const uid = sessionStorage.getItem('sonamu_user_id');
    const modal = window.$('unpaid-notice-popup');
    if (!uid || uid === 'master' || !modal) return;

    const notice = (typeof unpaidNotices !== 'undefined' && unpaidNotices) ? unpaidNotices[uid] : null;
    const uName = sessionStorage.getItem('sonamu_user_name') || '';
    const myRow = window._getMemberCurrentUnpaidRow(uid, uName);

    // 미납내역이 없으면 팝업도 자동으로 표시하지 않고 닫음
    if (!notice || !myRow || !myRow.items || myRow.items.length === 0) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        return;
    }

    const td = window.getTodayString ? window.getTodayString() : new Date().toISOString().slice(0, 10);
    if (notice.readAt || notice.snoozeDate === td || window._unpaidPopupDismissedSession) return;

    const senderEl = window.$('unpaid-popup-sender');
    const msgEl = window.$('unpaid-popup-message');
    const totalEl = window.$('unpaid-popup-total');
    const itemsEl = window.$('unpaid-popup-items');

    if (senderEl) senderEl.innerText = `${notice.senderRole || ''} ${notice.senderName || '임원진'}님 안내`;
    if (msgEl) msgEl.innerText = notice.message || '미납 회비 내역을 확인해 주세요.';
    if (totalEl) totalEl.innerText = myRow.total > 0 ? `총 ${myRow.total.toLocaleString()}원` : `${myRow.items.length}건`;
    if (itemsEl) {
        itemsEl.innerHTML = myRow.items
            .slice().sort((a, b) => b.amount - a.amount)
            .map(it => `<span class="px-2 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-[11px] font-bold text-slate-700 dark:text-zinc-200">${window.escapeHtml(it.catName)}${it.amount > 0 ? ` <b class="text-rose-600 dark:text-rose-400">${it.amount.toLocaleString()}원</b>` : ''}</span>`)
            .join('');
    }

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (window.lucide) window.lucide.createIcons();
};

window.dismissUnpaidNoticePopup = async (mode = 'read') => {
    const uid = sessionStorage.getItem('sonamu_user_id');
    const modal = window.$('unpaid-notice-popup');
    if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
    window._unpaidPopupDismissedSession = true;

    if (uid && typeof unpaidNotices !== 'undefined' && unpaidNotices && unpaidNotices[uid]) {
        const td = window.getTodayString ? window.getTodayString() : new Date().toISOString().slice(0, 10);
        if (mode === 'snooze') unpaidNotices[uid].snoozeDate = td;
        else unpaidNotices[uid].readAt = new Date().toISOString();
        if (typeof window.saveData === 'function') await window.saveData('finance', true);
    }
};
