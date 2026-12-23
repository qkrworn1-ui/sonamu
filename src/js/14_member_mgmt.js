// --- [Gallery Functions] ---
window.resizeImage = (file, maxWidth = 1080) => {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width, height = img.height;
                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                canvas.toBlob((blob) => { resolve(blob || file); }, 'image/jpeg', 0.85);
            };
            img.onerror = () => resolve(file);
            img.src = e.target.result;
        };
        reader.onerror = () => resolve(file);
        reader.readAsDataURL(file);
    });
};

let pendingUploadFiles = [];

window.previewSelectedPhotos = async (e) => {
    const files = e.target.files;
    if(!files || files.length === 0) return;
    
    const uRole = sessionStorage.getItem('sonamu_user_role');
    const uName = sessionStorage.getItem('sonamu_user_name');
    if(!uName || uRole === '파트너') return window.showAlert("사진 업로드 권한이 없습니다.");

    pendingUploadFiles = Array.from(files);
    e.target.value = ''; // Reset input so same files can be selected again if canceled
    
    const m = window.$('upload-preview-modal');
    if(!m) return;
    const grid = window.$('upload-preview-grid');
    grid.innerHTML = '<div class="col-span-full text-center py-10 text-white/50 animate-pulse font-bold text-sm">사진 미리보기를 불러오는 중...</div>';
    
    m.classList.remove('hidden');
    m.classList.add('flex');
    setTimeout(() => m.classList.add('opacity-100'), 10);
    
    window.setHtml('upload-preview-info', `총 <span class="text-purple-400 font-black">${pendingUploadFiles.length}</span>장의 사진 업로드 대기중`);
    
    let html = '';
    for(let i=0; i<pendingUploadFiles.length; i++) {
        const objUrl = URL.createObjectURL(pendingUploadFiles[i]);
        html += `
            <div id="preview-item-${i}" class="relative group aspect-square rounded-2xl overflow-hidden bg-slate-800 border-2 border-white/10 shadow-lg">
                <img src="${objUrl}" class="w-full h-full object-cover">
                <button onclick="window.removePendingFile(${i}, this)" class="absolute top-2 right-2 bg-rose-500/90 text-white p-1.5 rounded-xl shadow-md hover:bg-rose-400 active:scale-95 transition-all backdrop-blur-sm border border-rose-300/50"><i data-lucide="x" class="w-4 h-4"></i></button>
            </div>
        `;
    }
    grid.innerHTML = html;
    if(window.lucide) window.lucide.createIcons();
};

window.removePendingFile = (idx, btn) => {
    pendingUploadFiles[idx] = null;
    btn.parentElement.classList.add('hidden');
    const rem = pendingUploadFiles.filter(Boolean).length;
    window.setHtml('upload-preview-info', `총 <span class="text-purple-400 font-black">${rem}</span>장의 사진 업로드 대기중`);
    if(rem === 0) window.closeUploadPreview();
};

window.closeUploadPreview = (force = true) => {
    const rem = pendingUploadFiles.filter(Boolean).length;
    if(!force && rem > 0) {
        window.showConfirm("대기 중인 사진이 있습니다. 업로드를 취소하시겠습니까?", () => window.closeUploadPreview(true), "알림");
        return;
    }

    const m = window.$('upload-preview-modal');
    if(!m) return;
    m.classList.remove('opacity-100');
    setTimeout(() => { m.classList.add('hidden'); m.classList.remove('flex'); pendingUploadFiles = []; }, 300);
};

window.confirmPhotoUpload = async () => {
    const filesToUpload = pendingUploadFiles.filter(Boolean);
    if(filesToUpload.length === 0) return window.closeUploadPreview();
    
    const uName = sessionStorage.getItem('sonamu_user_name');
    if(window.isSavingData) return;
    window.isSavingData = true;
    
    const overlay = window.$('upload-preview-overlay');
    const pBar = window.$('upload-preview-progress-bar');
    const pText = window.$('upload-preview-progress-text');
    
    if(overlay) { overlay.classList.remove('hidden'); overlay.classList.add('flex'); }
    if(pBar) pBar.style.width = '0%';
    if(pText) pText.innerText = '업로드를 준비 중입니다... (0%)';
    
    try {
        let successCount = 0;
        for(let i=0; i<filesToUpload.length; i++) {
            const file = filesToUpload[i];
            const p = Math.round((i / filesToUpload.length) * 100);
            if(pBar) pBar.style.width = p + '%';
            if(pText) pText.innerText = `사진 처리 및 업로드 중... (${p}% - ${i+1}/${filesToUpload.length}장)`;
            
            const blob = await window.resizeImage(file);
            const blobSize = blob.size;
            const fileName = `gallery/${Date.now()}_${Math.random().toString(36).substring(2)}.jpg`;
            const ref = storage.ref().child(fileName);
            await ref.put(blob);
            const url = await ref.getDownloadURL();
            
            galleryPhotos.push({ id: 'photo_' + Date.now() + i, url: url, path: fileName, uploader: uName, date: window.getTodayString(), timestamp: Date.now(), size: blobSize });
            successCount++;
        }
        
        if(pBar) pBar.style.width = '100%';
        if(pText) pText.innerText = '파이어베이스에 동기화 중... 완료!';
        
        window.galleryPhotos = galleryPhotos;
        await window.saveData('gallery', false, true); // [강제] 저장 락 우회 (업로드 프로세스 내에서 이미 락을 잡고 있음)
        window.updateDashboard();
        currentGalleryPage = 1; // [중요] 업로드 후 최신 사진이 있는 1페이지로 리셋
        window.renderGallery();
        window.showToast(`${successCount}장의 즐거운 추억이 저장되었습니다.`);
        
        setTimeout(() => window.closeUploadPreview(), 800);
    } catch(err) {
        console.error(err);
        if(overlay) { overlay.classList.add('hidden'); overlay.classList.remove('flex'); }
        window.closeUploadPreview();
        setTimeout(() => {
            window.showAlert(`사진 업로드 실패 (관리자에게 문의하세요!)\n오류 내용: ${err.message || err.code || '권한 부족 또는 알 수 없는 오류'}`);
        }, 500);
    }
    
    setTimeout(() => { if(overlay) { overlay.classList.add('hidden'); overlay.classList.remove('flex'); } }, 1500);
    window.isSavingData = false;
};

window.renderGallery = () => {
    const grid = window.$('gallery-grid'), titleBox = window.$('gallery-title-info');
    if(!grid) return;
    const photos = window.galleryPhotos || galleryPhotos || [];
    const sorted = [...photos].sort((a,b) => (b.timestamp||0) - (a.timestamp||0));
    
    // UI 제목 정보 업데이트 (가시성 확보)
    if(titleBox) titleBox.innerHTML = `우리들의 멋진 순간들을 공유해보세요! <span class="text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded-full ml-1 font-black text-[9px] border border-indigo-100">총 ${sorted.length}장</span>`;
    
    const pagination = window.$('gallery-pagination');
    
    if(!sorted.length) { 
        grid.innerHTML = '<div class="col-span-full py-16 text-center text-slate-400 font-bold border-2 border-dashed rounded-2xl">등록된 추억 사진이 없습니다.</div>'; 
        if(pagination) pagination.classList.add('hidden');
        return; 
    }
    
    const isMobile = window.innerWidth <= 768;
    const maxItems = isMobile ? 20 : 40;
    const totalPages = Math.ceil(sorted.length / maxItems) || 1;
    
    if(currentGalleryPage > totalPages) currentGalleryPage = totalPages;
    if(currentGalleryPage < 1) currentGalleryPage = 1;
    
    const startIdx = (currentGalleryPage - 1) * maxItems;
    const paginated = sorted.slice(startIdx, startIdx + maxItems);
    
    grid.innerHTML = paginated.map(p => {
        const photoUrl = p.url || p.src || p.photoUrl || p.image || p.imageUrl || '';
        const photoId = p.id || ('photo_' + (p.timestamp || Math.random().toString(36).substring(2)));
        const uploader = p.uploader || p.author || p.name || '소나무회원';
        const photoDate = p.date || (p.timestamp ? new Date(p.timestamp).toISOString().slice(0, 10) : '');

        return `
            <div class="relative group aspect-[4/5] object-cover rounded-[1.5rem] overflow-hidden shadow-md bg-slate-100 cursor-pointer border-2 border-white ring-1 ring-slate-200" onclick="window.openImageViewer('${photoId}')">
                <img src="${photoUrl}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 blur-0 bg-slate-200" loading="lazy" onerror="this.onerror=null; this.src='data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22500%22%20viewBox%3D%220%200%20400%20500%22%20fill%3D%22%23f1f5f9%22%3E%3Crect%20width%3D%22400%22%20height%3D%22500%22%20fill%3D%22%23f8fafc%22%2F%3E%3Cpath%20d%3D%22M160%20220h80l15%2020h35a15%2015%200%200%201%2015%2015v80a15%2015%200%200%201-15%2015H110a15%2015%200%200%201-15-15v-80a15%2015%200%200%201%2015-15h35l15-20z%22%20stroke%3D%22%23cbd5e1%22%20stroke-width%3D%226%22%20fill%3D%22none%22%2F%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22285%22%20r%3D%2225%22%20stroke%3D%22%23cbd5e1%22%20stroke-width%3D%226%22%20fill%3D%22none%22%2F%3E%3Ctext%20x%3D%22200%22%20y%3D%22370%22%20font-size%3D%2213%22%20font-family%3D%22sans-serif%22%20font-weight%3D%22bold%22%20fill%3D%22%2394a3b8%22%20text-anchor%3D%22middle%22%3E%EC%82%AC%EC%A7%84%20%EB%B6%88%EB%9F%AC%EC%98%A4%EA%B8%B0%20%EC%8B%A4%ED%8C%A8%3C%2Ftext%3E%3C%2Fsvg%3E';">
                <div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent pt-12 pb-3.5 px-3.5 pointer-events-none">
                    <div class="text-white text-xs font-black truncate drop-shadow-md flex items-center gap-1.5"><i data-lucide="user" class="w-4 h-4 text-blue-400"></i> ${window.escapeHtml(uploader)}</div>
                    <div class="text-white/90 text-[10px] font-black mt-1 ml-1 flex items-center gap-1.5 drop-shadow-sm"><i data-lucide="calendar" class="w-3.5 h-3.5 opacity-60"></i> ${photoDate}</div>
                </div>
            </div>
        `;
    }).join('');
    if(window.lucide) window.lucide.createIcons();
    
    if(pagination) {
        if(totalPages > 1) {
            pagination.classList.remove('hidden');
            window.setText('gallery-page-info', `${currentGalleryPage} / ${totalPages}`);
            window.$('btn-gallery-prev').disabled = currentGalleryPage === 1;
            window.$('btn-gallery-next').disabled = currentGalleryPage === totalPages;
        } else {
            pagination.classList.add('hidden');
        }
    }
};

window.changeGalleryPage = (dir) => {
    currentGalleryPage += dir;
    window.renderGallery();
    const g = document.getElementById('gallery');
    if(g) g.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

window.openImageViewer = (id) => {
    const photos = window.galleryPhotos || galleryPhotos || [];
    const p = photos.find(x => x.id === id || (x.id || ('photo_' + x.timestamp)) === id);
    if(!p) return;
    currentPhotoId = p.id || id;
    const photoUrl = p.url || p.src || p.photoUrl || p.image || p.imageUrl || '';
    const uploader = p.uploader || p.author || p.name || '소나무회원';
    const photoDate = p.date || (p.timestamp ? new Date(p.timestamp).toISOString().slice(0, 10) : '');

    const img = window.$('image-viewer-img');
    if(img) img.src = photoUrl;
    window.setHtml('image-viewer-info', `${window.escapeHtml(uploader)} <span class="text-white/50 text-[10px] ml-1">${photoDate}</span>`);
    
    const uName = sessionStorage.getItem('sonamu_user_name');
    const btnDel = window.$('btn-delete-photo');
    if(btnDel) {
        if(uName === uploader || window.isNoticeAdmin()) btnDel.classList.remove('hidden');
        else btnDel.classList.add('hidden');
    }
    
    const m = window.$('image-viewer-modal');
    if(m) { m.classList.remove('hidden'); m.classList.add('flex'); setTimeout(() => { m.classList.add('opacity-100'); window.$('image-viewer-img')?.classList.remove('scale-95'); }, 10); }
};

window.closeImageViewer = () => {
    const m = window.$('image-viewer-modal');
    if(m) {
        m.classList.remove('opacity-100'); window.$('image-viewer-img')?.classList.add('scale-95');
        setTimeout(() => { m.classList.add('hidden'); m.classList.remove('flex'); window.$('image-viewer-img').src = ''; currentPhotoId = null; }, 300);
    }
};

window.navigateImageViewer = (dir) => {
    if(!currentPhotoId) return;
    const photos = window.galleryPhotos || galleryPhotos || [];
    const sorted = [...photos].sort((a,b) => (b.timestamp||0) - (a.timestamp||0));
    const currentIndex = sorted.findIndex(x => x.id === currentPhotoId || (x.id || ('photo_' + x.timestamp)) === currentPhotoId);
    if(currentIndex === -1) return;
    let nextIndex = currentIndex + dir;
    if(nextIndex < 0) nextIndex = sorted.length - 1;
    if(nextIndex >= sorted.length) nextIndex = 0;
    
    const img = window.$('image-viewer-img');
    if(img) img.style.opacity = 0;
    
    setTimeout(() => {
        const nextPhoto = sorted[nextIndex];
        window.openImageViewer(nextPhoto.id || ('photo_' + nextPhoto.timestamp));
        if(img) img.style.opacity = 1;
    }, 150);
};

let swipeStartX = 0;
document.addEventListener('touchstart', e => {
    const m = window.$('image-viewer-modal');
    if(m && !m.classList.contains('hidden')) {
        swipeStartX = e.changedTouches[0].screenX;
    }
}, {passive: true});

document.addEventListener('touchend', e => {
    const m = window.$('image-viewer-modal');
    if(m && !m.classList.contains('hidden')) {
        const endX = e.changedTouches[0].screenX;
        if(swipeStartX - endX > 50) window.navigateImageViewer(1);
        else if(endX - swipeStartX > 50) window.navigateImageViewer(-1);
    }
}, {passive: true});

window.downloadCurrentPhoto = async () => {
    if(!currentPhotoId) return;
    const photos = window.galleryPhotos || galleryPhotos || [];
    const p = photos.find(x => x.id === currentPhotoId || (x.id || ('photo_' + x.timestamp)) === currentPhotoId);
    if(!p) return;
    const photoUrl = p.url || p.src || p.photoUrl || p.image || p.imageUrl || '';
    if(!photoUrl) return;
    
    try {
        const response = await fetch(photoUrl, { mode: 'cors' });
        const blob = await response.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = blobUrl;
        a.download = `소나무족구단_추억사진_${p.timestamp || Date.now()}.jpg`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(blobUrl);
        document.body.removeChild(a);
        window.showToast("사진 다운로드가 완료되었습니다.");
    } catch (e) {
        console.error("다운로드 오류:", e);
        window.open(photoUrl, '_blank');
        window.showToast("사진이 새 창에 열리면 원본을 꾹 눌러 '저장'해 주세요.");
    }
};

window.deleteCurrentPhoto = () => {
    if(!currentPhotoId) return;
    const photos = window.galleryPhotos || galleryPhotos || [];
    const p = photos.find(x => x.id === currentPhotoId || (x.id || ('photo_' + x.timestamp)) === currentPhotoId);
    if(!p) return;
    const uName = sessionStorage.getItem('sonamu_user_name');
    const uploader = p.uploader || p.author || p.name;
    if(uName !== uploader && !window.isNoticeAdmin()) { window.showAlert("삭제 권한이 없습니다."); return; }
    window.showConfirm("이 사진을 정말 삭제하시겠습니까?", async () => {
        if(window.isSavingData) return; window.isSavingData = true;
        if(p.path) { try { await storage.ref().child(p.path).delete(); } catch(e) { console.warn("Storage ref delete failed"); } }
        if(!window._deletedPhotoIds) window._deletedPhotoIds = [];
        window._deletedPhotoIds.push(currentPhotoId);
        galleryPhotos = (window.galleryPhotos || galleryPhotos || []).filter(x => x.id !== currentPhotoId && (x.id || ('photo_' + x.timestamp)) !== currentPhotoId);
        window.galleryPhotos = galleryPhotos;
        await window.saveData('gallery', true, true);
        window.closeImageViewer(); 
        window.renderGallery(); 
        window.updateDashboard(); 
        window.showToast("사진이 정상적으로 삭제되었습니다.");
        window.isSavingData = false;
    });
};

// --- Member Management ---
window.togglePartners = () => { isShowingPartners = window.$('show-partners-cb')?.checked; window.renderMemberList(); };

window.renderMemberList = () => {
    const isTrash = isShowingTrash['member'];
    const list = isTrash ? (deletedMembers||[]) : (members||[]);
    const filteredList = isShowingPartners ? list.filter(m => m.role !== '초청선수') : list.filter(m => m.role !== '파트너' && m.role !== '초청선수');
    const sList = window.getSortedMembers(filteredList);
    
    const isMobile = window.innerWidth <= 640;
    const isDark = document.documentElement.classList.contains('dark');
    const nameStyle = isDark ? 'color: #ffffff !important; -webkit-text-fill-color: #ffffff !important;' : 'color: #0f172a !important; -webkit-text-fill-color: #0f172a !important;';
    const curUid = sessionStorage.getItem('sonamu_user_id');
    const isAdminUser = window.isFullAdmin();
    const hasActionCol = isAdminUser || (curUid && curUid !== 'master' && sList.some(x => x.id === curUid));
    const thead = window.$('member-thead');
    if (isTrash) {
        thead.innerHTML = `<tr><th colspan="7" class="p-2 sm:p-3 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300 font-black text-[11px] sm:text-sm">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <label class="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input type="checkbox" id="trash-member-select-all" onchange="window.toggleAllTrashMembers(this.checked)" class="w-4 h-4 accent-red-600 rounded cursor-pointer">
                    <span>삭제된 회원 (${sList.length}명)</span>
                </label>
                <div class="flex items-center gap-1.5 flex-wrap">
                    <button type="button" id="btn-trash-delete-selected" onclick="window.permanentDeleteSelectedMembers()" class="bg-neutral-900 dark:bg-red-600 text-white px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-black btn-touch shadow-sm">선택 완전삭제</button>
                    <button type="button" onclick="window.emptyTrash('member')" class="bg-red-600/90 text-white px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-black btn-touch shadow-sm">전체 비우기</button>
                </div>
            </div>
        </th></tr>`;
    } else if (isMobile) {
        thead.innerHTML = `<tr><th class="p-3 bg-slate-800 dark:bg-slate-950 text-white text-[11px] font-black tracking-widest uppercase">명단 (세로보기 최적화)</th></tr>`;
    } else {
        thead.innerHTML = `<tr><th class="p-1 sm:p-3 border-b border-slate-700 dark:border-slate-800 text-[10px] sm:text-xs whitespace-nowrap">No</th><th class="p-1 sm:p-3 border-b border-slate-700 dark:border-slate-800 text-left text-[10px] sm:text-xs whitespace-nowrap">회원정보</th><th class="p-1 sm:p-3 border-b border-slate-700 dark:border-slate-800 hidden md:table-cell text-[10px] sm:text-xs whitespace-nowrap">연락처</th><th class="p-1 sm:p-3 border-b border-slate-700 dark:border-slate-800 hidden lg:table-cell text-[10px] sm:text-xs whitespace-nowrap">가입일</th><th class="p-1 sm:p-3 border-b border-slate-700 dark:border-slate-800 text-[10px] sm:text-xs whitespace-nowrap">포지션</th>${hasActionCol?`<th class="p-1 sm:p-3 border-b border-slate-700 dark:border-slate-800 text-right text-[10px] sm:text-xs whitespace-nowrap">${isAdminUser ? '관리' : '내정보'}</th>`:''}</tr>`;
    }

    window.setHtml('member-list-body', sList.length ? sList.map((m,i) => {
        const displayNo = m.backNo ? String(m.backNo).padStart(2, '0') : '00';
        const backNoHtml = `<span class="text-[9px] sm:text-[10px] text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1 py-0.5 rounded mr-1.5 font-black whitespace-nowrap inline-block text-center min-w-[34px] sm:min-w-[42px] tracking-tighter">No.${displayNo}</span>`;
        if(isTrash) {
            return `<tr class="bg-red-50/70 dark:bg-red-950/30 border-b border-red-100 dark:border-red-900/40">
                <td class="p-1.5 sm:p-3 text-center">
                    <input type="checkbox" class="trash-member-cb w-4 h-4 accent-red-600 rounded cursor-pointer" value="${m.id}" onchange="window.updateTrashMemberSelectState()">
                </td>
                <td class="p-1.5 sm:p-3 font-black text-slate-800 dark:text-slate-100 text-left text-[11px] sm:text-sm">
                    <div class="flex items-center gap-1 flex-wrap">${backNoHtml}<span class="member-name font-black" style="${nameStyle}">${window.escapeHtml(m.name)}</span> ${window.getMemberRoleBadgeHtml ? window.getMemberRoleBadgeHtml(m.role, 'text-[9px] px-1.5 py-0.5 rounded font-black text-white leading-none') : ''} ${window.getGoogleBadgeHtml ? window.getGoogleBadgeHtml(m) : ''}</div>
                </td>
                <td colspan="4" class="p-1.5 sm:p-3 text-right whitespace-nowrap">
                    <div class="inline-flex items-center gap-1.5">
                        <button type="button" onclick="window.restoreMember('${m.id}')" class="bg-blue-600 text-white px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-black shadow-sm btn-touch">복구</button>
                        <button type="button" onclick="window.permanentDeleteMember('${m.id}')" class="bg-red-600 text-white px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-black shadow-sm btn-touch">완전삭제</button>
                    </div>
                </td>
            </tr>`;
        }
        const rp = m.role==='파트너';
        const color = roleColors[m.role] || '#334155';
        const statusBadgeHtml = window.getMemberStatusBadgeHtml ? window.getMemberStatusBadgeHtml(m.status) : '';
        const jokguBadgeHtml = window.getJokguAssocBadgeHtml ? window.getJokguAssocBadgeHtml(m) : '';
        const avatarHtml = window.getMemberAvatarHtml ? window.getMemberAvatarHtml(m, isMobile ? 'w-14 h-14' : 'w-12 h-12', isMobile ? 'text-base' : 'text-sm') : '';
        const isSelfRow = curUid && m.id === curUid;
        if (isMobile) {
            const mobileActions = isAdminUser
                ? `<div class="flex gap-1.5 justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                        <button onclick="window.editMember('${m.id}')" class="flex-1 max-w-[80px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 py-2.5 rounded-xl text-[11px] font-black btn-touch shadow-sm">수정</button>
                        <button onclick="window.deleteMember('${m.id}')" class="flex-1 max-w-[80px] bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/50 py-2.5 rounded-xl text-[11px] font-black btn-touch shadow-sm">삭제</button>
                    </div>`
                : (isSelfRow
                    ? `<div class="flex gap-1.5 justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                        <button onclick="window.openMyProfile()" class="px-3.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60 py-2 rounded-xl text-[11px] font-black btn-touch shadow-sm">내 사진/정보 수정</button>
                    </div>`
                    : '');
            return `<tr class="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                <td class="p-4 flex flex-col gap-3">
                    <div class="flex items-center gap-3">
                        ${avatarHtml}
                        <div class="flex-1 min-w-0">
                            <div class="flex justify-between items-center gap-2 mb-1">
                                <div class="flex items-center gap-1.5 flex-wrap">
                                    <span class="text-[10px] font-black text-slate-400">#${i+1}</span>
                                    <div class="font-black text-slate-900 dark:text-white text-sm flex items-center">${backNoHtml}<span class="member-name font-black" style="${nameStyle}">${window.escapeHtml(m.name)}</span></div>
                                    ${window.getMemberRoleBadgeHtml ? window.getMemberRoleBadgeHtml(m.role, 'text-[11px] px-1.5 py-0.5 rounded font-black text-white shadow-sm leading-none') : ''}
                                    ${statusBadgeHtml}
                                    ${jokguBadgeHtml}
                                    ${window.getGoogleBadgeHtml ? window.getGoogleBadgeHtml(m) : ''}
                                </div>
                            </div>
                            <div class="flex items-center justify-between gap-2 flex-wrap">
                                <div class="text-[10px] font-black text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-lg border border-indigo-100 dark:border-indigo-800/50 shadow-sm shrink-0">${window.escapeHtml(m.phone||'-')}</div>
                                <div class="flex items-center gap-2.5 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                    <span class="flex items-center gap-1"><i data-lucide="volleyball" class="w-3 h-3 text-slate-400"></i> ${m.position || '미지정'}</span>
                                    ${m.division ? `<span class="text-[9px] font-black border px-1.5 py-0.5 rounded leading-none ${window.getDivisionBadgeClass(m.division)}">${window.escapeHtml(m.division)}</span>` : '<span class="text-slate-400 font-bold">출전부 미정</span>'}
                                    <span class="flex items-center gap-1"><i data-lucide="calendar" class="w-3 h-3 text-slate-400"></i> ${m.joinDate || '-'}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    ${mobileActions}
                </td>
            </tr>`;
        }
        const desktopActions = isAdminUser
            ? `<td class="p-1 sm:p-3 text-right whitespace-nowrap">
                <button onclick="window.editMember('${m.id}')" class="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-2 py-1 sm:px-3 sm:py-1.5 rounded text-[9px] sm:text-[10px] font-black hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors mr-0.5 btn-touch shadow-sm border border-slate-200 dark:border-slate-700">수정</button>
                <button onclick="window.deleteMember('${m.id}')" class="bg-red-50 dark:bg-red-950/40 text-red-500 dark:text-red-400 px-2 py-1 sm:px-3 sm:py-1.5 rounded text-[9px] sm:text-[10px] font-black hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors btn-touch border border-red-100 dark:border-red-900/50 shadow-sm">삭제</button>
            </td>`
            : (hasActionCol
                ? `<td class="p-1 sm:p-3 text-right whitespace-nowrap">${isSelfRow ? `<button onclick="window.openMyProfile()" class="bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 px-2.5 py-1.5 rounded-lg text-[10px] font-black hover:bg-blue-100 transition-colors btn-touch border border-blue-200 dark:border-blue-800/60 shadow-sm">내정보/사진</button>` : ''}</td>`
                : '');
        return `<tr class="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
            <td class="p-1 sm:p-3 text-center text-slate-400 font-black text-[10px] sm:text-xs whitespace-nowrap">${i+1}</td>
            <td class="p-1.5 py-2.5 sm:p-3 text-left">
                <div class="flex items-center gap-3">
                    ${avatarHtml}
                    <div class="flex items-center gap-1 flex-wrap">
                        <div class="font-black text-slate-900 dark:text-white text-[11px] sm:text-sm flex items-center whitespace-nowrap">${backNoHtml}<span class="member-name font-black" style="${nameStyle}">${window.escapeHtml(m.name)}</span></div>
                        ${window.getMemberRoleBadgeHtml ? window.getMemberRoleBadgeHtml(m.role, 'text-[11px] px-1.5 py-0.5 rounded font-black text-white shadow-sm whitespace-nowrap leading-none') : ''}
                        ${statusBadgeHtml}
                        ${jokguBadgeHtml}
                        ${window.getGoogleBadgeHtml ? window.getGoogleBadgeHtml(m) : ''}
                    </div>
                </div>
                <div class="text-[10px] sm:text-[11px] text-slate-700 dark:text-slate-300 mt-1 font-black md:hidden">${window.escapeHtml(m.phone||'-')}</div>
            </td>
            <td class="p-1 sm:p-3 text-center text-[10px] sm:text-xs font-black text-slate-700 dark:text-slate-200 hidden md:table-cell whitespace-nowrap">${window.escapeHtml(m.phone||'-')}</td>
            <td class="p-1 sm:p-3 text-center text-[10px] sm:text-xs font-black text-slate-700 dark:text-slate-200 hidden lg:table-cell whitespace-nowrap">${window.escapeHtml(m.joinDate||'-')}</td>
            <td class="p-1 sm:p-3 text-center whitespace-nowrap">
                <div class="flex flex-col gap-1 items-center justify-center">
                    ${m.position ? `<span class="text-[9px] sm:text-[10px] font-black border border-slate-300 dark:border-slate-700 px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-md text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 shadow-sm inline-block">${window.escapeHtml(m.position)}</span>` : '-'}
                    ${m.division ? `<span class="text-[9px] sm:text-[10px] font-black border px-1.5 py-0.5 sm:px-2 sm:py-0.5 rounded-md inline-block ${window.getDivisionBadgeClass(m.division)}">${window.escapeHtml(m.division)}</span>` : ''}
                </div>
            </td>
            ${desktopActions}
        </tr>`;
    }).join('') : `<tr><td colspan="7" class="p-10 sm:p-16 text-center text-slate-400 font-black border-2 border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 rounded-xl text-[11px] sm:text-sm">등록된 회원이 없습니다.</td></tr>`);
};

window.getMemberStatusBadgeHtml = (status) => {
    if (status !== '부상') return '';
    return `<span class="text-[9px] sm:text-[10px] font-black border px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/50 leading-none inline-flex items-center whitespace-nowrap">부상</span>`;
};

window.isJokguAssocMember = (m) => {
    return Boolean(m && (m.jokguAssocMember === true || String(m.jokguAssocId || '').trim() !== ''));
};

window.getJokguAssocBadgeHtml = (m) => {
    if (!window.isJokguAssocMember(m)) return '';
    return `<span class="inline-flex items-center text-[9px] sm:text-[10px] font-black px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50 leading-none whitespace-nowrap" title="대한족구협회 가입회원">KJA</span>`;
};

window.getEffectiveMemberLoginId = (loginId, phone) => {
    const raw = String(loginId || '').trim();
    if (raw) return raw;
    const digits = String(phone || '').replace(/[^0-9]/g, '');
    return digits.length >= 4 ? digits.slice(-4) : '';
};

window.findDuplicateLoginHolder = (loginId, phone, excludeId = null) => {
    const eff = window.getEffectiveMemberLoginId(loginId, phone);
    if (!eff) return null;
    const effLower = eff.toLowerCase();
    if (effLower === 'master') return { id: 'master', name: '최고 관리자(master)', role: '시스템', eff };
    const hit = (members || []).find(x => {
        if (!x || x.id === excludeId) return false;
        const xEff = window.getEffectiveMemberLoginId(x.loginId, x.phone);
        return xEff && xEff.toLowerCase() === effLower;
    });
    return hit ? { ...hit, eff } : null;
};

window.checkLoginIdDupUI = () => {
    const msgEl = window.$('m-loginid-dup-msg');
    if (!msgEl) return;
    const loginId = window.$('m-loginId')?.value || '';
    const phone = window.$('m-phone')?.value || '';
    const dup = window.findDuplicateLoginHolder(loginId, phone, editingMemberId);
    if (dup) {
        const isAuto = !String(loginId || '').trim();
        msgEl.textContent = isAuto
            ? `기본 아이디(${dup.eff})가 '${dup.name}' 회원과 중복됩니다. 별도 아이디를 입력하세요.`
            : `'${dup.eff}' 아이디는 이미 '${dup.name}' 회원이 사용 중입니다.`;
        msgEl.classList.remove('hidden');
    } else {
        msgEl.textContent = '';
        msgEl.classList.add('hidden');
    }
};

window.getAvailableBackNumbers = (excludeId = null, limit = 6) => {
    const used = new Set();
    (members || []).forEach(x => {
        if (!x || x.id === excludeId || x.role === '초청선수') return;
        const n = parseInt(String(x.backNo || '').trim(), 10);
        if (!isNaN(n) && n > 0) used.add(n);
    });
    const res = [];
    let num = 1;
    while (res.length < limit && num < 999) {
        if (!used.has(num)) res.push(num);
        num++;
    }
    return res;
};

window.renderBackNoSuggestions = () => {
    const wrap = window.$('m-backno-suggest-wrap');
    const listEl = window.$('m-backno-suggest-list');
    const backInput = window.$('m-backNo');
    if (!wrap || !listEl || !backInput) return;

    const curVal = String(backInput.value || '').trim();
    if (curVal !== '' || backInput.disabled || !window.isFullAdmin()) {
        wrap.classList.add('hidden');
        return;
    }

    const nums = window.getAvailableBackNumbers(editingMemberId, 6);
    if (!nums.length) {
        wrap.classList.add('hidden');
        return;
    }
    listEl.innerHTML = nums.map((n, idx) => {
        const cls = idx === 0
            ? 'bg-neutral-900 dark:bg-red-600 text-white border-transparent shadow-xs'
            : 'bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-zinc-800';
        return `<button type="button" onclick="window.selectSuggestedBackNo(${n})" class="px-2.5 py-1 rounded-lg border text-[11px] font-black transition-all btn-touch">${n}번${idx === 0 ? ' (추천)' : ''}</button>`.replace('class="', `class="${cls} `);
    }).join('');
    wrap.classList.remove('hidden');
};

window.selectSuggestedBackNo = (num) => {
    window.setVal('m-backNo', String(num));
    window.renderBackNoSuggestions();
    if (window.showToast) window.showToast(`등번호 ${num}번이 입력되었습니다.`);
};

window.switchMemberFormTab = (tab = 'basic') => {
    const map = {
        basic: [
            window.$('m-photo-preview-wrap')?.closest('.flex.items-center.gap-4'),
            window.$('m-name')?.closest('.col-span-1'),
            window.$('m-phone')?.closest('.col-span-2'),
            window.$('m-birth')?.closest('.col-span-2'),
            window.$('m-address')?.closest('.col-span-2')
        ],
        gear: [
            window.$('m-position')?.closest('.col-span-2'),
            window.$('m-backno-suggest-wrap'),
            window.$('m-jokguAssocMember')?.closest('.col-span-2')
        ],
        acct: [
            window.$('m-role')?.closest('.col-span-1'),
            window.$('m-loginId')?.closest('.col-span-1'),
            window.$('m-loginPw')?.closest('.col-span-1'),
            window.$('m-google-link-container'),
            window.$('m-score-container'),
            window.$('m-bonus-container')
        ]
    };
    Object.keys(map).forEach(k => {
        const show = (k === tab);
        map[k].forEach(el => { if (el) el.classList.toggle('m-tab-hidden', !show); });
        const btn = window.$('m-tab-btn-' + k);
        if (btn) {
            btn.className = show
                ? 'py-2 rounded-xl text-xs font-black transition-all bg-neutral-900 text-white dark:bg-red-600 shadow-sm'
                : 'py-2 rounded-xl text-xs font-black transition-all text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white bg-white/70 dark:bg-zinc-800/60';
        }
    });
};

window.showAdminForm = () => { 
    window.resetMemberForm(); 
    if (window.switchMemberFormTab) window.switchMemberFormTab('basic');
    window.setText('member-form-title', '신규 회원 가입');
    window.$('btn-member-submit').innerText = '신규 가입 완료';
    window.renderBackNoSuggestions();
    const c = window.$('member-form-container');
    c.classList.remove('hidden'); 
    c.classList.add('flex');
    setTimeout(() => {
        c.classList.add('opacity-100');
        window.$('member-form-card').classList.add('scale-100');
        window.renderBackNoSuggestions();
        window.checkLoginIdDupUI();
    }, 10);
};

window.isMemberFormDirty = () => {
    const fields = ['name', 'phone', 'birth', 'joinDate', 'address', 'position', 'division', 'backNo', 'topSize', 'bottomSize', 'score', 'bonus'];
    if (window.$('m-jokguAssocMember')?.checked) return true;
    return fields.some(k => {
        const val = window.getVal('m-' + k);
        return val && val !== '' && val !== '0' && val !== 0;
    });
};

window.resetMemberForm = (force = true) => {
    if(!force && window.isMemberFormDirty()) {
        window.showConfirm("작성 중인 내용이 있습니다. 정말 취소하시겠습니까?", () => window.resetMemberForm(true), "알림");
        return;
    }

    const c = window.$('member-form-container');
    const hideModal = () => {
        if(c) {
            c.classList.add('hidden');
            c.classList.remove('flex');
        }
        
        // 폼 초기화 및 모든 필드 재활성화
        editingMemberId = null;
        const fields = ['name','role','loginId','loginPw','phone','birth','joinDate','address','position','division','status','backNo','topSize','bottomSize','score','bonus'];
        fields.forEach(k => {
            const el = window.$('m-'+k);
            if(el) { 
                if(k === 'role') el.value = '일반회원';
                else if(k === 'status') el.value = '정상';
                else el.value = '';
                el.disabled = false; 
            }
        });
        
        const jCb = window.$('m-jokguAssocMember');
        if (jCb) { jCb.checked = false; jCb.disabled = false; }

        ['m-score-container', 'm-bonus-container', 'm-current-mileage-display', 'm-bonus-mileage-display', 'm-backno-suggest-wrap', 'm-loginid-dup-msg'].forEach(id => {
            const el = window.$(id);
            if(el) el.classList.add('hidden');
        });

        // [추가] 생일 구분 초기화
        const bt = document.querySelector('input[name="m-birthType"][value="solar"]');
        if(bt) bt.checked = true;

        const gCont = window.$('m-google-link-container');
        if(gCont) gCont.classList.add('hidden');

        if (window.resetMemberProfilePhotoState) window.resetMemberProfilePhotoState();

        window.$('member-form-title').innerText = "회원 설정";
    };

    if(c && c.classList.contains('opacity-100')) {
        c.classList.remove('opacity-100');
        window.$('member-form-card')?.classList.remove('scale-100');
        setTimeout(hideModal, 200);
    } else {
        hideModal();
    }
};

window.editMember = id => {
    const m = (members||[]).find(x=>x.id===id); if(!m) return;
    editingMemberId = id;
    ['name','role','loginId','loginPw','phone','birth','joinDate','address','position','division','backNo','topSize','bottomSize','score'].forEach(k=>window.setVal('m-'+k, m[k] || ''));
    const jCb = window.$('m-jokguAssocMember');
    if (jCb) jCb.checked = window.isJokguAssocMember(m);
    window.setVal('m-status', m.status || '정상');
    if (window.initMemberProfilePhotoFromMember) window.initMemberProfilePhotoFromMember(m);
    
    // [추가] 생일 구분 설정
    const bt = document.querySelector(`input[name="m-birthType"][value="${m.birthType || 'solar'}"]`);
    if(bt) bt.checked = true;
    
    window.setText('member-form-title', '회원 정보 수정');
    window.$('btn-member-submit').innerText = '정보 수정 완료';
    if (window.switchMemberFormTab) window.switchMemberFormTab('basic');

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
    
    const c = window.$('member-form-container');
    c.classList.remove('hidden'); 
    c.classList.add('flex');
    setTimeout(() => {
        c.classList.add('opacity-100');
        window.$('member-form-card').classList.add('scale-100');
        window.renderBackNoSuggestions();
        window.checkLoginIdDupUI();
    }, 10);
    
    const cy = window.getTodayString().substring(0,4);
    const uRole = sessionStorage.getItem('sonamu_user_role');
    const uId = sessionStorage.getItem('sonamu_user_id');
    
    const disp = window.$('m-current-mileage-display');
    const bDisp = window.$('m-bonus-mileage-display');
    const scoreContainer = window.$('m-score-container');
    const bonusContainer = window.$('m-bonus-container');
    const bonusLimitDisp = window.$('m-bonus-limit-display');
    
    let bTot=0, bYr=0;
    (m.bonuses||[]).forEach(b=>{ bTot+=b.amount; if(String(b.year)===cy) bYr+=b.amount; });

    const stats = window.getMemberStats(m.id, "");
    const tm = (parseFloat(m.score)||0) + stats.pts + bTot;
    
    if (uId === 'master' || uRole === '프로그램 관리자') {
        if(scoreContainer) scoreContainer.classList.remove('hidden');
        if(bonusContainer) bonusContainer.classList.add('hidden');
        if(disp) {
            disp.innerText = `현재 총 마일리지: ${tm}pt (참여 ${stats.pts}pt + 보너스누적 ${bTot}pt + 수동조정 ${m.score||0}pt)`;
            disp.classList.remove('hidden');
        }
    } else if (['회장', '감독', '총무'].includes(uRole)) {
        if(scoreContainer) scoreContainer.classList.add('hidden');
        if(bonusContainer) bonusContainer.classList.remove('hidden');
        window.setVal('m-bonus', '');
        
        let myGiven = 0;
        (members||[]).forEach(mm => {
            (mm.bonuses||[]).forEach(b => {
                if(String(b.year) === cy && b.givenById === uId) myGiven += b.amount;
            });
        });
        if(bonusLimitDisp) bonusLimitDisp.innerText = `올해 보너스 잔여: ${100 - myGiven} / 100 pt`;
        
        if(bDisp) {
            bDisp.innerText = `당해 개인 보너스 누적 (전체): ${bYr}pt 추가됨`;
            bDisp.classList.remove('hidden');
        }
    } else {
        if(scoreContainer) scoreContainer.classList.add('hidden');
        if(bonusContainer) bonusContainer.classList.add('hidden');
    }
    
    window.scrollTo({top: window.$('member-form-container').offsetTop - 100, behavior: 'smooth'});
};

window.addOrUpdateMember = async () => {
    const uId = sessionStorage.getItem('sonamu_user_id');
    const isSelf = editingMemberId && editingMemberId === uId;
    if(!window.isFullAdmin() && !isSelf) { window.showAlert("권한이 없습니다."); return; }
    if(window.isSavingData) return; window.isSavingData = true;
    
    const existingMember = editingMemberId ? (members||[]).find(x=>x.id===editingMemberId) : null;
    const uRole = sessionStorage.getItem('sonamu_user_role');
    const cy = window.getTodayString().substring(0,4);
    
    let newBonus = 0;
    if (editingMemberId && ['회장', '감독', '총무'].includes(uRole) && uId !== 'master' && uRole !== '프로그램 관리자') {
        newBonus = parseInt(window.$('m-bonus')?.value) || 0;
        if(newBonus !== 0) {
            if (newBonus > 20) {
                window.isSavingData = false; return window.showAlert("보너스는 한 회원당 최대 20점까지만 부여할 수 있습니다.");
            }
            if (newBonus < 0) {
                window.isSavingData = false; return window.showAlert("보너스는 0 이상 양수여야 합니다.");
            }
            let myGiven = 0;
            (members||[]).forEach(mm => {
                (mm.bonuses||[]).forEach(b => {
                    if(String(b.year) === cy && b.givenById === uId) myGiven += b.amount;
                });
            });
            if (myGiven + newBonus > 100) {
                window.isSavingData = false; return window.showAlert(`올해 남은 보너스 한도(${100 - myGiven}점)를 초과할 수 없습니다.`);
            }
        }
    }
    
    const m = { id: editingMemberId || 'm_'+Date.now(), score: 0 };
    ['name','role','loginId','loginPw','phone','birth','joinDate','address','position','division','backNo','topSize','bottomSize','score'].forEach(k => m[k] = window.$('m-'+k)?.value.trim()||'');
    m.jokguAssocMember = !!window.$('m-jokguAssocMember')?.checked;
    if (!m.jokguAssocMember) m.jokguAssocId = '';
    m.status = window.$('m-status')?.value.trim() || '정상';
    m.birthType = document.querySelector('input[name="m-birthType"]:checked')?.value || 'solar'; // [추가] 생일 구분 저장
    m.updatedAt = new Date().toISOString();
    if(!m.name) { window.isSavingData = false; return window.showAlert("이름은 필수입니다."); }
    
    if(existingMember) {
        if (!window.isFullAdmin() && isSelf) {
            // 일반 회원 본인 수정 시 직책/이름/가입일/등번호/포지션/출전부/점수는 기존 값 보호
            ['name', 'role', 'joinDate', 'backNo', 'position', 'division'].forEach(k => {
                m[k] = existingMember[k] || '';
            });
        }
        if(uId !== 'master' && uRole !== '프로그램 관리자') m.score = existingMember.score || 0;
        m.bonuses = existingMember.bonuses || [];
        if (newBonus > 0) {
            m.bonuses.push({ year: cy, amount: newBonus, givenById: uId, givenByRole: uRole, timestamp: Date.now() });
        }
    } else {
        m.bonuses = [];
    }

    // 등번호 및 로그인 아이디 중복 방지 (현재 수정 중인 본인 제외)
    const normBackNo = (val) => {
        const s = String(val || '').trim();
        if (!s) return '';
        const n = parseInt(s, 10);
        return !isNaN(n) ? String(n) : s;
    };
    const targetBackNo = normBackNo(m.backNo);
    if (targetBackNo !== '') {
        const dupBack = (members || []).find(x => x && x.id !== m.id && x.role !== '초청선수' && normBackNo(x.backNo) === targetBackNo);
        if (dupBack) {
            window.isSavingData = false;
            window.showAlert(`등번호 ${m.backNo}번은 이미 '${dupBack.name}'(${dupBack.role || '회원'}) 회원이 사용 중입니다.\n다른 등번호를 입력해 주세요.`);
            setTimeout(() => window.$('m-backNo')?.focus(), 50);
            return;
        }
    }
    const dupLogin = window.findDuplicateLoginHolder(m.loginId, m.phone, m.id);
    if (dupLogin) {
        window.isSavingData = false;
        const isAuto = !String(m.loginId || '').trim();
        const roleLabel = (dupLogin.role && dupLogin.role !== '일반회원') ? `(${dupLogin.role})` : '';
        window.showAlert(
            isAuto
                ? `아이디 미입력 시 사용되는 기본 아이디 '${dupLogin.eff}'가 이미 '${dupLogin.name}'${roleLabel} 회원과 중복됩니다.\n고유한 아이디를 직접 입력해 주세요.`
                : `아이디 '${dupLogin.eff}'는 이미 '${dupLogin.name}'${roleLabel} 회원이 사용 중입니다.\n다른 아이디를 입력해 주세요.`
        );
        setTimeout(() => window.$('m-loginId')?.focus(), 50);
        return;
    }
    
    if(m.loginPw) {
        if (!existingMember || m.loginPw !== existingMember.loginPw) {
            m.loginPw = await window.hashString(m.loginPw);
        }
    } else if(existingMember) {
        m.loginPw = existingMember.loginPw;
    }

    // 프로필 사진 업로드 / 유지 / 삭제 처리
    const pState = window._pendingMemberPhoto || {};
    if (pState.removed) {
        if (existingMember?.photoPath) {
            try { await storage.ref().child(existingMember.photoPath).delete(); } catch(e) {}
        }
        m.photoUrl = '';
        m.photoPath = '';
        m.photoPos = '';
        m.photoCrop = null;
    } else if (pState.blob) {
        try {
            if (existingMember?.photoPath) {
                try { await storage.ref().child(existingMember.photoPath).delete(); } catch(e) {}
            }
            const avatarPath = `avatars/${m.id}_${Date.now()}.jpg`;
            const avatarRef = storage.ref().child(avatarPath);
            await avatarRef.put(pState.blob);
            m.photoUrl = await avatarRef.getDownloadURL();
            m.photoPath = avatarPath;
            m.photoPos = '';
            m.photoCrop = null;
        } catch(e) {
            console.error("Avatar upload failed:", e);
            window.showAlert("프로필 사진 업로드에 실패했습니다. 나머지 정보는 저장됩니다.");
            if (existingMember?.photoUrl) {
                m.photoUrl = existingMember.photoUrl;
                m.photoPath = existingMember.photoPath || '';
                m.photoPos = existingMember.photoPos || '';
                m.photoCrop = existingMember.photoCrop || null;
            }
        }
    } else if (pState.fallbackUrl) {
        m.photoUrl = pState.fallbackUrl;
        m.photoPath = '';
        m.photoPos = pState.photoPos || '50% 50%';
        m.photoCrop = pState.photoCrop || null;
    } else if (existingMember) {
        if (existingMember.photoUrl) m.photoUrl = existingMember.photoUrl;
        if (existingMember.photoPath) m.photoPath = existingMember.photoPath;
        if (existingMember.photoPos) m.photoPos = existingMember.photoPos;
        if (existingMember.photoCrop) m.photoCrop = existingMember.photoCrop;
    }
    
    if(editingMemberId) members = members.map(x=>x.id===editingMemberId ? {...x, ...m} : x);
    else members.push({...m, lastLogin:''});
    
    window.resetMemberForm(); window.updateUI(); await window.saveData('members', true); window.isSavingData = false;
};

window.deleteMember = async id => {
    if(!window.isFullAdmin()) { window.showAlert("권한이 없습니다."); return; }
    window.showConfirm("회원을 삭제(휴지통으로 이동)하시겠습니까?\n이 회원의 경기 기록이나 투표 기록 등은 과거 기록으로 유지됩니다.", async () => {
        if(window.isSavingData) return; window.isSavingData = true;
        const m = (members||[]).find(x=>x.id===id);
        if(m) {
            if (window._purgedMemberIds) window._purgedMemberIds = window._purgedMemberIds.filter(pid => pid !== id);
            deletedMembers.push({...m, deletedAt: new Date().toISOString()});
            members = members.filter(x=>x.id!==id);
            window.updateUI(); await window.saveData('members', true);
        }
        window.isSavingData = false;
    });
};

window.restoreMember = async id => {
    if(window.isSavingData) return; window.isSavingData = true;
    const m = (deletedMembers||[]).find(x=>x.id===id);
    if(m) {
        delete m.deletedAt;
        if (!window._purgedMemberIds) window._purgedMemberIds = [];
        if (!window._purgedMemberIds.includes(id)) window._purgedMemberIds.push(id);
        members.push(m);
        deletedMembers = deletedMembers.filter(x=>x.id!==id);
        window.updateUI(); await window.saveData('members', true);
    }
    window.isSavingData = false;
};

window.toggleAllTrashMembers = (checked) => {
    document.querySelectorAll('.trash-member-cb').forEach(cb => { cb.checked = !!checked; });
    window.updateTrashMemberSelectState();
};

window.updateTrashMemberSelectState = () => {
    const cbs = Array.from(document.querySelectorAll('.trash-member-cb'));
    const checkedCount = cbs.filter(cb => cb.checked).length;
    const allCb = window.$('trash-member-select-all');
    if (allCb) allCb.checked = cbs.length > 0 && checkedCount === cbs.length;
    const btn = window.$('btn-trash-delete-selected');
    if (btn) btn.textContent = checkedCount > 0 ? `선택 완전삭제 (${checkedCount}명)` : '선택 완전삭제';
};

async function executePermanentDeleteMembers(ids) {
    if (!ids || !ids.length || window.isSavingData) return;
    window.isSavingData = true;
    try {
        if (!window._purgedMemberIds) window._purgedMemberIds = [];
        const idSet = new Set(ids);
        ids.forEach(id => {
            if (!window._purgedMemberIds.includes(id)) window._purgedMemberIds.push(id);
        });
        deletedMembers = (deletedMembers || []).filter(m => !idSet.has(m.id));
        window.renderMemberList();
        await window.saveData('members', true);
        window.showToast(`${ids.length}명의 회원이 영구 삭제되었습니다.`);
    } finally {
        window.isSavingData = false;
    }
}

window.permanentDeleteMember = (id) => {
    if (!window.isFullAdmin()) return window.showAlert("권한이 없습니다.");
    const m = (deletedMembers || []).find(x => x.id === id);
    if (!m) return;
    window.showConfirm(`'${m.name}' 회원을 휴지통에서 완전 삭제하시겠습니까?\n(계정 복구가 불가하며, 과거 회계/경기 기록은 유지됩니다.)`, () => {
        executePermanentDeleteMembers([id]);
    });
};

window.permanentDeleteSelectedMembers = () => {
    if (!window.isFullAdmin()) return window.showAlert("권한이 없습니다.");
    const ids = Array.from(document.querySelectorAll('.trash-member-cb:checked')).map(cb => cb.value).filter(Boolean);
    if (!ids.length) return window.showAlert("완전 삭제할 회원을 선택해 주세요.");
    const names = (deletedMembers || []).filter(m => ids.includes(m.id)).map(m => m.name).slice(0, 5).join(', ');
    const more = ids.length > 5 ? ` 외 ${ids.length - 5}명` : '';
    window.showConfirm(`선택한 ${ids.length}명(${names}${more})을 휴지통에서 완전 삭제하시겠습니까?\n(계정 복구가 불가하며, 과거 회계/경기 기록은 유지됩니다.)`, () => {
        executePermanentDeleteMembers(ids);
    });
};

// --- [회원 프로필 사진: 아바타 렌더링 · 갤러리 선택 · 얼굴 크롭] ---
window._pendingMemberPhoto = { blob: null, fallbackUrl: '', photoPos: '', photoCrop: null, removed: false };
window._faceCropState = { src: '', natW: 0, natH: 0, baseScale: 1, zoom: 1, offsetX: 0, offsetY: 0, dragging: false, startX: 0, startY: 0, startOffX: 0, startOffY: 0, corsOk: true };

window._applyAvatarImgCropStyle = (imgEl, photoPos, photoCrop) => {
    if (!imgEl) return;
    if (photoCrop && typeof photoCrop.w === 'number') {
        imgEl.className = 'absolute pointer-events-none select-none';
        imgEl.style.maxWidth = 'none';
        imgEl.style.width = `${photoCrop.w}%`;
        imgEl.style.height = `${photoCrop.h}%`;
        imgEl.style.left = `${photoCrop.l}%`;
        imgEl.style.top = `${photoCrop.t}%`;
        imgEl.style.objectPosition = '';
    } else {
        imgEl.className = 'w-full h-full object-cover';
        imgEl.style.maxWidth = '';
        imgEl.style.width = '';
        imgEl.style.height = '';
        imgEl.style.left = '';
        imgEl.style.top = '';
        imgEl.style.objectPosition = photoPos || '50% 50%';
    }
};

window.getPositionFrameMeta = (position) => {
    const pos = String(position || '').trim();
    const map = {
        '공격수': {
            grad: 'from-red-600 via-rose-500 to-pink-500',
            glow: 'shadow-[0_0_10px_rgba(225,29,72,0.42)]',
            badgeBg: 'bg-red-600',
            emoji: '🔥',
            label: '공격수'
        },
        '세터': {
            grad: 'from-blue-600 via-sky-500 to-cyan-400',
            glow: 'shadow-[0_0_10px_rgba(59,130,246,0.38)]',
            badgeBg: 'bg-blue-600',
            emoji: '⚡',
            label: '세터'
        },
        '좌수비': {
            grad: 'from-emerald-500 via-teal-500 to-green-400',
            glow: 'shadow-[0_0_10px_rgba(16,185,129,0.38)]',
            badgeBg: 'bg-emerald-600',
            emoji: '🛡️',
            label: '좌수비'
        },
        '우수비': {
            grad: 'from-violet-600 via-purple-500 to-fuchsia-500',
            glow: 'shadow-[0_0_10px_rgba(139,92,246,0.4)]',
            badgeBg: 'bg-violet-600',
            emoji: '⚔️',
            label: '우수비'
        }
    };
    return map[pos] || {
        grad: 'from-slate-200 to-slate-300 dark:from-zinc-700 dark:to-zinc-800',
        glow: '',
        badgeBg: '',
        emoji: '',
        label: ''
    };
};

window.getMemberAvatarHtml = (m, sizeClass = 'w-9 h-9', textClass = 'text-xs') => {
    if (!m) return '';
    const frame = window.getPositionFrameMeta(m.position);
    const isTiny = /\bw-[67]\b/.test(sizeClass);
    const padCls = isTiny ? 'p-[1.5px]' : 'p-[2.5px]';
    const badgeHtml = frame.emoji
        ? `<span class="pointer-events-none absolute -bottom-0.5 -right-0.5 ${isTiny ? 'w-3.5 h-3.5 text-[7px]' : 'w-4 h-4 text-[9px]'} rounded-full ${frame.badgeBg} text-white border border-white dark:border-zinc-900 flex items-center justify-center shadow-sm leading-none">${frame.emoji}</span>`
        : '';
    const titlePos = frame.label ? ` · ${frame.label}` : '';

    if (m.photoUrl) {
        let imgTag = '';
        if (m.photoCrop && typeof m.photoCrop.w === 'number') {
            const c = m.photoCrop;
            imgTag = `<img src="${m.photoUrl}" alt="${window.escapeHtml(m.name)}" loading="lazy" class="absolute pointer-events-none" style="max-width:none;width:${c.w}%;height:${c.h}%;left:${c.l}%;top:${c.t}%;" onerror="this.style.display='none'">`;
        } else {
            const pos = m.photoPos ? `object-position: ${m.photoPos};` : '';
            imgTag = `<img src="${m.photoUrl}" alt="${window.escapeHtml(m.name)}" loading="lazy" class="w-full h-full object-cover" style="${pos}" onerror="this.style.display='none'">`;
        }
        const clickAttr = m.id ? `onclick="event.stopPropagation(); window.openMemberCardModal('${m.id}')"` : '';
        return `<button type="button" ${clickAttr} class="relative inline-flex ${sizeClass} rounded-full ${padCls} bg-gradient-to-tr ${frame.grad} ${frame.glow} shrink-0 cursor-pointer hover:scale-105 transition-all" title="${window.escapeHtml(m.name)}${titlePos} 회원카드 보기">
            <span class="relative w-full h-full rounded-full overflow-hidden bg-slate-200 dark:bg-slate-800 border border-white dark:border-zinc-900 block">
                ${imgTag}
            </span>
            ${badgeHtml}
        </button>`;
    }
    const initial = m.name ? window.escapeHtml(String(m.name).trim().charAt(0)) : '?';
    if (m.id) {
        return `<button type="button" onclick="event.stopPropagation(); window.openMemberCardModal('${m.id}')" class="relative inline-flex ${sizeClass} rounded-full ${padCls} bg-gradient-to-tr ${frame.grad} ${frame.glow} shrink-0 cursor-pointer hover:scale-105 transition-all select-none" title="${window.escapeHtml(m.name || '')}${titlePos} 회원카드 보기">
            <span class="w-full h-full rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-200 font-black ${textClass} flex items-center justify-center border border-white dark:border-zinc-900">${initial}</span>
            ${badgeHtml}
        </button>`;
    }
    return `<div class="relative inline-flex ${sizeClass} rounded-full ${padCls} bg-gradient-to-tr ${frame.grad} ${frame.glow} shrink-0 select-none" title="${window.escapeHtml(m.name || '')}${titlePos}">
        <div class="w-full h-full rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-200 font-black ${textClass} flex items-center justify-center border border-white dark:border-zinc-900">${initial}</div>
        ${badgeHtml}
    </div>`;
};

window._memberCardTheme = 'dark';
window._currentMemberCardId = null;

window.setMemberCardTheme = (theme) => {
    window._memberCardTheme = (theme === 'light') ? 'light' : 'dark';
    const dBtn = window.$('mc-theme-dark');
    const lBtn = window.$('mc-theme-light');
    if (dBtn) dBtn.className = window._memberCardTheme === 'dark' ? 'px-2.5 py-1 rounded-lg text-[10px] font-black bg-neutral-900 text-white' : 'px-2.5 py-1 rounded-lg text-[10px] font-black text-slate-600 dark:text-zinc-300';
    if (lBtn) lBtn.className = window._memberCardTheme === 'light' ? 'px-2.5 py-1 rounded-lg text-[10px] font-black bg-blue-600 text-white' : 'px-2.5 py-1 rounded-lg text-[10px] font-black text-slate-600 dark:text-zinc-300';
    if (window._currentMemberCardId) window._renderMemberCardView(window._currentMemberCardId);
};

window._renderMemberCardView = (memberId) => {
    const m = (members || []).find(x => x && x.id === memberId);
    const card = window.$('member-card-printable');
    if (!m || !card) return;

    const isDark = window._memberCardTheme !== 'light';
    const frame = window.getPositionFrameMeta ? window.getPositionFrameMeta(m.position) : { grad: 'from-slate-500 to-slate-700', label: '' };
    const backNoStr = m.backNo ? `#${m.backNo}` : '#--';
    const joinStr = m.joinDate ? String(m.joinDate).replace(/-/g, '.') : '-';
    const memberNo = `SNM-${(m.joinDate ? String(m.joinDate).slice(0, 4) : new Date().getFullYear())}-${m.backNo ? String(m.backNo).padStart(3, '0') : '000'}`;
    const statusText = m.status || '활동중';
    const posText = [m.position || '포지션 미지정', m.division || ''].filter(Boolean).join(' · ');
    const assocStatus = m.jokguAssocMember ? '협회 정식등록' : '클럽 정회원';
    const sizeText = [m.uniformSize, m.windbreakerSize].filter(Boolean).join(' / ') || '-';
    const roleColor = (typeof roleColors !== 'undefined' && roleColors[m.role]) ? roleColors[m.role] : '#2563eb';
    const showRole = m.role && m.role !== '일반회원';

    card.className = isDark
        ? 'relative w-full max-w-[340px] overflow-hidden rounded-[2rem] p-5 shadow-2xl border transition-all bg-gradient-to-b from-neutral-950 via-zinc-900 to-slate-950 border-red-500/35 text-white'
        : 'relative w-full max-w-[340px] overflow-hidden rounded-[2rem] p-5 shadow-xl border-2 transition-all bg-gradient-to-b from-white via-slate-50 to-blue-50/40 border-slate-300 text-slate-900';

    let avatarInner = '';
    if (m.photoUrl) {
        let imgTag = '';
        if (m.photoCrop && typeof m.photoCrop.w === 'number') {
            const c = m.photoCrop;
            imgTag = `<img src="${m.photoUrl}" alt="${window.escapeHtml(m.name)}" class="absolute pointer-events-none" style="max-width:none;width:${c.w}%;height:${c.h}%;left:${c.l}%;top:${c.t}%;">`;
        } else {
            const pos = m.photoPos ? `object-position: ${m.photoPos};` : '';
            imgTag = `<img src="${m.photoUrl}" alt="${window.escapeHtml(m.name)}" class="w-full h-full object-cover" style="${pos}">`;
        }
        avatarInner = `<button type="button" onclick="window.openMemberAvatarZoom('${m.id}')" title="사진만 크게 보기" class="relative w-full h-full rounded-full overflow-hidden bg-zinc-800 block cursor-pointer">${imgTag}</button>`;
    } else {
        const initial = m.name ? window.escapeHtml(String(m.name).trim().charAt(0)) : '?';
        avatarInner = `<div class="w-full h-full rounded-full ${isDark ? 'bg-zinc-800 text-white' : 'bg-slate-100 text-slate-800'} flex items-center justify-center text-3xl font-black">${initial}</div>`;
    }

    const metaBoxCls = isDark ? 'bg-white/5 border border-white/10 rounded-xl py-2 px-1.5' : 'bg-white border border-slate-200 rounded-xl py-2 px-1.5 shadow-xs';
    const metaLblCls = isDark ? 'text-[9px] font-bold text-zinc-400' : 'text-[9px] font-bold text-slate-500';

    card.innerHTML = `
        <div class="pointer-events-none select-none absolute -right-4 top-28 text-[110px] font-black italic leading-none ${isDark ? 'opacity-[0.06] text-red-500' : 'opacity-[0.06] text-blue-600'}">${window.escapeHtml(backNoStr)}</div>
        <!-- 상단 명찰 스트랩 홀 포인트 -->
        <div class="flex justify-center mb-3 relative z-10">
            <div class="w-14 h-2 rounded-full ${isDark ? 'bg-zinc-800 border border-white/15' : 'bg-slate-200 border border-slate-300'}"></div>
        </div>
        <!-- 클럽 & 협회 헤더 -->
        <div class="flex items-center justify-between gap-2 pb-3 mb-3 border-b ${isDark ? 'border-white/10' : 'border-slate-200'} relative z-10">
            <div class="flex items-center gap-2 min-w-0">
                <img src="assets/images/logo_sonamu.jpg" alt="소나무 로고" class="w-9 h-9 rounded-full object-cover ring-2 ${isDark ? 'ring-red-500/70' : 'ring-blue-600/40'} shrink-0" onerror="this.style.display='none'">
                <div class="min-w-0">
                    <div class="text-xs font-black tracking-tight truncate">소나무 족구단</div>
                    <div class="text-[8px] font-black tracking-widest uppercase ${isDark ? 'text-rose-400' : 'text-blue-600'}">SONAMU JOKGU CLUB</div>
                </div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
                <img src="assets/images/logo_kja.png" alt="대한족구협회" class="w-7 h-7 object-contain rounded-md bg-white/90 p-0.5 shadow-xs" onerror="this.style.display='none'">
                <span class="px-2 py-0.5 rounded-full text-[9px] font-black ${isDark ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}">${window.escapeHtml(statusText)}</span>
            </div>
        </div>
        <!-- 공식 협회 인증 배너 -->
        <div class="mb-4 px-2.5 py-1.5 rounded-xl text-center relative z-10 ${isDark ? 'bg-gradient-to-r from-red-600/20 via-rose-500/15 to-amber-500/20 border border-red-500/30 text-rose-200' : 'bg-gradient-to-r from-blue-600/10 via-indigo-500/10 to-emerald-500/10 border border-blue-200 text-blue-900'}">
            <div class="text-[10px] font-black tracking-tight">🏅 대한족구협회 · 구리시족구협회 공식 가입 회원</div>
        </div>
        <!-- 중앙 프로필 사진 & 명찰 성명 -->
        <div class="flex flex-col items-center text-center relative z-10 mb-4">
            <div class="relative mb-3">
                <div class="w-28 h-28 rounded-full p-[3.5px] bg-gradient-to-tr ${frame.grad} shadow-xl">${avatarInner}</div>
                <span class="absolute -bottom-1 -right-1 px-2.5 py-0.5 rounded-full text-xs font-black shadow-lg ${isDark ? 'bg-red-600 text-white ring-2 ring-zinc-900' : 'bg-blue-600 text-white ring-2 ring-white'}">${window.escapeHtml(backNoStr)}</span>
            </div>
            <div class="flex items-center justify-center gap-1.5 flex-wrap">
                <span class="text-2xl font-black tracking-tight">${window.escapeHtml(m.name || '')}</span>
                ${showRole ? `<span class="px-2.5 py-0.5 rounded-lg text-[11px] font-black text-white shadow-sm" style="background-color:${roleColor}">${window.escapeHtml(m.role)}</span>` : ''}
            </div>
            <div class="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black ${isDark ? 'bg-white/10 text-zinc-200' : 'bg-slate-200/70 text-slate-700'}">
                <span>${window.escapeHtml(posText)}</span>
            </div>
            <div class="mt-1.5 text-xs font-black ${isDark ? 'text-indigo-300' : 'text-indigo-600'}">${window.escapeHtml(m.phone || '-')}</div>
        </div>
        <!-- 하단 3열 정보 -->
        <div class="grid grid-cols-3 gap-1.5 pt-3 border-t ${isDark ? 'border-white/10' : 'border-slate-200'} text-center relative z-10 mb-3">
            <div class="${metaBoxCls}"><div class="${metaLblCls}">가입일</div><div class="text-[11px] font-black mt-0.5">${window.escapeHtml(joinStr)}</div></div>
            <div class="${metaBoxCls}"><div class="${metaLblCls}">협회자격</div><div class="text-[11px] font-black mt-0.5">${window.escapeHtml(assocStatus)}</div></div>
            <div class="${metaBoxCls}"><div class="${metaLblCls}">유니폼/바람막이</div><div class="text-[11px] font-black mt-0.5 truncate">${window.escapeHtml(sizeText)}</div></div>
        </div>
        <!-- 공식 발급번호 푸터 -->
        <div class="pt-2 border-t border-dashed ${isDark ? 'border-white/10 text-zinc-400' : 'border-slate-300 text-slate-500'} flex items-center justify-between text-[9px] font-black tracking-wider relative z-10">
            <span>ID ${window.escapeHtml(memberNo)}</span>
            <span>OFFICIAL PASS · GURI-SI</span>
        </div>
    `;
};

window.openMemberCardModal = (memberId) => {
    const m = (members || []).find(x => x && x.id === memberId);
    const modal = window.$('member-card-modal');
    if (!m || !modal) return;
    window._currentMemberCardId = memberId;
    const savedWrap = window.$('member-card-saved-img-wrap');
    if (savedWrap) savedWrap.classList.add('hidden');
    window.setMemberCardTheme(window._memberCardTheme || 'dark');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (window.lucide) window.lucide.createIcons();
};

window.closeMemberCardModal = () => {
    const modal = window.$('member-card-modal');
    if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
};

window.printMemberCard = () => {
    document.body.classList.add('printing-member-card');
    setTimeout(() => {
        window.print();
        setTimeout(() => document.body.classList.remove('printing-member-card'), 500);
    }, 50);
};

window._loadImageSafeForCanvas = (src) => new Promise((resolve) => {
    if (!src) return resolve(null);
    let done = false;
    const finish = (res) => { if (!done) { done = true; resolve(res); } };
    const timer = setTimeout(() => finish(null), 1500);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => { clearTimeout(timer); finish(img); };
    img.onerror = () => { clearTimeout(timer); finish(null); };
    img.src = src;
});

window._buildMemberCardCanvas = async (memberId) => {
    const m = (members || []).find(x => x && x.id === memberId);
    if (!m) return null;
    const isDark = window._memberCardTheme !== 'light';
    const W = 1050, H = 1500;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    if (isDark) {
        grad.addColorStop(0, '#09090b');
        grad.addColorStop(0.55, '#18181b');
        grad.addColorStop(1, '#020617');
    } else {
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.7, '#f8fafc');
        grad.addColorStop(1, '#eff6ff');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(0, 0, W, H, 56); else ctx.rect(0, 0, W, H);
    ctx.fill();

    ctx.strokeStyle = isDark ? 'rgba(239,68,68,0.4)' : '#cbd5e1';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Lanyard hole
    ctx.fillStyle = isDark ? '#27272a' : '#e2e8f0';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(W / 2 - 90, 44, 180, 26, 13); else ctx.rect(W / 2 - 90, 44, 180, 26);
    ctx.fill();

    // Watermark backNo
    const backNoStr = m.backNo ? `#${m.backNo}` : '#--';
    ctx.fillStyle = isDark ? 'rgba(239,68,68,0.06)' : 'rgba(37,99,235,0.06)';
    ctx.font = '900 320px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(backNoStr, W - 40, 680);
    ctx.textAlign = 'left';

    const [logoImg, kjaImg, photoImg] = await Promise.all([
        window._loadImageSafeForCanvas('assets/images/logo_sonamu.jpg'),
        window._loadImageSafeForCanvas('assets/images/logo_kja.png'),
        window._loadImageSafeForCanvas(m.photoUrl)
    ]);

    // Header logos & club title
    if (logoImg) {
        ctx.save();
        ctx.beginPath(); ctx.arc(116, 152, 48, 0, Math.PI * 2); ctx.clip();
        ctx.drawImage(logoImg, 68, 104, 96, 96);
        ctx.restore();
    }
    ctx.fillStyle = isDark ? '#ffffff' : '#0f172a';
    ctx.font = '900 40px sans-serif';
    ctx.fillText('소나무 족구단', logoImg ? 184 : 68, 146);
    ctx.fillStyle = isDark ? '#fb7185' : '#2563eb';
    ctx.font = '800 20px sans-serif';
    ctx.fillText('SONAMU JOKGU CLUB', logoImg ? 184 : 68, 178);

    if (kjaImg) {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(W - 280, 108, 80, 80, 16); else ctx.rect(W - 280, 108, 80, 80);
        ctx.fill();
        ctx.drawImage(kjaImg, W - 272, 116, 64, 64);
    }

    // Status pill
    ctx.fillStyle = isDark ? 'rgba(16,185,129,0.2)' : '#ecfdf5';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(W - 186, 122, 120, 52, 26); else ctx.rect(W - 186, 122, 120, 52);
    ctx.fill();
    ctx.fillStyle = isDark ? '#6ee7b7' : '#047857';
    ctx.font = '900 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(m.status || '활동중', W - 126, 156);
    ctx.textAlign = 'left';

    // Divider
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(64, 224); ctx.lineTo(W - 64, 224); ctx.stroke();

    // Official KJA + Guri Association banner
    ctx.fillStyle = isDark ? 'rgba(220,38,38,0.16)' : '#eff6ff';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(64, 252, W - 128, 76, 22); else ctx.rect(64, 252, W - 128, 76);
    ctx.fill();
    ctx.strokeStyle = isDark ? 'rgba(239,68,68,0.35)' : '#bfdbfe';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = isDark ? '#fecdd3' : '#1e3a8a';
    ctx.font = '900 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏅 대한족구협회 · 구리시족구협회 공식 가입 회원', W / 2, 300);

    // Center circular profile photo
    const cx = W / 2, cy = 540, r = 165;
    const ringGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    ringGrad.addColorStop(0, '#f43f5e');
    ringGrad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = ringGrad;
    ctx.beginPath(); ctx.arc(cx, cy, r + 10, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    if (photoImg) {
        const scale = Math.max((r * 2) / photoImg.width, (r * 2) / photoImg.height);
        const dw = photoImg.width * scale, dh = photoImg.height * scale;
        ctx.drawImage(photoImg, cx - dw / 2, cy - dh / 2, dw, dh);
    } else {
        ctx.fillStyle = isDark ? '#27272a' : '#e2e8f0';
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
        ctx.fillStyle = isDark ? '#ffffff' : '#1e293b';
        ctx.font = '900 130px sans-serif';
        ctx.fillText((m.name || '?').charAt(0), cx, cy + 45);
    }
    ctx.restore();

    // Back number badge on avatar
    ctx.fillStyle = isDark ? '#dc2626' : '#2563eb';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(cx + 70, cy + 105, 118, 54, 27); else ctx.rect(cx + 70, cy + 105, 118, 54);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px sans-serif';
    ctx.fillText(backNoStr, cx + 129, cy + 143);

    // Name & role
    const roleTag = (m.role && m.role !== '일반회원') ? `  [${m.role}]` : '';
    ctx.fillStyle = isDark ? '#ffffff' : '#0f172a';
    ctx.font = '900 76px sans-serif';
    ctx.fillText(`${m.name || ''}${roleTag}`, W / 2, 825);

    // Position pill
    const posText = [m.position || '포지션 미지정', m.division || ''].filter(Boolean).join(' · ');
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(W / 2 - 220, 862, 440, 64, 32); else ctx.rect(W / 2 - 220, 862, 440, 64);
    ctx.fill();
    ctx.fillStyle = isDark ? '#e4e4e7' : '#334155';
    ctx.font = '800 30px sans-serif';
    ctx.fillText(posText, W / 2, 905);

    // Phone
    ctx.fillStyle = isDark ? '#a5b4fc' : '#4f46e5';
    ctx.font = '800 34px sans-serif';
    ctx.fillText(m.phone || '-', W / 2, 982);

    // Bottom 3-col metadata
    const joinStr = m.joinDate ? String(m.joinDate).replace(/-/g, '.') : '-';
    const assocStatus = m.jokguAssocMember ? '협회 정식등록' : '클럽 정회원';
    const sizeText = [m.uniformSize, m.windbreakerSize].filter(Boolean).join(' / ') || '-';
    const boxes = [
        { label: '가입일', val: joinStr },
        { label: '협회자격', val: assocStatus },
        { label: '유니폼/바람막이', val: sizeText }
    ];
    boxes.forEach((b, idx) => {
        const bx = 64 + idx * 314, by = 1070, bw = 294, bh = 180;
        ctx.fillStyle = isDark ? 'rgba(255,255,255,0.06)' : '#ffffff';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 28); else ctx.rect(bx, by, bw, bh);
        ctx.fill();
        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = isDark ? '#a1a1aa' : '#64748b';
        ctx.font = '700 24px sans-serif';
        ctx.fillText(b.label, bx + bw / 2, by + 68);
        ctx.fillStyle = isDark ? '#ffffff' : '#0f172a';
        ctx.font = '900 32px sans-serif';
        ctx.fillText(b.val, bx + bw / 2, by + 130);
    });

    // Official pass footer
    const memberNo = `SNM-${(m.joinDate ? String(m.joinDate).slice(0, 4) : new Date().getFullYear())}-${m.backNo ? String(m.backNo).padStart(3, '0') : '000'}`;
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.14)' : '#cbd5e1';
    ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.moveTo(64, 1340); ctx.lineTo(W - 64, 1340); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = isDark ? '#a1a1aa' : '#64748b';
    ctx.font = '800 24px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`ID ${memberNo}`, 68, 1412);
    ctx.textAlign = 'right';
    ctx.fillText('OFFICIAL PASS · GURI-SI JOKGU ASSOC.', W - 68, 1412);
    ctx.textAlign = 'left';
    return c;
};

window.saveMemberCardImage = async () => {
    const mid = window._currentMemberCardId;
    const m = (members || []).find(x => x && x.id === mid);
    if (!m) return;
    const canvas = await window._buildMemberCardCanvas(mid);
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');

    // 스마트폰 호환: 생성된 이미지를 화면에도 표시해 길게 눌러 사진첩 저장 가능
    const wrap = window.$('member-card-saved-img-wrap');
    const imgEl = window.$('member-card-saved-img');
    if (imgEl) imgEl.src = dataUrl;
    if (wrap) wrap.classList.remove('hidden');

    try {
        const a = document.createElement('a');
        a.download = `소나무회원카드_${m.name || '회원'}.png`;
        a.href = dataUrl;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    } catch (e) {}

    if (window.showToast) window.showToast('회원카드 이미지가 생성되었습니다. (모바일은 아래 이미지를 길게 눌러 저장)');
};

window.shareMemberCardImage = async () => {
    const mid = window._currentMemberCardId;
    const m = (members || []).find(x => x && x.id === mid);
    if (!m) return;
    const canvas = await window._buildMemberCardCanvas(mid);
    if (!canvas) return;
    const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
    const file = blob ? new File([blob], `소나무회원카드_${m.name || '회원'}.png`, { type: 'image/png' }) : null;

    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
            await navigator.share({ title: `${m.name} 소나무 회원카드`, files: [file] });
            return;
        } catch (err) {
            if (err && err.name === 'AbortError') return;
        }
    }
    await window.saveMemberCardImage();
};

window.openMemberAvatarZoom = (memberId) => {
    const m = (members || []).find(x => x.id === memberId);
    if (!m || !m.photoUrl) return;
    const modal = window.$('member-avatar-zoom-modal');
    const img = window.$('member-avatar-zoom-img');
    const nameEl = window.$('member-avatar-zoom-name');
    const frameEl = window.$('member-avatar-zoom-frame');
    const posEl = window.$('member-avatar-zoom-pos');
    if (!modal || !img) return;
    img.src = m.photoUrl;
    window._applyAvatarImgCropStyle(img, m.photoPos, m.photoCrop);
    if (nameEl) nameEl.innerText = (m.role && m.role !== '일반회원') ? `${m.name} (${m.role})` : `${m.name}`;
    const frame = window.getPositionFrameMeta(m.position);
    if (frameEl) {
        frameEl.className = `p-1.5 rounded-full bg-gradient-to-tr ${frame.grad} ${frame.glow} shadow-lg`;
    }
    if (posEl) {
        if (frame.label) {
            posEl.className = `mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black text-white ${frame.badgeBg}`;
            posEl.textContent = `${frame.emoji} ${frame.label}`;
        } else {
            posEl.className = 'hidden';
            posEl.textContent = '';
        }
    }
    modal.classList.remove('hidden');
    modal.classList.add('flex');
};

window.closeMemberAvatarZoom = () => {
    const modal = window.$('member-avatar-zoom-modal');
    if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
};

window.setMemberProfilePreview = (url, photoPos = '', photoCrop = null) => {
    const img = window.$('m-photo-preview');
    const ph = window.$('m-photo-placeholder');
    const rmBtn = window.$('btn-m-photo-remove');
    if (!img || !ph) return;
    if (url) {
        img.src = url;
        window._applyAvatarImgCropStyle(img, photoPos, photoCrop);
        img.classList.remove('hidden');
        ph.classList.add('hidden');
        if (rmBtn) rmBtn.classList.remove('hidden');
    } else {
        img.src = '';
        img.classList.add('hidden');
        ph.classList.remove('hidden');
        if (rmBtn) rmBtn.classList.add('hidden');
    }
};

window.resetMemberProfilePhotoState = () => {
    window._pendingMemberPhoto = { blob: null, fallbackUrl: '', photoPos: '', photoCrop: null, removed: false };
    const f = window.$('m-photo-file');
    if (f) f.value = '';
    window.setMemberProfilePreview('');
};

window.initMemberProfilePhotoFromMember = (m) => {
    window._pendingMemberPhoto = { blob: null, fallbackUrl: '', photoPos: '', photoCrop: null, removed: false };
    const f = window.$('m-photo-file');
    if (f) f.value = '';
    window.setMemberProfilePreview(m?.photoUrl || '', m?.photoPos || '', m?.photoCrop || null);
};

window.clearMemberProfilePhoto = () => {
    window._pendingMemberPhoto = { blob: null, fallbackUrl: '', photoPos: '', photoCrop: null, removed: true };
    const f = window.$('m-photo-file');
    if (f) f.value = '';
    window.setMemberProfilePreview('');
};

window.openMemberGalleryPicker = () => {
    const modal = window.$('member-gallery-picker-modal');
    const grid = window.$('member-gallery-picker-grid');
    if (!modal || !grid) return;
    const photos = [...(window.galleryPhotos || galleryPhotos || [])].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    if (!photos.length) {
        grid.innerHTML = `<div class="col-span-full py-12 text-center text-slate-400 font-bold text-sm">갤러리에 등록된 사진이 없습니다.</div>`;
    } else {
        grid.innerHTML = photos.map(p => {
            const url = p.url || p.src || p.photoUrl || p.image || p.imageUrl || '';
            if (!url) return '';
            const safeUrl = url.replace(/'/g, "\\'");
            return `<button type="button" onclick="window.openMemberFaceCrop('${safeUrl}')" class="group relative aspect-square rounded-2xl overflow-hidden bg-slate-100 border-2 border-transparent hover:border-blue-500 shadow-sm transition-all">
                <img src="${url}" loading="lazy" alt="갤러리 사진" class="w-full h-full object-cover group-hover:scale-105 transition-transform">
                <div class="absolute bottom-1 right-1 bg-black/60 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">${p.date || ''}</div>
            </button>`;
        }).join('');
    }
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (window.scheduleLucideIcons) window.scheduleLucideIcons();
};

window.closeMemberGalleryPicker = () => {
    const modal = window.$('member-gallery-picker-modal');
    if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
};

window.handleMemberDirectPhotoUpload = (input) => {
    const file = input?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        if (e.target?.result) window.openMemberFaceCrop(e.target.result);
    };
    reader.readAsDataURL(file);
};

window._bindFaceCropPointerEvents = () => {
    const stage = window.$('face-crop-stage');
    if (!stage || stage.dataset.bound === '1') return;
    stage.dataset.bound = '1';
    stage.addEventListener('pointerdown', (e) => {
        const st = window._faceCropState;
        st.dragging = true;
        st.startX = e.clientX;
        st.startY = e.clientY;
        st.startOffX = st.offsetX;
        st.startOffY = st.offsetY;
        stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', (e) => {
        const st = window._faceCropState;
        if (!st.dragging) return;
        st.offsetX = st.startOffX + (e.clientX - st.startX);
        st.offsetY = st.startOffY + (e.clientY - st.startY);
        window.updateFaceCropTransform();
    });
    const endDrag = () => { window._faceCropState.dragging = false; };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
};

window.updateFaceCropTransform = () => {
    const img = window.$('face-crop-img');
    const zoomInput = window.$('face-crop-zoom');
    if (!img) return;
    const st = window._faceCropState;
    if (zoomInput) st.zoom = parseFloat(zoomInput.value) || 1;

    const stageSize = 256;
    const dispW = st.natW * st.baseScale * st.zoom;
    const dispH = st.natH * st.baseScale * st.zoom;
    const minX = stageSize - dispW;
    const minY = stageSize - dispH;
    st.offsetX = Math.min(0, Math.max(minX, st.offsetX));
    st.offsetY = Math.min(0, Math.max(minY, st.offsetY));

    img.style.width = dispW + 'px';
    img.style.height = dispH + 'px';
    img.style.transform = `translate(${st.offsetX}px, ${st.offsetY}px)`;
};

window.focusDetectedFace = (box) => {
    const st = window._faceCropState;
    const stageSize = 256;
    const guideSize = 208;
    const targetZoom = Math.min(4, Math.max(1.2, (guideSize * 0.72) / (Math.max(box.width, box.height) * st.baseScale)));
    const zoomInput = window.$('face-crop-zoom');
    if (zoomInput) zoomInput.value = targetZoom.toFixed(2);
    st.zoom = targetZoom;

    const cx = (box.x + box.width / 2) * st.baseScale * st.zoom;
    const cy = (box.y + box.height / 2) * st.baseScale * st.zoom;
    st.offsetX = stageSize / 2 - cx;
    st.offsetY = stageSize / 2 - cy;
    window.updateFaceCropTransform();
};

window.openMemberFaceCrop = (imgSrc) => {
    window.closeMemberGalleryPicker();
    const modal = window.$('member-face-crop-modal');
    const img = window.$('face-crop-img');
    const zoomInput = window.$('face-crop-zoom');
    const chipsEl = window.$('face-detect-chips');
    if (!modal || !img) return;

    if (chipsEl) { chipsEl.innerHTML = ''; chipsEl.classList.add('hidden'); }
    if (zoomInput) zoomInput.value = '1';

    const initLoadedImage = (loadedImg, corsOk) => {
        const stageSize = 256;
        const natW = loadedImg.naturalWidth || 400;
        const natH = loadedImg.naturalHeight || 400;
        const baseScale = Math.max(stageSize / natW, stageSize / natH);
        const dispW = natW * baseScale;
        const dispH = natH * baseScale;
        window._faceCropState = {
            src: imgSrc, natW, natH, baseScale, zoom: 1,
            offsetX: (stageSize - dispW) / 2,
            offsetY: (stageSize - dispH) / 2,
            dragging: false, startX: 0, startY: 0, startOffX: 0, startOffY: 0, corsOk
        };
        window.updateFaceCropTransform();

        // 지원 브라우저에서 자동 얼굴 감지 편의 칩 제공
        if (corsOk && typeof window.FaceDetector === 'function') {
            try {
                const detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 10 });
                detector.detect(loadedImg).then(faces => {
                    if (!faces || !faces.length || !chipsEl) return;
                    chipsEl.innerHTML = `<span class="text-[10px] font-black text-slate-500 mr-1">감지된 얼굴:</span>` +
                        faces.map((f, idx) => `<button type="button" onclick='window.focusDetectedFace(${JSON.stringify({ x: f.boundingBox.x, y: f.boundingBox.y, width: f.boundingBox.width, height: f.boundingBox.height })})' class="px-2 py-1 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[10px] font-black">얼굴 ${idx + 1}</button>`).join('');
                    chipsEl.classList.remove('hidden');
                }).catch(() => {});
            } catch(e) {}
        }
    };

    const isDataUrl = imgSrc.startsWith('data:');
    img.crossOrigin = isDataUrl ? null : 'anonymous';
    img.onerror = () => {
        if (img.crossOrigin) {
            img.crossOrigin = null;
            img.onerror = () => window.showAlert("이미지를 불러올 수 없습니다.");
            img.onload = () => initLoadedImage(img, false);
            img.src = imgSrc;
        }
    };
    img.onload = () => initLoadedImage(img, true);
    img.src = imgSrc;

    window._bindFaceCropPointerEvents();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (window.scheduleLucideIcons) window.scheduleLucideIcons();
};

window.closeMemberFaceCrop = () => {
    const modal = window.$('member-face-crop-modal');
    if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
};

window.applyMemberFaceCrop = () => {
    const img = window.$('face-crop-img');
    const st = window._faceCropState;
    if (!img || !st.src) return;

    const stageSize = 256;
    const guideSize = 208; // w-52 h-52
    const guideMargin = (stageSize - guideSize) / 2; // 24px
    const totalScale = st.baseScale * st.zoom;

    const sx = Math.max(0, (guideMargin - st.offsetX) / totalScale);
    const sy = Math.max(0, (guideMargin - st.offsetY) / totalScale);
    const sSize = Math.min(st.natW - sx, st.natH - sy, guideSize / totalScale);

    // 1차: Canvas로 200x200 아바타 크롭 시도
    try {
        if (st.corsOk) {
            const canvas = document.createElement('canvas');
            canvas.width = 200;
            canvas.height = 200;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, sx, sy, sSize, sSize, 0, 0, 200, 200);
            const previewUrl = canvas.toDataURL('image/jpeg', 0.88);
            canvas.toBlob((blob) => {
                if (blob) {
                    window._pendingMemberPhoto = { blob, fallbackUrl: '', photoPos: '', removed: false };
                    window.setMemberProfilePreview(previewUrl);
                    window.closeMemberFaceCrop();
                    window.showToast("얼굴이 선택되었습니다. 저장 버튼을 눌러 반영하세요.");
                }
            }, 'image/jpeg', 0.88);
            return;
        }
    } catch(e) {
        console.warn("Canvas crop CORS fallback:", e);
    }

    // 2차 폴백 (CORS 제한 시): 크롭 가이드(208px) 기준 정확한 확대 배율·위치(%) 계산하여 저장
    const dispW = st.natW * totalScale;
    const dispH = st.natH * totalScale;
    const photoCrop = {
        w: Number(((dispW / guideSize) * 100).toFixed(2)),
        h: Number(((dispH / guideSize) * 100).toFixed(2)),
        l: Number((((st.offsetX - guideMargin) / guideSize) * 100).toFixed(2)),
        t: Number((((st.offsetY - guideMargin) / guideSize) * 100).toFixed(2))
    };
    const centerX = Math.min(100, Math.max(0, Math.round(((sx + sSize / 2) / st.natW) * 100)));
    const centerY = Math.min(100, Math.max(0, Math.round(((sy + sSize / 2) / st.natH) * 100)));
    const posStr = `${centerX}% ${centerY}%`;
    window._pendingMemberPhoto = { blob: null, fallbackUrl: st.src, photoPos: posStr, photoCrop, removed: false };
    window.setMemberProfilePreview(st.src, posStr, photoCrop);
    window.closeMemberFaceCrop();
    window.showToast("선택한 얼굴 영역이 적용되었습니다. 저장 버튼을 눌러 반영하세요.");
};

// --- Unified Member Summary · Uniform (회원 요약 · 등번호 · 사이즈) Modal & Share ---
window._memberSummaryTab = 'summary'; // 'summary' | 'uniform'
window._memberSummarySort = 'role';    // 'role' | 'backNo' | 'name'

function getMemberSummaryList(ignoreSearch = false) {
    const includePartners = !!window.$('member-summary-include-partners')?.checked;
    const rawList = (members || []).filter(m =>
        includePartners ? m.role !== '초청선수' : (m.role !== '파트너' && m.role !== '초청선수')
    );
    const query = ignoreSearch ? '' : (window.$('member-summary-search')?.value || '').trim().toLowerCase();
    const filtered = query
        ? rawList.filter(m => {
            const assocTag = window.isJokguAssocMember(m) ? 'kja 대족 대한족구협회' : '';
            const hay = `${m.name || ''} ${m.role || ''} ${m.position || ''} ${m.division || ''} ${m.phone || ''} ${m.backNo || ''} ${m.topSize || ''} ${m.bottomSize || ''} ${assocTag}`.toLowerCase();
            return hay.includes(query);
        })
        : rawList;

    const baseSorted = window.getSortedMembers ? window.getSortedMembers(filtered) : [...filtered];
    if (window._memberSummarySort === 'name') {
        return baseSorted.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ko'));
    }
    if (window._memberSummarySort === 'backNo') {
        return baseSorted.sort((a, b) => {
            const na = parseInt(a.backNo, 10);
            const nb = parseInt(b.backNo, 10);
            const hasA = !isNaN(na) && String(a.backNo).trim() !== '';
            const hasB = !isNaN(nb) && String(b.backNo).trim() !== '';
            if (hasA && hasB) return na !== nb ? na - nb : (a.name || '').localeCompare(b.name || '', 'ko');
            if (hasA) return -1;
            if (hasB) return 1;
            return 0;
        });
    }
    return baseSorted;
}

function formatSizeBreakdown(list, field) {
    const counts = {};
    list.forEach(m => {
        const v = String(m[field] || '').trim();
        if (!v) return;
        counts[v] = (counts[v] || 0) + 1;
    });
    return Object.entries(counts)
        .sort((a, b) => a[0].localeCompare(b[0], 'ko', { numeric: true }))
        .map(([size, cnt]) => `${size}(${cnt})`);
}

window.setMemberSummaryTab = (tab) => {
    window._memberSummaryTab = tab === 'uniform' ? 'uniform' : 'summary';
    const bAll = window.$('btn-summary-tab-all');
    const bUni = window.$('btn-summary-tab-uniform');
    const activeCls = "flex-1 py-2 px-2 rounded-lg text-xs font-black bg-neutral-900 text-white dark:bg-red-600 shadow-sm transition-all whitespace-nowrap";
    const idleCls = "flex-1 py-2 px-2 rounded-lg text-xs font-black text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white transition-all whitespace-nowrap";
    if (bAll) bAll.className = window._memberSummaryTab === 'summary' ? activeCls : idleCls;
    if (bUni) bUni.className = window._memberSummaryTab === 'uniform' ? activeCls : idleCls;

    const phoneWrap = window.$('wrap-summary-include-phone');
    if (phoneWrap) phoneWrap.classList.toggle('hidden', window._memberSummaryTab === 'uniform');

    if (window._memberSummaryTab === 'uniform' && window._memberSummarySort === 'role') {
        window.setMemberSummarySort('backNo');
        return;
    }
    window.renderMemberSummary();
};

window.setMemberSummarySort = (mode) => {
    window._memberSummarySort = (mode === 'backNo' || mode === 'name') ? mode : 'role';
    const activeCls = "px-2 py-1 rounded-lg text-[11px] font-black bg-neutral-900 text-white dark:bg-red-600 shadow-sm transition-all whitespace-nowrap";
    const idleCls = "px-2 py-1 rounded-lg text-[11px] font-black text-slate-500 dark:text-zinc-400 transition-all whitespace-nowrap";
    const bRole = window.$('btn-summary-sort-role');
    const bNo = window.$('btn-summary-sort-no');
    const bName = window.$('btn-summary-sort-name');
    if (bRole) bRole.className = window._memberSummarySort === 'role' ? activeCls : idleCls;
    if (bNo) bNo.className = window._memberSummarySort === 'backNo' ? activeCls : idleCls;
    if (bName) bName.className = window._memberSummarySort === 'name' ? activeCls : idleCls;
    window.renderMemberSummary();
};

window.openMemberSummaryModal = (initialTab = 'summary') => {
    const modal = window.$('member-summary-modal');
    if (!modal) return;
    const searchEl = window.$('member-summary-search');
    if (searchEl) searchEl.value = '';
    const partnerCb = window.$('member-summary-include-partners');
    if (partnerCb) partnerCb.checked = false;
    window._memberSummarySort = initialTab === 'uniform' ? 'backNo' : 'role';
    window.setMemberSummarySort(window._memberSummarySort);
    window.setMemberSummaryTab(initialTab);
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (window.scheduleLucideIcons) window.scheduleLucideIcons();
};

window.openUniformRosterModal = () => window.openMemberSummaryModal('uniform');

window.closeMemberSummaryModal = () => {
    const modal = window.$('member-summary-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
};

window.renderMemberSummary = () => {
    const isUniform = window._memberSummaryTab === 'uniform';
    const allList = getMemberSummaryList(true);
    const list = getMemberSummaryList(false);
    const includePhone = !!window.$('member-summary-include-phone')?.checked;
    const includePartners = !!window.$('member-summary-include-partners')?.checked;

    const assocCount = allList.filter(m => m.role === '준회원').length;
    const partnerCount = allList.filter(m => m.role === '파트너').length;
    const regularCount = allList.length - assocCount - partnerCount;
    const assignedCount = allList.filter(m => String(m.backNo || '').trim() !== '').length;

    const subtitleEl = window.$('member-summary-subtitle');
    if (subtitleEl) {
        if (isUniform) {
            const sizeMissing = allList.filter(m => !String(m.topSize || '').trim() && !String(m.bottomSize || '').trim()).length;
            subtitleEl.textContent = `총 ${allList.length}명 · 등번호 등록 ${assignedCount}명 · 사이즈 미입력 ${sizeMissing}명`;
        } else {
            const partnerNote = includePartners ? ` · 파트너 ${partnerCount}명` : ' (파트너 제외)';
            subtitleEl.textContent = `총 ${allList.length}명 · 정규 ${regularCount}명 · 준회원 ${assocCount}명${partnerNote} · 등번호 ${assignedCount}명`;
        }
    }

    const statsEl = window.$('member-summary-stats');
    if (statsEl) {
        if (isUniform) {
            const topStats = formatSizeBreakdown(allList, 'topSize');
            const bottomStats = formatSizeBreakdown(allList, 'bottomSize');
            const topHtml = `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-200"><span class="text-red-600 dark:text-red-400">상의</span> ${topStats.length ? window.escapeHtml(topStats.join(' · ')) : '미등록'}</span>`;
            const bottomHtml = `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-200"><span class="text-slate-500 dark:text-zinc-400">하의</span> ${bottomStats.length ? window.escapeHtml(bottomStats.join(' · ')) : '미등록'}</span>`;
            statsEl.innerHTML = topHtml + bottomHtml;
        } else {
            const posCounts = {};
            allList.forEach(m => {
                const p = m.position || '미지정';
                posCounts[p] = (posCounts[p] || 0) + 1;
            });
            const posOrder = ['공격수', '세터', '좌수비', '우수비', '미지정'];
            statsEl.innerHTML = posOrder
                .filter(p => posCounts[p])
                .map(p => `<span class="px-2 py-0.5 rounded-md bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-200">${window.escapeHtml(p)} ${posCounts[p]}명</span>`)
                .join('');
        }
    }

    const listEl = window.$('member-summary-list');
    if (!listEl) return;
    if (!list.length) {
        listEl.innerHTML = `<div class="py-12 text-center text-xs font-bold text-slate-400 dark:text-zinc-500">조건에 맞는 회원이 없습니다.</div>`;
        return;
    }

    listEl.innerHTML = list.map((m, idx) => {
        const rawNo = String(m.backNo || '').trim();
        const hasNo = rawNo !== '';
        const noLabel = hasNo ? `No.${rawNo.padStart(2, '0')}` : (isUniform ? '미지정' : `#${idx + 1}`);
        const noBadgeCls = hasNo
            ? 'bg-neutral-900 dark:bg-red-600 text-white shadow-xs'
            : 'bg-slate-200 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400';
        const avatarHtml = window.getMemberAvatarHtml ? window.getMemberAvatarHtml(m, 'w-9 h-9', 'text-xs') : '';
        const roleColor = (typeof roleColors !== 'undefined' && roleColors[m.role]) ? roleColors[m.role] : '#334155';
        const statusHtml = window.getMemberStatusBadgeHtml ? window.getMemberStatusBadgeHtml(m.status) : '';
        const assocPillHtml = window.getJokguAssocBadgeHtml ? window.getJokguAssocBadgeHtml(m) : '';

        const topVal = String(m.topSize || '').trim();
        const bottomVal = String(m.bottomSize || '').trim();
        const topCls = topVal
            ? 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border-red-200/80 dark:border-red-900/60'
            : 'bg-slate-100 dark:bg-zinc-800/70 text-slate-400 dark:text-zinc-500 border-slate-200/70 dark:border-white/5';
        const bottomCls = bottomVal
            ? 'bg-slate-100 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 border-slate-200 dark:border-white/10'
            : 'bg-slate-100 dark:bg-zinc-800/70 text-slate-400 dark:text-zinc-500 border-slate-200/70 dark:border-white/5';

        const metaParts = [m.position || '포지션 미정', m.division || '', (!isUniform && includePhone) ? (m.phone || '-') : ''].filter(Boolean);
        const sizePills = isUniform || topVal || bottomVal
            ? `<div class="flex items-center justify-end gap-1.5 shrink-0 flex-wrap">
                <span class="px-2 py-1 rounded-lg border text-[11px] font-black whitespace-nowrap ${topCls}">상의 ${window.escapeHtml(topVal || '-')}</span>
                <span class="px-2 py-1 rounded-lg border text-[11px] font-black whitespace-nowrap ${bottomCls}">하의 ${window.escapeHtml(bottomVal || '-')}</span>
            </div>`
            : '';

        return `<div class="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-white/10 rounded-2xl p-2.5 sm:p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-sm">
            <div class="flex items-center gap-2.5 min-w-0 flex-1">
                <span class="${noBadgeCls} px-2 py-1.5 rounded-xl text-[11px] font-black tracking-tight shrink-0 min-w-[50px] text-center">${window.escapeHtml(noLabel)}</span>
                ${avatarHtml}
                <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="text-xs sm:text-sm font-black text-slate-900 dark:text-white">${window.escapeHtml(m.name || '')}</span>
                        ${window.getMemberRoleBadgeHtml ? window.getMemberRoleBadgeHtml(m.role, 'text-[10px] px-1.5 py-0.5 rounded font-black text-white leading-none') : ''}
                        ${statusHtml}
                        ${assocPillHtml}
                    </div>
                    <div class="text-[11px] font-bold text-slate-500 dark:text-zinc-400 truncate mt-0.5">${metaParts.map(v => window.escapeHtml(v)).join(' · ')}</div>
                </div>
            </div>
            ${sizePills}
        </div>`;
    }).join('');
    if (window.scheduleLucideIcons) window.scheduleLucideIcons();
};

function buildMemberSummaryShareText() {
    const isUniform = window._memberSummaryTab === 'uniform';
    const list = getMemberSummaryList(false);
    const includePhone = !!window.$('member-summary-include-phone')?.checked;
    const assocCount = list.filter(m => m.role === '준회원').length;
    const partnerCount = list.filter(m => m.role === '파트너').length;
    const regularCount = list.length - assocCount - partnerCount;
    const assignedCount = list.filter(m => String(m.backNo || '').trim() !== '').length;

    if (isUniform) {
        const lines = [
            `[소나무 족구단 등번호 · 유니폼 사이즈 현황]`,
            `총 ${list.length}명 (등번호 등록 ${assignedCount}명)`,
            ``
        ];
        list.forEach(m => {
            const rawNo = String(m.backNo || '').trim();
            const noLabel = rawNo ? `No.${rawNo.padStart(2, '0')}` : '미지정';
            const top = String(m.topSize || '').trim() || '-';
            const bottom = String(m.bottomSize || '').trim() || '-';
            const pos = m.position ? ` (${m.position})` : (m.role ? ` (${m.role})` : '');
            lines.push(`${noLabel} ${m.name || ''}${pos} | 상의: ${top} · 하의: ${bottom}`);
        });
        const topStats = formatSizeBreakdown(list, 'topSize');
        const bottomStats = formatSizeBreakdown(list, 'bottomSize');
        if (topStats.length || bottomStats.length) {
            lines.push(``);
            if (topStats.length) lines.push(`상의 집계: ${topStats.join(', ')}`);
            if (bottomStats.length) lines.push(`하의 집계: ${bottomStats.join(', ')}`);
        }
        return lines.join('\n');
    }

    const lines = [
        `[소나무 족구단 회원 요약]`,
        `총 ${list.length}명 (정규 ${regularCount}명 · 준회원 ${assocCount}명${partnerCount ? ` · 파트너 ${partnerCount}명` : ''})`,
        ``
    ];
    list.forEach((m, i) => {
        const rawNo = String(m.backNo || '').trim();
        const noTag = rawNo ? `[No.${rawNo.padStart(2, '0')}] ` : '';
        const roleInfo = (m.role && m.role !== '일반회원') ? m.role : '';
        const info = [roleInfo, m.position || '', m.division || ''].filter(Boolean).join(' · ');
        const top = String(m.topSize || '').trim();
        const bottom = String(m.bottomSize || '').trim();
        const sizeStr = (top || bottom) ? ` | 상의:${top || '-'}/하의:${bottom || '-'}` : '';
        const assocStr = window.isJokguAssocMember(m) ? ` | KJA` : '';
        const phoneStr = includePhone && m.phone ? ` / ${m.phone}` : '';
        const statusStr = (m.status && m.status !== '활동') ? ` (${m.status})` : '';
        lines.push(`${i + 1}. ${noTag}${m.name || ''}${statusStr} (${info})${sizeStr}${assocStr}${phoneStr}`);
    });
    return lines.join('\n');
}

async function copyTextFallback(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (_) {}
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) {}
    document.body.removeChild(ta);
    return ok;
}

window.copyMemberSummary = async () => {
    const text = buildMemberSummaryShareText();
    const ok = await copyTextFallback(text);
    if (ok) {
        window.showToast("회원 요약 · 등번호 목록이 복사되었습니다! 카카오톡 등에 붙여넣어 공유하세요.");
    } else {
        window.showAlert("복사에 실패했습니다.");
    }
};

window.shareMemberSummary = async () => {
    const text = buildMemberSummaryShareText();
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (navigator.share && isMobile) {
        try {
            await navigator.share({
                title: '소나무 족구단 회원 요약 · 등번호',
                text
            });
            return;
        } catch (err) {
            if (err && err.name === 'AbortError') return;
        }
    }
    await window.copyMemberSummary();
};
