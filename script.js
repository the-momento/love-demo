// === 1. CẤU HÌNH FIREBASE & CLOUDINARY ===
const firebaseConfig = {
  apiKey: "AIzaSyAjjvWJQSGETmNqJMriJZp7x7EHwd9R18",
  authDomain: "kyniem-21bd1.firebaseapp.com",
  projectId: "kyniem-21bd1",
  storageBucket: "kyniem-21bd1.firebasestorage.app",
  messagingSenderId: "716715878267",
  appId: "1:716715878267:web:a827038cd2f29082eb7fde",
  measurementId: "G-NJED74H3QG"
};

const CLOUDINARY_CLOUD_NAME = "r4j878km";
const CLOUDINARY_UPLOAD_PRESET = "kyniem";
let activeAdminPin = "";
const DELETE_WORKER_URL = "https://xoa-anh-kyniem.the-momento.workers.dev";

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// === XÁC ĐỊNH MÃ LINK RIÊNG (?id=...) ===
const urlParams = new URLSearchParams(window.location.search);
let currentRoomId = (urlParams.get('id') || '').trim();
const roomRef = currentRoomId ? db.collection('rooms').doc(currentRoomId) : null;
const memoriesCol = roomRef ? roomRef.collection('memories') : null;

// === CẤU HÌNH 4 LỚP ĐA MẪU (PURPOSE / TIER / SKIN / FORMAT) ===
let currentRoomConfig = {
  purpose: 'love',   // 'love' | 'friends' | 'family'
  tier: 'basic',     // 'basic' | 'married' | 'baby'
  skin: 'minimal'    // 1 trong 13 giao diện độc bản
};

function applyRoomConfig(rawData = {}) {
  const validSkins = [
    'minimal', 'vibrant', 'polaroid', 'cinema', 'pastel',
    'newspaper', 'sunset', 'botanical', 'royal', 'grid',
    'gallery', 'square', 'magazine'
  ];
  currentRoomConfig = {
    purpose: ['love', 'friends', 'family', 'personal'].includes(rawData.purpose) ? rawData.purpose : 'love',
    tier: ['basic', 'married', 'baby', 'extended'].includes(rawData.tier) ? rawData.tier : 'basic',
    skin: validSkins.includes(rawData.skin) ? rawData.skin : 'minimal',
    customCoverTitle: (rawData.customCoverTitle || '').trim(),
    customHeroTitle: (rawData.customHeroTitle || '').trim()
  };
  document.body.setAttribute('data-purpose', currentRoomConfig.purpose);
  document.body.setAttribute('data-tier', currentRoomConfig.tier);
  document.body.setAttribute('data-skin', currentRoomConfig.skin);

      // Chỉ đổi 6 logo tròn khi đang mở link phòng kỷ niệm (?id=...), trang chủ giữ nguyên logo.png
  if (typeof currentRoomId !== 'undefined' && currentRoomId) {
    let logoFile = 'logo/yeu.png';
    if (currentRoomConfig.purpose === 'friends') logoFile = 'logo/fr.png';
    else if (currentRoomConfig.purpose === 'personal') logoFile = 'logo/me.png';
    else if (currentRoomConfig.purpose === 'family') {
      if (currentRoomConfig.tier === 'baby') logoFile = 'logo/be.png';
      else if (currentRoomConfig.tier === 'extended') logoFile = 'logo/biggd.png';
      else logoFile = 'logo/gdnho.png';
    }
    document.querySelectorAll("link[rel*='icon']").forEach((el) => el.remove());
    const newFav = document.createElement('link');
    newFav.rel = 'icon';
    newFav.type = 'image/png';
    newFav.href = logoFile + '?v=3';
    document.head.appendChild(newFav);
  }
}
applyRoomConfig();
function createRoomSlug(n1, n2) {
  const clean = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const rand = Math.random().toString(36).substring(2, 6);
  return (clean(n1) + '-' + clean(n2) + '-' + rand).replace(/^-+/, '');
}

// === 2. TRANG BÌA & NHẠC NỀN ===
const cover = document.getElementById('cover');
const openButton = document.getElementById('openButton');
const memories = document.getElementById('memories');
const bgMusic = document.getElementById('bgMusic');
const musicButton = document.getElementById('musicButton');

let currentMusicUrl = 'audio/music.mp3';
let isMusicPlaying = false;

function setMusicIcon(isPlaying) {
  musicButton.textContent = isPlaying ? '🔊' : '🔇';
  musicButton.setAttribute('aria-label', isPlaying ? 'Tắt nhạc' : 'Bật nhạc');
}

function playBackgroundMusic() {
  if (!bgMusic.src) bgMusic.src = currentMusicUrl;
  bgMusic.play().then(() => {
    isMusicPlaying = true;
    setMusicIcon(true);
  }).catch(() => {
    isMusicPlaying = false;
    setMusicIcon(false);
  });
}

function toggleMusic() {
  if (isMusicPlaying) {
    bgMusic.pause();
    isMusicPlaying = false;
    setMusicIcon(false);
  } else {
    playBackgroundMusic();
  }
}

const PURPOSE_TEMPLATES = {
  love: {
    icon: '♥',
    eyebrow: 'GÓC NHỎ KỶ NIỆM',
    coverTitle: 'Little Moments,<br><em>Bigger Love.</em>',
    coverTag: 'DÀNH RIÊNG CHO HAI ĐỨA MÌNH',
    heroEyebrow: 'OUR LITTLE STORY',
    heroTitle: 'Vài <em>kỷ niệm</em> của hai đứa nhóc',
    ending: 'Vẫn còn rất nhiều chương đẹp phía trước... ♥'
  },
  friends: {
    icon: '✦',
    eyebrow: 'GÓC THANH XUÂN & LƯU BÚT',
    coverTitle: 'Good Times,<br><em>Crazy Friends.</em>',
    coverTag: 'LƯU GIỮ THANH XUÂN CÙNG NHAU',
    heroEyebrow: 'OUR FRIENDSHIP ARCHIVE',
    heroTitle: 'Những <em>khoảnh khắc</em> không thể quên',
    ending: 'Thanh xuân rực rỡ nhất là khi có nhau... ✦'
  },
  family: {
    icon: '⌂',
    eyebrow: 'NHẬT KÝ TỔ ẤM NHỎ',
    coverTitle: 'Our Home,<br><em>Our Little World.</em>',
    coverTag: 'HÀNH TRÌNH YÊU THƯƠNG CỦA GIA ĐÌNH',
    heroEyebrow: 'OUR FAMILY CHRONICLE',
        heroTitle: 'Từng <em>dấu chân</em> lớn khôn mỗi ngày',
    ending: 'Gia đình là nơi bình yên nhất để trở về... ⌂'
  },
  personal: {
    icon: '◈',
    eyebrow: 'NHẬT KÝ THANH XUÂN CÁ NHÂN',
    coverTitle: 'Every <em>chapter</em> of me',
    coverTag: 'LƯU GIỮ TỪNG MẢNH GHÉP CỦA RIÊNG TÔI',
    heroEyebrow: 'MY PERSONAL ARCHIVE',
    heroTitle: 'Góc <em>kỷ niệm</em> của tôi',
    ending: 'Mỗi ngày trôi qua đều là một chương đáng nhớ... ◈'
  }
};

function applyPurposeTexts() {
  const p = (typeof currentRoomConfig !== 'undefined' && currentRoomConfig.purpose) || 'love';
  const customCover = (typeof currentRoomConfig !== 'undefined' && currentRoomConfig.customCoverTitle) || '';
  const customHero = (typeof currentRoomConfig !== 'undefined' && currentRoomConfig.customHeroTitle) || '';

  const tpl = PURPOSE_TEMPLATES[p] || PURPOSE_TEMPLATES.love;
  const setHtml = (sel, val) => { const el = document.querySelector(sel); if (el) el.innerHTML = val; };
  const setText = (sel, val) => { const el = document.querySelector(sel); if (el) el.textContent = val; };
  setText('.eyebrow', tpl.eyebrow);
  if (!customCover) setHtml('.cover-title', tpl.coverTitle);
  setText('.cover-footer-tag', tpl.coverTag);
  setText('.hero-eyebrow', tpl.heroEyebrow);
  if (!customHero) setHtml('.memories-title', tpl.heroTitle);
  setText('.ending', tpl.ending);
}


function applyCoupleNames(name1, name2) {
  applyPurposeTexts();
  const p = (typeof currentRoomConfig !== 'undefined' && currentRoomConfig.purpose) || 'love';
  const topbarNamesEl = document.querySelector('.topbar-names');
  if (!topbarNamesEl) return;

  if (p === 'personal') {
    topbarNamesEl.innerHTML = '';
    const nameSpan = document.createElement('span');
    nameSpan.textContent = name1 || '';
    topbarNamesEl.appendChild(nameSpan);
    document.title = (name1 || 'My Space') + ' — The Momento';
    return;
  }
   const tpl = PURPOSE_TEMPLATES[p] || PURPOSE_TEMPLATES.love;
  if (name1 && name2) {
    topbarNamesEl.innerHTML = '';
    topbarNamesEl.appendChild(document.createTextNode(name1 + ' '));
    const iconSpan = document.createElement('span');
    iconSpan.textContent = tpl.icon;
    topbarNamesEl.appendChild(iconSpan);
    topbarNamesEl.appendChild(document.createTextNode(' ' + name2));
    document.title = name1 + ' ' + tpl.icon + ' ' + name2 + ' – The Momento';
  } else if (name1) {
    topbarNamesEl.innerHTML = '';
    topbarNamesEl.appendChild(document.createTextNode(name1));
    document.title = name1 + ' – The Momento';
  }
}


function enterStoryScreen() {
  cover.classList.add('opened');
  document.body.classList.add('story-open');
  memories.classList.add('visible');
  memories.setAttribute('aria-hidden', 'false');
  playBackgroundMusic();
  setTimeout(() => { cover.style.display = 'none'; }, 950);
}

// === POPUP KHỞI TẠO TRANG KỶ NIỆM LÃNG MẠN ===
const setupBackdrop = document.createElement('div');
setupBackdrop.className = 'modal-backdrop';

const setupBox = document.createElement('div');
setupBox.className = 'modal-box setup-modal-box';
setupBox.innerHTML =
  '<div class="modal-header" style="justify-content:center;position:relative;margin-bottom:2px;">' +
    '<h3 style="font-size:20px;color:var(--th-accent);" id="setupModalTitle">Khởi tạo kỷ niệm</h3>' +
   '<button type="button" class="modal-close" id="closeSetupBtn" style="position:absolute;right:-4px;top:-4px;" aria-label="Đóng">&times;</button>' +
  '</div>' +
  '<p class="setup-subtitle" id="setupModalSub">Chọn mục đích không gian lưu trữ của bạn:</p>' +
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px;" id="purposePicker">' +
    '<button type="button" class="purpose-opt active" data-val="love" style="padding:8px 4px;border-radius:10px;border:1.5px solid var(--th-accent);background:var(--th-soft);color:var(--th-accent);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;">Tình yêu</button>' +
    '<button type="button" class="purpose-opt" data-val="friends" style="padding:8px 4px;border-radius:10px;border:1px solid var(--th-border);background:var(--th-card);color:var(--th-text);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;">Bạn bè</button>' +
    '<button type="button" class="purpose-opt" data-val="family" style="padding:8px 4px;border-radius:10px;border:1px solid var(--th-border);background:var(--th-card);color:var(--th-text);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;">Gia đình</button>' +
  '</div>' +
  '<div id="familySubPicker" style="display:none;grid-template-columns:repeat(3,1fr);gap:5px;margin-bottom:14px;padding:6px;border-radius:10px;background:var(--th-soft);border:1px dashed var(--th-border);">' +
    '<button type="button" class="fam-sub-opt active" data-tier="married" style="padding:6px 4px;border-radius:8px;border:1.5px solid var(--th-accent);background:var(--th-card);color:var(--th-accent);font:inherit;font-size:11.5px;font-weight:600;cursor:pointer;">Tổ ấm nhỏ</button>' +
    '<button type="button" class="fam-sub-opt" data-tier="baby" style="padding:6px 4px;border-radius:8px;border:1px solid transparent;background:transparent;color:var(--th-text);font:inherit;font-size:11.5px;font-weight:600;cursor:pointer;">Nhật ký Bé</button>' +
    '<button type="button" class="fam-sub-opt" data-tier="extended" style="padding:6px 4px;border-radius:8px;border:1px solid transparent;background:transparent;color:var(--th-text);font:inherit;font-size:11.5px;font-weight:600;cursor:pointer;">Đại gia đình</button>' +
  '</div>' +
  '<form id="setupCoupleForm">' +
    '<div class="form-group"><label id="setupLabel1">Tên của bạn</label><input type="text" id="setupName1" placeholder="Ví dụ: Minh Anh" required /></div>' +
    '<div class="form-group"><label id="setupLabel2">Tên người ấy</label><input type="text" id="setupName2" placeholder="Ví dụ: Hoàng Nam" required /></div>' +
    '<div class="form-group"><label>Mật khẩu quản trị riêng</label><input type="password" id="setupPinInput" placeholder="Dùng để thêm/xóa bài, đổi nhạc & ngày..." required /></div>' +
    '<button type="submit" class="submit-btn" id="setupSubmitBtn">Tạo không gian kỷ niệm</button>' +
  '</form>' +
  '<div class="status-msg" id="setupStatusMsg"></div>';

setupBackdrop.appendChild(setupBox);
document.body.appendChild(setupBackdrop);

function updateSetupFormByMode() {
  const val = currentRoomConfig.purpose;
  const tierVal = currentRoomConfig.tier;
  const l1 = document.getElementById('setupLabel1'), i1 = document.getElementById('setupName1');
  const l2 = document.getElementById('setupLabel2'), i2 = document.getElementById('setupName2');
  const title = document.getElementById('setupModalTitle');
  const famBox = document.getElementById('familySubPicker');

  famBox.style.display = (val === 'family') ? 'grid' : 'none';
    const setupForm = document.getElementById('setupCoupleForm');
  [famBox, setupForm].forEach((el) => {
    if (!el || el.style.display === 'none') return;
    el.classList.remove('setup-tab-smooth');
    void el.offsetWidth;
    el.classList.add('setup-tab-smooth');
  });


  if (val === 'family') {
    if (tierVal === 'baby') {
      title.textContent = 'Khởi tạo Nhật ký của Bé';
      l1.textContent = 'Tên Bé (hoặc Biệt danh)'; i1.placeholder = 'Ví dụ: Bé Bắp (Minh Khôi)';
      l2.textContent = 'Bố Mẹ / Gia đình'; i2.placeholder = 'Ví dụ: Bố Nam & Mẹ Lan';
    } else if (tierVal === 'extended') {
      title.textContent = 'Khởi tạo Đại gia đình';
      l1.textContent = 'Tên Gia đình / Dòng họ'; i1.placeholder = 'Ví dụ: Đại Gia Đình Nội Ngoại';
      l2.textContent = 'Thế hệ / Kỷ niệm'; i2.placeholder = 'Ví dụ: Sum Họp Yêu Thương';
    } else {
      title.textContent = 'Khởi tạo Tổ ấm Gia đình';
      l1.textContent = 'Tên Chồng / Bố'; i1.placeholder = 'Ví dụ: Gia Đình Hoàng Nam';
      l2.textContent = 'Tên Vợ / Tổ ấm'; i2.placeholder = 'Ví dụ: Tổ Ấm Minh Anh';
    }
  } else if (val === 'friends') {
    title.textContent = 'Khởi tạo góc Bạn bè';
    l1.textContent = 'Tên nhóm / Hội bạn'; i1.placeholder = 'Ví dụ: Hội Bạn Thân 12A1';
    l2.textContent = 'Niên khóa / Kỷ niệm'; i2.placeholder = 'Ví dụ: Thanh Xuân 2026';
  } else {
    title.textContent = 'Khởi tạo kỷ niệm';
    l1.textContent = 'Tên của bạn'; i1.placeholder = 'Ví dụ: Minh Anh';
    l2.textContent = 'Tên người ấy'; i2.placeholder = 'Ví dụ: Hoàng Nam';
  }
}

document.querySelectorAll('#purposePicker .purpose-opt').forEach(btn => {
  btn.addEventListener('click', () => {
    const val = btn.dataset.val;
    currentRoomConfig.purpose = val;
    currentRoomConfig.tier = (val === 'family') ? 'married' : 'basic';
    document.querySelectorAll('#purposePicker .purpose-opt').forEach(b => {
      const active = b === btn;
      b.style.border = active ? '1.5px solid var(--th-accent)' : '1px solid var(--th-border)';
      b.style.background = active ? 'var(--th-soft)' : 'var(--th-card)';
      b.style.color = active ? 'var(--th-accent)' : 'var(--th-text)';
    });
    document.querySelectorAll('#familySubPicker .fam-sub-opt').forEach((sb, idx) => {
      const active = idx === 0;
      sb.style.border = active ? '1.5px solid var(--th-accent)' : '1px solid transparent';
      sb.style.background = active ? 'var(--th-card)' : 'transparent';
      sb.style.color = active ? 'var(--th-accent)' : 'var(--th-text)';
    });
    updateSetupFormByMode();
  });
});

document.querySelectorAll('#familySubPicker .fam-sub-opt').forEach(subBtn => {
  subBtn.addEventListener('click', () => {
    currentRoomConfig.tier = subBtn.dataset.tier;
    document.querySelectorAll('#familySubPicker .fam-sub-opt').forEach(sb => {
      const active = sb === subBtn;
      sb.style.border = active ? '1.5px solid var(--th-accent)' : '1px solid transparent';
      sb.style.background = active ? 'var(--th-card)' : 'transparent';
      sb.style.color = active ? 'var(--th-accent)' : 'var(--th-text)';
    });
    updateSetupFormByMode();
  });
});


document.getElementById('closeSetupBtn').addEventListener('click', () => setupBackdrop.classList.remove('open'));


setupBackdrop.addEventListener('click', (e) => { if (e.target === setupBackdrop) setupBackdrop.classList.remove('open'); });

document.getElementById('setupCoupleForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const clean1 = document.getElementById('setupName1').value.trim();
  const clean2 = document.getElementById('setupName2').value.trim();
  const cleanPin = document.getElementById('setupPinInput').value.trim();
  const btn = document.getElementById('setupSubmitBtn');
  const msg = document.getElementById('setupStatusMsg');

  if (!clean1 || !clean2 || !cleanPin) return;
  const newId = createRoomSlug(clean1, clean2);

  btn.disabled = true;
  msg.textContent = '⏳ Đang tạo link kỷ niệm riêng...';

  try {
    await db.collection('rooms').doc(newId).set({
      name1: clean1,
      name2: clean2,
      adminPin: cleanPin,
       purpose: currentRoomConfig.purpose,
      tier: currentRoomConfig.tier,
      skin: currentRoomConfig.skin,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
          const newUrl = window.location.origin + window.location.pathname + '?id=' + encodeURIComponent(newId);
      setupBackdrop.classList.remove('open');
      setupBackdrop.style.display = 'none';

      // Tạo cửa sổ hiển thị Link + Mã QR + Tải QR + Chia sẻ trước khi vào trang
      const qrApiUrl = ['https://', 'api.', 'qrserver.com', '/v1/create-qr-code/?size=240x240&data='].join('') + encodeURIComponent(newUrl);
      const doneBackdrop = document.createElement('div');
      doneBackdrop.style.cssText = 'position:fixed;inset:0;z-index:999999;background:rgba(36,20,16,0.68);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:18px;animation:fadeIn .25s ease;';

      doneBackdrop.innerHTML =
        '<div style="width:100%;max-width:420px;background:rgba(255,253,251,0.97);border:1.5px solid #fff;border-radius:26px;padding:26px 22px;text-align:center;box-shadow:0 28px 70px rgba(140,62,42,0.35);color:#2d1e1b;font-family:inherit;position:relative;">' +
          '<div style="display:inline-block;padding:5px 14px;border-radius:999px;background:#ffe8de;color:#c94e2e;font-size:11.5px;font-weight:700;letter-spacing:.08em;margin-bottom:10px;">✦ KHỞI TẠO THÀNH CÔNG ✦</div>' +
          '<h3 style="margin:0 0 6px;font-size:21px;color:#2d1e1b;">Lưu lại không gian của bạn</h3>' +
          '<p style="margin:0 0 14px;font-size:13px;line-height:1.5;color:#7a5850;">Hãy <b>sao chép link</b> hoặc <b>tải mã QR</b> về máy ngay bây giờ để không bị thất lạc trang kỷ niệm nhé!</p>' +

          '<div style="background:#fff6f0;border:1.5px dashed rgba(217,93,57,0.45);border-radius:16px;padding:12px;margin-bottom:14px;">' +
            '<img id="createdQrImg" src="' + qrApiUrl + '" crossorigin="anonymous" alt="Mã QR" style="width:168px;height:168px;border-radius:12px;background:#fff;padding:6px;box-shadow:0 6px 18px rgba(0,0,0,0.08);display:block;margin:0 auto 10px;" />' +
            '<div style="display:flex;gap:6px;align-items:center;background:#fff;border:1px solid rgba(217,93,57,0.3);border-radius:10px;padding:6px 8px;">' +
              '<input id="createdLinkInput" type="text" readonly value="' + newUrl + '" style="flex:1;border:none;outline:none;font-size:12px;color:#4a332d;background:transparent;min-width:0;" />' +
              '<button type="button" id="copyCreatedLinkBtn" style="border:none;border-radius:8px;padding:7px 12px;background:#d95d39;color:#fff;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;">Copy link</button>' +
            '</div>' +
            '<div style="margin-top:8px;font-size:12px;color:#8f5b4a;">Mã PIN quản trị của bạn: <b style="color:#c94e2e;">' + cleanPin + '</b></div>' +
          '</div>' +

          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">' +
            '<button type="button" id="downloadCreatedQrBtn" style="padding:11px 10px;border-radius:12px;border:1.5px solid rgba(217,93,57,0.4);background:#fff;color:#b5482a;font-size:13px;font-weight:600;cursor:pointer;">⬇ Tải mã QR</button>' +
            '<button type="button" id="shareCreatedLinkBtn" style="padding:11px 10px;border-radius:12px;border:1.5px solid rgba(217,93,57,0.4);background:#fff;color:#b5482a;font-size:13px;font-weight:600;cursor:pointer;">↗ Chia sẻ</button>' +
          '</div>' +

          '<button type="button" id="enterCreatedRoomBtn" style="width:100%;padding:14px;border:none;border-radius:999px;background:linear-gradient(135deg,#d45835 0%,#e67653 50%,#c2465c 100%);color:#fff;font-size:14.5px;font-weight:700;cursor:pointer;box-shadow:0 10px 24px rgba(212,88,53,0.38);">Vào trang kỷ niệm của bạn →</button>' +
        '</div>';

      document.body.appendChild(doneBackdrop);

      // 1. Nút Copy Link
      document.getElementById('copyCreatedLinkBtn').addEventListener('click', async function () {
        try {
          await navigator.clipboard.writeText(newUrl);
        } catch (err) {
          const inp = document.getElementById('createdLinkInput');
          inp.select();
          document.execCommand('copy');
        }
        this.textContent = '✓ Đã copy!';
        this.style.background = '#2e8b57';
        setTimeout(() => { this.textContent = 'Copy link'; this.style.background = '#d95d39'; }, 2200);
      });

      // 2. Nút Tải mã QR về máy dạng ảnh PNG
      document.getElementById('downloadCreatedQrBtn').addEventListener('click', async function () {
        const oldText = this.textContent;
        this.textContent = 'Đang tải...';
        try {
          const res = await fetch(qrApiUrl);
          const blob = await res.blob();
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'QR-' + newId + '.png';
          document.body.appendChild(a);
          a.click();
          a.remove();
          this.textContent = '✓ Đã tải QR!';
        } catch (err) {
          window.open(qrApiUrl, '_blank');
          this.textContent = oldText;
        }
        setTimeout(() => { this.textContent = oldText; }, 2200);
      });

      // 3. Nút Chia sẻ nhanh
      document.getElementById('shareCreatedLinkBtn').addEventListener('click', async function () {
        if (navigator.share) {
          try {
            await navigator.share({
              title: 'Không gian kỷ niệm của ' + clean1 + ' & ' + clean2,
              text: 'Mở xem không gian kỷ niệm riêng của chúng mình nhé:',
              url: newUrl
            });
          } catch (e) {}
        } else {
          document.getElementById('copyCreatedLinkBtn').click();
          alert('Đã sao chép đường dẫn để bạn dán gửi qua Zalo / Messenger!');
        }
      });

      // 4. Nút Vào trang kỷ niệm của bạn
      document.getElementById('enterCreatedRoomBtn').addEventListener('click', function () {
        window.location.href = newUrl;
      });

  } catch (err) {
    msg.textContent = '❌ Lỗi tạo trang: ' + err.message;
    btn.disabled = false;
  }
});

openButton.addEventListener('click', () => {
  if (currentRoomId) {
    enterStoryScreen();
    return;
  }
  setupBackdrop.classList.add('open');
});
    
musicButton.addEventListener('click', toggleMusic);
setMusicIcon(false);
// === 3. ĐỒNG HỒ LẬT ĐẾM NGÀY YÊU & DÒNG THỜI GIAN ===
let currentStartDateStr = '2026-09-02T00:00';
const heroSection = document.querySelector('.hero');
const timelineEl = document.getElementById('timeline');

const counterBox = document.createElement('div');
counterBox.className = 'love-counter-box';
counterBox.innerHTML = [
  '<div class="love-counter-title">♥ Chúng mình đã bên nhau ♥</div>',
  '<div class="love-counter-grid">',
    '<div class="counter-unit"><div class="flip-card" id="fc-years"><div class="top">00</div><div class="bottom">00</div><div class="flap-top">00</div><div class="flap-bottom">00</div></div><span class="counter-label">Năm</span></div>',
    '<div class="counter-unit"><div class="flip-card" id="fc-months"><div class="top">00</div><div class="bottom">00</div><div class="flap-top">00</div><div class="flap-bottom">00</div></div><span class="counter-label">Tháng</span></div>',
    '<div class="counter-unit"><div class="flip-card" id="fc-days"><div class="top">00</div><div class="bottom">00</div><div class="flap-top">00</div><div class="flap-bottom">00</div></div><span class="counter-label">Ngày</span></div>',
    '<div class="counter-unit"><div class="flip-card" id="fc-hours"><div class="top">00</div><div class="bottom">00</div><div class="flap-top">00</div><div class="flap-bottom">00</div></div><span class="counter-label">Giờ</span></div>',
    '<div class="counter-unit"><div class="flip-card" id="fc-mins"><div class="top">00</div><div class="bottom">00</div><div class="flap-top">00</div><div class="flap-bottom">00</div></div><span class="counter-label">Phút</span></div>',
    '<div class="counter-unit"><div class="flip-card" id="fc-secs"><div class="top">00</div><div class="bottom">00</div><div class="flap-top">00</div><div class="flap-bottom">00</div></div><span class="counter-label">Giây</span></div>',
  '</div>',
  '<div class="love-total-days" id="loveTotalDays">Tổng cộng: 0 ngày</div>'
].join('');
heroSection.insertAdjacentElement('afterend', counterBox);

if (currentRoomId) {
  const shareBar = document.createElement('div');
  shareBar.className = 'share-bar-box';
  shareBar.innerHTML = [
    '<span class="share-link-text" id="shareLinkDisplay"></span>',
    '<div class="share-actions">',
      '<button type="button" class="share-action-btn" id="quickCopyBtn">Copy link</button>',
      '<button type="button" class="share-action-btn" id="downloadQrBtn">Tải QR</button>',
    '</div>'
  ].join('');
  counterBox.insertAdjacentElement('afterend', shareBar);

  const currentFullUrl = window.location.href;
  document.getElementById('shareLinkDisplay').textContent = currentFullUrl;

  const quickCopyBtn = document.getElementById('quickCopyBtn');
  quickCopyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(currentFullUrl).then(() => {
      quickCopyBtn.textContent = '✓ Đã copy';
      setTimeout(() => { quickCopyBtn.textContent = 'Copy link'; }, 2000);
    });
  });

  const downloadQrBtn = document.getElementById('downloadQrBtn');
  downloadQrBtn.addEventListener('click', async () => {
    downloadQrBtn.disabled = true;
    downloadQrBtn.textContent = 'Đang tạo...';
    try {
      const qrApi = 'https://' + ['api', 'qrserver', 'com'].join('.') + '/v1/create-qr-code/?size=600x600&margin=24&color=302b28&bgcolor=f7f1eb&data=' + encodeURIComponent(currentFullUrl);
      const res = await fetch(qrApi);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'QR-ky-niem-' + currentRoomId + '.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      alert('Không thể tải mã QR lúc này, vui lòng thử lại!');
    } finally {
      downloadQrBtn.disabled = false;
      downloadQrBtn.textContent = 'Tải QR';
    }
  });
}


const miniClock = document.createElement('div');
miniClock.className = 'mini-sticky-clock';
miniClock.innerHTML = '<span class="mini-label">♥ Bên nhau:</span><span class="mini-time" id="miniClockText">00 năm · 00 tháng · 00 ngày · 00:00:00</span>';
document.body.appendChild(miniClock);

function updateFlipCard(id, newVal) {
  const card = document.getElementById(id);
  if (!card) return;
  const top = card.querySelector('.top'), bottom = card.querySelector('.bottom');
  const flapTop = card.querySelector('.flap-top'), flapBottom = card.querySelector('.flap-bottom');
  const oldVal = top.textContent;
  if (oldVal === newVal) return;

  flapTop.textContent = oldVal;
  flapBottom.textContent = newVal;
  top.textContent = newVal;
  card.classList.remove('is-flipping');
  void card.offsetWidth;
  card.classList.add('is-flipping');
  setTimeout(() => { bottom.textContent = newVal; card.classList.remove('is-flipping'); }, 480);
}

function pad2(n) { return String(Math.max(0, n)).padStart(2, '0'); }

function tickLoveCounter() {
  const targetDate = new Date(currentStartDateStr), now = new Date();
  if (isNaN(targetDate.getTime())) return;

  const cfg = (typeof currentRoomConfig !== 'undefined' && currentRoomConfig) ? currentRoomConfig : { purpose: 'love', tier: 'basic' };

  const isCountdown = (cfg.purpose === 'friends' && Boolean(window.isCountdownRoom));
  const d1 = isCountdown ? now : targetDate;
  const d2 = isCountdown ? targetDate : now;
  const diffMs = Math.max(0, d2 - d1);

  let years = d2.getFullYear() - d1.getFullYear();
  let months = d2.getMonth() - d1.getMonth();
  let days = d2.getDate() - d1.getDate();
  let hours = d2.getHours() - d1.getHours();
  let mins = d2.getMinutes() - d1.getMinutes();
  let secs = d2.getSeconds() - d1.getSeconds();

  if (secs < 0) { secs += 60; mins--; }
  if (mins < 0) { mins += 60; hours--; }
  if (hours < 0) { hours += 24; days--; }
  if (days < 0) { days += new Date(d2.getFullYear(), d2.getMonth(), 0).getDate(); months--; }
  if (months < 0) { months += 12; years--; }
  if (years < 0) { years = months = days = hours = mins = secs = 0; }

  const yStr = pad2(years), moStr = pad2(months), dStr = pad2(days);
  const hStr = pad2(hours), miStr = pad2(mins), sStr = pad2(secs);

  updateFlipCard('fc-years', yStr); updateFlipCard('fc-months', moStr); updateFlipCard('fc-days', dStr);
  updateFlipCard('fc-hours', hStr); updateFlipCard('fc-mins', miStr); updateFlipCard('fc-secs', sStr);

  // Cập nhật tiêu đề & nhãn cột đồng hồ theo Mục đích & Giai đoạn
  const titleEl = document.querySelector('.love-counter-title, .counter-title');
  const firstUnitLabel = document.querySelector('.counter-unit:first-child .counter-label');
  const miniLabelEl = document.querySelector('.mini-sticky-clock .mini-label');

    let headerText = '♥ Chúng mình đã bên nhau ♥';
  let firstUnitText = 'Năm';
  let summaryPrefix = 'Tổng cộng ';
  let summaryMid = ' ngày kể từ ';

  if (cfg.tier === 'baby') {
    headerText = '⌂ Hành trình lớn khôn của Bé ⌂';
    firstUnitText = 'Tuổi';
    summaryPrefix = 'Bé đã chào đời được ';
    summaryMid = ' ngày kể từ ';
  } else if (cfg.purpose === 'family' || cfg.tier === 'married') {
    headerText = '⌂ Tổ ấm bên nhau ⌂';
    summaryPrefix = 'Gia đình hạnh phúc ';
    summaryMid = ' ngày kể từ ';
    } else if (cfg.purpose === 'friends') {
    headerText = isCountdown ? '✦ Đếm ngược tới sự kiện ✦' : '✦ Thanh xuân bên nhau ✦';
    summaryPrefix = isCountdown ? 'Còn ' : 'Cùng nhau lưu giữ ';
    summaryMid = isCountdown ? ' ngày nữa tới ' : ' ngày thanh xuân từ ';
  } else if (cfg.purpose === 'personal') {
    headerText = '◈ NHẬT KÝ CỦA RIÊNG TÔI ◈';
    summaryPrefix = 'Từng khoảnh khắc tròn ';
    summaryMid = ' ngày kể từ ';
  }



  if (titleEl) titleEl.textContent = headerText;
  if (firstUnitLabel) firstUnitLabel.textContent = firstUnitText;
  if (miniLabelEl) miniLabelEl.textContent = headerText;

  const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const totalEl = document.getElementById('loveTotalDays');
  const dateLabel = targetDate.getDate() + '/' + (targetDate.getMonth() + 1) + '/' + targetDate.getFullYear();
  if (totalEl) totalEl.textContent = summaryPrefix + totalDays.toLocaleString('vi-VN') + summaryMid + dateLabel;

  const miniText = document.getElementById('miniClockText');
  const unitName = (cfg.tier === 'baby') ? ' tuổi · ' : ' năm · ';
  if (miniText) miniText.textContent = yStr + unitName + moStr + ' tháng · ' + dStr + ' ngày · ' + hStr + ':' + miStr + ':' + sStr;
}


setInterval(tickLoveCounter, 1000);
tickLoveCounter();

window.addEventListener('scroll', () => {
  const rect = counterBox.getBoundingClientRect();
  counterBox.classList.toggle('docked', rect.bottom < 70);
  miniClock.classList.toggle('visible', rect.bottom < 70);
});

// === 4. LIGHTBOX LƯỚT NGANG & ĐỒNG BỘ DỮ LIỆU TỪNG LINK ===
const cardObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => { if (entry.isIntersecting) entry.target.classList.add('in-view'); });
}, { threshold: 0.12 });

const pinSessionKey = 'admin_unlocked_' + (currentRoomId || 'root');
const pinValSessionKey = 'admin_pin_val_' + (currentRoomId || 'root');

function checkAdminPin(inputPin) {
  if (!activeAdminPin) return false;
  return sessionStorage.getItem(pinSessionKey) === 'true' || inputPin === activeAdminPin;
}

function formatMilestoneDate(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) return parts[2] + ' . ' + parts[1] + ' . ' + parts[0];
  return dateStr;
}

// Tạo Lightbox xem lướt ngang
const lbBackdrop = document.createElement('div');
lbBackdrop.className = 'lb-backdrop';
lbBackdrop.innerHTML =
  '<div class="lb-header"><span id="lbCounter">1 / 1</span><button type="button" class="lb-close" id="lbCloseBtn">✕</button></div>' +
  '<button type="button" class="lb-nav-btn lb-prev" id="lbPrevBtn">‹</button>' +
  '<div class="lb-track" id="lbTrack"></div>' +
  '<button type="button" class="lb-nav-btn lb-next" id="lbNextBtn">›</button>' +
  '<div style="height:18px;"></div>';
document.body.appendChild(lbBackdrop);

const lbTrack = document.getElementById('lbTrack');
const lbCounter = document.getElementById('lbCounter');

function updateActiveSlideState(activeIndex) {
  const slides = lbTrack.querySelectorAll('.lb-slide');
  slides.forEach((s, i) => {
    s.classList.toggle('active-slide', i === activeIndex);
  });
  if (slides.length > 0) {
    lbCounter.textContent = (activeIndex + 1) + ' / ' + slides.length;
  }
}

function openMediaLightbox(mediaList, mainTitle, startIndex) {
  lbTrack.innerHTML = '';
  mediaList.forEach((m, idx) => {
    const slide = document.createElement('div');
    slide.className = 'lb-slide' + (idx === startIndex ? ' active-slide' : '');
    if (m.type === 'video') {
      const v = document.createElement('video');
      v.src = m.url; v.controls = true; v.playsInline = true;
      slide.appendChild(v);
    } else {
      const img = document.createElement('img');
      img.src = m.url;
      slide.appendChild(img);
    }
    if (mainTitle || m.note) {
      const cap = document.createElement('div');
      cap.className = 'lb-caption-box';
      if (mainTitle) {
        const t = document.createElement('div');
        t.className = 'lb-main-title'; t.textContent = mainTitle;
        cap.appendChild(t);
      }
      if (m.note) {
        const n = document.createElement('div');
        n.className = 'lb-item-note'; n.textContent = m.note;
        cap.appendChild(n);
      }
      slide.appendChild(cap);
    }
    lbTrack.appendChild(slide);
  });

  lbBackdrop.classList.add('open');
  lbCounter.textContent = (startIndex + 1) + ' / ' + mediaList.length;

  setTimeout(() => {
    const slideWidth = lbTrack.clientWidth || window.innerWidth;
    lbTrack.style.scrollBehavior = 'auto';
    lbTrack.scrollLeft = startIndex * slideWidth;
    updateActiveSlideState(startIndex);
    lbBackdrop.classList.add('visible');
    setTimeout(() => { lbTrack.style.scrollBehavior = 'smooth'; }, 50);
  }, 20);
}

function closeMediaLightbox() {
  lbBackdrop.classList.remove('visible');
  lbTrack.querySelectorAll('video').forEach((v) => v.pause());
  setTimeout(() => lbBackdrop.classList.remove('open'), 320);
}

lbTrack.addEventListener('scroll', () => {
  const slideWidth = lbTrack.clientWidth || window.innerWidth;
  const idx = Math.round(lbTrack.scrollLeft / Math.max(1, slideWidth));
  updateActiveSlideState(idx);
});

document.getElementById('lbCloseBtn').addEventListener('click', closeMediaLightbox);
lbBackdrop.addEventListener('click', (e) => { if (e.target === lbBackdrop) closeMediaLightbox(); });
document.getElementById('lbPrevBtn').addEventListener('click', () => {
  const slideWidth = lbTrack.clientWidth || window.innerWidth;
  lbTrack.scrollBy({ left: -slideWidth, behavior: 'smooth' });
});
document.getElementById('lbNextBtn').addEventListener('click', () => {
  const slideWidth = lbTrack.clientWidth || window.innerWidth;
  lbTrack.scrollBy({ left: slideWidth, behavior: 'smooth' });
});



let currentBgImageUrl = '';
let currentBgPublicId = '';
let currentBgOpacity = 25;
let isHighQualityRoom = false;

function applyCustomBackground(url, opacityPercent) {
  const bgLayer = document.getElementById('custom-bg-layer');
  currentBgImageUrl = url || '';
  currentBgOpacity = (opacityPercent !== undefined && opacityPercent !== null) ? Number(opacityPercent) : 25;

  if (bgLayer) {
    if (currentBgImageUrl) {
      bgLayer.style.backgroundImage = "url('" + currentBgImageUrl + "')";
      document.body.classList.add('has-custom-bg');
    } else {
      bgLayer.style.backgroundImage = 'none';
      document.body.classList.remove('has-custom-bg');
    }
    bgLayer.style.opacity = (currentBgOpacity / 100).toFixed(2);
  }
}

if (roomRef) {
  roomRef.onSnapshot((doc) => {
    if (!doc.exists) {
      alert('Đường link kỷ niệm này không tồn tại! Đang quay về trang gốc.');
      window.location.href = window.location.origin + window.location.pathname;
      return;
    }
    const data = doc.data();
    if (data.adminPin) activeAdminPin = data.adminPin;
    isHighQualityRoom = Boolean(data.highQuality);
    applyRoomConfig(data);
      if (data.name1) applyCoupleNames(data.name1, data.name2 || '');
    if (data.startDate) { currentStartDateStr = data.startDate; tickLoveCounter(); }
    if (data.musicUrl && data.musicUrl !== currentMusicUrl) {
      currentMusicUrl = data.musicUrl;
      const wasPlaying = isMusicPlaying;
      bgMusic.src = currentMusicUrl;
      if (wasPlaying) playBackgroundMusic();
    }
    currentBgPublicId = data.bgPublicId || '';
    applyCustomBackground(data.bgImage, data.bgOpacity);
  });


  let sortDirection = 'asc'; // 'asc': Cũ nhất -> Mới nhất | 'desc': Mới nhất -> Cũ nhất
  let cachedDocs = new Array();

  const sortBar = document.createElement('div');
  sortBar.className = 'timeline-sort-bar';
  sortBar.innerHTML = '<button type="button" class="sort-toggle-btn" id="toggleSortBtn">⇅ Sắp xếp: Cũ nhất → Mới nhất</button>';
  timelineEl.insertAdjacentElement('beforebegin', sortBar);

  function renderSortedTimeline() {
    timelineEl.innerHTML = '';
    if (cachedDocs.length === 0) {
      timelineEl.innerHTML = '<div class="empty-state">Chưa có kỷ niệm nào. Bấm nút <strong>+</strong> ở góc trái dưới để thêm khoảnh khắc đầu tiên nhé!</div>';
      return;
    }

    const sorted = cachedDocs.slice().sort((a, b) => {
      const dA = a.data.milestoneDate || '9999-12-31';
      const dB = b.data.milestoneDate || '9999-12-31';
      if (dA !== dB) {
        return sortDirection === 'asc' ? dA.localeCompare(dB) : dB.localeCompare(dA);
      }
      const tA = a.data.createdAt ? a.data.createdAt.toMillis() : 0;
      const tB = b.data.createdAt ? b.data.createdAt.toMillis() : 0;
      return sortDirection === 'asc' ? tA - tB : tB - tA;
    });

      sorted.forEach(({ id, data: item }, index) => {
      const card = document.createElement('article');
      card.className = 'memory-card';
      card.setAttribute('data-id', id);
      card.setAttribute('data-chapter', String(index + 1).padStart(2, '0'));


      if (item.milestoneDate) {
        const dateTag = document.createElement('div');
        dateTag.className = 'memory-date-tag';
        dateTag.textContent = formatMilestoneDate(item.milestoneDate);
        card.appendChild(dateTag);
      }

      const actions = document.createElement('div');
      actions.className = 'card-action-group';

      const editBtn = document.createElement('button');
      editBtn.type = 'button'; editBtn.className = 'card-action-btn edit'; editBtn.title = 'Sửa mốc kỷ niệm này'; editBtn.textContent = '✎';
      editBtn.addEventListener('click', () => {
        if (window.openEditMilestoneModal) window.openEditMilestoneModal(id, item);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button'; delBtn.className = 'card-action-btn del'; delBtn.title = 'Xóa bài này'; delBtn.textContent = '✕';
      delBtn.addEventListener('click', async () => {
        let pin = sessionStorage.getItem(pinValSessionKey);
        if (!pin) {
          pin = prompt('Nhập mật khẩu quản trị để xóa vĩnh viễn:');
          if (pin === null) return;
          if (!activeAdminPin || pin !== activeAdminPin) { alert('Sai mật khẩu!'); return; }
          sessionStorage.setItem(pinSessionKey, 'true');
          sessionStorage.setItem(pinValSessionKey, pin);
        } else if (!confirm('Bạn chắc chắn muốn xóa vĩnh viễn bài kỷ niệm này?')) return;

        delBtn.disabled = true; delBtn.textContent = '⏳';
        try {
          if (Array.isArray(item.media) && item.media.some(m => m.publicId)) {
            const res = await fetch(DELETE_WORKER_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ pin: pin, items: item.media, roomId: currentRoomId })
            });
            if (!res.ok) throw new Error('Không thể xóa file trên Cloudinary');
          }
          await memoriesCol.doc(id).delete();
        } catch (err) {
          alert('Lỗi khi xóa: ' + err.message);
          delBtn.disabled = false; delBtn.textContent = '✕';
        }
      });

      actions.appendChild(editBtn);
      actions.appendChild(delBtn);
      card.appendChild(actions);

             if (Array.isArray(item.media) && item.media.length > 0) {
            if (item.media.length === 1) {
                const gridWrap = document.createElement('div');
                gridWrap.style.position = 'relative';
                const grid = document.createElement('div');
                grid.className = 'memory-media-grid';
                const m = item.media[0];
                if (m.type === 'video') {
                    const video = document.createElement('video');
                    video.src = m.url; video.controls = true; video.playsInline = true; video.preload = 'metadata';
                    grid.appendChild(video);
                } else {
                    const img = document.createElement('img');
                    img.src = m.url; img.alt = item.title || 'Kỷ niệm'; img.loading = 'lazy'; img.style.cursor = 'zoom-in';
                    img.addEventListener('click', () => openMediaLightbox(item.media, item.title, 0));
                    grid.appendChild(img);
                }
                gridWrap.appendChild(grid);
                card.appendChild(gridWrap);
            } else {
                const wrapper = document.createElement('div');
                wrapper.className = 'story-carousel-wrapper';

                const prevBtn = document.createElement('button');
                prevBtn.type = 'button';
                prevBtn.className = 'story-nav-btn prev';
                prevBtn.innerHTML = '&#8249;';

                const nextBtn = document.createElement('button');
                nextBtn.type = 'button';
                nextBtn.className = 'story-nav-btn next';
                nextBtn.innerHTML = '&#8250;';

                const track = document.createElement('div');
                track.className = 'story-track';

                item.media.forEach((m, idx) => {
                    const storyCard = document.createElement('div');
                    storyCard.className = 'story-card';

                    const badge = document.createElement('span');
                    badge.className = 'story-badge';
                    badge.textContent = `${idx + 1}/${item.media.length}`;
                    storyCard.appendChild(badge);

                    if (m.type === 'video' || /\.(mp4|webm|mov)$/i.test(m.url)) {
                        const video = document.createElement('video');
                        video.src = m.url;
                        video.muted = true;
                        video.playsInline = true;
                        video.preload = 'metadata';
                        storyCard.appendChild(video);
                    } else {
                        const img = document.createElement('img');
                        img.src = m.url;
                        img.alt = item.title || 'Kỷ niệm';
                        img.loading = 'lazy';
                        storyCard.appendChild(img);
                    }

                    const cap = document.createElement('div');
                    cap.className = 'story-caption';
                    const noteText = m.note || m.caption || '';
                    if (noteText) {
                    cap.textContent = noteText;
                    storyCard.appendChild(cap);
                    }


                    storyCard.addEventListener('click', () => openMediaLightbox(item.media, item.title, idx));
                    track.appendChild(storyCard);
                });

                prevBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    track.scrollBy({ left: -320, behavior: 'smooth' });
                });
                nextBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    track.scrollBy({ left: 320, behavior: 'smooth' });
                });

                wrapper.appendChild(prevBtn);
                wrapper.appendChild(track);
                wrapper.appendChild(nextBtn);
                card.appendChild(wrapper);
            }
        }


      if (item.title) {
        const caption = document.createElement('p');
        caption.className = 'memory-caption'; caption.textContent = item.title;
        card.appendChild(caption);
      }
      timelineEl.appendChild(card);
      cardObserver.observe(card);
    });
  }

  document.getElementById('toggleSortBtn').addEventListener('click', function () {
    sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    this.textContent = sortDirection === 'asc' ? '⇅ Sắp xếp: Cũ nhất → Mới nhất' : '⇅ Sắp xếp: Mới nhất → Cũ nhất';
    renderSortedTimeline();
  });

  memoriesCol.onSnapshot((snapshot) => {
    cachedDocs = new Array();
    snapshot.forEach((doc) => { cachedDocs.push({ id: doc.id, data: doc.data() }); });
    renderSortedTimeline();
  });
}

 // === 5. BẢNG ĐIỀU KHIỂN THÊM BÀI / ĐỔI NHẠC / ĐỔI NGÀY / SỬA MỐC ===
(function initAdminModal() {
  if (!roomRef) return;
  const MAX_IMAGE_MB = 10;
  const MAX_VIDEO_AUDIO_MB = 100;

  const fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'admin-fab'; fab.title = 'Thêm kỷ niệm / Cài đặt'; fab.textContent = '+';
  document.body.appendChild(fab);

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML =
    '<div class="modal-box">' +
      '<div class="modal-header"><h3>Quản lý kỷ niệm</h3><button type="button" class="modal-close" id="closeModalBtn">✕</button></div>' +
      '<div class="modal-tabs">' +
        '<button type="button" class="modal-tab active" data-tab="post">+ Thêm bài</button>' +
        '<button type="button" class="modal-tab" data-tab="music">♫ Đổi nhạc</button>' +
        '<button type="button" class="modal-tab" data-tab="date">⏱ Mốc ngày</button>' +
        '<button type="button" class="modal-tab" data-tab="bg">🖼️ Ảnh nền</button>' +

      '</div>' +
      '<form id="tab-post" class="tab-content">' +
        '<div class="form-group"><label>Ngày của mốc kỷ niệm</label><input type="date" id="postMilestoneDateInput" required /></div>' +
        '<div class="form-group"><label>Chọn ảnh (≤10MB/ảnh) hoặc video (≤100MB)</label><input type="file" id="mediaFilesInput" accept="image/*,video/*" multiple required /></div>' +
        '<div id="postMediaNotesBox"></div>' +
        '<div class="form-group"><label>Tiêu đề chính của mốc kỷ niệm</label><textarea id="postTitleInput" placeholder="Viết dòng cảm xúc chung cho mốc này..."></textarea></div>' +
        '<div class="form-group pin-group"><label>Mật khẩu quản trị</label><input type="password" id="postPinInput" placeholder="Nhập mật khẩu..." /></div>' +
        '<div class="form-group remember-group"><label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-weight:500;"><input type="checkbox" class="remember-pin-chk" style="width:auto;" checked /> Chỉ nhập mật khẩu 1 lần trong phiên này</label></div>' +
        '<button type="submit" class="submit-btn" id="postSubmitBtn">Đăng kỷ niệm</button>' +
      '</form>' +
      '<form id="tab-music" class="tab-content" style="display:none;">' +
        '<div class="form-group"><label>Chọn file nhạc mới (≤100MB)</label><input type="file" id="musicFileInput" accept="audio/*" required /></div>' +
        '<div class="form-group pin-group"><label>Mật khẩu quản trị</label><input type="password" id="musicPinInput" placeholder="Nhập mật khẩu..." /></div>' +
        '<div class="form-group remember-group"><label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-weight:500;"><input type="checkbox" class="remember-pin-chk" style="width:auto;" checked /> Chỉ nhập mật khẩu 1 lần trong phiên này</label></div>' +
        '<button type="submit" class="submit-btn" id="musicSubmitBtn">Tải nhạc lên & Áp dụng</button>' +
      '</form>' +
      '<form id="tab-date" class="tab-content" style="display:none;">' +
        '<div class="form-group"><label>Chọn ngày & giờ bắt đầu đếm</label><input type="datetime-local" id="globalDateInput" required /></div>' +
        '<div class="form-group pin-group"><label>Mật khẩu quản trị</label><input type="password" id="datePinInput" placeholder="Nhập mật khẩu..." /></div>' +
        '<div class="form-group remember-group"><label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-weight:500;"><input type="checkbox" class="remember-pin-chk" style="width:auto;" checked /> Chỉ nhập mật khẩu 1 lần trong phiên này</label></div>' +
        '<button type="submit" class="submit-btn" id="dateSubmitBtn">Lưu mốc thời gian chung</button>' +
      '</form>' +
          '<form id="tab-bg" class="tab-content" style="display:none;">' +
        '<div class="form-group"><label>Chọn ảnh nền mới (≤10MB, bỏ trống nếu chỉ chỉnh độ mờ)</label><input type="file" id="bgFileInput" accept="image/*" /></div>' +
        '<div class="form-group">' +
          '<label style="display:flex;justify-content:space-between;"><span>Độ rõ ảnh nền (xem trực tiếp)</span><strong id="bgOpacityLabel">25%</strong></label>' +
          '<input type="range" id="bgOpacitySlider" min="0" max="100" value="25" style="width:100%;cursor:pointer;accent-color:var(--th-accent);" />' +
        '</div>' +
        '<div class="form-group pin-group"><label>Mật khẩu quản trị</label><input type="password" id="bgPinInput" placeholder="Nhập mật khẩu..." /></div>' +
        '<div class="form-group remember-group"><label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-weight:500;"><input type="checkbox" class="remember-pin-chk" style="width:auto;" checked /> Chỉ nhập mật khẩu 1 lần trong phiên này</label></div>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="submit" class="submit-btn" id="bgSubmitBtn" style="flex:1;">Lưu ảnh nền</button>' +
          '<button type="button" class="submit-btn" id="bgRemoveBtn" style="flex:0 0 auto;background:#9e4747;">Gỡ nền</button>' +
        '</div>' +
      '</form>' +

      '<div class="status-msg" id="modalStatusMsg"></div>' +
    '</div>';
  document.body.appendChild(backdrop);

  const statusMsg = document.getElementById('modalStatusMsg');
  const notesBox = document.getElementById('postMediaNotesBox');

  function syncPinUI() {
    const unlocked = sessionStorage.getItem(pinSessionKey) === 'true';
    backdrop.querySelectorAll('.pin-group, .remember-group').forEach((el) => { el.style.display = unlocked ? 'none' : 'block'; });
  }

  function handlePinSuccess(formEl) {
    const chk = formEl.querySelector('.remember-pin-chk');
    if (chk && chk.checked) {
      sessionStorage.setItem(pinSessionKey, 'true');
      sessionStorage.setItem(pinValSessionKey, activeAdminPin);
      syncPinUI();
    }
  }

  document.getElementById('mediaFilesInput').addEventListener('change', function () {
    statusMsg.textContent = '';
    notesBox.innerHTML = '';
    for (let i = 0; i < this.files.length; i++) {
      const file = this.files[i];
      const sizeMB = file.size / (1024 * 1024);
      const isVideo = file.type.startsWith('video/');
      if (!isVideo && sizeMB > MAX_IMAGE_MB) { statusMsg.textContent = '⚠️ Ảnh "' + file.name + '" nặng ' + sizeMB.toFixed(1) + 'MB (vượt quá 10MB/ảnh)!'; this.value = ''; notesBox.innerHTML = ''; return; }
      if (isVideo && sizeMB > MAX_VIDEO_AUDIO_MB) { statusMsg.textContent = '⚠️ Video "' + file.name + '" nặng ' + sizeMB.toFixed(1) + 'MB (vượt quá 100MB)!'; this.value = ''; notesBox.innerHTML = ''; return; }

      const row = document.createElement('div');
      row.className = 'form-group';
      row.innerHTML = '<label>Chi tiết riêng cho file ' + (i + 1) + ' (' + file.name + ')</label><input type="text" class="media-item-note-input" placeholder="Ghi chú khi lướt xem file này..." />';
      notesBox.appendChild(row);
    }
  });

  document.getElementById('musicFileInput').addEventListener('change', function () {
    statusMsg.textContent = '';
    const file = this.files[0];
    if (file && file.size / (1024 * 1024) > MAX_VIDEO_AUDIO_MB) { statusMsg.textContent = '⚠️ File nhạc nặng vượt quá 100MB!'; this.value = ''; }
  });
    const bgFileInputEl = document.getElementById('bgFileInput');
  const bgOpacitySliderEl = document.getElementById('bgOpacitySlider');
  const bgOpacityLabelEl = document.getElementById('bgOpacityLabel');

  bgFileInputEl.addEventListener('change', function () {
    statusMsg.textContent = '';
    const file = this.files[0];
    if (!file) return;
    if (file.size / (1024 * 1024) > MAX_IMAGE_MB) {
      statusMsg.textContent = '⚠️ Ảnh nền nặng vượt quá 10MB!';
      this.value = '';
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    const bgLayer = document.getElementById('custom-bg-layer');
    if (bgLayer) {
      bgLayer.style.backgroundImage = "url('" + previewUrl + "')";
      document.body.classList.add('has-custom-bg');
    }
  });

  bgOpacitySliderEl.addEventListener('input', function () {
    const val = Number(this.value);
    bgOpacityLabelEl.textContent = val + '%';
    const bgLayer = document.getElementById('custom-bg-layer');
    if (bgLayer) bgLayer.style.opacity = (val / 100).toFixed(2);
  });

  fab.addEventListener('click', () => {
    statusMsg.textContent = '';
    syncPinUI();
    document.getElementById('postMilestoneDateInput').value = new Date().toISOString().slice(0, 10);
    document.getElementById('globalDateInput').value = currentStartDateStr;
    bgFileInputEl.value = '';
    bgOpacitySliderEl.value = currentBgOpacity;
    bgOpacityLabelEl.textContent = currentBgOpacity + '%';
    backdrop.classList.add('open');
  });

    let isMouseDownOnBackdrop = false;
  backdrop.addEventListener('mousedown', (e) => {
    isMouseDownOnBackdrop = (e.target === backdrop);
  });
  backdrop.addEventListener('mouseup', (e) => {
    if (isMouseDownOnBackdrop && e.target === backdrop) {
      applyCustomBackground(currentBgImageUrl, currentBgOpacity);
      backdrop.classList.remove('open');
    }
    isMouseDownOnBackdrop = false;
  });

  document.getElementById('closeModalBtn').addEventListener('click', () => {
    applyCustomBackground(currentBgImageUrl, currentBgOpacity);
    backdrop.classList.remove('open');
  });

      const modalBoxEl = backdrop.querySelector('.modal-box');

  function activateTabSmooth(targetTabName, animateHeight = true) {
    const targetForm = document.getElementById('tab-' + targetTabName);
    if (!targetForm) return;

    const startHeight = modalBoxEl ? modalBoxEl.getBoundingClientRect().height : 0;

    backdrop.querySelectorAll('.tab-content').forEach((c) => {
      c.style.display = 'none';
      c.classList.remove('tab-active');
    });

    targetForm.style.display = 'block';

    if (animateHeight && modalBoxEl && startHeight > 0) {
      modalBoxEl.style.height = 'auto';
      const endHeight = modalBoxEl.getBoundingClientRect().height;
      modalBoxEl.style.height = startHeight + 'px';
      modalBoxEl.offsetHeight;
      modalBoxEl.style.height = endHeight + 'px';

      clearTimeout(modalBoxEl._heightTimer);
      modalBoxEl._heightTimer = setTimeout(() => {
        modalBoxEl.style.height = 'auto';
      }, 430);
    }

    requestAnimationFrame(() => {
      targetForm.classList.add('tab-active');
    });
  }


  document.getElementById('tab-post').classList.add('tab-active');

  backdrop.querySelectorAll('.modal-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      if (tab.classList.contains('active')) return;
      backdrop.querySelectorAll('.modal-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      statusMsg.textContent = '';
      activateTabSmooth(tab.dataset.tab, true);
    });
  });

    function compressImageFile(file, maxWidth = 1400, quality = 0.82) {
  return new Promise((resolve) => {
    if (!file || !file.type.startsWith('image/') || file.type === 'image/gif') {
      resolve(file);
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width <= maxWidth && file.size <= 450 * 1024) {
          resolve(file);
          return;
        }
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob((blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const newName = file.name.replace(/\.[^.]+$/, '.jpg');
          resolve(new File([blob], newName, { type: 'image/jpeg', lastModified: Date.now() }));
        }, 'image/jpeg', quality);
      };
      img.onerror = () => resolve(file);
      img.src = e.target.result;
    };
    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
}

  
  async function uploadToCloudinary(file) {
    const formData = new FormData();
    const fileToUpload = isHighQualityRoom ? file : await compressImageFile(file);
    formData.append('file', fileToUpload);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
    const cloudHost = ['api', 'cloudinary', 'com'].join('.');
    const res = await fetch('https://' + cloudHost + '/v1_1/' + CLOUDINARY_CLOUD_NAME + '/auto/upload', { method: 'POST', body: formData });
    if (!res.ok) throw new Error('Lỗi tải file lên Cloudinary');
    const data = await res.json();
    
    let finalUrl = data.secure_url;
    if (!isHighQualityRoom && data.resource_type === 'image' && finalUrl.includes('/upload/')) {
      finalUrl = finalUrl.replace('/upload/', '/upload/f_auto,q_auto/');
    }

    if (data.resource_type === 'video' && finalUrl.toLowerCase().endsWith('.mov')) finalUrl = finalUrl.replace(/\.mov$/i, '.mp4');
    return { url: finalUrl, publicId: data.public_id, type: data.resource_type === 'video' ? 'video' : 'image' };
  }

 window.allowGuestPost = true;
if (typeof roomRef !== 'undefined' && roomRef) {
  roomRef.onSnapshot((doc) => {
    if (doc.exists) {
      const d = doc.data();
      window.allowGuestPost = (d.allowGuestPost !== false);
      if (typeof syncFriendPostUI === 'function') syncFriendPostUI();
    }
  });
}

document.getElementById('tab-post').addEventListener('submit', async (e) => {
  e.preventDefault();
  const isFriendGuestPost = (currentRoomConfig.purpose === 'friends' && window.allowGuestPost !== false);
  const pinInputEl = document.getElementById('postPinInput');
  const isAdminVerified = checkAdminPin(pinInputEl ? pinInputEl.value : '');
  if (!isFriendGuestPost && !isAdminVerified) { statusMsg.textContent = '❌ Sai mật khẩu rồi!'; return; }
  const files = document.getElementById('mediaFilesInput').files;
  const milestoneDate = document.getElementById('postMilestoneDateInput').value;
  let title = document.getElementById('postTitleInput').value.trim();
  if (isFriendGuestPost && !isAdminVerified) {
    title = title ? (title + ' (✦ Lưu bút bạn bè)') : '✦ Lưu bút bạn bè';
  }
  const noteInputs = notesBox.querySelectorAll('.media-item-note-input');
  const btn = document.getElementById('postSubmitBtn');
  if (!files.length) return;
  try {
    btn.disabled = true;
    statusMsg.textContent = '⏳ Đang tải ' + files.length + ' file lên...';
    const uploadedMedia = [];
    for (let i = 0; i < files.length; i++) {
      const up = await uploadToCloudinary(files[i]);
      up.note = noteInputs[i] ? noteInputs[i].value.trim() : '';
      uploadedMedia.push(up);
    }
    await memoriesCol.add({
      milestoneDate: milestoneDate,
      media: uploadedMedia,
      title: title,
      isGuestPost: Boolean(isFriendGuestPost && !isAdminVerified),
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    if (isAdminVerified) handlePinSuccess(e.target);
    e.target.reset();
    notesBox.innerHTML = '';
    statusMsg.textContent = isFriendGuestPost && !isAdminVerified ? '✅ Đã gửi lưu bút bạn bè thành công!' : '✅ Đã đăng kỷ niệm thành công!';
    setTimeout(() => backdrop.classList.remove('open'), 800);
  } catch (err) { statusMsg.textContent = '❌ Lỗi: ' + err.message; } finally { btn.disabled = false; }
});

function syncFriendPostUI() {
  const isFriendsRoom = (currentRoomConfig.purpose === 'friends');
  const isGuestOpen = (window.allowGuestPost !== false);
  const postPin = document.getElementById('postPinInput');
  if (!postPin) return;
  const group = postPin.closest('.form-group');
  if (!group) return;

  let ctrlBox = document.getElementById('friendGuestCtrlBox');
  if (!ctrlBox) {
    ctrlBox = document.createElement('div');
    ctrlBox.id = 'friendGuestCtrlBox';
    ctrlBox.style.cssText = 'margin-bottom:10px;padding:8px 10px;border-radius:10px;background:var(--th-soft);border:1px dashed var(--th-border);font-size:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;';
    group.parentNode.insertBefore(ctrlBox, group);
  }

  if (!isFriendsRoom) {
    ctrlBox.style.display = 'none';
    group.style.display = '';
    postPin.required = true;
    return;
  }

  ctrlBox.style.display = 'flex';
  if (isGuestOpen) {
    group.style.display = 'none';
    postPin.required = false;
    ctrlBox.innerHTML =
      '<span style="color:var(--th-text);">✦ <b>Lưu bút mở:</b> Bạn bè có thể gửi ảnh không cần PIN.</span>' +
      '<button type="button" id="toggleGuestPostBtn" style="flex-shrink:0;padding:5px 8px;border-radius:8px;border:1px solid var(--th-accent);background:var(--th-card);color:var(--th-accent);font:inherit;font-size:11px;font-weight:600;cursor:pointer;">🔒 Khóa lại</button>';
  } else {
    group.style.display = '';
    postPin.required = true;
    ctrlBox.innerHTML =
      '<span style="color:var(--th-text);">🔒 <b>Đang khóa:</b> Chỉ chủ phòng có PIN mới được đăng.</span>' +
      '<button type="button" id="toggleGuestPostBtn" style="flex-shrink:0;padding:5px 8px;border-radius:8px;border:1px solid var(--th-accent);background:var(--th-accent);color:#fff;font:inherit;font-size:11px;font-weight:600;cursor:pointer;">🔓 Mở cho bạn bè</button>';
  }

  const toggleBtn = document.getElementById('toggleGuestPostBtn');
  if (toggleBtn) {
    toggleBtn.onclick = async () => {
      let pinVal = sessionStorage.getItem(pinValSessionKey) || postPin.value;
      if (!checkAdminPin(pinVal)) {
        pinVal = prompt('Nhập mật khẩu quản trị của chủ phòng để đổi quyền đăng:') || '';
        if (!checkAdminPin(pinVal)) {
          statusMsg.textContent = '❌ Sai mật khẩu chủ phòng!';
          return;
        }
        sessionStorage.setItem(pinSessionKey, 'true');
        sessionStorage.setItem(pinValSessionKey, pinVal);
      }
      try {
        toggleBtn.disabled = true;
        await roomRef.set({ allowGuestPost: !isGuestOpen }, { merge: true });
        statusMsg.textContent = !isGuestOpen ? '✅ Đã mở quyền gửi lưu bút cho bạn bè!' : '✅ Đã khóa quyền gửi bài của bạn bè!';
      } catch (err) {
        statusMsg.textContent = '❌ Lỗi cập nhật: ' + err.message;
      } finally {
        toggleBtn.disabled = false;
      }
    };
  }
}
new MutationObserver(syncFriendPostUI).observe(backdrop, { attributes: true, attributeFilter: ['class'] });


  document.getElementById('tab-music').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!checkAdminPin(document.getElementById('musicPinInput').value)) { statusMsg.textContent = '❌ Sai mật khẩu rồi!'; return; }
    const file = document.getElementById('musicFileInput').files[0];
    const btn = document.getElementById('musicSubmitBtn');
    if (!file) return;
    try {
      btn.disabled = true;
      statusMsg.textContent = '⏳ Đang tải bài nhạc mới lên...';
      const uploaded = await uploadToCloudinary(file);
      await roomRef.set({ musicUrl: uploaded.url }, { merge: true });
      handlePinSuccess(e.target);
      e.target.reset();
      statusMsg.textContent = '✅ Đã đổi nhạc nền cho link này!';
      setTimeout(() => backdrop.classList.remove('open'), 800);
    } catch (err) { statusMsg.textContent = '❌ Lỗi tải nhạc: ' + err.message; } finally { btn.disabled = false; }
  });

  document.getElementById('tab-date').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!checkAdminPin(document.getElementById('datePinInput').value)) { statusMsg.textContent = '❌ Sai mật khẩu rồi!'; return; }
    const newDate = document.getElementById('globalDateInput').value;
    const btn = document.getElementById('dateSubmitBtn');
    if (!newDate) return;
    try {
      btn.disabled = true;
      await roomRef.set({ startDate: newDate }, { merge: true });
      handlePinSuccess(e.target);
      statusMsg.textContent = '✅ Đã cập nhật mốc thời gian!';
      setTimeout(() => backdrop.classList.remove('open'), 800);
    } catch (err) { statusMsg.textContent = '❌ Lỗi lưu ngày: ' + err.message; } finally { btn.disabled = false; }
  });
    document.getElementById('tab-bg').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!checkAdminPin(document.getElementById('bgPinInput').value)) { statusMsg.textContent = '❌ Sai mật khẩu rồi!'; return; }
    const file = bgFileInputEl.files[0];
    const newOpacity = Number(bgOpacitySliderEl.value);
    const btn = document.getElementById('bgSubmitBtn');
    if (!file && !currentBgImageUrl) {
      statusMsg.textContent = '⚠️ Vui lòng chọn một tấm ảnh nền trước!';
      return;
    }
    try {
      btn.disabled = true;
      let finalBgUrl = currentBgImageUrl;
      let finalPublicId = currentBgPublicId;

      if (file) {
        statusMsg.textContent = '⏳ Đang tải ảnh nền lên...';
        const uploaded = await uploadToCloudinary(file);
        if (currentBgPublicId) {
          const pin = sessionStorage.getItem(pinValSessionKey) || activeAdminPin;
          fetch(DELETE_WORKER_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pin: pin, items: [{ publicId: currentBgPublicId, type: 'image' }], roomId: currentRoomId })
          }).catch(() => {});
        }
        finalBgUrl = uploaded.url;
        finalPublicId = uploaded.publicId;
      }

      await roomRef.set({ bgImage: finalBgUrl, bgPublicId: finalPublicId, bgOpacity: newOpacity }, { merge: true });
      handlePinSuccess(e.target);
      bgFileInputEl.value = '';
      statusMsg.textContent = '✅ Đã lưu ảnh nền & độ mờ!';
      setTimeout(() => backdrop.classList.remove('open'), 800);
    } catch (err) { statusMsg.textContent = '❌ Lỗi lưu ảnh nền: ' + err.message; } finally { btn.disabled = false; }
  });

  document.getElementById('bgRemoveBtn').addEventListener('click', async () => {
    if (!checkAdminPin(document.getElementById('bgPinInput').value)) { statusMsg.textContent = '❌ Sai mật khẩu rồi!'; return; }
    const rmBtn = document.getElementById('bgRemoveBtn');
    try {
      rmBtn.disabled = true;
      statusMsg.textContent = '⏳ Đang gỡ ảnh nền...';
      if (currentBgPublicId) {
        const pin = sessionStorage.getItem(pinValSessionKey) || activeAdminPin;
        await fetch(DELETE_WORKER_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin: pin, items: [{ publicId: currentBgPublicId, type: 'image' }], roomId: currentRoomId })
        }).catch(() => {});
      }
      await roomRef.set({ bgImage: '', bgPublicId: '', bgOpacity: 25 }, { merge: true });
      handlePinSuccess(document.getElementById('tab-bg'));
      bgFileInputEl.value = '';
      statusMsg.textContent = '✅ Đã gỡ bỏ ảnh nền!';
      setTimeout(() => backdrop.classList.remove('open'), 800);
    } catch (err) { statusMsg.textContent = '❌ Lỗi gỡ nền: ' + err.message; } finally { rmBtn.disabled = false; }
  });

  const editBackdrop = document.createElement('div');
  editBackdrop.className = 'modal-backdrop';
  editBackdrop.innerHTML =
    '<div class="modal-box">' +
      '<div class="modal-header"><h3>Chỉnh sửa mốc kỷ niệm</h3><button type="button" class="modal-close" id="closeEditModalBtn">✕</button></div>' +
      '<form id="editMilestoneForm">' +
        '<div class="form-group"><label>Ngày của mốc kỷ niệm</label><input type="date" id="editMilestoneDate" required /></div>' +
        '<div class="form-group"><label>Tiêu đề chính của mốc</label><textarea id="editMilestoneTitle"></textarea></div>' +
        '<div class="form-group"><label>Danh sách ảnh/video hiện tại</label><div id="editExistingMediaList"></div></div>' +
        '<div class="form-group"><label>Thêm ảnh/video mới vào mốc này (tùy chọn)</label><input type="file" id="editAddFilesInput" accept="image/*,video/*" multiple /></div>' +
        '<div class="form-group pin-group" id="editPinGroup"><label>Mật khẩu quản trị</label><input type="password" id="editPinInput" placeholder="Nhập mật khẩu..." /></div>' +
        '<button type="submit" class="submit-btn" id="editSaveBtn">Lưu thay đổi</button>' +
      '</form>' +
      '<div class="status-msg" id="editStatusMsg"></div>' +
    '</div>';
  document.body.appendChild(editBackdrop);

  let editingDocId = null;
  let editingMediaCopy = new Array();
  let removedCloudItems = new Array();

  document.getElementById('closeEditModalBtn').addEventListener('click', () => editBackdrop.classList.remove('open'));
    let isMouseDownOnEditBackdrop = false;
  editBackdrop.addEventListener('mousedown', (e) => {
    isMouseDownOnEditBackdrop = (e.target === editBackdrop);
  });
  editBackdrop.addEventListener('mouseup', (e) => {
    if (isMouseDownOnEditBackdrop && e.target === editBackdrop) {
      editBackdrop.classList.remove('open');
    }
    isMouseDownOnEditBackdrop = false;
  });


  function renderEditMediaList() {
    const listEl = document.getElementById('editExistingMediaList');
    listEl.innerHTML = '';
    if (editingMediaCopy.length === 0) {
      listEl.innerHTML = '<div style="font-size:12px;color:var(--th-muted);">Chưa có file nào. Bạn có thể chọn thêm file mới ở bên dưới.</div>';
      return;
    }
    editingMediaCopy.forEach((m, idx) => {
      const row = document.createElement('div');
      row.className = 'edit-media-item';
      const thumb = document.createElement(m.type === 'video' ? 'video' : 'img');
      thumb.className = 'edit-media-thumb';
      thumb.src = m.url;
      const noteInput = document.createElement('input');
      noteInput.type = 'text';
      noteInput.className = 'edit-media-note';
      noteInput.placeholder = 'Chi tiết riêng cho file này...';
      noteInput.value = m.note || '';
      noteInput.addEventListener('input', () => { editingMediaCopy[idx].note = noteInput.value; });
      const rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'remove-media-mini';
      rmBtn.textContent = 'Xóa';
      rmBtn.addEventListener('click', () => {
        if (m.publicId) removedCloudItems.push(m);
        editingMediaCopy.splice(idx, 1);
        renderEditMediaList();
      });
      row.appendChild(thumb);
      row.appendChild(noteInput);
      row.appendChild(rmBtn);
      listEl.appendChild(row);
    });
  }

  window.openEditMilestoneModal = function (docId, item) {
    editingDocId = docId;
    editingMediaCopy = Array.isArray(item.media) ? item.media.map((m) => Object.assign({}, m)) : new Array();
    removedCloudItems = new Array();
    document.getElementById('editMilestoneDate').value = item.milestoneDate || '';
    document.getElementById('editMilestoneTitle').value = item.title || '';
    document.getElementById('editAddFilesInput').value = '';
    document.getElementById('editStatusMsg').textContent = '';
    const unlocked = sessionStorage.getItem(pinSessionKey) === 'true';
    document.getElementById('editPinGroup').style.display = unlocked ? 'none' : 'block';
    renderEditMediaList();
    editBackdrop.classList.add('open');
  };

  document.getElementById('editMilestoneForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const statusEl = document.getElementById('editStatusMsg');
    const pinVal = sessionStorage.getItem(pinValSessionKey) || document.getElementById('editPinInput').value;
    if (!checkAdminPin(pinVal)) { statusEl.textContent = '❌ Sai mật khẩu rồi!'; return; }

    const newFiles = document.getElementById('editAddFilesInput').files;
    if (editingMediaCopy.length === 0 && newFiles.length === 0) {
      statusEl.textContent = '⚠️ Mốc kỷ niệm cần ít nhất 1 ảnh hoặc video!';
      return;
    }

    const saveBtn = document.getElementById('editSaveBtn');
    try {
      saveBtn.disabled = true;
      sessionStorage.setItem(pinSessionKey, 'true');
      sessionStorage.setItem(pinValSessionKey, activeAdminPin);

      if (removedCloudItems.length > 0) {
        statusEl.textContent = '⏳ Đang xóa bớt file cũ trên Cloudinary...';
        await fetch(DELETE_WORKER_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin: activeAdminPin, items: removedCloudItems, roomId: currentRoomId })
        });
      }

      if (newFiles.length > 0) {
        statusEl.textContent = '⏳ Đang tải thêm ' + newFiles.length + ' file mới...';
        for (let i = 0; i < newFiles.length; i++) {
          const up = await uploadToCloudinary(newFiles[i]);
          up.note = '';
          editingMediaCopy.push(up);
        }
      }

      const cleanMedia = editingMediaCopy.map((m) => ({
        url: m.url,
        publicId: m.publicId || '',
        type: m.type || 'image',
        note: (m.note || '').trim()
      }));

      await memoriesCol.doc(editingDocId).update({
        milestoneDate: document.getElementById('editMilestoneDate').value,
        title: document.getElementById('editMilestoneTitle').value.trim(),
        media: cleanMedia
      });

      statusEl.textContent = '✅ Đã lưu thay đổi thành công!';
      setTimeout(() => editBackdrop.classList.remove('open'), 700);
    } catch (err) {
      statusEl.textContent = '❌ Lỗi cập nhật: ' + err.message;
    } finally {
      saveBtn.disabled = false;
    }
  });
})();


// === 6. BỘ CHỌN 10 BẢNG MÀU HÀI HÒA ===
(function initThemeSwitcher() {
   const THEMES = [
    { id: 'warm-terracotta', name: 'Đất nung ấm áp', swatch: '#b97867', vars:
      { '--th-bg': '#f7f1eb', '--th-surface': 'rgba(255,250,245,0.86)', '--th-card-top': '#fffdfb', '--th-card-bot': '#f4ebe4',
        '--th-text': '#302b28', '--th-muted': '#8d8178', '--th-accent': '#b97867', '--th-border': '#e6dcd3' } },
    { id: 'blush-rose', name: 'Hồng phấn lãng mạn', swatch: '#c96b82', vars:
      { '--th-bg': '#fdf6f8', '--th-surface': 'rgba(255,250,252,0.85)', '--th-card-top': '#ffffff', '--th-card-bot': '#f9e8ed',
        '--th-text': '#422c33', '--th-muted': '#8a6872', '--th-accent': '#c96b82', '--th-border': 'rgba(201,107,130,0.22)' } },
    { id: 'sage-garden', name: 'Xanh lá xô thơm', swatch: '#5f826b', vars:
      { '--th-bg': '#f4f7f4', '--th-surface': 'rgba(255,255,255,0.86)', '--th-card-top': '#ffffff', '--th-card-bot': '#e6ede7',
        '--th-text': '#2c3830', '--th-muted': '#64756a', '--th-accent': '#5f826b', '--th-border': 'rgba(95,130,107,0.22)' } },
    { id: 'lavender-mist', name: 'Tím oải hương dịu', swatch: '#7e6ca8', vars:
      { '--th-bg': '#f7f5fa', '--th-surface': 'rgba(255,255,255,0.86)', '--th-card-top': '#ffffff', '--th-card-bot': '#ede8f5',
        '--th-text': '#322b40', '--th-muted': '#6e6582', '--th-accent': '#7e6ca8', '--th-border': 'rgba(126,108,168,0.22)' } },
    { id: 'ocean-breeze', name: 'Xanh biển tĩnh lặng', swatch: '#4f7c96', vars:
      { '--th-bg': '#f3f7fa', '--th-surface': 'rgba(255,255,255,0.86)', '--th-card-top': '#ffffff', '--th-card-bot': '#e3edf4',
        '--th-text': '#263640', '--th-muted': '#5e7380', '--th-accent': '#4f7c96', '--th-border': 'rgba(79,124,150,0.22)' } },
    { id: 'honey-cream', name: 'Kem mật ong nắng', swatch: '#b8833e', vars:
      { '--th-bg': '#fbf8f1', '--th-surface': 'rgba(255,255,255,0.86)', '--th-card-top': '#fffef9', '--th-card-bot': '#f4ebd9',
        '--th-text': '#3d3324', '--th-muted': '#7d705c', '--th-accent': '#b8833e', '--th-border': 'rgba(184,131,62,0.24)' } },
    { id: 'mocha-latte', name: 'Nâu cà phê sữa', swatch: '#8c6249', vars:
      { '--th-bg': '#f7f3ef', '--th-surface': 'rgba(255,255,255,0.85)', '--th-card-top': '#fcfaf8', '--th-card-bot': '#ebe1d8',
        '--th-text': '#362921', '--th-muted': '#736055', '--th-accent': '#8c6249', '--th-border': 'rgba(140,98,73,0.24)' } },
    { id: 'sunset-peach', name: 'Cam đào hoàng hôn', swatch: '#cc7152', vars:
      { '--th-bg': '#fcf6f2', '--th-surface': 'rgba(255,255,255,0.86)', '--th-card-top': '#fffdfb', '--th-card-bot': '#f7e6dc',
        '--th-text': '#402c25', '--th-muted': '#82675d', '--th-accent': '#cc7152', '--th-border': 'rgba(204,113,82,0.23)' } },
    { id: 'nordic-slate', name: 'Xám xanh Bắc Âu', swatch: '#5c6e7e', vars:
      { '--th-bg': '#f4f6f8', '--th-surface': 'rgba(255,255,255,0.88)', '--th-card-top': '#ffffff', '--th-card-bot': '#e5e9ee',
        '--th-text': '#293038', '--th-muted': '#616b75', '--th-accent': '#5c6e7e', '--th-border': 'rgba(92,110,126,0.22)' } },
    { id: 'midnight-velvet', name: 'Đêm sao lãng mạn', swatch: '#2b2938', vars:
      { '--th-bg': '#191822', '--th-surface': 'rgba(36,34,48,0.88)', '--th-card-top': '#2a2838', '--th-card-bot': '#1f1d2b',
        '--th-text': '#f2eff7', '--th-muted': '#a39eb5', '--th-accent': '#e08a7b', '--th-border': 'rgba(224,138,123,0.25)' } },

    /* --- 10 MÀU MỞ RỘNG (MÀU 11 ĐẾN MÀU 20) --- */
    { id: 'ruby-wine', name: 'Đỏ rượu vang nồng nàn', swatch: '#9e2a3b', vars:
      { '--th-bg': '#fbf4f5', '--th-surface': 'rgba(255,248,249,0.88)', '--th-card-top': '#ffffff', '--th-card-bot': '#f5e1e4',
        '--th-text': '#381c21', '--th-muted': '#805960', '--th-accent': '#9e2a3b', '--th-border': 'rgba(158,42,59,0.22)' } },
    { id: 'emerald-forest', name: 'Xanh ngọc lục bảo', swatch: '#246b56', vars:
      { '--th-bg': '#f1f7f5', '--th-surface': 'rgba(248,253,251,0.88)', '--th-card-top': '#ffffff', '--th-card-bot': '#dfede8',
        '--th-text': '#1b332c', '--th-muted': '#54736a', '--th-accent': '#246b56', '--th-border': 'rgba(36,107,86,0.22)' } },
    { id: 'amber-gold', name: 'Vàng hổ phách rực rỡ', swatch: '#c78226', vars:
      { '--th-bg': '#fcf8f0', '--th-surface': 'rgba(255,252,245,0.88)', '--th-card-top': '#ffffff', '--th-card-bot': '#f7ebd4',
        '--th-text': '#3b2c17', '--th-muted': '#806b4d', '--th-accent': '#c78226', '--th-border': 'rgba(199,130,38,0.24)' } },
    { id: 'sakura-blossom', name: 'Hồng hoa anh đào', swatch: '#e36888', vars:
      { '--th-bg': '#fff5f8', '--th-surface': 'rgba(255,248,250,0.88)', '--th-card-top': '#ffffff', '--th-card-bot': '#fce3eb',
        '--th-text': '#3d222b', '--th-muted': '#8c616f', '--th-accent': '#e36888', '--th-border': 'rgba(227,104,136,0.24)' } },
    { id: 'sky-cerulean', name: 'Xanh thiên thanh', swatch: '#3989c9', vars:
      { '--th-bg': '#f2f8fd', '--th-surface': 'rgba(247,251,255,0.88)', '--th-card-top': '#ffffff', '--th-card-bot': '#e0effa',
        '--th-text': '#1c3142', '--th-muted': '#58758c', '--th-accent': '#3989c9', '--th-border': 'rgba(57,137,201,0.22)' } },
    { id: 'dark-chocolate', name: 'Nâu socola cổ điển', swatch: '#5c3a28', vars:
      { '--th-bg': '#f5f0ec', '--th-surface': 'rgba(252,248,245,0.88)', '--th-card-top': '#fcf9f6', '--th-card-bot': '#e8ddd5',
        '--th-text': '#2b1c14', '--th-muted': '#6e5649', '--th-accent': '#5c3a28', '--th-border': 'rgba(92,58,40,0.24)' } },
    { id: 'plum-velvet', name: 'Tím mận chín quyến rũ', swatch: '#7a3b69', vars:
      { '--th-bg': '#f9f3f7', '--th-surface': 'rgba(253,249,252,0.88)', '--th-card-top': '#ffffff', '--th-card-bot': '#efe0eb',
        '--th-text': '#331d2d', '--th-muted': '#78586f', '--th-accent': '#7a3b69', '--th-border': 'rgba(122,59,105,0.22)' } },
    { id: 'olive-moss', name: 'Xanh rêu trầm ấm', swatch: '#687343', vars:
      { '--th-bg': '#f5f6f0', '--th-surface': 'rgba(251,252,247,0.88)', '--th-card-top': '#ffffff', '--th-card-bot': '#e7eadc',
        '--th-text': '#2c301e', '--th-muted': '#676d53', '--th-accent': '#687343', '--th-border': 'rgba(104,115,67,0.22)' } },
    { id: 'pearl-minimal', name: 'Trắng ngọc trai tinh khôi', swatch: '#525252', vars:
      { '--th-bg': '#fafafa', '--th-surface': 'rgba(255,255,255,0.92)', '--th-card-top': '#ffffff', '--th-card-bot': '#f2f2f2',
        '--th-text': '#1c1c1c', '--th-muted': '#6e6e6e', '--th-accent': '#383838', '--th-border': 'rgba(0,0,0,0.12)' } },
    { id: 'obsidian-gold', name: 'Đen huyền ánh vàng kim', swatch: '#d4af37', vars:
      { '--th-bg': '#121110', '--th-surface': 'rgba(26,24,22,0.9)', '--th-card-top': '#1f1d1a', '--th-card-bot': '#171513',
        '--th-text': '#f5efe6', '--th-muted': '#a3998b', '--th-accent': '#d4af37', '--th-border': 'rgba(212,175,55,0.28)' } }
  ];


   const widget = document.createElement('div');
  widget.className = 'theme-widget';
  widget.innerHTML = [
    '<div class="theme-panel" id="themePanel">',
      '<div class="theme-panel-header">Chọn bảng màu trang web</div>',
      '<div class="theme-swatches" id="themeSwatches"></div>',
      '<div class="theme-name-label" id="themeNameLabel">Màu mặc định theo giao diện</div>',
      '<button type="button" id="resetDefaultThemeBtn" style="margin:8px auto 2px;display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:6px 14px;border-radius:999px;border:1.5px solid var(--th-accent);background:var(--th-soft);color:var(--th-accent);font:inherit;font-size:12px;font-weight:600;cursor:pointer;transition:all 0.2s ease;">↺ Màu mặc định</button>',
    '</div>',
    '<button type="button" class="theme-toggle-btn" id="themeToggleBtn" title="Đổi màu giao diện"></button>'
  ].join('');
  document.body.appendChild(widget);

  const panel = document.getElementById('themePanel');
  const toggleBtn = document.getElementById('themeToggleBtn');
  const swatchesBox = document.getElementById('themeSwatches');
  const nameLabel = document.getElementById('themeNameLabel');
  const defaultBtn = document.getElementById('resetDefaultThemeBtn');

  function updateDefaultBtnState(isDefault) {
    if (!defaultBtn) return;
    defaultBtn.style.background = isDefault ? 'var(--th-accent)' : 'var(--th-soft)';
    defaultBtn.style.color = isDefault ? '#ffffff' : 'var(--th-accent)';
    defaultBtn.style.borderColor = isDefault ? 'var(--th-accent)' : 'var(--th-border)';
  }

  function applyTheme(themeId) {
    const colorKeys = ['--th-bg', '--th-surface', '--th-card-top', '--th-card-bot', '--th-text', '--th-muted', '--th-accent', '--th-border'];
    if (!themeId || themeId === 'default') {
           colorKeys.forEach((k) => {
        document.documentElement.style.removeProperty(k);
        document.body.style.removeProperty(k);
      });

      nameLabel.textContent = 'Màu mặc định theo giao diện';
      localStorage.setItem('memories_theme_id', 'default');
      swatchesBox.querySelectorAll('.theme-swatch').forEach((btn) => btn.classList.remove('active'));
      updateDefaultBtnState(true);
      return;
    }
    const theme = THEMES.find((t) => t.id === themeId) || THEMES[0];
    Object.entries(theme.vars).forEach(([key, val]) => document.documentElement.style.setProperty(key, val));
    nameLabel.textContent = theme.name;
    localStorage.setItem('memories_theme_id', theme.id);
    swatchesBox.querySelectorAll('.theme-swatch').forEach((btn) => btn.classList.toggle('active', btn.dataset.id === theme.id));
    updateDefaultBtnState(false);
  }
  window.__resetToDefaultThemeColor = () => applyTheme('default');

  THEMES.forEach((t) => {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'theme-swatch'; btn.dataset.id = t.id;
    btn.style.backgroundColor = t.swatch; btn.title = t.name;
    btn.addEventListener('click', () => applyTheme(t.id));
    swatchesBox.appendChild(btn);
  });

  if (defaultBtn) {
    defaultBtn.addEventListener('click', () => applyTheme('default'));
  }

  toggleBtn.addEventListener('click', (e) => { e.stopPropagation(); panel.classList.toggle('open'); });
  document.addEventListener('click', (e) => { if (!widget.contains(e.target)) panel.classList.remove('open'); });
  applyTheme(localStorage.getItem('memories_theme_id') || 'default');
})();

// === 7. HIỆU ỨNG HẠT SÁNG & CÁNH HOA BAY LỮNG LỜ SIÊU NHẸ ===
(function initAmbientParticles() {
  const canvas = document.createElement('canvas');
  canvas.id = 'ambientParticlesCanvas';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  // Đặt nút bật/tắt (✦) gọn gàng ngay cạnh nút nhạc trên thanh topbar
  let isEnabled = localStorage.getItem('memories_ambient_on') !== 'false';
  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'ambient-toggle-btn' + (isEnabled ? '' : ' off');
  toggleBtn.title = isEnabled ? 'Tắt hiệu ứng hạt bay' : 'Bật hiệu ứng hạt bay';
  toggleBtn.textContent = '✦';

  if (musicButton && musicButton.parentNode) {
    const wrap = document.createElement('div');
    wrap.className = 'topbar-controls';
    musicButton.parentNode.insertBefore(wrap, musicButton);
    wrap.appendChild(toggleBtn);
    wrap.appendChild(musicButton);
  }

  if (!isEnabled) canvas.classList.add('hidden');

  toggleBtn.addEventListener('click', () => {
    isEnabled = !isEnabled;
    localStorage.setItem('memories_ambient_on', isEnabled ? 'true' : 'false');
    toggleBtn.classList.toggle('off', !isEnabled);
    toggleBtn.title = isEnabled ? 'Tắt hiệu ứng hạt bay' : 'Bật hiệu ứng hạt bay';
    canvas.classList.toggle('hidden', !isEnabled);
  });

  let width = 0, height = 0;
  function resizeCanvas() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function getAccentHex() {
    const val = getComputedStyle(document.documentElement).getPropertyValue('--th-accent').trim();
    return val || '#b97867';
  }

  function hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return 'rgba(185, 120, 103, ' + alpha + ')';
    const r = parseInt(clean.substring(0, 2), 16);
    const g = parseInt(clean.substring(2, 4), 16);
    const b = parseInt(clean.substring(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  // Tạo 22 hạt lơ lửng siêu nhẹ (đủ tinh tế, không rối mắt, mượt trên mọi điện thoại)
  const COUNT = window.innerWidth < 600 ? 16 : 24;
  const particles = [];
  for (let i = 0; i < COUNT; i++) {
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.8 + Math.random() * 3.4,
      vx: (Math.random() - 0.5) * 0.22,
      vy: 0.14 + Math.random() * 0.26,
      wobble: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.008 + Math.random() * 0.012,
      isPetal: i % 3 === 0,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.012,
      alpha: 0.22 + Math.random() * 0.34
    });
  }

  function animateParticles() {
    requestAnimationFrame(animateParticles);
    if (!isEnabled) return;
    ctx.clearRect(0, 0, width, height);
    const accent = getAccentHex();

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.wobble += p.wobbleSpeed;
      p.x += p.vx + Math.sin(p.wobble) * 0.25;
      p.y += p.vy;
      p.angle += p.spin;

      if (p.y > height + 15) { p.y = -15; p.x = Math.random() * width; }
      if (p.x > width + 15) p.x = -15;
      if (p.x < -15) p.x = width + 15;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = hexToRgba(accent, p.alpha);

      if (p.isPetal) {
        // Cánh hoa oval mỏng nhẹ
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r * 1.4, p.r * 0.75, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Đốm sáng bokeh mờ ấm
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r * 2.2);
        grad.addColorStop(0, hexToRgba(accent, p.alpha * 1.1));
        grad.addColorStop(1, hexToRgba(accent, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  animateParticles();
})();
/* === GIAI ĐOẠN 4 & 5: 10 STYLE ĐỘC QUYỀN + ĐỒNG BỘ 20 BẢNG MÀU === */
(function initSkinSwitcher() {
  const timelineEl = document.querySelector('.timeline');
  if (!timelineEl || document.getElementById('skinSwitcherBar')) return;

  const skins = [
    { id: 'minimal', label: 'Tối giản' },
    { id: 'vibrant', label: 'Thanh xuân' },
    { id: 'polaroid', label: 'Polaroid' },
    { id: 'cinema', label: 'Điện ảnh' },
    { id: 'pastel', label: 'Kẹo ngọt' },
    { id: 'newspaper', label: 'Nhật báo' },
    { id: 'sunset', label: 'Hoàng hôn' },
    { id: 'botanical', label: 'Vườn xanh' },
    { id: 'royal', label: 'Hoàng gia' },
    { id: 'grid', label: 'Lưới ảnh' },
    { id: 'gallery', label: 'Triển lãm' },
    { id: 'square', label: 'Ảnh vuông' },
    { id: 'magazine', label: 'Tạp chí số' }

  ];

  const bar = document.createElement('div');
  bar.id = 'skinSwitcherBar';
  bar.className = 'skin-switcher-bar';
  bar.innerHTML = skins.map(s =>
    '<button type="button" class="skin-pill-btn" data-skin="' + s.id + '">' + s.label + '</button>'
  ).join('');

  timelineEl.parentNode.insertBefore(bar, timelineEl);

  function clearCustomBodyVars() {
    ['--th-bg', '--th-surface', '--th-card-top', '--th-card-bot', '--th-text', '--th-muted', '--th-accent', '--th-border']
      .forEach(v => document.body.style.removeProperty(v));
  }

  function applyRootVarsToBody() {
    const rootStyle = document.documentElement.style;
    ['--th-bg', '--th-surface', '--th-card-top', '--th-card-bot', '--th-text', '--th-muted', '--th-accent', '--th-border']
      .forEach(v => {
        const val = rootStyle.getPropertyValue(v);
        if (val) document.body.style.setProperty(v, val);
      });
  }

  // Tự động nhận diện khi khách bấm vào nút chọn 20 màu ở góc màn hình
  const rootObserver = new MutationObserver(() => {
    applyRootVarsToBody();
  });
  rootObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });

  function syncSkinButtons(skinName) {
    const target = (skinName === 'editorial' || !skinName) ? 'minimal' : skinName;
    if (document.body.getAttribute('data-skin') !== target) {
      document.body.setAttribute('data-skin', target);
    }
    bar.querySelectorAll('.skin-pill-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.skin === target);
    });
  }

  bar.querySelectorAll('.skin-pill-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const chosen = btn.dataset.skin;
      if (chosen !== 'minimal' && window.allowAllSkins === false) {
        alert('✨ Giao diện "' + btn.textContent.trim() + '" thuộc gói Nâng cấp Đa giao diện. Liên hệ Admin để mở khóa ngay nhé!');
        return;
      }
      clearCustomBodyVars();
      syncSkinButtons(chosen);
      if (typeof currentRoomConfig !== 'undefined' && currentRoomConfig) {
        currentRoomConfig.skin = chosen;
      }
      if (typeof roomRef !== 'undefined' && roomRef) {
        try {
          await roomRef.update({ skin: chosen });
        } catch (e) {
          console.warn('Chưa lưu được skin lên cloud:', e);
        }
      }
    });
  });

  if (typeof roomRef !== 'undefined' && roomRef) {
    roomRef.onSnapshot(doc => {
      if (!doc.exists) return;
      const d = doc.data();
      window.allowAllSkins = d.allowAllSkins !== false;
      syncSkinButtons(d.skin || 'minimal');
      if (typeof applyRootVarsToBody === 'function') applyRootVarsToBody();
    });
  } else {
    setTimeout(() => syncSkinButtons(document.body.getAttribute('data-skin')), 600);
  }
})();
/* === TRANG CHỦ GỐC THE MOMENTO (CHỈ CHẠY KHI KHÔNG CÓ ?id=...) === */
(function initLandingHome() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('id')) return;

  document.body.classList.add('is-landing-home');
  document.title = 'The Momento · Lưu giữ kỷ niệm trực tuyến';

  const eyebrow = document.querySelector('#cover .eyebrow');
  const title = document.querySelector('#cover .cover-title');
  const note = document.querySelector('#cover .cover-note');
  const openBtn = document.getElementById('openButton');
  const footerTag = document.querySelector('#cover .cover-footer-tag');

  if (eyebrow) eyebrow.textContent = 'THE MOMENTO · ARCHIVE STUDIO';
  if (title) title.innerHTML = 'Lưu giữ những kỷ niệm,<br><em>của riêng bạn.</em>';
  if (note) note.textContent = 'Không gian lưu trữ kỷ niệm trực tuyến tinh tế dành cho bản thân, gia đình, tình yêu, bạn bè.';
  if (footerTag) footerTag.textContent = 'BẢN THÂN · GIA ĐÌNH · TÌNH YÊU · BẠN BÈ';

  function getSetupBackdrop() {
    const closeBtn = document.getElementById('closeSetupBtn');
    return closeBtn ? closeBtn.closest('.modal-backdrop') : null;
  }

  function setSetupVisible(visible) {
    const bd = getSetupBackdrop();
    if (!bd) return;
    if (visible) {
      bd.style.display = 'flex';
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          bd.classList.add('open');
        });
      });
    } else {
      bd.classList.remove('open');
      setTimeout(() => {
        if (!bd.classList.contains('open')) bd.style.display = 'none';
      }, 380);
    }
  }


  /* 1. Ẩn hộp thoại lúc mới mở trang chủ để hiện Trang bìa Vintage Classic */
  setSetupVisible(false);

  /* 2. Bấm nút "Bắt đầu tạo trang kỷ niệm" trên bìa thì mở hộp thoại */
  if (openBtn) {
    const labelSpan = openBtn.querySelector('span');
    if (labelSpan) labelSpan.textContent = 'Bắt đầu tạo trang kỷ niệm';

    openBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      setSetupVisible(true);
    }, true);
  }

  /* 3. Bấm nút X (#closeSetupBtn) hoặc bấm ra vùng nền tối bên ngoài để đóng */
  const closeSetupBtn = document.getElementById('closeSetupBtn');
  if (closeSetupBtn) {
    closeSetupBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      setSetupVisible(false);
    }, true);
  }

  const bd = getSetupBackdrop();
  if (bd) {
    bd.addEventListener('click', (e) => {
      if (e.target === bd) setSetupVisible(false);
    });
  }
})();
/* === HIỆN MƯỢT TRANG BÌA SAU KHI TẢI XONG DỮ LIỆU PHÒNG === */
(function revealRoomCover() {
  if (!document.body.classList.contains('loading-room')) return;
  const show = () => document.body.classList.add('room-ready');
  if (typeof roomRef !== 'undefined' && roomRef) {
    roomRef.get().then(show).catch(show);
  }
  setTimeout(show, 800);
})();
/* === PHẦN 1: KHÓA MẬT KHẨU TRANG BÌA ĐỒNG NHẤT 3 LOẠI PHÒNG === */
(function initCoverGateUnified() {
  try {
    const roomId = new URLSearchParams(window.location.search).get('id') || 'default';
    if (roomId === 'default') return;
    const COVER_SAVED_KEY = 'momento_cover_saved_pin_' + roomId;
    let coverVerified = false;
    let cachedRoomData = null;

       function isFriendRoom(data) {
      const cfg = data || cachedRoomData || (typeof currentRoomConfig !== 'undefined' ? currentRoomConfig : null);
      if (!cfg) return false;
      const allVals = Object.values(cfg).map(function (v) { return typeof v === 'string' ? v : ''; }).join(' ').toLowerCase();
      return allVals.includes('bạn bè') || allVals.includes('ban be') || allVals.includes('friends') || allVals.includes('friend');
    }


    function isGuestOpenActive(data) {
      const cfg = data || cachedRoomData || (typeof currentRoomConfig !== 'undefined' ? currentRoomConfig : null);
      if (!isFriendRoom(cfg)) return false;
      const postForm = document.getElementById('tab-post');
      return Boolean((cfg && cfg.allowGuestPost) || window.allowGuestPost || (postForm && postForm.textContent.includes('Lưu bút mở:')));
    }

    function updateCoverGateVisibility(data) {
      const gateBox = document.getElementById('coverPinGate');
      if (!gateBox) return;
      gateBox.style.display = isGuestOpenActive(data) ? 'none' : 'flex';
    }

    function setupCoverGate() {
      const coverEl = document.getElementById('cover');
      const openBtn = document.getElementById('openButton');
      if (!coverEl || !openBtn || document.getElementById('coverPinGate')) return;

      const savedPin = localStorage.getItem(COVER_SAVED_KEY) || '';
      const gateBox = document.createElement('div');
      gateBox.id = 'coverPinGate';
      gateBox.style.cssText = 'margin:14px auto 0;max-width:260px;display:flex;flex-direction:column;gap:8px;align-items:center;';
      gateBox.innerHTML =
        '<input type="password" id="coverPinInput" value="' + savedPin.replace(/"/g, '&quot;') + '" placeholder="Nhập mật khẩu để mở..." style="width:100%;padding:9px 12px;border:1px solid var(--th-border);border-radius:999px;text-align:center;font:inherit;font-size:13px;background:var(--th-card-top);color:var(--th-text);" />' +
        '<label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--th-muted);cursor:pointer;user-select:none;">' +
          '<input type="checkbox" id="coverRememberChk"' + (savedPin ? ' checked' : '') + ' style="width:auto;accent-color:var(--th-accent);cursor:pointer;" /> Nhớ đăng nhập trang bìa' +
        '</label>' +
        '<div id="coverPinErr" style="font-size:12px;color:#c93b3b;min-height:16px;"></div>';

      openBtn.parentNode.insertBefore(gateBox, openBtn);
      updateCoverGateVisibility(cachedRoomData);

      const pinInp = document.getElementById('coverPinInput');
      const remChk = document.getElementById('coverRememberChk');
      const errEl = document.getElementById('coverPinErr');

      remChk.addEventListener('change', function () {
        if (!this.checked) localStorage.removeItem(COVER_SAVED_KEY);
      });

      openBtn.addEventListener('click', async function (e) {
        if (coverVerified) { coverVerified = false; return; }
        e.preventDefault();
        e.stopImmediatePropagation();

        // Nạp dữ liệu phòng mới nhất để kiểm tra chính xác loại phòng & trạng thái Mở cho bạn bè
        if (!cachedRoomData && typeof firebase !== 'undefined' && firebase.firestore) {
          errEl.textContent = '⏳ Đang kiểm tra...';
          try {
            const snap = await firebase.firestore().collection('rooms').doc(roomId).get();
            if (snap.exists) cachedRoomData = snap.data();
          } catch (err) { errEl.textContent = '⚠️ Lỗi mạng, bấm lại nhé!'; return; }
        }

        // Nếu là phòng Bạn bè VÀ đang bật Mở cho bạn bè -> mở thẳng không cần hỏi mật khẩu trang bìa
        if (isGuestOpenActive(cachedRoomData)) {
          errEl.textContent = '';
          coverVerified = true;
          openBtn.click();
          return;
        }

        const entered = (pinInp.value || '').trim();
        const cfg = cachedRoomData || (typeof currentRoomConfig !== 'undefined' ? currentRoomConfig : null);
        const realPin = (cfg && cfg.adminPin) ? String(cfg.adminPin).trim() : '';

        if (realPin && entered !== realPin) {
          errEl.textContent = entered ? '❌ Sai mật khẩu mở trang!' : '⚠️ Vui lòng nhập mật khẩu!';
          pinInp.value = ''; pinInp.focus(); return;
        }

        errEl.textContent = '';
        if (remChk.checked && entered) localStorage.setItem(COVER_SAVED_KEY, entered);
        else { localStorage.removeItem(COVER_SAVED_KEY); pinInp.value = ''; }
        coverVerified = true;
        openBtn.click();
      }, true);

      pinInp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); openBtn.click(); }
      });
    }

    if (typeof firebase !== 'undefined' && firebase.firestore) {
      firebase.firestore().collection('rooms').doc(roomId).onSnapshot(function (snap) {
        if (snap.exists) {
          cachedRoomData = snap.data();
          updateCoverGateVisibility(cachedRoomData);
        }
      });
    }

    setTimeout(setupCoverGate, 300);
  } catch (err) { console.warn(err); }
})();
/* === PHẦN 2: MẬT KHẨU QUẢN TRỊ LƯU TRONG PHIÊN (ĐỦ CẢ 4 TAB KỂ CẢ MỐC NGÀY) === */
(function initUnifiedAdminPin() {
  try {
    const roomId = new URLSearchParams(window.location.search).get('id') || 'default';
    if (roomId === 'default') return;
    const ADMIN_SESSION_KEY = 'momento_strict_admin_pin_' + roomId;
    const pinIds = ['postPinInput', 'musicPinInput', 'datePinInput', 'bgPinInput'];
    let cachedRoomData = null;

    try {
      Object.keys(sessionStorage).forEach(function (k) {
        if (k !== ADMIN_SESSION_KEY && (k.includes(roomId) || k.toLowerCase().includes('pin'))) sessionStorage.removeItem(k);
      });
    } catch (e) {}

    function isFriendRoom() {
      const cfg = cachedRoomData || (typeof currentRoomConfig !== 'undefined' ? currentRoomConfig : null);
      if (!cfg) return false;
      const allVals = Object.values(cfg).map(function (v) { return typeof v === 'string' ? v : ''; }).join(' ').toLowerCase();
      return allVals.includes('friends');
    }

    function isGuestOpenMode() {
      if (!isFriendRoom()) return false;
      const postForm = document.getElementById('tab-post');
      return Boolean((postForm && postForm.textContent.includes('Lưu bút mở:')) || window.allowGuestPost || (cachedRoomData && cachedRoomData.allowGuestPost) || (typeof currentRoomConfig !== 'undefined' && currentRoomConfig && currentRoomConfig.allowGuestPost));
    }

    function clearAdminPin() {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
      pinIds.forEach(function (id) { const el = document.getElementById(id); if (el) el.value = ''; });
      syncAdminFields();
    }

    function syncAdminFields() {
      const savedAdmin = sessionStorage.getItem(ADMIN_SESSION_KEY) || '';
      const friendMode = isFriendRoom();
      const guestOpen = isGuestOpenMode();

      const postForm = document.getElementById('tab-post');
      if (postForm && cachedRoomData) {
        postForm.querySelectorAll('div').forEach(function (div) {
          const txt = div.textContent || '';
          if (txt.includes('Mở cho bạn') || txt.includes('Lưu bút mở:') || txt.includes('Đang khóa: Chỉ chủ phòng')) {
            div.style.setProperty('display', friendMode ? 'flex' : 'none', 'important');
          }
        });
      }

      pinIds.forEach(function (id) {
        const inp = document.getElementById(id);
        if (!inp) return;
        const container = inp.closest('form') || inp.closest('#tab-post, #tab-music, #tab-date, #tab-bg');
        if (!container) return;
        const pinGroup = inp.closest('.pin-group') || inp.parentElement;
        const rawChk = container.querySelector('input[type="checkbox"]:not(.keep-saved-pin-chk)');
        const remGroup = container.querySelector('.remember-group') || (rawChk ? rawChk.closest('label, div') : null);
        let notice = container.querySelector('.saved-pin-notice');

        if (savedAdmin) {
          inp.value = savedAdmin;
          if (pinGroup) pinGroup.style.setProperty('display', 'none', 'important');
          if (remGroup) remGroup.style.setProperty('display', 'none', 'important');
          if (!notice) {
            notice = document.createElement('label');
            notice.className = 'saved-pin-notice';
            notice.style.cssText = 'display:flex;align-items:center;gap:8px;padding:10px 12px;margin:10px 0;border:1px solid var(--th-border);border-radius:10px;font-size:13px;color:var(--th-accent);background:var(--th-card-top);cursor:pointer;user-select:none;';
            notice.innerHTML = '<input type="checkbox" class="keep-saved-pin-chk" checked style="width:auto;accent-color:var(--th-accent);cursor:pointer;" /> <span>🔒 Mật khẩu đã lưu sẵn (bỏ tích để xóa lưu)</span>';
            const anchor = remGroup || pinGroup;
            if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(notice, anchor.nextSibling);
            else container.appendChild(notice);
            notice.querySelector('.keep-saved-pin-chk').addEventListener('change', function () {
              if (!this.checked) clearAdminPin();
            });
          } else {
            notice.style.setProperty('display', 'flex', 'important');
            const chk = notice.querySelector('.keep-saved-pin-chk');
            if (chk) chk.checked = true;
          }
        } else {
          if (notice) notice.style.setProperty('display', 'none', 'important');
          if (id === 'postPinInput' && guestOpen) {
            if (pinGroup) pinGroup.style.setProperty('display', 'none', 'important');
            if (remGroup) remGroup.style.setProperty('display', 'none', 'important');
          } else {
            if (pinGroup) pinGroup.style.setProperty('display', 'block', 'important');
            if (remGroup) remGroup.style.setProperty('display', 'block', 'important');
          }
        }
      });
    }

    async function verifyAndProcessTab(container, e, isSubmitEvent) {
      const inp = container.querySelector('input[type="password"]');
      const chk = container.querySelector('input[type="checkbox"]:not(.keep-saved-pin-chk)');
      const savedAdmin = sessionStorage.getItem(ADMIN_SESSION_KEY) || '';
      const entered = savedAdmin || (inp ? inp.value.trim() : '');
      const shouldSave = Boolean(savedAdmin) || Boolean(chk && chk.checked);

      if (container.id === 'tab-post' && isGuestOpenMode() && !entered) return true;

      const msgEl = document.getElementById('modalStatusMsg');
      const cfg = cachedRoomData || (typeof currentRoomConfig !== 'undefined' ? currentRoomConfig : null);
      let realPin = (cfg && cfg.adminPin) ? String(cfg.adminPin).trim() : '';

      if (!realPin && typeof firebase !== 'undefined' && firebase.firestore) {
        try {
          const snap = await firebase.firestore().collection('rooms').doc(roomId).get();
          if (snap.exists && snap.data().adminPin) realPin = String(snap.data().adminPin).trim();
        } catch (err) {}
      }

      if (realPin && entered !== realPin) {
        if (e) { e.preventDefault(); e.stopImmediatePropagation(); }
        if (msgEl) {
          msgEl.textContent = entered ? '❌ Sai mật khẩu quản trị!' : '⚠️ Vui lòng nhập mật khẩu quản trị!';
          msgEl.style.color = '#c93b3b';
        }
        if (inp) inp.value = '';
        clearAdminPin();
        return false;
      }

      if (shouldSave && entered) {
        sessionStorage.setItem(ADMIN_SESSION_KEY, entered);
        if (inp) inp.value = entered;
        syncAdminFields();
      } else {
        sessionStorage.removeItem(ADMIN_SESSION_KEY);
        if (inp) inp.value = entered;
        setTimeout(function () {
          pinIds.forEach(function (id) { const el = document.getElementById(id); if (el) el.value = ''; });
          syncAdminFields();
        }, 120);
      }
      return true;
    }

    let bypassCheck = false;

    document.addEventListener('submit', async function (e) {
      const form = e.target;
      if (!form || !form.matches('#tab-post, #tab-music, #tab-date, #tab-bg')) return;
      if (bypassCheck) { bypassCheck = false; return; }

      e.preventDefault();
      e.stopImmediatePropagation();
      const ok = await verifyAndProcessTab(form, e, true);
      if (ok) {
        bypassCheck = true;
        form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      }
    }, true);

    if (typeof firebase !== 'undefined' && firebase.firestore) {
      firebase.firestore().collection('rooms').doc(roomId).onSnapshot(function (snap) {
        if (snap.exists) { cachedRoomData = snap.data(); syncAdminFields(); }
      });
    }

    setTimeout(syncAdminFields, 350);

    document.addEventListener('click', async function (e) {
      const btn = e.target.closest('button, .admin-fab, .modal-tab');
      if (!btn) return;

      if (btn.textContent && (btn.textContent.includes('Mở cho bạn') || btn.textContent.includes('Khóa lại'))) {
        sessionStorage.removeItem(ADMIN_SESSION_KEY);
      }

      // Bắt thêm trường hợp nút Lưu trong #tab-date là button thường (không gọi submit form)
      const dateTab = btn.closest('#tab-date');
      if (dateTab && btn.type !== 'submit' && (btn.textContent.includes('Lưu') || btn.textContent.includes('Cập nhật') || btn.classList.contains('btn-primary'))) {
        await verifyAndProcessTab(dateTab, e, false);
      }

      setTimeout(syncAdminFields, 80);
      setTimeout(syncAdminFields, 350);
    }, true);
  } catch (err) { console.warn(err); }
})();

/* === PHẦN 3: QUYỀN BẠN BÈ CHỈ XÓA BÀI VỪA ĐĂNG & KHÓA ẢNH CŨ === */
(function initStrictGuestBoundary() {
  try {
    const roomId = new URLSearchParams(window.location.search).get('id') || 'default';
    if (roomId === 'default') return;
    const ADMIN_SESSION_KEY = 'momento_strict_admin_pin_' + roomId;
    const GUEST_OWN_KEY = 'momento_guest_own_posts_' + roomId;
    let awaitingNewPost = false;

    function getOwnIds() {
      try { return JSON.parse(localStorage.getItem(GUEST_OWN_KEY) || '[]'); } catch (e) { return []; }
    }

    function addOwnId(id) {
      if (!id) return;
      const list = getOwnIds();
      if (!list.includes(id)) { list.push(id); localStorage.setItem(GUEST_OWN_KEY, JSON.stringify(list)); }
    }

    function isGuestOpen() {
      const postForm = document.getElementById('tab-post');
      return Boolean((postForm && postForm.textContent.includes('Lưu bút mở:')) || window.allowGuestPost || (typeof currentRoomConfig !== 'undefined' && currentRoomConfig && currentRoomConfig.allowGuestPost));
    }

    function applyCardGuards() {
      const isAdmin = Boolean(sessionStorage.getItem(ADMIN_SESSION_KEY));
      const guestOpen = isGuestOpen();
      const ownIds = getOwnIds();

      document.querySelectorAll('[data-id], .memory-card, .timeline-item, article').forEach(function (card) {
        const postId = card.getAttribute('data-id') || card.dataset.postId || '';
        if (!postId) return;
        const isOwn = guestOpen && ownIds.includes(postId);
        const delBtns = card.querySelectorAll('.btn-delete-post, .delete-btn, [data-action="delete"], button[title*="Xóa"]');
        const editBtns = card.querySelectorAll('.btn-edit-post, .edit-btn, [data-action="edit"], button[title*="Sửa"]');

        if (isAdmin) {
          delBtns.forEach(function (b) { b.style.removeProperty('display'); b.dataset.guestAllowed = 'true'; });
          editBtns.forEach(function (b) { b.style.removeProperty('display'); });
        } else if (isOwn) {
          delBtns.forEach(function (b) { b.style.removeProperty('display'); b.dataset.guestAllowed = 'true'; });
          editBtns.forEach(function (b) { b.style.setProperty('display', 'none', 'important'); });
        } else if (guestOpen) {
          delBtns.forEach(function (b) { b.style.setProperty('display', 'none', 'important'); b.dataset.guestAllowed = 'false'; });
          editBtns.forEach(function (b) { b.style.setProperty('display', 'none', 'important'); });
        } else {
          delBtns.forEach(function (b) { b.style.removeProperty('display'); b.dataset.guestAllowed = 'false'; });
          editBtns.forEach(function (b) { b.style.removeProperty('display'); });
        }
      });
    }

    document.addEventListener('submit', function (e) {
      if (e.target && e.target.id === 'tab-post' && isGuestOpen() && !sessionStorage.getItem(ADMIN_SESSION_KEY)) awaitingNewPost = true;
    }, true);

    if (typeof firebase !== 'undefined' && firebase.firestore) {
      firebase.firestore().collection('rooms').doc(roomId).collection('memories').orderBy('createdAt', 'desc').limit(1).onSnapshot(function (snap) {
        if (awaitingNewPost && !snap.empty) { addOwnId(snap.docs[0].id); awaitingNewPost = false; setTimeout(applyCardGuards, 200); }
      });
    }

    document.addEventListener('click', async function (e) {
      const delBtn = e.target.closest('.btn-delete-post, .delete-btn, [data-action="delete"], button[title*="Xóa"]');
      if (delBtn && !sessionStorage.getItem(ADMIN_SESSION_KEY) && isGuestOpen()) {
        const card = delBtn.closest('[data-id], .memory-card, .timeline-item, article');
        const postId = card ? (card.getAttribute('data-id') || card.dataset.postId || '') : '';
        e.preventDefault(); e.stopImmediatePropagation();
        if (delBtn.dataset.guestAllowed === 'true' && postId && getOwnIds().includes(postId)) {
          if (confirm('Bạn muốn xóa kỷ niệm bạn vừa đăng này?')) {
            try { await firebase.firestore().collection('rooms').doc(roomId).collection('memories').doc(postId).delete(); }
            catch (err) { alert('Không thể xóa bài viết lúc này, thử lại nhé!'); }
          }
        }
        return;
      }
      if (e.target.closest('button, .admin-fab, .modal-tab')) setTimeout(applyCardGuards, 250);
    }, true);

    setTimeout(function () {
      const tl = document.getElementById('timeline') || document.querySelector('.timeline, main');
      if (tl) new MutationObserver(applyCardGuards).observe(tl, { childList: true, subtree: true });
      applyCardGuards();
    }, 450);
  } catch (err) { console.warn(err); }
})();
// === THANH ĐỊNH VỊ DÒNG THỜI GIAN MINI CHO 7 GIAO DIỆN ĐẶC BIỆT ===
(function initMiniTimelineTracker() {
  
  const ALLOWED_SKINS = [
    'minimal', 'vibrant', 'polaroid', 'cinema', 'pastel',
    'newspaper', 'sunset', 'botanical', 'royal', 'grid',
    'gallery', 'square', 'magazine'
  ];

  const tracker = document.createElement('aside');
  tracker.id = 'miniTimelineTracker';
  tracker.className = 'mini-timeline-tracker';
  tracker.setAttribute('aria-hidden', 'true');
  tracker.innerHTML =
    '<div class="mtt-chapter" id="mttChapter">01</div>' +
    '<div class="mtt-track">' +
      '<div class="mtt-fill" id="mttFill"></div>' +
      '<div class="mtt-thumb" id="mttThumb"></div>' +
    '</div>' +
    '<div class="mtt-total" id="mttTotal">01</div>';
  document.body.appendChild(tracker);

  const fillEl = document.getElementById('mttFill');
  const thumbEl = document.getElementById('mttThumb');
  const chapterEl = document.getElementById('mttChapter');
  const totalEl = document.getElementById('mttTotal');

  function updateTracker() {
    const skin = document.body.getAttribute('data-skin') || 'minimal';
    const timelineEl = document.getElementById('timeline');
    if (!timelineEl || !ALLOWED_SKINS.includes(skin)) {
      tracker.classList.remove('is-visible');
      return;
    }

    const rect = timelineEl.getBoundingClientRect();
    const viewH = window.innerHeight;
    const inTimeline = rect.top < viewH * 0.72 && rect.bottom > viewH * 0.25;

    if (!inTimeline) {
      tracker.classList.remove('is-visible');
      return;
    }

    tracker.classList.add('is-visible');

    // Tính % tiến độ cuộn qua vùng #timeline
    const totalScrollable = Math.max(1, rect.height - viewH * 0.45);
    const scrolled = Math.min(totalScrollable, Math.max(0, viewH * 0.35 - rect.top));
    const pct = Math.round((scrolled / totalScrollable) * 100);

    fillEl.style.height = pct + '%';
    thumbEl.style.top = pct + '%';

    // Xác định thẻ kỷ niệm đang nằm ở tầm mắt để nhảy số chương
    const cards = timelineEl.querySelectorAll('.memory-card');
    if (cards.length > 0) {
      totalEl.textContent = String(cards.length).padStart(2, '0');
      let activeIdx = 0;
      const focusLine = viewH * 0.45;
      cards.forEach((card, idx) => {
        if (card.getBoundingClientRect().top <= focusLine) activeIdx = idx;
      });
      chapterEl.textContent = String(activeIdx + 1).padStart(2, '0');
    }
  }

  window.addEventListener('scroll', updateTracker, { passive: true });
  window.addEventListener('resize', updateTracker, { passive: true });

  const observer = new MutationObserver(updateTracker);
  observer.observe(document.body, { attributes: true, attributeFilter: ['data-skin'] });
  setInterval(updateTracker, 800);
})();
// === MENU ĐIỀU KHIỂN TẬP TRUNG TRÊN TOPBAR (NỐI KHÍT 20 MÀU, 13 THEME, HẠT BAY, ÂM THANH) ===
(function initUnifiedTopbarMenu() {
  const topbar = document.getElementById('topbar');
  if (!topbar) return;

  const menuWrap = document.createElement('div');
  menuWrap.className = 'topbar-menu-wrap';
  menuWrap.innerHTML =
    '<button type="button" class="topbar-menu-btn" id="unifiedMenuBtn" aria-expanded="false">' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>' +
      '<span>Menu</span>' +
    '</button>' +
    '<div class="topbar-dropdown" id="unifiedMenuDropdown">' +
      '<div class="td-section">' +
        '<div class="td-label">Quản lý kỷ niệm</div>' +
        '<div class="td-row-2">' +
          '<button type="button" class="td-action-btn" id="menuAddMemBtn">＋ Thêm kỷ niệm</button>' +
          '<button type="button" class="td-action-btn" id="menuSettingsBtn">⚙ Cài đặt</button>' +
        '</div>' +
      '</div>' +
      '<div class="td-section">' +
        '<div class="td-label">Trải nghiệm & Hiệu ứng</div>' +
        '<div class="td-row-2">' +
          '<button type="button" class="td-action-btn" id="menuMusicToggleBtn">🔇 Âm thanh: Tắt</button>' +
          '<button type="button" class="td-action-btn" id="menuParticleToggleBtn">✦ Hạt bay: Bật</button>' +
        '</div>' +
      '</div>' +
      '<div class="td-section">' +
        '<div class="td-label">Chia sẻ trang kỷ niệm</div>' +
        '<div class="td-row-2">' +
          '<button type="button" class="td-action-btn" id="menuCopyLinkBtn">🔗 Copy link</button>' +
          '<button type="button" class="td-action-btn" id="menuDownloadQrBtn">📱 Tải mã QR</button>' +
        '</div>' +
      '</div>' +
      '<div class="td-section" id="menuSkinsSection">' +
        '<div class="td-label">13 Giao diện độc bản</div>' +
        '<div class="td-skins-grid" id="menuSkinsSlot"></div>' +
      '</div>' +
      '<div class="td-section" id="menuColorsSection">' +
        '<div class="td-label">20 Bảng màu</div>' +
        '<div class="td-colors-grid" id="menuColorsSlot"></div>' +
      '</div>' +
    '</div>';

  topbar.appendChild(menuWrap);

  const menuBtn = document.getElementById('unifiedMenuBtn');
  const dropdown = document.getElementById('unifiedMenuDropdown');

  // Bấm vào nút Menu để bật/tắt; bấm bên trong dropdown thì giữ nguyên không đóng
  menuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = dropdown.classList.toggle('is-open');
    menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    syncOuterControls();
  });

  dropdown.addEventListener('click', (e) => {
    e.stopPropagation();
  });

    document.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    if (!menuWrap.contains(e.target)) {
      dropdown.classList.remove('is-open');
      menuBtn.setAttribute('aria-expanded', 'false');
    }
  });


  // 1. Nút Thêm kỷ niệm & Cài đặt (tự tìm mọi thẻ button/a/div bên ngoài và kích hoạt chuẩn)
  function clickOuterControl(regex) {
    const candidates = Array.from(
      document.querySelectorAll('button, a, [role="button"], [id*="add" i], [id*="mem" i], [id*="set" i], [class*="fab" i], [class*="btn" i]')
    );
    const target = candidates.find((el) => {
      if (menuWrap.contains(el)) return false;
      const info = [
        el.textContent,
        el.id,
        el.className,
        el.getAttribute('title'),
        el.getAttribute('aria-label')
      ].join(' ');
      return regex.test(info);
    });
    if (target) {
      target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      target.click();
    }
  }

  document.getElementById('menuAddMemBtn').addEventListener('click', () => {
    dropdown.classList.remove('is-open');
    clickOuterControl(/thêm kỷ niệm|thêm mới|add.?mem|new.?mem/i);
  });

  document.getElementById('menuSettingsBtn').addEventListener('click', () => {
    dropdown.classList.remove('is-open');
    clickOuterControl(/cài đặt|thiết lập|setting|config/i);
  });

    // 2. Nút Âm thanh (gọi thẳng hàm toggleMusic() & biến isMusicPlaying gốc ở dòng 66, 312)
  const menuMusicBtn = document.getElementById('menuMusicToggleBtn');
  function updateMusicLabel() {
    const isOn = typeof isMusicPlaying !== 'undefined' ? isMusicPlaying : (bgMusic && !bgMusic.paused);
    menuMusicBtn.textContent = isOn ? '🔊 Âm thanh: Bật' : '🔇 Âm thanh: Tắt';
    menuMusicBtn.classList.toggle('is-active', Boolean(isOn));
  }
  menuMusicBtn.addEventListener('click', () => {
    if (typeof toggleMusic === 'function') {
      toggleMusic();
    }
    setTimeout(updateMusicLabel, 120);
  });



  // 3. Nút Hạt bay (nối thẳng .ambient-toggle-btn, giữ nguyên menu)
  const menuParticleBtn = document.getElementById('menuParticleToggleBtn');
  function updateParticleLabel() {
    const outerP = document.querySelector('.ambient-toggle-btn');
    const isOff = outerP ? outerP.classList.contains('off') : false;
    menuParticleBtn.textContent = isOff ? '🚫 Hạt bay: Tắt' : '✦ Hạt bay: Bật';
    menuParticleBtn.classList.toggle('is-active', !isOff);
  }
  menuParticleBtn.addEventListener('click', () => {
    const outerP = document.querySelector('.ambient-toggle-btn');
    if (outerP) outerP.click();
    setTimeout(updateParticleLabel, 80);
  });

  // 4. Nút Copy link & Tải QR (nối thẳng 2 nút dưới đồng hồ, giữ nguyên menu)
  document.getElementById('menuCopyLinkBtn').addEventListener('click', function () {
    const outerCopy = Array.from(document.querySelectorAll('button')).find(
      (b) => !menuWrap.contains(b) && b.textContent.trim().toLowerCase() === 'copy link'
    );
    if (outerCopy) outerCopy.click();
    else navigator.clipboard?.writeText(window.location.href);
    this.textContent = '✅ Đã copy link';
    setTimeout(() => { this.textContent = '🔗 Copy link'; }, 1800);
  });

  document.getElementById('menuDownloadQrBtn').addEventListener('click', () => {
    const outerQr = Array.from(document.querySelectorAll('button')).find(
      (b) => !menuWrap.contains(b) && b.textContent.trim().toLowerCase().includes('tải qr')
    );
    if (outerQr) outerQr.click();
  });

  // 5. Đưa thanh 13 giao diện (.skin-switcher-bar) & bảng 20 màu (#themePanel) vào Menu
  function syncOuterControls() {
    updateMusicLabel();
    updateParticleLabel();

        const skinsSlot = document.getElementById('menuSkinsSlot');
    const skinsSec = document.getElementById('menuSkinsSection');
    const oldSkinBar = document.querySelector('.skin-switcher-bar');
    if (oldSkinBar && !oldSkinBar.dataset.resetColorBound) {
      oldSkinBar.dataset.resetColorBound = '1';
      oldSkinBar.addEventListener('click', (e) => {
        if (e.target.closest('button') && typeof window.__resetToDefaultThemeColor === 'function') {
          window.__resetToDefaultThemeColor();
        }
      });
    }
    if (oldSkinBar && skinsSlot && !skinsSlot.contains(oldSkinBar)) {
      skinsSlot.appendChild(oldSkinBar);
    }
    if (skinsSec) {
      skinsSec.style.display = (oldSkinBar && oldSkinBar.children.length > 0) ? 'block' : 'none';
    }


    const colorsSlot = document.getElementById('menuColorsSlot');
    const themePanel = document.getElementById('themePanel');
    if (themePanel && colorsSlot && !colorsSlot.contains(themePanel)) {
      colorsSlot.appendChild(themePanel);
    }
  }

  setInterval(syncOuterControls, 400);
})();
// === THÊM DÒNG CHỮ "LIÊN HỆ ADMIN" Ở DƯỚI CÙNG MENU ===
(function addAdminContactFooterToMenu() {
  const dropdown = document.getElementById('unifiedMenuDropdown');
  if (!dropdown || document.getElementById('menuAdminContactFooter')) return;

  const footer = document.createElement('div');
  footer.id = 'menuAdminContactFooter';
  footer.className = 'td-admin-contact';
  // Sau này muốn gắn link chỉ cần đổi <span> thành <a href="LINK_CUA_BAN" target="_blank">Liên hệ admin</a>
   footer.innerHTML = '<span>Liên hệ admin</span>' +
    '<p style="margin-top: 6px; font-size: 12.5px; color: #7a6a60;">Email: <a href="mailto:themomento.vn@gmail.com" style="color: inherit; text-decoration: underline;">themomento.vn@gmail.com</a></p>';


  dropdown.appendChild(footer);
})();
// === NÂNG CẤP MỤC "BẢN THÂN", 2 TIÊU ĐỀ GIỚI HẠN KÝ TỰ (30/42) & SỬA CHỮ TRONG MENU ===
(function initCustomTitlesAndPersonalMode() {
  // 1. Bổ sung bộ mẫu chữ mặc định cho mục "Bản thân" (personal)
  if (typeof PURPOSE_TEMPLATES !== 'undefined') {
    PURPOSE_TEMPLATES.personal = {
      icon: '✦',
      coverEyebrow: 'NHẬT KÝ & HÀNH TRÌNH RIÊNG',
      coverLine1: 'My Quiet,',
      coverLine2: 'Little World.',
      coverSub: 'NƠI LƯU GIỮ NHỮNG THÁNG NĂM TRƯỞNG THÀNH',
      heroKicker: 'MY PERSONAL ARCHIVE',
      heroHtml: 'Những <em>khoảnh khắc</em> của riêng mình',
      counterTag: '✦ HÀNH TRÌNH BẢN THÂN ✦',
      counterUnit: 'ngày trưởng thành',
      ending: 'Mỗi ngày trôi qua đều là một trang viết đáng trân trọng của chính mình.'
    };
  }

  // Hàm định dạng & áp dụng 2 tiêu đề tùy chỉnh lên trang bìa + trang kỷ niệm
  function applyCustomRoomTitles(cfg) {
    if (!cfg) return;
    const h1 = document.querySelector('#cover h1, .cover-title');
    if (h1 && cfg.customCoverTitle && cfg.customCoverTitle.trim()) {
      const raw1 = cfg.customCoverTitle.trim();
      const words1 = raw1.split(/\s+/);
      h1.innerHTML = '';
      if (words1.length >= 2) {
        const mid = Math.ceil(words1.length / 2);
        h1.appendChild(document.createTextNode(words1.slice(0, mid).join(' ')));
        h1.appendChild(document.createElement('br'));
        const em = document.createElement('em');
        em.textContent = words1.slice(mid).join(' ');
        h1.appendChild(em);
      } else {
        h1.textContent = raw1;
      }
    }

    const heroTitleEl = document.querySelector('#memories h1, .hero-title');
    if (heroTitleEl && cfg.customHeroTitle && cfg.customHeroTitle.trim()) {
      const raw2 = cfg.customHeroTitle.trim();
      const words2 = raw2.split(/\s+/);
      heroTitleEl.innerHTML = '';
      if (words2.length >= 3) {
        const startEm = Math.floor(words2.length / 3);
        const endEm = Math.max(startEm + 1, Math.ceil((words2.length * 2) / 3));
        heroTitleEl.appendChild(document.createTextNode(words2.slice(0, startEm).join(' ') + ' '));
        const em = document.createElement('em');
        em.textContent = words2.slice(startEm, endEm).join(' ');
        heroTitleEl.appendChild(em);
        if (endEm < words2.length) {
          heroTitleEl.appendChild(document.createTextNode(' ' + words2.slice(endEm).join(' ')));
        }
      } else {
        heroTitleEl.textContent = raw2;
      }
    }
  }

  // Chặn và nâng cấp hàm applyRoomConfig gốc để luôn hiển thị 2 tiêu đề tùy chỉnh
  if (typeof applyRoomConfig === 'function') {
    const origApplyRoomConfig = applyRoomConfig;
    window.applyRoomConfig = function (cfg) {
      origApplyRoomConfig(cfg);
      applyCustomRoomTitles(cfg);
    };
  }
  setTimeout(() => {
    if (typeof currentRoomConfig !== 'undefined') applyCustomRoomTitles(currentRoomConfig);
  }, 500);

  // 2. Nâng cấp hộp thoại "Khởi tạo kỷ niệm" ở trang gốc (thêm mục Bản thân + 2 ô Tiêu đề 30 & 42 ký tự)
  let pendingCustomCover = '';
  let pendingCustomHero = '';

  function enhanceCreateModal() {
  const submitBtn = document.getElementById('setupSubmitBtn');
  const modalForm = document.getElementById('setupCoupleForm');
  const purposeRow = document.getElementById('purposePicker');
  if (!submitBtn || !modalForm || !purposeRow || document.getElementById('customTitlesBox')) return;

  // Thêm nút "◈ Bản thân" vào hàng chọn mục đích (lưới 2x2)
  const familyBtn = purposeRow.querySelector('[data-val="family"]');
  if (familyBtn && !purposeRow.querySelector('[data-val="personal"]')) {
    purposeRow.style.gridTemplateColumns = 'repeat(2, 1fr)';

    const personalBtn = familyBtn.cloneNode(true);
    personalBtn.setAttribute('data-val', 'personal');
    personalBtn.textContent = 'Bản thân';
    personalBtn.classList.remove('active');
    personalBtn.style.border = '1px solid var(--th-border)';
    personalBtn.style.background = 'var(--th-card)';
    personalBtn.style.color = 'var(--th-text)';
    purposeRow.appendChild(personalBtn);

    const updatePersonalUI = (isPersonal) => {
      const titleEl = document.getElementById('setupModalTitle');
      const famBox = document.getElementById('familySubPicker');
      const name2Input = document.getElementById('setupName2');
      const name2Group = name2Input ? name2Input.closest('.form-group') : null;
      const c1 = document.getElementById('initCoverTitleInput');
      const c2 = document.getElementById('initHeroTitleInput');

           if (isPersonal) {
        window.__selectedPersonalPurpose = true;
        if (titleEl) titleEl.textContent = 'Khởi tạo nhật ký bản thân';
        const l1 = document.getElementById('setupLabel1');
        const i1 = document.getElementById('setupName1');
        if (l1) l1.textContent = 'Tên của bạn';
        if (i1) i1.placeholder = 'Ví dụ: Minh Anh';

        if (famBox) famBox.style.display = 'none';
        if (name2Group) name2Group.style.display = 'none';
        if (name2Input) {
          name2Input.required = false;
          name2Input.value = 'Me';
        }
        if (c1) c1.placeholder = 'Mặc định: Every *chapter* of me';
        if (c2) c2.placeholder = 'Mặc định: Góc *kỷ niệm* của tôi';
      } else {
        window.__selectedPersonalPurpose = false;
        if (name2Group) name2Group.style.display = '';
        if (name2Input) {
          name2Input.required = true;
          if (name2Input.value === 'Me') name2Input.value = '';
        }
        if (c1) c1.placeholder = 'Mặc định: Good Times, Crazy Friends.';
        if (c2) c2.placeholder = 'Mặc định: Những khoảnh khắc không thể quên';
      }
    };

    personalBtn.addEventListener('click', () => {
      purposeRow.querySelectorAll('.purpose-opt').forEach((b) => {
        const active = b === personalBtn;
        b.classList.toggle('active', active);
        b.style.border = active ? '1.5px solid var(--th-accent)' : '1px solid var(--th-border)';
        b.style.background = active ? 'var(--th-soft)' : 'var(--th-card)';
        b.style.color = active ? 'var(--th-accent)' : 'var(--th-text)';
      });
      updatePersonalUI(true);
    });

    purposeRow.querySelectorAll('.purpose-opt').forEach((btn) => {
      if (btn !== personalBtn) {
        btn.addEventListener('click', () => updatePersonalUI(false));
      }
    });
  }

  // Chèn 2 ô nhập Tiêu đề 1 (30 ký tự) và Tiêu đề 2 (42 ký tự) ngay trên ô Mật khẩu quản trị
 const pinInput = document.getElementById('setupPin') || modalForm.querySelector('input[type="password"]') || modalForm.querySelectorAll('input')[modalForm.querySelectorAll('input').length - 1];
const pinGroup = pinInput ? pinInput.closest('.form-group') : null;
const targetAnchor = (pinGroup && pinGroup.parentNode === modalForm) ? pinGroup : submitBtn;

const box = document.createElement('div');
box.id = 'customTitlesBox';
box.className = 'custom-titles-box';
box.innerHTML =
  '<div class="ct-field">' +
    '<div class="ct-head"><label for="initCoverTitleInput">Tiêu đề trang bìa (tùy chọn)</label><span id="initCoverCount">0/30</span></div>' +
    '<input type="text" id="initCoverTitleInput" maxlength="30" placeholder="Mặc định: Good Times, Crazy Friends.">' +
  '</div>' +
  '<div class="ct-field">' +
    '<div class="ct-head"><label for="initHeroTitleInput">Tiêu đề trang kỷ niệm (tùy chọn)</label><span id="initHeroCount">0/42</span></div>' +
    '<input type="text" id="initHeroTitleInput" maxlength="42" placeholder="Mặc định: Những khoảnh khắc không thể quên">' +
  '</div>';

if (targetAnchor && targetAnchor.parentNode === modalForm) {
  modalForm.insertBefore(box, targetAnchor);
} else {
  modalForm.appendChild(box);
}

   const c1 = document.getElementById('initCoverTitleInput');
  const c2 = document.getElementById('initHeroTitleInput');
  c1.addEventListener('input', () => {
    document.getElementById('initCoverCount').textContent = c1.value.length + '/30';
    pendingCustomCover = c1.value.trim();
  });
  c2.addEventListener('input', () => {
    document.getElementById('initHeroCount').textContent = c2.value.length + '/42';
    pendingCustomHero = c2.value.trim();
  });

  // Ghi nhận lựa chọn "Bản thân" & 2 tiêu đề trước khi gửi tạo phòng lên Firebase
  submitBtn.addEventListener('click', () => {
    pendingCustomCover = c1.value.trim();
    pendingCustomHero = c2.value.trim();
    const personalActive = purposeRow.querySelector('[data-val="personal"].active');
    window.__selectedPersonalPurpose = Boolean(personalActive);
  }, true);
}

  // Tự động gắn thêm customCoverTitle, customHeroTitle và purpose='personal' khi tạo phòng mới trên Firebase
  if (typeof db !== 'undefined' && db && db.collection) {
    const origCollection = db.collection.bind(db);
    db.collection = function (colName) {
      const colRef = origCollection(colName);
      if (colName === 'rooms' && !colRef.__wrappedCustomTitles) {
        const origDoc = colRef.doc.bind(colRef);
        colRef.doc = function (docId) {
          const docRef = origDoc(docId);
          const origSet = docRef.set.bind(docRef);
          docRef.set = function (payload, opts) {
            if (payload && typeof payload === 'object') {
              if (window.__selectedPersonalPurpose) payload.purpose = 'personal';
              if (pendingCustomCover) payload.customCoverTitle = pendingCustomCover.slice(0, 30);
              if (pendingCustomHero) payload.customHeroTitle = pendingCustomHero.slice(0, 42);
            }
            return origSet(payload, opts);
          };
          return docRef;
        };
        colRef.__wrappedCustomTitles = true;
      }
      return colRef;
    };
  }

  setInterval(enhanceCreateModal, 500);

  // 3. Thêm nút "✎ Sửa tiêu đề & tên" vào bên trong Menu & hộp thoại chỉnh sửa trực tiếp
  function injectEditTitlesInMenu() {
    const dropdown = document.getElementById('unifiedMenuDropdown');
    const addBtn = document.getElementById('menuAddMemBtn');
    if (!dropdown || !addBtn || document.getElementById('menuEditTextsBtn')) return;

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.id = 'menuEditTextsBtn';
    editBtn.className = 'td-action-btn td-full-btn';
    editBtn.textContent = '✎ Sửa tiêu đề & tên hiển thị';
    addBtn.parentElement.parentElement.appendChild(editBtn);

    editBtn.addEventListener('click', () => {
      dropdown.classList.remove('is-open');
      openEditTitlesModal();
    });
  }

          // Cho phép khách tự chọn đoạn nghiêng & đổi màu bằng cặp dấu *...* (ví dụ: Cùng lưu giữ *những tháng năm sum vầy*)
  function formatUserTypedTitle(text) {
    if (!text) return '';
    const safe = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Nếu khách đặt chữ trong cặp dấu *...* -> biến thành <em>...</em>
    if (/\*[^*]+\*/.test(safe)) {
      return safe.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    }

    // Dự phòng: nếu không dùng *...* nhưng có dấu phẩy (cho Tiêu đề 1 trang bìa) -> đổi màu phần sau dấu phẩy
    const commaIdx = safe.indexOf(',');
    if (commaIdx !== -1 && commaIdx < safe.length - 1) {
      const part1 = safe.slice(0, commaIdx + 1);
      const part2 = safe.slice(commaIdx + 1);
      return `${part1}<em>${part2}</em>`;
    }

    return safe;
  }
  // Câu mặc định gắn sẵn <em> cố định cho từng gói (không ảnh hưởng khi khách gõ chữ mới)
  const DEFAULT_HERO_HTML = {
    basic: 'Vài <em>kỷ niệm</em> của hai bọn mình',
    married: 'Cùng đi qua những<em> tháng năm hạnh phúc</em>',
    extended: 'Cùng lưu giữ những<em> tháng năm sum vầy</em>'
  };
 function applyCustomTitlesDirect(t1, t2) {
  const cfg = (typeof currentRoomConfig !== 'undefined' && currentRoomConfig) || {};
  const purpose = cfg.purpose || 'love';
  const tier = cfg.tier || 'basic';
  const tpl = (typeof PURPOSE_TEMPLATES !== 'undefined' && PURPOSE_TEMPLATES[purpose]) || PURPOSE_TEMPLATES.love;

  const coverEl = document.querySelector('.cover-title');
  if (coverEl) {
    if (t1 && t1.trim()) {
      coverEl.innerHTML = formatUserTypedTitle(t1.trim());
    } else if (purpose === 'personal') {
      coverEl.innerHTML = 'Every <em>chapter</em> of me';
    } else {
      coverEl.innerHTML = tpl.coverTitle;
    }
  }
  const heroEl = document.querySelector('.memories-title');
  if (!heroEl) return;
  if (t2 && t2.trim()) {
    heroEl.innerHTML = formatUserTypedTitle(t2.trim());
  } else if (purpose === 'personal') {
    heroEl.innerHTML = 'Góc <em>kỷ niệm</em> của tôi';
  } else if (purpose === 'family' && tier === 'baby') {
    heroEl.innerHTML = 'Từng <em>dấu chân</em> lớn khôn mỗi ngày';
  } else if (purpose !== 'friends' && DEFAULT_HERO_HTML[tier]) {
    heroEl.innerHTML = DEFAULT_HERO_HTML[tier];
  } else {
    heroEl.innerHTML = tpl.heroTitle;
  }
}


  setInterval(() => {
    const cfg = (typeof currentRoomConfig !== 'undefined' && currentRoomConfig) || null;
    if (cfg) {
      applyCustomTitlesDirect(cfg.customCoverTitle, cfg.customHeroTitle);
    }
  }, 800);



   function openEditTitlesModal() {
    let modal = document.getElementById('editRoomTextsModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'editRoomTextsModal';
      modal.className = 'edit-texts-backdrop';
      modal.innerHTML =
        '<div class="edit-texts-card">' +
          '<div class="et-header"><h3>Sửa tiêu đề & tên hiển thị</h3><button type="button" id="closeEditTextsBtn">✕</button></div>' +
          '<div class="ct-field"><label>Tên hiển thị 1</label><input type="text" id="editName1Input" maxlength="24"></div>' +
          '<div class="ct-field"><label>Tên hiển thị 2 / Biệt danh</label><input type="text" id="editName2Input" maxlength="24"></div>' +
          '<div class="ct-field"><div class="ct-head"><label>Tiêu đề 1 (Trang bìa)</label><span id="editCoverCount">0/30</span></div><input type="text" id="editCoverTitleInput" maxlength="30" placeholder="Để trống nếu dùng mặc định"></div>' +
          '<div class="ct-field"><div class="ct-head"><label>Tiêu đề 2 (Trang kỷ niệm)</label><span id="editHeroCount">0/42</span></div><input type="text" id="editHeroTitleInput" maxlength="42" placeholder="Để trống nếu dùng mặc định"></div>' +
                '<small style="display:block;margin-top:4px;margin-bottom:8px;color:#888;font-size:12px;">Mẹo: Dùng *...* ở cả Tiêu đề 1 & 2 để in nghiêng đổi màu (VD: Vài *kỷ niệm* của đôi mình)</small>' +


        '<div class="ct-field"><label>Mật khẩu quản trị riêng của phòng</label><input type="password" id="editTextsPinInput" placeholder="Nhập mật khẩu để lưu..."></div>' +
          '<button type="button" id="saveEditTextsBtn" class="et-save-btn">Lưu thay đổi</button>' +
        '</div>';
      document.body.appendChild(modal);
      document.getElementById('closeEditTextsBtn').addEventListener('click', () => {
        modal.classList.remove('is-open');
      });
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('is-open');
      });
      const ec1 = document.getElementById('editCoverTitleInput');
      const ec2 = document.getElementById('editHeroTitleInput');
      ec1.addEventListener('input', () => {
        document.getElementById('editCoverCount').textContent = ec1.value.length + '/30';
      });
      ec2.addEventListener('input', () => {
        document.getElementById('editHeroCount').textContent = ec2.value.length + '/42';
      });
      document.getElementById('saveEditTextsBtn').addEventListener('click', async function () {
        const pin = document.getElementById('editTextsPinInput').value.trim();
        if (typeof activeAdminPin !== 'undefined' && activeAdminPin && pin !== activeAdminPin) {
          alert('Mật khẩu quản trị phòng chưa đúng!');
          return;
        }
            const n1 = document.getElementById('editName1Input').value.trim();
    const n2 = document.getElementById('editName2Input').value.trim();
    if (!n1) {
      alert('Tên hiển thị 1 không được để trống!');
      return;
    }
    const t1 = ec1.value.trim().slice(0, 30);
    const t2 = ec2.value.trim().slice(0, 42);

    const updateData = {
      name1: n1,
      name2: n2,
      customCoverTitle: t1,
      customHeroTitle: t2
    };

    if (typeof roomRef !== 'undefined' && roomRef) {
      this.textContent = 'Đang lưu...';
      try {
        await roomRef.update(updateData);
        if (typeof currentRoomConfig !== 'undefined' && currentRoomConfig) {
          currentRoomConfig.name1 = n1;
          currentRoomConfig.name2 = n2;
          currentRoomConfig.customCoverTitle = t1;
          currentRoomConfig.customHeroTitle = t2;
        }
        if (typeof applyCoupleNames === 'function') applyCoupleNames(n1, n2);
        applyCustomTitlesDirect(t1, t2);
        modal.classList.remove('is-open');
      } catch (err) {
        alert('Không lưu được: ' + err.message);
      } finally {
        this.textContent = 'Lưu thay đổi';
      }
    } else {
      if (typeof currentRoomConfig !== 'undefined') {
        currentRoomConfig.name1 = n1;
        currentRoomConfig.name2 = n2;
        currentRoomConfig.customCoverTitle = t1;
        currentRoomConfig.customHeroTitle = t2;
        applyRoomConfig(currentRoomConfig);
      }
      if (typeof applyCoupleNames === 'function') applyCoupleNames(n1, n2);
      applyCustomTitlesDirect(t1, t2);
      modal.classList.remove('is-open');
    }
  });

    }

      const cfg = (typeof currentRoomConfig !== 'undefined' && currentRoomConfig) || {};
  const isPersonal = cfg.purpose === 'personal';
  const namesText = (document.querySelector('.topbar-names')?.textContent || '').split(/[♥✦⌂]/);
  const n1Input = document.getElementById('editName1Input');
  const n2Input = document.getElementById('editName2Input');
  const n1Group = n1Input?.closest('.ct-field');
  const n2Group = n2Input?.closest('.ct-field');

  if (n1Input) n1Input.value = (namesText[0] || '').trim();
  if (n2Input) n2Input.value = isPersonal ? 'Me' : (namesText[1] || '').trim();
  if (n1Group) n1Group.querySelector('label').textContent = isPersonal ? 'Tên hiển thị' : 'Tên hiển thị 1';
  if (n2Group) n2Group.style.display = isPersonal ? 'none' : '';

  const ec1 = document.getElementById('editCoverTitleInput');
  const ec2 = document.getElementById('editHeroTitleInput');
  ec1.value = cfg.customCoverTitle || '';
  ec2.value = cfg.customHeroTitle || '';
  document.getElementById('editCoverCount').textContent = ec1.value.length + '/30';
  document.getElementById('editHeroCount').textContent = ec2.value.length + '/42';
  document.getElementById('editTextsPinInput').value = '';
  modal.classList.add('is-open');

  }
  setInterval(injectEditTitlesInMenu, 500);
})();

 
