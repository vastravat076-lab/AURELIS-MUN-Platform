
// ===== AUTHENTICATION GUARD =====

(async function protectDelegateHub() {
  const { data, error } =
    await window.supabaseClient.auth.getSession();

  if (error || !data.session) {
    window.location.href = "login.html";
    return;
  }

  const { data: role, error: roleError } =
    await window.supabaseClient.rpc("current_user_role");

  if (
    roleError ||
    !["delegate", "secretariat", "admin"].includes(role)
  ) {
    await window.supabaseClient.auth.signOut();
    window.location.href = "login.html";
    return;
  }

  console.log("Authenticated AURELIS role:", role);
  window.__AURELIS_USER_ROLE = role;
  window.__AURELIS_USER_ID = data.session.user.id;

  // Load delegate profile data
  await loadDelegateProfile(data.session.user.id);
  await loadCommittees();
  await loadAnnouncements();
  initializeLogout();
})();

// ===== PAGE NAVIGATION =====

const pageButtons = document.querySelectorAll("[data-page]");

const pages = document.querySelectorAll(
  ".page-content, .placeholder-page, .committees-page, .schedule-page, .resources-page, .announcements-page, .profile-page"
);

function showPage(pageName) {
  pages.forEach(page => {
    page.hidden = page.id !== pageName;
  });

  pageButtons.forEach(button => {
    button.classList.toggle("active", button.dataset.page === pageName);
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

pageButtons.forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.go);
  });
});

// ===== COMMITTEE SEARCH AND FILTERS =====

const committeeSearch = document.getElementById("committeeSearch");
const filterButtons = document.querySelectorAll(".filter-btn");

let activeCategory = "all";

function filterCommittees() {
  if (!committeeSearch) return;

  const searchText = committeeSearch.value.toLowerCase();

  document.querySelectorAll(".committee-card").forEach(card => {
    const matchesCategory =
      activeCategory === "all" ||
      card.dataset.category === activeCategory;

    const matchesSearch =
      card.textContent.toLowerCase().includes(searchText);

    card.hidden = !(matchesCategory && matchesSearch);
  });
}

filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    activeCategory = button.dataset.filter;

    filterButtons.forEach(item =>
      item.classList.remove("active")
    );

    button.classList.add("active");
    filterCommittees();
  });
});

if (committeeSearch) {
  committeeSearch.addEventListener("input", filterCommittees);
}

// ===== SCHEDULE DAY SWITCHING =====

const dayTabs = document.querySelectorAll(".day-tab");

dayTabs.forEach(tab => {
  tab.addEventListener("click", () => {
    const selectedDay = tab.dataset.day;

    document.querySelectorAll(".schedule-list").forEach(list => {
      list.hidden = list.id !== selectedDay;
    });

    dayTabs.forEach(item => {
      item.classList.toggle("active", item === tab);
    });
  });
});

// ===== DELEGATE PROFILE PROGRESS =====

const profileTasks = document.querySelectorAll(".profile-task");
const profileProgressFill = document.getElementById("profileProgressFill");
const profileProgressText = document.getElementById("profileProgressText");

let STORAGE_KEY = "aurelisDelegateProgress";

// Load previously saved checklist progress
async function loadUserProgressKey() {
  const { data } =
    await window.supabaseClient.auth.getUser();

  if (data.user) {
    STORAGE_KEY = "aurelisDelegateProgress_" + data.user.id;
  }

  loadProfileProgress();
  updateProfileProgress();
}

function loadProfileProgress() {
  const savedProgress = localStorage.getItem(STORAGE_KEY);

  if (savedProgress) {
    try {
      const completedTasks = JSON.parse(savedProgress);

      profileTasks.forEach((task, index) => {
        task.checked = completedTasks[index] === true;
      });
    } catch (error) {
      console.error("Could not load saved progress:", error);
    }
  }
}

function updateProfileProgress() {
  if (!profileTasks.length || !profileProgressFill || !profileProgressText) {
    return;
  }

  const completed = document.querySelectorAll(
    ".profile-task:checked"
  ).length;

  const total = profileTasks.length;
  const percentage = total ? (completed / total) * 100 : 0;

  profileProgressFill.style.width = percentage + "%";

  profileProgressText.textContent =
    completed + " of " + total + " tasks completed (" +
    Math.round(percentage) + "%)";

  const completedTasks = Array.from(profileTasks).map(task => task.checked);

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(completedTasks)
  );
}

// Restore progress using the signed-in user's key
loadUserProgressKey();

profileTasks.forEach(task => {
  task.addEventListener("change", updateProfileProgress);
});

// ===== SUPABASE CONNECTION TEST =====

console.log("AURELIS Supabase client:", window.supabaseClient);
console.log("Supabase library loaded:", !!window.supabase);

// ===== DELEGATE PROFILE DATA =====

async function loadDelegateProfile(userId) {
  try {
    const { data, error } = await window.supabaseClient
      .from("delegate_profiles")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (error) {
      console.error("Delegate profile load error:", error);
      return;
    }

    if (data) {
      const nameEl = document.querySelector(".profile-main-card h2");
      const schoolEl = document.querySelector(".profile-country");
      const committeeEl = document.querySelector(".profile-main-card .profile-details div:nth-child(1) strong");
      const portfolioEl = document.querySelector(".profile-main-card .profile-details div:nth-child(2) strong");
      const statusEl = document.querySelector(".profile-status");

      if (nameEl && data.full_name) nameEl.textContent = data.full_name;
      if (schoolEl && data.school) schoolEl.textContent = data.school;
      if (committeeEl && data.committee) committeeEl.textContent = data.committee;
      if (portfolioEl && data.portfolio) portfolioEl.textContent = data.portfolio;
      if (statusEl && data.registration_status) {
        statusEl.textContent =
          data.registration_status === "confirmed"
            ? "CONFIRMED DELEGATE"
            : "DELEGATE PROFILE";
      }

      const statusNote = document.querySelector(".profile-demo-note");
      if (statusNote) {
        statusNote.textContent = `Registration status: ${data.registration_status}`;
        statusNote.style.color = "#c5a66a";
      }

      const sidebarStatus = document.getElementById("sidebarAccountStatus");
      if (sidebarStatus) {
        sidebarStatus.textContent =
          data.registration_status === "confirmed"
            ? "Confirmed delegate"
            : "Delegate account";
      }

      if (data.committee) {
        await loadAssignedCommittee(data.committee);
      }
    }
  } catch (error) {
    console.error("Delegate profile load error:", error);
  }
}

function escapeHTML(value) {
  const element = document.createElement("span");
  element.textContent = String(value ?? "");
  return element.innerHTML;
}

async function loadAssignedCommittee(committeeName) {
  try {
    const { data, error } = await window.supabaseClient
      .from("committees")
      .select("name, category, chairperson, description, agenda")
      .eq("name", committeeName)
      .eq("is_active", true)
      .maybeSingle();

    if (error) throw error;
    if (!data) return;

    const committeeEl = document.querySelector(
      ".profile-main-card .profile-details div:nth-child(1) strong"
    );
    if (committeeEl) {
      committeeEl.textContent = data.name;
    }
  } catch (error) {
    console.error("Assigned committee load error:", error);
  }
}

async function loadCommittees() {
  const grid = document.getElementById("committeeGrid");
  if (!grid) return;

  grid.innerHTML = `
    <article class="committee-card">
      <div class="committee-card-content">
        <span class="committee-type">LOADING</span>
        <h2>Loading committees...</h2>
      </div>
    </article>
  `;

  try {
    const { data, error } = await window.supabaseClient
      .from("committees")
      .select("name, category, chairperson, description, agenda")
      .eq("is_active", true)
      .order("name");

    if (error) throw error;

    if (!data || data.length === 0) {
      grid.innerHTML = `
        <article class="committee-card">
          <div class="committee-card-content">
            <span class="committee-type">COMMITTEE CATALOGUE</span>
            <h2>No committees published yet</h2>
            <p>The Secretariat will publish committee information here.</p>
          </div>
        </article>
      `;
      return;
    }

    grid.innerHTML = data.map(committee => `
      <article class="committee-card" data-category="${escapeHTML(committee.category || "Other")}">
        <div class="committee-card-content">
          <span class="committee-type">${escapeHTML(committee.category || "Other")}</span>
          <h2>${escapeHTML(committee.name)}</h2>
          <p>${escapeHTML(committee.description || "Committee details will be published by the Secretariat.")}</p>
          <span class="committee-code">${escapeHTML(committee.chairperson || "Chairperson to be assigned")}</span>
        </div>
      </article>
    `).join("");

    filterCommittees();
  } catch (error) {
    console.error("Committee catalogue load error:", error);
    grid.innerHTML = `
      <article class="committee-card">
        <div class="committee-card-content">
          <span class="committee-type">ERROR</span>
          <h2>Unable to load committees</h2>
          <p>Please try again later.</p>
        </div>
      </article>
    `;
  }
}

function initializeLogout() {
  const button = document.getElementById("logoutButton");
  if (!button) return;

  button.addEventListener("click", async () => {
    button.disabled = true;
    const { error } = await window.supabaseClient.auth.signOut();
    if (error) {
      console.error("Sign-out error:", error);
      button.disabled = false;
      return;
    }
    window.location.href = "login.html";
  });
}


// ===== ANNOUNCEMENTS =====

async function loadAnnouncements() {
  const list = document.querySelector(".announcement-list");
  if (!list) return;

  try {
    const { data, error } = await window.supabaseClient
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    if (!data || data.length === 0) {
      list.innerHTML = `
        <article class="announcement-card">
          <div class="announcement-content">
            <span class="announcement-category">SECRETARIAT</span>
            <h3>No announcements yet</h3>
            <p>The Secretariat will publish updates here.</p>
          </div>
        </article>
      `;
      return;
    }

    list.innerHTML = data.map(announcement => {
      const date = new Date(announcement.created_at);
      return `
        <article class="announcement-card">
          <div class="announcement-date">
            <strong>${date.getDate()}</strong>
            <span>${date.toLocaleString("default", { month: "short" }).toUpperCase()}</span>
          </div>
          <div class="announcement-content">
            <span class="announcement-category">${escapeHTML(announcement.category)}</span>
            <h3>${escapeHTML(announcement.title)}</h3>
            <p>${escapeHTML(announcement.content)}</p>
            <span class="announcement-time">Posted ${date.toLocaleDateString()}</span>
          </div>
        </article>
        `;
    }).join("");
  } catch (error) {
    console.error("Announcements load error:", error);
    list.innerHTML = `
      <article class="announcement-card">
        <div class="announcement-content">
          <span class="announcement-category">ERROR</span>
          <h3>Unable to load announcements</h3>
          <p>Please try again later.</p>
        </div>
      </article>
    `;
  }
}

// ===== RESOURCE BUTTONS =====

const RESOURCE_CONTENT = {
  handbook: {
    title: "Delegate Handbook",
    sections: [
      { heading: "Introduction", body: "Welcome to AURELIS Model United Nations 2027. This handbook provides an overview of conference procedures, delegate responsibilities, and preparation guidelines." },
      { heading: "Code of Conduct", body: "All delegates are expected to maintain professional decorum, respect fellow delegates, and follow the directions of the dais." },
      { heading: "Preparation Checklist", body: "Research your assigned country, review the committee background guide, prepare your position paper, and draft your opening speech." },
    ]
  },
  rules: {
    title: "Rules of Procedure",
    sections: [
      { heading: "Points and Motions", body: "Point of Personal Privilege, Point of Order, Point of Parliamentary Inquiry, Motion to Adjourn, Motion for Moderated Caucus, Motion for Unmoderated Caucus." },
      { heading: "Voting", body: "Procedural motions typically require a simple majority. Draft resolutions require a simple majority unless otherwise specified by committee mandate." },
    ]
  },
  "position-paper": {
    title: "Position Paper Guidelines",
    sections: [
      { heading: "Structure", body: "Part I — Topic Context & Mandate. Part II — Member State Policy. Part III — Actionable Proposals." },
      { heading: "Formatting", body: "1–2 pages per topic, 11–12 pt serif font, single spacing, verifiable citations from official UN sources." },
    ]
  },
  research: {
    title: "Research Guide",
    sections: [
      { heading: "Country Research", body: "Review your country's voting record, foreign policy positions, and regional alliances." },
      { heading: "UN Resources", body: "UN Digital Library, UN Treaty Collection, and official committee background guides." },
    ]
  },
  "sample-paper": {
    title: "Sample Position Paper",
    sections: [
      { heading: "Example Format", body: "This illustrative sample demonstrates the recommended three-part structure with citations and operative clauses." },
    ]
  },
  speech: {
    title: "Speech Preparation Guide",
    sections: [
      { heading: "Opening Speech", body: "45–60 seconds. Introduce your country's position, key concerns, and proposed solutions." },
      { heading: "Moderated Caucus", body: "Concise, focused statements addressing the specific topic under discussion." },
    ]
  }
};

document.querySelectorAll(".resource-button").forEach(button => {
  button.addEventListener("click", () => {
    const resourceKey = button.dataset.resource;
    const content = RESOURCE_CONTENT[resourceKey];
    if (!content) return;

    let html = `<div style="font-family: var(--font-sans); color: var(--ink);"><h2>${content.title}</h2>`;
    content.sections.forEach(section => {
      html += `<h3>${section.heading}</h3><p>${section.body}</p>`;
    });
    html += "</div>";

    const existingModal = document.getElementById("resource-modal");
    if (existingModal) existingModal.remove();

    const modal = document.createElement("div");
    modal.id = "resource-modal";
    modal.style.cssText = "position:fixed; inset:0; z-index:3000; background: rgba(8,16,29,0.8); display:flex; align-items:center; justify-content:center; padding:2rem;";
    modal.innerHTML = `
      <div style="background:white; color:#101f35; padding:2rem; max-width:600px; max-height:80vh; overflow-y:auto; border-radius:4px; position:relative;">
        <button id="resource-modal-close" style="position:absolute; top:1rem; right:1rem; background:none; border:none; font-size:1.5rem; cursor:pointer;">&times;</button>
        ${html}
      </div>
    `;
    document.body.appendChild(modal);
    document.body.style.overflow = "hidden";

    document.getElementById("resource-modal-close").addEventListener("click", () => {
      modal.remove();
      document.body.style.overflow = "";
    });
    modal.addEventListener("click", (e) => {
      if (e.target === modal) { modal.remove(); document.body.style.overflow = ""; }
    });
  });
});