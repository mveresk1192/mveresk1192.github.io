document.addEventListener('DOMContentLoaded', () => {
    const tocLinks = document.querySelectorAll('.toc-item');
    if (tocLinks.length > 0) {
        tocLinks.forEach(link => {
            link.addEventListener('click', function(e) {
                const pageNumber = this.getAttribute('data-page');
                if (pageNumber && !this.getAttribute('onclick')) {
                    e.preventDefault();
                    window.showPoem(pageNumber); 
                }
            });
        });
    }
    let lastClickedTocItem = null;
    const allTocItems = document.querySelectorAll('.toc-item');
    allTocItems.forEach(item => {
        item.addEventListener('click', function() {
            lastClickedTocItem = this; 
        });
    });
    const allPoems = document.querySelectorAll('.poem-block');
    allPoems.forEach(poem => {
        const backBtn = document.createElement('span');
        backBtn.className = 'back-to-toc';
        backBtn.innerText = '↑ К содержанию';
        backBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (lastClickedTocItem) {
                lastClickedTocItem.scrollIntoView({ behavior: 'smooth', block: 'center' });
            } else {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        });
        poem.appendChild(backBtn);
    });
    const allImageContainers = document.querySelectorAll('#book_content div');
    allImageContainers.forEach(container => {
        if (container.querySelector('img') && !container.classList.contains('poem-block') && !container.id.includes('epigraph')) {
            container.style.display = 'none'; 
            container.style.flexDirection = 'column';
            container.style.alignItems = 'center';
            const backBtn = document.createElement('span');
            backBtn.className = 'back-to-toc img-back-btn'; 
            backBtn.innerText = '↑ К содержанию';
            backBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (lastClickedTocItem) {
                    lastClickedTocItem.scrollIntoView({ behavior: 'smooth', block: 'center' });
                } else {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }
            });
            container.appendChild(backBtn);
        }
    });
    window.showPoem = function(poemId) {
        const bookContent = document.getElementById('book_content');
        if (bookContent) {
            const containers = bookContent.children;
            for (let i = 0; i < containers.length; i++) {
                containers[i].style.setProperty('display', 'none', 'important');
            }
            const targetPoem = document.getElementById(poemId);
            if (targetPoem) {
                if (targetPoem.querySelector('img')) {
                    targetPoem.style.setProperty('display', 'flex', 'important');
                } else {
                    targetPoem.style.setProperty('display', 'block', 'important');
                }
                bookContent.scrollTop = 0;
                setTimeout(() => {
                    const yOffset = targetPoem.getBoundingClientRect().top + window.pageYOffset;
                    window.scrollTo({
                        top: yOffset - 20,
                        behavior: 'smooth'
                    });
                }, 150);
            }
        }
    };
    const videoLinks = document.querySelectorAll('.video-toc-item');
    const videoMenu = document.getElementById('video_menu_list');
    if (videoLinks.length > 0 && videoMenu) {
        videoLinks.forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                videoMenu.style.display = 'none';
                const allVideoBlocks = document.querySelectorAll('.video-item-block');
                allVideoBlocks.forEach(block => {
                    block.style.display = 'none';
                    const iframe = block.querySelector('iframe');
                    if (iframe) { const currentSrc = iframe.src; iframe.src = currentSrc; }
                });
                const targetId = this.getAttribute('data-video');
                const targetBlock = document.getElementById(targetId);
                if (targetBlock) {
                    targetBlock.style.display = 'block';
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }
            });
        });
    }
    window.resetVideoTheater = function() {
        const videoMenu = document.getElementById('video_menu_list');
        const allVideoBlocks = document.querySelectorAll('.video-item-block');
        if (videoMenu) { videoMenu.style.display = 'block'; }
        allVideoBlocks.forEach(block => {
            block.style.display = 'none';
            const iframe = block.querySelector('iframe');
            if (iframe) { const currentSrc = iframe.src; iframe.src = currentSrc; }
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    document.querySelectorAll('audio').forEach(audio => {
        audio.addEventListener('contextmenu', (e) => {
            e.preventDefault(); 
        });
    });
    const logoContainer = document.querySelector('.designer-logo-container');
    if (logoContainer) {
        logoContainer.addEventListener('click', function(e) {
            if (window.innerWidth <= 768) {
                e.stopPropagation();
                this.classList.toggle('active');
            }
        });
    }
    document.addEventListener('click', () => {
        const logo = document.querySelector('.designer-logo-container');
        if (logo && logo.classList.contains('active')) {
            logo.classList.remove('active');
        }
    });
});
window.checkCode = function(bookUrl, correctCode) {
    if (document.getElementById('custom-code-modal')) return;
    const modal = document.createElement('div');
    modal.id = 'custom-code-modal';
    modal.innerHTML = `
        <div class="code-modal-content">
            <h3>Введите код для чтения книги</h3>
            <input type="text" id="book-secret-code" placeholder="Ваш код доступа..." autocomplete="off">
            <div class="code-modal-buttons">
                <button id="code-btn-ok">ОК</button>
                <button id="code-btn-cancel">Отмена</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    const inputField = document.getElementById('book-secret-code');
    inputField.focus();
    const verify = () => {
        let userCode = inputField.value.trim();
        if (userCode.toUpperCase() === correctCode.toUpperCase()) {
            modal.remove();
            window.location.href = bookUrl;
        } else {
            alert("Неверный код доступа. Чтение заблокировано.");
            inputField.value = '';
            inputField.focus();
        }
    };
    document.getElementById('code-btn-ok').addEventListener('click', verify);
    document.getElementById('code-btn-cancel').addEventListener('click', () => { modal.remove(); });
    inputField.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); verify(); }
        if (e.key === 'Escape') { modal.remove(); }
    });
};
