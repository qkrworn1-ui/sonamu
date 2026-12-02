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
    const thead = window.$('member-thead');
    if (isTrash) {
        thead.innerHTML = `<tr><th colspan="7" class="p-2 sm:p-3 bg-red-50 dark:bg-red-950/40 text-red-500 font-black text-[11px] sm:text-sm">삭제된 회원 <button onclick="window.emptyTrash('member')" class="ml-2 bg-red-600 text-white px-2 py-1 rounded text-[10px] sm:text-xs btn-touch shadow-sm">완전 비우기</button></th></tr>`;
    } else if (isMobile) {
        thead.innerHTML = `<tr><th class="p-3 bg-slate-800 dark:bg-slate-950 text-white text-[11px] font-black tracking-widest uppercase">명단 (세로보기 최적화)</th></tr>`;
    } else {
        thead.innerHTML = `<tr><th class="p-1 sm:p-3 border-b border-slate-700 dark:border-slate-800 text-[10px] sm:text-xs whitespace-nowrap">No</th><th class="p-1 sm:p-3 border-b border-slate-700 dark:border-slate-800 text-left text-[10px] sm:text-xs whitespace-nowrap">회원정보</th><th class="p-1 sm:p-3 border-b border-slate-700 dark:border-slate-800 hidden md:table-cell text-[10px] sm:text-xs whitespace-nowrap">연락처</th><th class="p-1 sm:p-3 border-b border-slate-700 dark:border-slate-800 hidden lg:table-cell text-[10px] sm:text-xs whitespace-nowrap">가입일</th><th class="p-1 sm:p-3 border-b border-slate-700 dark:border-slate-800 text-[10px] sm:text-xs whitespace-nowrap">포지션</th>${window.isFullAdmin()?`<th class="p-1 sm:p-3 border-b border-slate-700 dark:border-slate-800 text-right text-[10px] sm:text-xs whitespace-nowrap">관리</th>`:''}</tr>`;
    }

    window.setHtml('member-list-body', sList.length ? sList.map((m,i) => {
        const displayNo = m.backNo ? String(m.backNo).padStart(2, '0') : '00';
        const backNoHtml = `<span class="text-[9px] sm:text-[10px] text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1 py-0.5 rounded mr-1.5 font-black whitespace-nowrap inline-block text-center min-w-[34px] sm:min-w-[42px] tracking-tighter">No.${displayNo}</span>`;
        if(isTrash) {
            return `<tr class="bg-red-50 dark:bg-red-950/30 border-b border-red-100 dark:border-red-900/40"><td class="p-1.5 sm:p-3 text-center text-slate-500 dark:text-slate-400 font-black text-[10px] sm:text-xs">${i+1}</td><td class="p-1.5 sm:p-3 font-black text-slate-800 dark:text-slate-100 text-left flex items-center gap-1 text-[11px] sm:text-sm whitespace-nowrap">${backNoHtml}<span class="member-name font-black" style="${nameStyle}">${window.escapeHtml(m.name)}</span> <span class="text-[9px] bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 rounded font-normal ml-1 text-slate-600 dark:text-slate-300">${window.escapeHtml(m.role)}</span> ${window.getGoogleBadgeHtml ? window.getGoogleBadgeHtml(m) : ''}</td><td colspan="4" class="p-1.5 sm:p-3 text-right whitespace-nowrap"><button onclick="window.restoreMember('${m.id}')" class="bg-blue-600 text-white px-2 py-1 rounded-md sm:rounded-lg text-[10px] sm:text-xs font-black shadow-sm btn-touch">계정 복구</button></td></tr>`;
        }
        const rp = m.role==='파트너';
        const color = roleColors[m.role] || '#334155';
        const statusBadgeHtml = window.getMemberStatusBadgeHtml ? window.getMemberStatusBadgeHtml(m.status) : '';
        if (isMobile) {
            return `<tr class="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                <td class="p-4 flex flex-col gap-3">
                    <div class="flex justify-between items-center mb-1">
                        <div class="flex items-center gap-1.5 flex-wrap">
                            <span class="text-[10px] font-black text-slate-400">#${i+1}</span>
                            <div class="font-black text-slate-900 dark:text-white text-sm flex items-center">${backNoHtml}<span class="member-name font-black" style="${nameStyle}">${window.escapeHtml(m.name)}</span></div>
                            <div class="text-[11px] px-1.5 py-0.5 rounded font-black text-white shadow-sm leading-none" style="background-color:${color}">${window.escapeHtml(m.role)}</div>
                            ${statusBadgeHtml}
                            ${window.getGoogleBadgeHtml ? window.getGoogleBadgeHtml(m) : ''}
                        </div>
                        <div class="text-[10px] font-black text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-1 rounded-lg border border-indigo-100 dark:border-indigo-800/50 shadow-sm">${window.escapeHtml(m.phone||'-')}</div>
                    </div>
                    <div class="flex items-center gap-4 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        <div class="flex items-center gap-1"><i data-lucide="volleyball" class="w-3 h-3 text-slate-400"></i> ${m.position || '미지정'}</div>
                        <div class="flex items-center gap-1">
                            <i data-lucide="award" class="w-3 h-3 text-slate-400"></i> 
                            ${m.division ? `<span class="text-[9px] font-black border px-1.5 py-0.5 rounded leading-none ${window.getDivisionBadgeClass(m.division)}">${window.escapeHtml(m.division)}</span>` : '<span class="text-slate-400 font-bold">출전부 미정</span>'}
                        </div>
                        <div class="flex items-center gap-1"><i data-lucide="calendar" class="w-3 h-3 text-slate-400"></i> ${m.joinDate || '가입일 미상'}</div>
                    </div>
                    ${window.isFullAdmin() ? `<div class="flex gap-1.5 justify-end pt-2 mt-1 border-t border-slate-100 dark:border-slate-800">
                        <button onclick="window.editMember('${m.id}')" class="flex-1 max-w-[80px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 py-2.5 rounded-xl text-[11px] font-black btn-touch shadow-sm">수정</button>
                        <button onclick="window.deleteMember('${m.id}')" class="flex-1 max-w-[80px] bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/50 py-2.5 rounded-xl text-[11px] font-black btn-touch shadow-sm">삭제</button>
                    </div>` : ''}
                </td>
            </tr>`;
        }
        return `<tr class="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
            <td class="p-1 sm:p-3 text-center text-slate-400 font-black text-[10px] sm:text-xs whitespace-nowrap">${i+1}</td>
            <td class="p-1 py-2 sm:p-3 text-left">
                <div class="flex items-center gap-1 flex-wrap">
                    <div class="font-black text-slate-900 dark:text-white text-[11px] sm:text-sm flex items-center whitespace-nowrap">${backNoHtml}<span class="member-name font-black" style="${nameStyle}">${window.escapeHtml(m.name)}</span></div>
                    <div class="text-[11px] px-1.5 py-0.5 rounded font-black text-white shadow-sm whitespace-nowrap leading-none" style="background-color:${color}">${window.escapeHtml(m.role)}</div>
                    ${statusBadgeHtml}
                    ${window.getGoogleBadgeHtml ? window.getGoogleBadgeHtml(m) : ''}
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
            ${window.isFullAdmin() ? `<td class="p-1 sm:p-3 text-right whitespace-nowrap">
                <button onclick="window.editMember('${m.id}')" class="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-2 py-1 sm:px-3 sm:py-1.5 rounded text-[9px] sm:text-[10px] font-black hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors mr-0.5 btn-touch shadow-sm border border-slate-200 dark:border-slate-700">수정</button>
                <button onclick="window.deleteMember('${m.id}')" class="bg-red-50 dark:bg-red-950/40 text-red-500 dark:text-red-400 px-2 py-1 sm:px-3 sm:py-1.5 rounded text-[9px] sm:text-[10px] font-black hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors btn-touch border border-red-100 dark:border-red-900/50 shadow-sm">삭제</button>
            </td>` : ''}
        </tr>`;
    }).join('') : `<tr><td colspan="7" class="p-10 sm:p-16 text-center text-slate-400 font-black border-2 border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 rounded-xl text-[11px] sm:text-sm">등록된 회원이 없습니다.</td></tr>`);
};

window.getMemberStatusBadgeHtml = (status) => {
    if (status !== '부상') return '';
    return `<span class="text-[9px] sm:text-[10px] font-black border px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/50 leading-none inline-flex items-center whitespace-nowrap">부상</span>`;
};

window.showAdminForm = () => { 
    window.resetMemberForm(); 
    window.setText('member-form-title', '신규 회원 가입');
    window.$('btn-member-submit').innerText = '신규 가입 완료';
    const c = window.$('member-form-container');
    c.classList.remove('hidden'); 
    c.classList.add('flex');
    setTimeout(() => {
        c.classList.add('opacity-100');
        window.$('member-form-card').classList.add('scale-100');
    }, 10);
};

window.isMemberFormDirty = () => {
    const fields = ['name', 'phone', 'birth', 'joinDate', 'address', 'position', 'division', 'backNo', 'topSize', 'bottomSize', 'score', 'bonus'];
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
        
        ['m-score-container', 'm-bonus-container', 'm-current-mileage-display', 'm-bonus-mileage-display'].forEach(id => {
            const el = window.$(id);
            if(el) el.classList.add('hidden');
        });

        // [추가] 생일 구분 초기화
        const bt = document.querySelector('input[name="m-birthType"][value="solar"]');
        if(bt) bt.checked = true;

        const gCont = window.$('m-google-link-container');
        if(gCont) gCont.classList.add('hidden');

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
    window.setVal('m-status', m.status || '정상');
    
    // [추가] 생일 구분 설정
    const bt = document.querySelector(`input[name="m-birthType"][value="${m.birthType || 'solar'}"]`);
    if(bt) bt.checked = true;
    
    window.setText('member-form-title', '회원 정보 수정');
    window.$('btn-member-submit').innerText = '정보 수정 완료';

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
    
    if (uId === 'master') {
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
    if (editingMemberId && ['회장', '감독', '총무'].includes(uRole) && uId !== 'master') {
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
    m.status = window.$('m-status')?.value.trim() || '정상';
    m.birthType = document.querySelector('input[name="m-birthType"]:checked')?.value || 'solar'; // [추가] 생일 구분 저장
    if(!m.name) { window.isSavingData = false; return window.showAlert("이름은 필수입니다."); }
    
    if(existingMember) {
        if(uId !== 'master') m.score = existingMember.score || 0;
        m.bonuses = existingMember.bonuses || [];
        if (newBonus > 0) {
            m.bonuses.push({ year: cy, amount: newBonus, givenById: uId, givenByRole: uRole, timestamp: Date.now() });
        }
    } else {
        m.bonuses = [];
    }
    
    if(m.loginPw) {
        if (!existingMember || m.loginPw !== existingMember.loginPw) {
            m.loginPw = await window.hashString(m.loginPw);
        }
    } else if(existingMember) {
        m.loginPw = existingMember.loginPw;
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
        members.push(m);
        deletedMembers = deletedMembers.filter(x=>x.id!==id);
        window.updateUI(); await window.saveData('members', true);
    }
    window.isSavingData = false;
};
