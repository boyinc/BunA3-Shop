// ===== WIB helpers & date-chip =====
function _toWIB(dLike){
  return new Date(new Date(dLike || Date.now())
    .toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
}
function _sameDay(a,b){
  return a.getFullYear()===b.getFullYear() &&
         a.getMonth()===b.getMonth() &&
         a.getDate()===b.getDate();
}
function _yesterdayOf(d){
  const y = new Date(d); y.setDate(y.getDate()-1); return y;
}
function formatClockWIB(dLike){
  const d = _toWIB(dLike);
  return d.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',hour12:false});
}
function chipLabel(dLike){
  const d = _toWIB(dLike);
  const today = _toWIB(Date.now());
  const yest = _yesterdayOf(today);

  if (_sameDay(d, today)) return 'Hari ini';
  if (_sameDay(d, yest))  return 'Kemarin';
  return d.toLocaleDateString('id-ID', { weekday:'short', day:'2-digit', month:'long', year:'numeric' });
}

// sisipkan chip tanggal ketika berganti hari
function insertDayChipIfNeeded(container, ref, dLike){
  const d = _toWIB(dLike);
  const key =
    `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

  if (ref.key === key) return;

  const row = document.createElement('div');
  row.className = 'chat-date-row';

  const chip = document.createElement('div');
  chip.className = 'chat-date-chip';
  chip.textContent = chipLabel(d);

  row.appendChild(chip);
  container.appendChild(row);
  ref.key = key;
}

function renderChatList(chats, container){
  const frag = document.createDocumentFragment();
  const prevRef = { key: null };

  chats.forEach(chat => {
    const when = chat.timestamp || chat.createdAt || chat.time || Date.now();

    // chip tanggal
    insertDayChipIfNeeded(frag, prevRef, when);

    // bubble
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble ' + (chat.senderRole === 'admin' ? 'admin' : 'user');

    const sender = document.createElement('div');
    sender.className = 'sender';
    sender.textContent = chat.senderRole === 'admin' ? 'Anda' : 'User';

    const msg = document.createElement('div');
    msg.className = 'msg';
    // aman dari XSS: pakai textContent
    msg.textContent = chat.message || '';

    const time = document.createElement('div');
    time.className = 'time';
    time.textContent = formatClockWIB(when);

    bubble.append(sender, msg, time);
    frag.appendChild(bubble);
  });

  container.innerHTML = '';
  container.appendChild(frag);
}



// ============ Verifikasi role dan token ============
async function checkAuth() {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  if (!token || (role !== "admin" && role !== "root")) {
    localStorage.clear();
    window.location.href = "login.html";
    return false;
  }

  try {
    const res = await fetch(`${baseURL}/api/auth/verify-token`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (!res.ok) {
      localStorage.clear();
      window.location.href = "login.html";
      return false;
    }

    return true;
  } catch (err) {
    console.error("❌ Gagal verifikasi token:", err);
    localStorage.clear();
    window.location.href = "login.html";
    return false;
  }
}


// ============ TOGGLE SIDEBAR (HP mode) ============
const toggleBtn = document.getElementById("toggleSidebar");
const sidebar = document.getElementById("sidebar");
const baseURL = window.location.origin;

if (toggleBtn) {
  toggleBtn.addEventListener("click", () => {
    sidebar.classList.toggle("open");
  });
}

// ============ Update Chat Badge Sidebar ============
async function updateChatBadge() {
  const token = localStorage.getItem("token");
  try {
    const res = await fetch(`${baseURL}/api/chat/unread-count`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();

const badge = document.getElementById("chat-badge");
if (res.ok && data.total > 0) {
  badge.textContent = data.total;
  badge.style.display = "inline-block"; // kalau pakai CSS biasa
  // badge.classList.remove("d-none"); // kalau pakai Bootstrap
} else {
  badge.style.display = "none";
}

  } catch (err) {
    console.error("❌ Gagal ambil chat unread count:", err);
  }
}


// ============ CHAT ADMIN JS ============
let chatInterval;
let lastRenderedMap = {};
function resolveAvatar(av) {
  // fallback default avatar di admin
  const fallback = '/admin/assets/img/avatar.png';
  if (!av) return fallback;

  // absolute URL (cdn, http)
  if (/^https?:\/\//i.test(av)) return av;

  // sudah berprefix /user → biarkan
  if (av.startsWith('/user/')) return av;

  // path lama yg disimpan user side → butuh prefix /user
  if (av.startsWith('/assets/')) return '/user' + av;

  // path baru via backend uploads
  if (av.startsWith('/uploads/')) return av;

  // jaga-jaga: jadikan absolute
  return av.startsWith('/') ? av : '/' + av;
}

document.addEventListener("DOMContentLoaded", async () => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    const ok = await checkAuth();

    if (!ok) return;

    updateChatBadge();
    setInterval(updateChatBadge, 3000); // update setiap 3 detik

    const baseURL = window.location.origin;
    const userList = document.getElementById("userList");
    const chatLog = document.getElementById("chatLog");
    const messageInput = document.getElementById("chatMessage");
    const sendBtn = document.getElementById("sendBtn");
  
    // Foto profile admin dan Nama
    const verifyRes = await fetch(`${baseURL}/api/auth/verify-token`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const verifyData = await verifyRes.json();
    console.log("📡 Status verify-token:", verifyRes.status);
    if (verifyRes.ok && verifyData.user) {
        const username = document.getElementById("username");

        username.textContent = verifyData.user.nama;
        const avatarUrl = resolveAvatar(verifyData.user.avatar) + `?t=${Date.now()}`;
        document.getElementById("avatar").src = avatarUrl
    }


    let selectedUserId = null;

    // Ambil daftar user
    try {
        const res = await fetch(`${baseURL}/api/user`, {
            headers: { Authorization: `Bearer ${token}`},
        });
        // Setelah ambil unread count:
        const unreadRes = await fetch(`${baseURL}/api/chat/unread-count`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const unreadData = await unreadRes.json();
        const unreadMap = {};
        unreadData.detail.forEach((item) => {
            unreadMap[item._id] = item.count;
        });

        const users = await res.json();
        
    // Saat render user
    users.forEach((user, index) => {
        const count = unreadMap[user._id] || 0;
        const badge = count > 0 ? `<span class="badge">${count}</span>` : "";
    
        const userItem = document.createElement("div");
        userItem.className = "chat-user-item" + (index === 0 ? " active" : "");
        // Tambah dataset ke setiap item user
          userItem.dataset.userid = user._id;
        const ava = resolveAvatar(user.avatar) + `?t=${Date.now()}`;
        userItem.innerHTML = `
          <img src="${ava}" alt="${user.username}">
          <div class="chat-user-name">${user.username}</div>
          ${badge}
        `;
            userItem.addEventListener("click", () => selectUser(user._id, userItem));
            userList.appendChild(userItem);
          });
          
          
    }
    catch (err) {
        console.error("❌ Gagal ambil user:", err);
    }

    async function selectUser(userId, element) {
  selectedUserId = userId;
  lastRenderedMap[userId] = null;          // reset cache untuk user ini
  messageInput.disabled = false;
  sendBtn.disabled = false;

  // set active di sidebar
  document.querySelectorAll(".chat-user-item").forEach(it => it.classList.remove("active"));
  if (element) element.classList.add("active");

  chatLog.innerHTML = "<i>Memuat Chat...</i>";

  try {
    const res = await fetch(`${baseURL}/api/chat/history?userId=${userId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error("Gagal fetch chat");
    const chats = await res.json();

    // guard kalau user berganti saat request masih jalan
    if (userId !== selectedUserId) return;

    // render sekali lewat renderer tunggal (chip + bubble)
    renderChatList(chats, chatLog);

    // simpan snapshot biar loadLatestChat tahu kondisi terakhir
    lastRenderedMap[userId] = JSON.stringify(chats);

    // auto scroll ke bawah
    clearInterval(chatInterval);
    chatLog.scrollTop = chatLog.scrollHeight;

    // polling chat terbaru
    chatInterval = setInterval(() => {
      loadLatestChat(userId);
    }, 3000);

  } catch (err) {
    console.error(err);
    chatLog.innerHTML = "Gagal memuat chat.";
  }
}

    
    // Load Badge Baru
    async function refreshUnreadBadges() {
        try {
          const res = await fetch(`${baseURL}/api/chat/unread-count`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          const data = await res.json();
          const unreadMap = {};
          data.detail.forEach((item) => {
            unreadMap[item._id] = item.count;
          });
      
          document.querySelectorAll(".chat-user-item").forEach((item) => {
            const userId = item.dataset.userid;
            const count = unreadMap[userId] || 0;
            const badge = item.querySelector(".badge");
            if (count > 0) {
              if (!badge) {
                const newBadge = document.createElement("span");
                newBadge.className = "badge";
                newBadge.innerText = count;
                item.appendChild(newBadge);
              } else {
                badge.innerText = count;
              }
            } else {
              if (badge) badge.remove();
            }
          });
        } catch (err) {
          console.error("❌ Gagal refresh unread badge:", err);
        }
      }
        setInterval(refreshUnreadBadges, 3000);

        let isAtBottom = true;
chatLog.addEventListener("scroll", () => {
  const tolerance = 10;
  isAtBottom = chatLog.scrollTop + chatLog.clientHeight >= chatLog.scrollHeight - tolerance;
});
      

    // Fungsi load chat baru
    async function loadLatestChat(userId) {
  if (userId !== selectedUserId) return;

  try {
    const res = await fetch(`${baseURL}/api/chat/history?userId=${userId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) return;

    const chats = await res.json();

    // stop kalau tidak ada perubahan (hindari flicker)
    const serialized = JSON.stringify(chats);
    if (lastRenderedMap[userId] === serialized) return;

    // simpan posisi scroll dulu
    const wasAtBottom =
      chatLog.scrollTop + chatLog.clientHeight >= chatLog.scrollHeight - 10;

    // render sekali via renderer tunggal (chip + bubble + jam)
    renderChatList(chats, chatLog);

    // update cache snapshot
    lastRenderedMap[userId] = serialized;

    // auto-scroll kalau sebelumnya memang di bawah
    if (wasAtBottom) chatLog.scrollTop = chatLog.scrollHeight;
  } catch (err) {
    console.error("Gagal update chat", err);
  }
}

// === Kirim pesan (klik tombol & tekan Enter) ===
async function sendMessage() {
  const text = messageInput.value.trim();
  if (!text) return;
  if (!selectedUserId) {
    alert("Pilih user dulu di kiri.");
    return;
  }

  sendBtn.disabled = true;
  try {
    const res = await fetch(`${baseURL}/api/chat/send`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ message: text, userId: selectedUserId })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Gagal mengirim pesan");

    // kosongkan input & refresh list chat
    messageInput.value = "";
    await loadLatestChat(selectedUserId);
  } catch (err) {
    console.error("❌ Gagal kirim pesan:", err);
    alert(err.message || "Gagal kirim pesan");
  } finally {
    sendBtn.disabled = false;
    messageInput.focus();
  }
}

sendBtn.addEventListener("click", sendMessage);
messageInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});


      // 🔓 Logout handler
  const logoutBtn = document.querySelector(".logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      localStorage.clear();
      window.location.href = "login.html";
    });
  }
});