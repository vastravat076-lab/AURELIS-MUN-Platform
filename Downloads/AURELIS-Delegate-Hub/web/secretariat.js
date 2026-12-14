
// ============================================================
// AURELIS CONTROL — SECRETARIAT MANAGEMENT SYSTEM
// ============================================================

let userRole = null;
window.allCommittees = [];
window.allDelegates = [];

const db = () => window.supabaseClient;
const $ = id => document.getElementById(id);

function escapeHTML(value) {
    const el = document.createElement("span");
    el.textContent = String(value ?? "");
    return el.innerHTML;
}

function showMessage(elementId, message, type = "success") {
    const element = $(elementId);

    if (!element) {
        console.error(`Message element not found: ${elementId}`, message);
        return;
    }

    element.textContent = message;
    element.classList.remove("success", "error");
    element.classList.add(type);
    element.hidden = false;
}

// ============================================================
// INITIALIZATION
// ============================================================

document.addEventListener("DOMContentLoaded", initializeSecretariat);

async function initializeSecretariat() {
    try {
        if (!db()) throw new Error("Supabase client not initialized.");

        const { data: sessionData, error: sessionError } =
            await db().auth.getSession();

        if (sessionError || !sessionData.session) {
            location.href = "login.html";
            return;
        }

        const { data: role, error: roleError } =
            await db().rpc("current_user_role");

        if (roleError || !["admin", "secretariat"].includes(role)) {
            await db().auth.signOut();
            location.href = "login.html";
            return;
        }

        userRole = role;

        $("userRole").textContent =
            role === "admin" ? "Administrator" : "Secretariat";

        initializeSecretariatManagement();
        initializeNavigation();
        initializeLogout();
        initializeCommitteeForms();
        initializeDelegateForm();
        initializeDelegateFilters();
        initializeCommunications();
        $("secretariatSearch")?.addEventListener("input", () => {
            renderSecretariatMembers(window.allSecretariat || []);
        });

        await Promise.all([
            loadCommittees(),
            loadDelegates()
        ]);

        loadSecretariatCount();

        console.log("AURELIS CONTROL initialized:", userRole);

    } catch (error) {
        console.error("Initialization error:", error);

        if ($("databaseStatus")) {
            $("databaseStatus").textContent = "Connection Error";
        }
    }

}

// ============================================================
// NAVIGATION
// ============================================================

function initializeNavigation() {
    document.querySelectorAll("[data-section]").forEach(button => {
        button.addEventListener("click", () => {
            const target = button.dataset.section;

            if (!$ (target)) return;

            document.querySelectorAll(".dashboard-section")
                .forEach(section => {
                    section.classList.toggle(
                        "active",
                        section.id === target
                    );
                });

            document.querySelectorAll(".nav-item[data-section]")
                .forEach(nav => {
                    nav.classList.toggle(
                        "active",
                        nav.dataset.section === target
                    );
                });

            const nav = document.querySelector(
                `.nav-item[data-section="${CSS.escape(target)}"]`
            );

            if ($("pageTitle")) {
                $("pageTitle").textContent =
                    nav ? nav.textContent.trim() : target;
            }
        });
    });
}

// ============================================================
// LOGOUT
// ============================================================

function initializeLogout() {
    $("logoutButton")?.addEventListener("click", async () => {
        const { error } = await db().auth.signOut();

        if (error) {
            alert(error.message);
            return;
        }

        location.href = "login.html";
    });
}

// ============================================================
// OVERVIEW
// ============================================================

async function loadSecretariatCount() {
    await Promise.all([
        loadSecretariatMembers(),
        loadAnnouncements()
    ]);
}

async function loadSecretariatMembers() {
    const table = $("secretariatTableBody");
    if (!table) return;

    table.innerHTML =
        `<tr><td colspan="3">Loading members...</td></tr>`;

    const { data, error } = await db()
        .rpc("get_secretariat_members");

    if (error) {
        console.error("Secretariat loading error:", error);
        table.innerHTML =
            `<tr><td colspan="3">Error: ${escapeHTML(error.message)}</td></tr>`;
        return;
    }

    window.allSecretariat = data || [];

    if ($("totalSecretariat")) {
        $("totalSecretariat").textContent = data.length;
    }

    if ($("secretariatMemberCount")) {
        $("secretariatMemberCount").textContent = data.length;
    }

    renderSecretariatMembers(data);
}

function renderSecretariatMembers(members) {
    const table = $("secretariatTableBody");
    if (!table) return;

    const query = ($("secretariatSearch")?.value || "")
        .toLowerCase();

    const filtered = members.filter(member =>
        (member.email || "").toLowerCase().includes(query)
    );

    if (!filtered.length) {
        table.innerHTML =
            `<tr><td colspan="3">No Secretariat members found.</td></tr>`;
        return;
    }

    table.innerHTML = filtered.map(member => `
        <tr>
            <td><strong>${escapeHTML(member.email)}</strong></td>
            <td>
                <span class="status-badge active">Secretariat</span>
            </td>
            <td>${member.created_at
                ? new Date(member.created_at).toLocaleDateString()
                : "—"}</td>
        </tr>
    `).join("");
}

// ============================================================
// COMMITTEE MANAGEMENT
// ============================================================

async function loadCommittees() {
    const table = $("committeesTableBody");
    if (!table) return;

    table.innerHTML =
        `<tr><td colspan="6">Loading committees...</td></tr>`;

    const { data, error } = await db()
        .from("committees")
        .select("*")
        .order("name");

    if (error) {
        console.error("Committee error:", error);

        table.innerHTML =
            `<tr><td colspan="6">Error: ${escapeHTML(error.message)}</td></tr>`;

        if ($("databaseStatus")) {
            $("databaseStatus").textContent = "Error";
        }

        return;
    }

    window.allCommittees = data || [];

    if ($("overviewTotalCommittees")) {
        $("overviewTotalCommittees").textContent =
            window.allCommittees.length;
    }

    if ($("totalCommittees")) {
        $("totalCommittees").textContent =
            window.allCommittees.length;
    }

    if ($("activeCommittees")) {
        $("activeCommittees").textContent =
            window.allCommittees.filter(c => c.is_active).length;
    }

    if ($("databaseStatus")) {
        $("databaseStatus").textContent = "Connected";
    }

    applyCommitteeFilters();
}

function initializeCommitteeForms() {
    const addButton = $("addCommitteeBtn");
    const panel = $("committeeFormPanel");
    const form = $("committeeForm");

    const closePanel = () => {
        if (panel) panel.hidden = true;
        form?.reset();
    };

    addButton?.addEventListener("click", () => {
        panel.hidden = false;
        showMessage("committeeFormMessage", "");
    });

    $("closeCommitteeForm")?.addEventListener("click", closePanel);
    $("cancelCommitteeForm")?.addEventListener("click", closePanel);

    form?.addEventListener("submit", async event => {
        event.preventDefault();

        const button = $("saveCommitteeBtn");

        const committee = {
            name: $("committeeName").value.trim(),
            category: $("committeeCategory").value || null,
            chairperson: $("committeeChairperson").value.trim() || null,
            capacity: Number($("committeeCapacity").value),
            description: $("committeeDescription").value.trim() || null,
            agenda: $("committeeAgenda").value.trim() || null,
            is_active: true
        };

        if (!committee.name || committee.capacity < 1) {
            showMessage(
                "committeeFormMessage",
                "Enter a valid committee name and capacity.",
                "error"
            );
            return;
        }

        button.disabled = true;
        button.textContent = "Saving...";

        try {
            const { error } = await db()
                .from("committees")
                .insert(committee);

            if (error) throw error;

            await loadCommittees();
            closePanel();

        } catch (error) {
            console.error(error);

            showMessage(
                "committeeFormMessage",
                error.message,
                "error"
            );

        } finally {
            button.disabled = false;
            button.textContent = "Save Committee";
        }
    });

    $("editCommitteeForm")?.addEventListener("submit", async event => {
        event.preventDefault();

        const button = $("updateCommitteeBtn");

        const id = $("editCommitteeId").value;

        const updates = {
            name: $("editCommitteeName").value.trim(),
            category: $("editCommitteeCategory").value || null,
            chairperson: $("editCommitteeChairperson").value.trim() || null,
            capacity: Number($("editCommitteeCapacity").value),
            description: $("editCommitteeDescription").value.trim() || null,
            agenda: $("editCommitteeAgenda").value.trim() || null,
            updated_at: new Date().toISOString()
        };

        if (!updates.name || updates.capacity < 1) {
            showMessage(
                "editCommitteeMessage",
                "Enter a valid name and capacity.",
                "error"
            );
            return;
        }

        button.disabled = true;

        try {
            const { error } = await db()
                .from("committees")
                .update(updates)
                .eq("id", id);

            if (error) throw error;

            await loadCommittees();
            $("editCommitteeFormPanel").hidden = true;

        } catch (error) {
            showMessage("editCommitteeMessage", error.message, "error");

        } finally {
            button.disabled = false;
        }
    });

    $("closeEditCommitteeForm")?.addEventListener("click", () => {
        $("editCommitteeFormPanel").hidden = true;
    });

    $("cancelEditCommittee")?.addEventListener("click", () => {
        $("editCommitteeFormPanel").hidden = true;
    });

    ["committeeSearch", "committeeCategoryFilter", "committeeStatusFilter"]
        .forEach(id => {
            const element = $(id);

            element?.addEventListener(
                id === "committeeSearch" ? "input" : "change",
                applyCommitteeFilters
            );
        });

    const table = $("committeesTableBody");

    if (table && !table.dataset.listenerAdded) {
        table.dataset.listenerAdded = "true";
        table.addEventListener("click", handleCommitteeAction);
    }
}

function applyCommitteeFilters() {
    const query = ($("committeeSearch")?.value || "").toLowerCase();
    const category = $("committeeCategoryFilter")?.value || "";
    const status = $("committeeStatusFilter")?.value || "";

    const filtered = window.allCommittees.filter(c => {
        const text = [
            c.name,
            c.category,
            c.chairperson,
            c.agenda
        ].join(" ").toLowerCase();

        const matchesStatus =
            !status ||
            (status === "active" ? c.is_active : !c.is_active);

        return text.includes(query) &&
            (!category || c.category === category) &&
            matchesStatus;
    });

    renderCommitteeTable(filtered);
}

function renderCommitteeTable(committees) {
    const table = $("committeesTableBody");
    if (!table) return;

    if (!committees.length) {
        table.innerHTML =
            `<tr><td colspan="6">No committees found.</td></tr>`;
        return;
    }

    table.innerHTML = committees.map(c => `
        <tr>
            <td><strong>${escapeHTML(c.name)}</strong></td>
            <td>${escapeHTML(c.category || "—")}</td>
            <td>${escapeHTML(c.chairperson || "Not assigned")}</td>
            <td>${escapeHTML(c.capacity)}</td>
            <td>
                <span class="status-badge ${c.is_active ? "active" : "inactive"}">
                    ${c.is_active ? "Active" : "Inactive"}
                </span>
            </td>
            <td>
                <div class="table-actions">
                    <button class="action-btn"
                        data-action="edit"
                        data-id="${escapeHTML(c.id)}">Edit</button>

                    <button class="action-btn"
                        data-action="toggle"
                        data-id="${escapeHTML(c.id)}">
                        ${c.is_active ? "Deactivate" : "Reactivate"}
                    </button>

                    ${userRole === "admin" ? `
                        <button class="action-btn danger"
                            data-action="delete"
                            data-id="${escapeHTML(c.id)}">Delete</button>
                    ` : ""}
                </div>
            </td>
        </tr>
    `).join("");
}

async function handleCommitteeAction(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const committee = window.allCommittees.find(
        c => c.id === button.dataset.id
    );

    if (!committee) return;

    const action = button.dataset.action;

    if (action === "edit") {
        $("committeeFormPanel").hidden = true;
        $("editCommitteeFormPanel").hidden = false;

        $("editCommitteeId").value = committee.id;
        $("editCommitteeName").value = committee.name || "";
        $("editCommitteeCategory").value = committee.category || "";
        $("editCommitteeChairperson").value = committee.chairperson || "";
        $("editCommitteeCapacity").value = committee.capacity || 30;
        $("editCommitteeDescription").value = committee.description || "";
        $("editCommitteeAgenda").value = committee.agenda || "";

        showMessage("editCommitteeMessage", "");
        return;
    }

    if (action === "toggle") {
        const next = !committee.is_active;

        if (!confirm(
            `${next ? "Reactivate" : "Deactivate"} ${committee.name}?`
        )) return;

        button.disabled = true;

        const { error } = await db()
            .from("committees")
            .update({
                is_active: next,
                updated_at: new Date().toISOString()
            })
            .eq("id", committee.id);

        if (error) {
            alert(error.message);
            button.disabled = false;
        } else {
            await loadCommittees();
        }
    }

    if (action === "delete") {
        if (userRole !== "admin") return;

        if (!confirm(
            `Permanently delete ${committee.name}?`
        )) return;

        button.disabled = true;

        const { error } = await db()
            .from("committees")
            .delete()
            .eq("id", committee.id);

        if (error) {
            alert(error.message);
            button.disabled = false;
        } else {
            await loadCommittees();
        }
    }
}

// ============================================================
// DELEGATE MANAGEMENT
// ============================================================

async function loadDelegates() {
    const table = $("delegatesTableBody");
    if (!table) return;

    table.innerHTML =
        `<tr><td colspan="6">Loading delegates...</td></tr>`;

    const { data, error } = await db()
        .from("delegate_profiles")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Delegate loading error:", error);

        table.innerHTML =
            `<tr><td colspan="6">Error: ${escapeHTML(error.message)}</td></tr>`;

        return;
    }

    window.allDelegates = data || [];

    updateDelegateStatistics();
    applyDelegateFilters();

    if ($("totalDelegates")) {
        $("totalDelegates").textContent =
            window.allDelegates.length;
    }
}

function updateDelegateStatistics() {
    const list = window.allDelegates;

    if ($("delegateTotalCount")) {
        $("delegateTotalCount").textContent = list.length;
    }

    if ($("delegateConfirmedCount")) {
        $("delegateConfirmedCount").textContent =
            list.filter(d => d.registration_status === "confirmed").length;
    }

    if ($("delegatePendingCount")) {
        $("delegatePendingCount").textContent =
            list.filter(d => d.registration_status === "pending").length;
    }

    if ($("delegateCancelledCount")) {
        $("delegateCancelledCount").textContent =
            list.filter(d => d.registration_status === "cancelled").length;
    }
}

function initializeDelegateFilters() {
    $("delegateSearch")?.addEventListener("input", applyDelegateFilters);
    $("delegateStatusFilter")?.addEventListener("change", applyDelegateFilters);

    const table = $("delegatesTableBody");

    if (table && !table.dataset.listenerAdded) {
        table.dataset.listenerAdded = "true";
        table.addEventListener("click", handleDelegateAction);
    }
}

// ============================================================
// ANNOUNCEMENTS
// ============================================================

function initializeCommunications() {
        const form = $("announcementForm");
        if (!form) return;

        form.addEventListener("submit", async event => {
            event.preventDefault();

            const title = $("announcementTitle").value.trim();
            const content = $("announcementContent").value.trim();
            const category = $("announcementCategory").value || "General";
            const submitButton = form.querySelector('button[type="submit"]');

            if (!title || !content) {
                showMessage(
                    "announcementFormMessage",
                    "Enter a title and announcement message.",
                    "error"
                );
                return;
            }

            submitButton.disabled = true;
            submitButton.textContent = "Publishing...";

            try {
                const { data: sessionData, error: sessionError } =
                    await db().auth.getSession();

                if (sessionError || !sessionData.session) {
                    throw new Error("Your session has expired. Sign in again.");
                }

                const { error } = await db()
                    .from("announcements")
                    .insert({
                        title,
                        content,
                        category,
                        created_by: sessionData.session.user.id
                    });

                if (error) throw error;

                form.reset();
                showMessage(
                    "announcementFormMessage",
                    "Announcement published."
                );
                await loadAnnouncements();

            } catch (error) {
                showMessage(
                    "announcementFormMessage",
                    error.message,
                    "error"
                );
            } finally {
                submitButton.disabled = false;
                submitButton.textContent = "Publish Announcement";
            }
        });

        const table = $("announcementsTableBody");
        if (table && !table.dataset.listenerAdded) {
            table.dataset.listenerAdded = "true";
            table.addEventListener("click", handleAnnouncementAction);
        }
}

async function loadAnnouncements() {
        const table = $("announcementsTableBody");
        if (!table) return;

        table.innerHTML =
            `<tr><td colspan="4">Loading announcements...</td></tr>`;

        const { data, error } = await db()
            .from("announcements")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            console.error("Announcement loading error:", error);
            table.innerHTML =
                `<tr><td colspan="4">Error: ${escapeHTML(error.message)}</td></tr>`;
            return;
        }

        const announcements = data || [];

        if ($("totalAnnouncements")) {
            $("totalAnnouncements").textContent = announcements.length;
        }

        if (!announcements.length) {
            table.innerHTML =
                `<tr><td colspan="4">No announcements published yet.</td></tr>`;
            return;
        }

        table.innerHTML = announcements.map(announcement => `
            <tr>
                <td>
                    <strong>${escapeHTML(announcement.title)}</strong>
                    <div>${escapeHTML(announcement.content)}</div>
                </td>
                <td>${escapeHTML(announcement.category || "General")}</td>
                <td>${announcement.created_at
                    ? new Date(announcement.created_at).toLocaleString()
                    : "—"}</td>
                <td>
                    <button class="action-btn danger"
                        data-action="delete-announcement"
                        data-id="${escapeHTML(announcement.id)}">
                        Delete
                    </button>
                </td>
            </tr>
        `).join("");
}

async function handleAnnouncementAction(event) {
        const button = event.target.closest(
            "button[data-action='delete-announcement']"
        );
        if (!button) return;

        if (!confirm("Delete this announcement?")) return;

        button.disabled = true;

        const { error } = await db()
            .from("announcements")
            .delete()
            .eq("id", button.dataset.id);

        if (error) {
            alert(error.message);
            button.disabled = false;
            return;
        }

        await loadAnnouncements();
}

function applyDelegateFilters() {
    const query = ($("delegateSearch")?.value || "").toLowerCase();
    const status = $("delegateStatusFilter")?.value || "";

    const filtered = window.allDelegates.filter(d => {
        const text = [
            d.full_name,
            d.school,
            d.committee,
            d.portfolio
        ].join(" ").toLowerCase();

        return text.includes(query) &&
            (!status || d.registration_status === status);
    });

    renderDelegateTable(filtered);
}

function renderDelegateTable(delegates) {
    const table = $("delegatesTableBody");
    if (!table) return;

    if (!delegates.length) {
        table.innerHTML =
            `<tr><td colspan="6">No delegates found.</td></tr>`;
        return;
    }

    table.innerHTML = delegates.map(d => {
        const status = [
            "pending",
            "confirmed",
            "cancelled"
        ].includes(d.registration_status)
            ? d.registration_status : "pending";

        return `
            <tr>
                <td><strong>${escapeHTML(d.full_name)}</strong></td>
                <td>${escapeHTML(d.school || "—")}</td>
                <td>${escapeHTML(d.committee || "Unassigned")}</td>
                <td>${escapeHTML(d.portfolio || "—")}</td>
                <td>
                    <span class="status-badge ${status}">
                        ${status}
                    </span>
                </td>
                <td>
                    <div class="table-actions">
                        <button class="action-btn"
                            data-action="edit"
                            data-id="${escapeHTML(d.user_id)}">Edit</button>

                        <button class="action-btn"
                            data-action="status"
                            data-status="${status === "confirmed" ? "pending" : "confirmed"}"
                            data-id="${escapeHTML(d.user_id)}">
                            ${status === "confirmed" ? "Set Pending" : "Confirm"}
                        </button>

                        ${userRole === "admin" ? `
                            <button class="action-btn danger"
                                data-action="delete"
                                data-id="${escapeHTML(d.user_id)}">Delete</button>
                        ` : ""}
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}

// ============================================================
// CREATE DELEGATE ACCOUNT
// Requires deployed Supabase Edge Function: create-delegate
// ============================================================

function initializeDelegateForm() {
    const addButton = $("addDelegateBtn");
    const panel = $("delegateFormPanel");
    const form = $("delegateForm");

    if (!addButton || !panel || !form) {
        console.error("Delegate form elements missing.");
        return;
    }

    addButton.addEventListener("click", () => {
        panel.style.display = "block";
        addButton.style.display = "none";
    });

    function closeForm() {
        panel.style.display = "none";
        addButton.style.display = "";
        form.reset();
    }

    $("cancelDelegateBtn")?.addEventListener("click", closeForm);

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const button = form.querySelector('button[type="submit"]');

        const payload = {
            full_name: $("delegateFullName").value.trim(),
            email: $("delegateEmail").value.trim().toLowerCase(),
            school: $("delegateSchool").value.trim(),
            committee: $("delegateCommittee").value.trim(),
            portfolio: $("delegatePortfolio").value.trim()
        };

        if (!payload.full_name || !payload.email) {
            alert("Full name and email are required.");
            return;
        }

        button.disabled = true;
        button.textContent = "Sending invitation...";

        try {
            const { data, error } = await db()
                .functions.invoke("create-delegate", {
                    body: payload
                });

            if (error) throw error;
            if (data?.error) throw new Error(data.error);

            alert("Delegate invitation sent.");
            closeForm();
            await loadDelegates();

        } catch (error) {
            if (error) {
                console.error("Delegate creation error:", error);

                if (error.context) {
                    try {
                        const details = await error.context.clone().json();
                        console.error("EDGE FUNCTION RESPONSE:", details);
                        showMessage(
                            "delegateFormMessage",
                            details.error || "Delegate creation failed.",
                            "error"
                        );
                    } catch (e) {
                        console.error("Could not read function response:", e);
                    }
                }

                return;
            }
        } finally {
            button.disabled = false;
            button.textContent = "Create Delegate";
        }
    });
}

// ============================================================
// DELEGATE ACTIONS
// ============================================================

async function handleDelegateAction(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const id = button.dataset.id;

    const delegate = window.allDelegates.find(
        d => d.user_id === id
    );

    if (!delegate) return;

    const action = button.dataset.action;

    if (action === "edit") {
        const name = prompt("Full name:", delegate.full_name || "");
        if (name === null) return;

        const school = prompt("School:", delegate.school || "");
        if (school === null) return;

        const committee = prompt("Committee:", delegate.committee || "");
        if (committee === null) return;

        const portfolio = prompt("Portfolio:", delegate.portfolio || "");
        if (portfolio === null) return;

        if (!name.trim()) {
            alert("Name cannot be empty.");
            return;
        }

        button.disabled = true;

        const { error } = await db()
            .from("delegate_profiles")
            .update({
                full_name: name.trim(),
                school: school.trim() || null,
                committee: committee.trim() || null,
                portfolio: portfolio.trim() || null,
                updated_at: new Date().toISOString()
            })
            .eq("user_id", id);

        if (error) {
            alert(error.message);
            button.disabled = false;
        } else {
            await loadDelegates();
        }
    }

    if (action === "status") {
        button.disabled = true;

        const { error } = await db()
            .from("delegate_profiles")
            .update({
                registration_status: button.dataset.status,
                updated_at: new Date().toISOString()
            })
            .eq("user_id", id);

        if (error) {
            alert(error.message);
            button.disabled = false;
        } else {
            await loadDelegates();
        }
    }

    if (action === "delete") {
        if (userRole !== "admin") return;

        if (!confirm(
            `Delete ${delegate.full_name}'s account permanently?`
        )) return;

        button.disabled = true;

        try {
            const { data, error } = await db()
                .functions.invoke("delete-delegate", {
                    body: { user_id: id }
                });

            if (error) throw error;
            if (data?.error) throw new Error(data.error);

            await loadDelegates();

        } catch (error) {
            alert("Delete failed: " + error.message);
            button.disabled = false;
        }
    }
}

function initializeSecretariatManagement() {
    const addButton = $("addSecretariatBtn");
    const panel = $("addSecretariatPanel");
    const form = $("addSecretariatForm");
    const cancelButton = $("cancelSecretariatBtn");

    if (userRole !== "admin") {
        if (addButton) addButton.hidden = true;
        return;
    }

    addButton?.addEventListener("click", () => {
        panel.hidden = false;
    });

    cancelButton?.addEventListener("click", () => {
        panel.hidden = true;
        form.reset();
    });

    form?.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = $("secretariatEmail").value.trim().toLowerCase();
        const message = $("secretariatFormMessage");
        const submitButton = form.querySelector('button[type="submit"]');

        submitButton.disabled = true;
        submitButton.textContent = "Adding member...";

        const { data, error } = await db().rpc(
            "assign_secretariat_role",
            { p_email: email }
        );

        submitButton.disabled = false;
        submitButton.textContent = "Add Member";

        if (error) {
            console.error("Secretariat assignment error:", error);
            message.textContent = error.message;
            message.className = "error";
            return;
        }

        message.textContent = data || "Member added successfully.";
        message.className = "success";

        form.reset();

        await loadSecretariatMembers();
    });
}
