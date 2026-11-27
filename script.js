const SUPABASE_URL = "https://YOUR_PROJECT_ID.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_9EGoXDSjXG5ffa6OWAnXBA_saNeJ-8I";
const LEADER_ACCESS_KEY = "LEADER-G6";
const MAX_SEATS = 6;

const supabaseClient =
  window.supabase && typeof window.supabase.createClient === "function"
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

const STORAGE_KEY = "grade_six_system_v1";

const initialDB = {
  approvedAdmins: [], // शुरू में 0 — सभी 6 सीटें खाली
  pendingApplications: [],
  dailyTasks: []
};

let db = loadDB();
let session = {
  role: "guest", // "guest" | "admin" | "leader"
  userName: "Guest"
};

// DOM Refs
const mainPanel = document.getElementById("main-panel");
const adminPanel = document.getElementById("admin-panel");
const leaderPanel = document.getElementById("leader-panel");

const openMainBtn = document.getElementById("open-main-btn");
const openAdminBtn = document.getElementById("open-admin-btn");
const openLeaderBtn = document.getElementById("open-leader-btn");

const loginModalBtn = document.getElementById("login-modal-btn");
const logoutBtn = document.getElementById("logout-btn");
const loginModal = document.getElementById("login-modal");
const closeModalBtn = document.getElementById("close-modal-btn");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const globalAlert = document.getElementById("global-alert");
const activeSessionTag = document.getElementById("active-session-tag");

const seatsBadge = document.getElementById("seats-badge");
const sixSlotsGrid = document.getElementById("six-slots-grid");
const applyForm = document.getElementById("apply-form");
const applyStatus = document.getElementById("apply-status");

const dailyTaskForm = document.getElementById("daily-task-form");
const taskMemberSelect = document.getElementById("task-member");
const dailyTaskTbody = document.getElementById("daily-task-tbody");

const pendingAppsList = document.getElementById("pending-apps-list");
const leaderTeamList = document.getElementById("leader-team-list");

function loadDB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : structuredClone(initialDB);
  } catch (e) {
    return structuredClone(initialDB);
  }
}

function saveDB() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function showAlert(msg) {
  globalAlert.textContent = msg;
  globalAlert.classList.remove("hidden");
  setTimeout(() => {
    globalAlert.classList.add("hidden");
  }, 3500);
}

// Panel Switching with Access Check
function switchPanel(target) {
  if (target === "leader" && session.role !== "leader") {
    showAlert("Leader Panel सिर्फ़ लीडर के लिए है। कृपया Leader Login करें।");
    loginModal.classList.remove("hidden");
    return;
  }

  if (target === "admin" && session.role !== "admin" && session.role !== "leader") {
    showAlert("Admin Panel के लिए कृपया Login करें।");
    loginModal.classList.remove("hidden");
    return;
  }

  mainPanel.classList.add("hidden");
  adminPanel.classList.add("hidden");
  leaderPanel.classList.add("hidden");

  openMainBtn.classList.remove("active-tab");
  openAdminBtn.classList.remove("active-tab");
  openLeaderBtn.classList.remove("active-tab");

  if (target === "main") {
    mainPanel.classList.remove("hidden");
    openMainBtn.classList.add("active-tab");
  } else if (target === "admin") {
    adminPanel.classList.remove("hidden");
    openAdminBtn.classList.add("active-tab");
  } else if (target === "leader") {
    leaderPanel.classList.remove("hidden");
    openLeaderBtn.classList.add("active-tab");
  }
}

// 1. Render 6 Main Boxes
function renderSixSlots() {
  sixSlotsGrid.innerHTML = "";
  seatsBadge.textContent = `${db.approvedAdmins.length} / ${MAX_SEATS} Filled`;

  for (let i = 0; i < MAX_SEATS; i++) {
    const admin = db.approvedAdmins[i];
    const box = document.createElement("div");

    if (admin) {
      box.className = "slot-box filled";
      box.innerHTML = `
        <div>
          <div class="slot-top">
            <span>Seat #${i + 1}</span>
            <span>Approved Admin</span>
          </div>
          <div class="admin-name">${admin.name}</div>
          <span class="role-tag">${admin.role}</span>
        </div>
        <div class="muted">Skills: ${admin.skills}</div>
      `;
    } else {
      box.className = "slot-box";
      box.innerHTML = `
        <div class="slot-top">
          <span>Seat #${i + 1}</span>
          <span>Vacant</span>
        </div>
        <div class="vacant-label">Vacancy Open — Apply Below</div>
        <div class="muted">लीडर के अप्रूवल के बाद नाम यहाँ दिखेगा</div>
      `;
    }

    sixSlotsGrid.appendChild(box);
  }
}

// 2. Render Leader Panel (Approve / Reject / Role / Remove)
function renderLeaderPanel() {
  pendingAppsList.innerHTML = "";
  leaderTeamList.innerHTML = "";

  if (db.pendingApplications.length === 0) {
    pendingAppsList.innerHTML = `<p class="muted">कोई पेंडिंग एप्लिकेशन नहीं है।</p>`;
  } else {
    db.pendingApplications.forEach((app, idx) => {
      const row = document.createElement("div");
      row.className = "item-row";
      row.innerHTML = `
        <div>
          <strong>${app.name}</strong> — <span class="role-tag">${app.role}</span>
          <div class="muted">Skills: ${app.skills} | Contact: ${app.contact}</div>
        </div>
        <div class="row-actions">
          <button type="button" class="btn-approve">Approve</button>
          <button type="button" class="btn-reject">Reject</button>
        </div>
      `;

      row.querySelector(".btn-approve").addEventListener("click", () => {
        if (session.role !== "leader") return;
        if (db.approvedAdmins.length >= MAX_SEATS) {
          showAlert("सभी 6 सीटें पहले से भरी हैं!");
          return;
        }
        db.approvedAdmins.push({
          id: app.id,
          name: app.name,
          role: app.role,
          skills: app.skills,
          contact: app.contact
        });
        db.pendingApplications.splice(idx, 1);
        saveDB();
        renderAll();
        showAlert(`${app.name} को Approve कर दिया गया है।`);
      });

      row.querySelector(".btn-reject").addEventListener("click", () => {
        if (session.role !== "leader") return;
        db.pendingApplications.splice(idx, 1);
        saveDB();
        renderAll();
        showAlert(`${app.name} की एप्लिकेशन Reject कर दी गई।`);
      });

      pendingAppsList.appendChild(row);
    });
  }

  if (db.approvedAdmins.length === 0) {
    leaderTeamList.innerHTML = `<p class="muted">अभी कोई एडमिन अप्रूव नहीं हुआ है।</p>`;
  } else {
    db.approvedAdmins.forEach((member, idx) => {
      const row = document.createElement("div");
      row.className = "item-row";
      row.innerHTML = `
        <div>
          <strong>${member.name}</strong>
          <div class="muted">Skills: ${member.skills} | Contact: ${member.contact}</div>
        </div>
        <div class="row-actions">
          <select class="role-editor">
            <option value="Frontend Developer" ${member.role === "Frontend Developer" ? "selected" : ""}>Frontend Developer</option>
            <option value="Backend & Database" ${member.role === "Backend & Database" ? "selected" : ""}>Backend & Database</option>
            <option value="Python & Automation" ${member.role === "Python & Automation" ? "selected" : ""}>Python & Automation</option>
            <option value="API & Cloud Engineer" ${member.role === "API & Cloud Engineer" ? "selected" : ""}>API & Cloud Engineer</option>
            <option value="Testing & QA" ${member.role === "Testing & QA" ? "selected" : ""}>Testing & QA</option>
            <option value="Project & Docs Lead" ${member.role === "Project & Docs Lead" ? "selected" : ""}>Project & Docs Lead</option>
          </select>
          <button type="button" class="btn-reject">हटाएं</button>
        </div>
      `;

      row.querySelector(".role-editor").addEventListener("change", (e) => {
        if (session.role !== "leader") return;
        db.approvedAdmins[idx].role = e.target.value;
        saveDB();
        renderSixSlots();
        renderDailyTasks();
        showAlert(`${member.name} का रोल अपडेट किया गया।`);
      });

      row.querySelector(".btn-reject").addEventListener("click", () => {
        if (session.role !== "leader") return;
        const removedName = db.approvedAdmins[idx].name;
        db.approvedAdmins.splice(idx, 1);
        saveDB();
        renderAll();
        showAlert(`${removedName} को टीम से हटा दिया गया।`);
      });

      leaderTeamList.appendChild(row);
    });
  }
}

// 3. Render Admin Panel (Today's Task Completion Tracker)
function renderDailyTasks() {
  taskMemberSelect.innerHTML = "";
  if (db.approvedAdmins.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "अभी कोई अप्रूव्ड एडमिन नहीं है";
    taskMemberSelect.appendChild(opt);
  } else {
    db.approvedAdmins.forEach((m) => {
      const opt = document.createElement("option");
      opt.value = m.name;
      opt.textContent = `${m.name} (${m.role})`;
      taskMemberSelect.appendChild(opt);
    });
  }

  dailyTaskTbody.innerHTML = "";
  if (db.dailyTasks.length === 0) {
    dailyTaskTbody.innerHTML = `<tr><td colspan="5" class="muted">आज का कोई टास्क दर्ज नहीं है।</td></tr>`;
    return;
  }

  db.dailyTasks.forEach((t, idx) => {
    const memberObj = db.approvedAdmins.find((m) => m.name === t.memberName);
    const roleText = memberObj ? memberObj.role : "Removed / Unassigned";
    const statusClass = "st-" + t.status.toLowerCase().replace(/\s+/g, "-");

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${t.memberName}</strong></td>
      <td>${roleText}</td>
      <td>${t.title}</td>
      <td class="${statusClass}">${t.status}</td>
      <td>
        <div class="row-actions">
          <select class="task-st-select">
            <option value="Not Completed" ${t.status === "Not Completed" ? "selected" : ""}>Not Completed</option>
            <option value="In Progress" ${t.status === "In Progress" ? "selected" : ""}>In Progress</option>
            <option value="Completed" ${t.status === "Completed" ? "selected" : ""}>Completed</option>
          </select>
          <button type="button" class="btn-reject">✕</button>
        </div>
      </td>
    `;

    tr.querySelector(".task-st-select").addEventListener("change", (e) => {
      db.dailyTasks[idx].status = e.target.value;
      saveDB();
      renderDailyTasks();
    });

    tr.querySelector(".btn-reject").addEventListener("click", () => {
      db.dailyTasks.splice(idx, 1);
      saveDB();
      renderDailyTasks();
    });

    dailyTaskTbody.appendChild(tr);
  });
}

function renderAll() {
  renderSixSlots();
  renderLeaderPanel();
  renderDailyTasks();
}

// Apply for Admin Handler
applyForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (db.approvedAdmins.length >= MAX_SEATS) {
    applyStatus.textContent = "सभी 6 सीटें भर चुकी हैं।";
    return;
  }

  const name = document.getElementById("app-name").value.trim();
  const role = document.getElementById("app-role").value;
  const skills = document.getElementById("app-skills").value.trim();
  const contact = document.getElementById("app-contact").value.trim();

  if (!name || !skills || !contact) return;

  db.pendingApplications.push({
    id: Date.now(),
    name,
    role,
    skills,
    contact
  });
  saveDB();
  renderLeaderPanel();

  applyStatus.textContent = `${name}, आपका आवेदन भेज दिया गया है। लीडर के अप्रूवल का इंतज़ार करें।`;
  applyForm.reset();
});

// Daily Task Add Handler
dailyTaskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = document.getElementById("task-title").value.trim();
  const memberName = taskMemberSelect.value;
  const status = document.getElementById("task-status").value;

  if (!title || !memberName) {
    showAlert("पहले कम से कम एक अप्रूव्ड एडमिन चुनें।");
    return;
  }

  db.dailyTasks.unshift({
    id: Date.now(),
    title,
    memberName,
    status
  });
  saveDB();
  renderDailyTasks();
  dailyTaskForm.reset();
});

// Login / Logout Handlers
loginModalBtn.addEventListener("click", () => {
  loginError.textContent = "";
  loginModal.classList.remove("hidden");
});

closeModalBtn.addEventListener("click", () => {
  loginModal.classList.add("hidden");
});

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const type = document.getElementById("login-type").value;
  const key = document.getElementById("login-key").value.trim();

  if (type === "leader") {
    if (key === LEADER_ACCESS_KEY) {
      session = { role: "leader", userName: "Nikhil (Leader)" };
      activeSessionTag.textContent = "Logged in: Leader";
      loginModalBtn.classList.add("hidden");
      logoutBtn.classList.remove("hidden");
      loginModal.classList.add("hidden");
      loginForm.reset();
      switchPanel("leader");
      showAlert("Leader Panel में आपका स्वागत है।");
    } else {
      loginError.textContent = "गलत Leader Access Key! (सही की: LEADER-G6)";
    }
  } else {
    const found = db.approvedAdmins.find(
      (m) => m.name.toLowerCase() === key.toLowerCase()
    );
    if (found) {
      session = { role: "admin", userName: found.name };
      activeSessionTag.textContent = `Admin: ${found.name}`;
      loginModalBtn.classList.add("hidden");
      logoutBtn.classList.remove("hidden");
      loginModal.classList.add("hidden");
      loginForm.reset();
      switchPanel("admin");
      showAlert(`स्वागत है ${found.name}, आप Admin Panel में आ गए हैं।`);
    } else {
      loginError.textContent = "यह नाम अभी Approved Admins में नहीं है। पहले Apply करें और Leader से Approve कराएं।";
    }
  }
});

logoutBtn.addEventListener("click", () => {
  session = { role: "guest", userName: "Guest" };
  activeSessionTag.textContent = "Guest";
  logoutBtn.classList.add("hidden");
  loginModalBtn.classList.remove("hidden");
  switchPanel("main");
  showAlert("आप लॉगआउट हो गए हैं।");
});

// Navigation Buttons
openMainBtn.addEventListener("click", () => switchPanel("main"));
openAdminBtn.addEventListener("click", () => switchPanel("admin"));
openLeaderBtn.addEventListener("click", () => switchPanel("leader"));

renderAll();
