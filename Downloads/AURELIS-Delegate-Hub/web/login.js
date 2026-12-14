const loginForm = document.getElementById("loginForm");
const loginButton = document.getElementById("loginButton");
const loginMessage = document.getElementById("loginMessage");

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginButton.disabled = true;
    loginButton.textContent = "Signing in...";
    loginMessage.textContent = "";

    try {
        // Authenticate with Supabase
        const { data, error } = await window.supabaseClient.auth.signInWithPassword({
            email,
            password
        });

        if (error) throw error;

        // Retrieve the signed-in user's role
        const { data: role, error: roleError } =
            await window.supabaseClient.rpc("current_user_role");

        if (roleError) throw roleError;

        if (!["delegate", "secretariat", "admin"].includes(role)) {
            await window.supabaseClient.auth.signOut();
            throw new Error("Your account has no valid AURELIS role. Contact the Secretariat.");
        }

        // Direct the user according to their assigned role
        if (role === "delegate") {
            window.location.href = "delegate-hub.html";
        } else if (role === "secretariat" || role === "admin") {
            window.location.href = "secretariat.html";
        }

    } catch (error) {
        loginMessage.textContent = error.message || "Unable to sign in.";
        loginButton.disabled = false;
        loginButton.textContent = "Sign In";
    }
});

// ===== FORGOT PASSWORD =====
const forgotLink = document.querySelector(".forgot-link");
if (forgotLink) {
    forgotLink.addEventListener("click", (event) => {
        event.preventDefault();
        const email = prompt("Enter your email address to reset your password:");
        if (!email) return;

        const btnText = forgotLink.textContent;
        forgotLink.textContent = "Sending...";
        forgotLink.style.opacity = "0.6";

        window.supabaseClient.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/login.html`,
        })
        .then(({ error }) => {
            if (error) throw error;
            alert("A password reset link has been sent to your email address.");
        })
        .catch((error) => {
            loginMessage.textContent = error.message || "Unable to send reset link.";
        })
        .finally(() => {
            forgotLink.textContent = btnText;
            forgotLink.style.opacity = "1";
        });
    });
}
