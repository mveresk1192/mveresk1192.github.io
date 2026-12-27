document.addEventListener('DOMContentLoaded', () => {
    const encryptedPayloadEl = document.getElementById('encrypted-book-payload');
    if (encryptedPayloadEl) {
        document.querySelectorAll('.toc-item, .poem-title').forEach(item => {
            item.addEventListener('click', (e) => {
                if (!window.isBookUnlocked) {
                    e.stopImmediatePropagation();
                    e.preventDefault();
                    window.openBookUnlockModal();
                }
            }, true);
        });
        window.openBookUnlockModal();
    } else {
        initBookNavigation();
    }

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
window.isBookUnlocked = false;
let activeBookPassword = null;

function base64ToBytes(base64) {
    const binString = atob(base64);
    return Uint8Array.from(binString, (m) => m.codePointAt(0));
}

async function deriveCryptoKey(password, saltBytes) {
    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
        "raw",
        enc.encode(password.trim().toUpperCase()),
        { name: "PBKDF2" },
        false,
        ["deriveKey"]
    );
    return window.crypto.subtle.deriveKey(
        {
            name: "PBKDF2",
            salt: saltBytes,
            iterations: 100000,
            hash: "SHA-256"
        },
        keyMaterial,
        { name: "AES-GCM", length: 256 },
        false,
        ["decrypt"]
    );
}

async function decryptPayload(payloadObj, password) {
    const salt = base64ToBytes(payloadObj.salt);
    const iv = base64ToBytes(payloadObj.iv);
    const ciphertext = base64ToBytes(payloadObj.data);
    const key = await deriveCryptoKey(password, salt);
    return window.crypto.subtle.decrypt(
        { name: "AES-GCM", iv: iv },
        key,
        ciphertext
    );
}

async function renderEncryptedCanvases(password) {
    const canvases = document.querySelectorAll('canvas.encrypted-page-canvas');
    for (const canvas of canvases) {
        const encSrc = canvas.getAttribute('data-enc-src');
        if (!encSrc) continue;
        try {
            const response = await fetch(encSrc);
            if (!response.ok) continue;
            const payload = await response.json();
            const imgBuffer = await decryptPayload(payload, password);
            const blob = new Blob([imgBuffer], { type: 'image/jpeg' });
            const url = URL.createObjectURL(blob);

            const img = new Image();
            img.onload = () => {
                canvas.width = img.naturalWidth;
                canvas.height = img.naturalHeight;
                canvas.style.maxWidth = '100%';
                canvas.style.maxHeight = '80vh';
                canvas.style.width = 'auto';
                canvas.style.height = 'auto';
                canvas.style.display = 'block';
                canvas.style.margin = '0 auto';
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                URL.revokeObjectURL(url);
            };
            img.src = url;
            canvas.addEventListener('contextmenu', e => e.preventDefault());
        } catch (err) {
            console.error("Ошибка загрузки страницы:", encSrc);
        }
    }
}
window.openBookUnlockModal = function() {
    if (document.getElementById('custom-code-modal') || window.isBookUnlocked) return;
    const modal = document.createElement('div');
    modal.id = 'custom-code-modal';
    modal.innerHTML = `
        <div class="code-modal-content">
            <h3>Введите код для чтения книги</h3>
            <input type="text" id="book-secret-code" placeholder="Ваш код доступа..." autocomplete="off">
            <div class="code-modal-buttons">
                <button id="code-btn-ok">ОК</button>
                <button id="code-btn-cancel">На главную</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    const inputField = document.getElementById('book-secret-code');
    inputField.focus();

    const verify = async () => {
        const userCode = inputField.value.trim();
        if (!userCode) return;

        const payloadEl = document.getElementById('encrypted-book-payload');
        if (!payloadEl) return;

        try {
            const payloadObj = JSON.parse(payloadEl.textContent);
            const decryptedBuffer = await decryptPayload(payloadObj, userCode);
            const decoder = new TextDecoder("utf-8");
            const htmlContent = decoder.decode(decryptedBuffer);

            window.isBookUnlocked = true;
            activeBookPassword = userCode;
            const bookContent = document.getElementById('book_content');
            bookContent.innerHTML = htmlContent;
            modal.remove();

            initBookNavigation();
            await renderEncryptedCanvases(activeBookPassword);
        } catch (e) {
            alert("Неверный код доступа. Чтение заблокировано.");
            inputField.value = '';
            inputField.focus();
        }
    };

    document.getElementById('code-btn-ok').addEventListener('click', verify);
    document.getElementById('code-btn-cancel').addEventListener('click', () => {
        window.location.href = 'index.html';
    });
    inputField.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); verify(); }
        if (e.key === 'Escape') { window.location.href = 'index.html'; }
    });
};

function initBookNavigation() {
    let lastClickedTocItem = null;
    const allTocItems = document.querySelectorAll('.toc-item');
    allTocItems.forEach(item => {
        item.addEventListener('click', function() {
            lastClickedTocItem = this;
        });
    });

    const allPoems = document.querySelectorAll('.poem-block');
    allPoems.forEach(poem => {
        if (poem.querySelector('.back-to-toc')) return;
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
        const hasMedia = container.querySelector('img') || container.querySelector('canvas');
        if (hasMedia && !container.classList.contains('poem-block') && !container.id.includes('epigraph')) {
            container.style.display = 'none';
            container.style.flexDirection = 'column';
            container.style.alignItems = 'center';
            if (!container.querySelector('.back-to-toc')) {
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
        }
    });

    window.showPoem = function(poemId) {
        if (!window.isBookUnlocked && document.getElementById('encrypted-book-payload')) {
            window.openBookUnlockModal();
            return;
        }
        const bookContent = document.getElementById('book_content');
        if (bookContent) {
            const containers = bookContent.children;
            for (let i = 0; i < containers.length; i++) {
                containers[i].style.setProperty('display', 'none', 'important');
            }
            const targetPoem = document.getElementById(poemId);
            if (targetPoem) {
                if (targetPoem.querySelector('img') || targetPoem.querySelector('canvas')) {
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
}
// ========================================================
// ЗАЩИЩЁННОЕ ВОСПРОИЗВЕДЕНИЕ АУДИО (БЕЗ ПРЯМЫХ ССЫЛОК)
// ========================================================
document.addEventListener('DOMContentLoaded', () => {
    const STREAM_KEY = new TextEncoder().encode("MVeresk1192_AudioStream_Shield_2026");
    const protectedAudios = document.querySelectorAll('audio.protected-audio');

    protectedAudios.forEach(audio => {
        const streamUrl = audio.getAttribute('data-stream');
        if (!streamUrl) return;

        let isLoaded = false;
        let isLoading = false;

        const loadAndPlay = async (e) => {
            if (isLoaded || isLoading) return;
            if (e) e.preventDefault();
            isLoading = true;

            try {
                const response = await fetch(streamUrl);
                if (!response.ok) throw new Error("Ошибка загрузки трека");
                const buffer = await response.arrayBuffer();
                const bytes = new Uint8Array(buffer);

                const keyLen = STREAM_KEY.length;
                for (let i = 0; i < bytes.length; i++) {
                    bytes[i] ^= STREAM_KEY[i % keyLen];
                }

                const blob = new Blob([bytes], { type: 'audio/mpeg' });
                const blobUrl = URL.createObjectURL(blob);

                audio.src = blobUrl;
                isLoaded = true;
                isLoading = false;

                await audio.play();
                setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
            } catch (err) {
                isLoading = false;
                console.error("Не удалось воспроизвести аудио:", err);
            }
        };

        audio.addEventListener('play', loadAndPlay);
        audio.addEventListener('click', (e) => {
            if (!isLoaded) loadAndPlay(e);
        });
    });
});
