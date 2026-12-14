// 1. Create a Supabase project, then paste its Project URL and anon/public key below.
const SUPABASE_URL = "https://gwfkxeijlgvsgnjgmizy.supabase.co/rest/v1/";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd3Zmt4ZWlqbGd2c2duamdtaXp5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxMDIzNDEsImV4cCI6MjExMjY3ODM0MX0.5kEgERM3rkiTDWUHKdAIGXx-Zlf2aE2aVof3Iy9ta_g";

const configured = SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("PASTE_") &&
  !SUPABASE_ANON_KEY.includes("PASTE_");

const db = configured
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const views = ["homeView", "signupView", "loginView", "resetView", "dashboardView", "publicView"];
const notice = document.getElementById("notice");
let currentUser = null;
let currentProfile = null;
let currentLinks = [];

document.getElementById("year").textContent = new Date().getFullYear();

function showNotice(message, isError = false) {
  notice.textContent = message;
  notice.classList.remove("hidden", "error");
  if (isError) notice.classList.add("error");
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function clearNotice() {
  notice.textContent = "";
  notice.classList.add("hidden");
  notice.classList.remove("error");
}
function showView(name) {
  clearNotice();
  views.forEach(id => document.getElementById(id).classList.add("hidden"));
  document.getElementById(name + "View").classList.remove("hidden");
  document.getElementById("topNav").classList.toggle("hidden", name === "public");
  window.scrollTo(0, 0);
}
function cleanUsername(value) {
  return value.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
}
function profileUrl(username) {
  return `${location.origin}${location.pathname}?u=${encodeURIComponent(username)}`;
}
function safeImage(url) {
  return typeof url === "string" && /^https?:\/\//i.test(url);
}
function setProfileSummary(profile) {
  const box = document.getElementById("dashboardProfile");
  const avatar = safeImage(profile.avatar_url)
    ? `<img class="avatar" src="${escapeHtml(profile.avatar_url)}" alt="Profile photo">`
    : `<div class="avatar avatar-fallback"><i class="fa-regular fa-user"></i></div>`;
  box.innerHTML = `${avatar}<div><h3>${escapeHtml(profile.display_name || "Your name")}</h3><p>@${escapeHtml(profile.username)}</p></div>`;
  document.getElementById("shareUrl").value = profileUrl(profile.username);
}
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;"
  })[char]);
}
function fillSettings(profile) {
  const form = document.getElementById("settingsForm");
  form.elements.display_name.value = profile.display_name || "";
  form.elements.username.value = profile.username || "";
  form.elements.bio.value = profile.bio || "";
  form.elements.avatar_url.value = profile.avatar_url || "";
}
function switchPanel(panelId) {
  document.querySelectorAll(".panel").forEach(p => p.classList.add("hidden"));
  document.getElementById(panelId).classList.remove("hidden");
  document.querySelectorAll(".menu-item").forEach(b => b.classList.toggle("active", b.dataset.panel === panelId));
}
function renderManageLinks() {
  const holder = document.getElementById("manageLinks");
  if (!currentLinks.length) {
    holder.innerHTML = '<div class="empty-state">You have not added any links yet.</div>';
    return;
  }
  holder.innerHTML = currentLinks.map(link => `
    <div class="link-row">
      <div><strong>${escapeHtml(link.title)}</strong><a href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.url)}</a></div>
      <button class="delete-link" data-delete-link="${link.id}" aria-label="Delete ${escapeHtml(link.title)}"><i class="fa-solid fa-trash"></i></button>
    </div>`).join("");
}
async function loadDashboard() {
  if (!db || !currentUser) return;
  const { data: profile, error: profileError } = await db
    .from("profiles").select("*").eq("id", currentUser.id).single();
  if (profileError) {
    showNotice("We could not load your profile. Check that you have run the database setup SQL.", true);
    return;
  }
  currentProfile = profile;
  const { data: links, error: linksError } = await db
    .from("links").select("*").eq("user_id", currentUser.id).order("sort_order");
  if (linksError) {
    showNotice(linksError.message, true);
    return;
  }
  currentLinks = links || [];
  setProfileSummary(profile);
  fillSettings(profile);
  renderManageLinks();
  showView("dashboard");
}
async function loadPublicProfile(username) {
  if (!db) {
    showView("public");
    document.getElementById("publicProfile").innerHTML =
      '<div class="empty-state">The website owner needs to connect the database first.</div>';
    return;
  }
  const { data: profile, error } = await db.from("profiles")
    .select("id, username, display_name, bio, avatar_url")
    .eq("username", username.toLowerCase()).single();

  showView("public");
  const holder = document.getElementById("publicProfile");
  if (error || !profile) {
    holder.innerHTML = '<div class="empty-state">This profile could not be found.</div>';
    return;
  }
  const { data: links } = await db.from("links")
    .select("id, title, url, sort_order").eq("user_id", profile.id).order("sort_order");
  const avatar = safeImage(profile.avatar_url)
    ? `<img class="avatar" src="${escapeHtml(profile.avatar_url)}" alt="Profile photo" style="margin:auto">`
    : `<div class="avatar avatar-fallback" style="margin:auto"><i class="fa-regular fa-user"></i></div>`;
  const linkHtml = (links || []).map(link => `
    <a class="public-link" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">
      <i class="fa-solid fa-arrow-up-right-from-square"></i>${escapeHtml(link.title)}
    </a>`).join("");
  holder.innerHTML = `${avatar}<h1>${escapeHtml(profile.display_name)}</h1>
    <p class="muted">@${escapeHtml(profile.username)}</p>
    <p class="bio">${escapeHtml(profile.bio || "")}</p>
    <div class="public-links">${linkHtml || '<div class="empty-state">Links will appear here soon.</div>'}</div>
    <p class="preview-url">Made with Bio</p>`;
}

document.addEventListener("click", async event => {
  const viewButton = event.target.closest("[data-view]");
  if (viewButton) {
    const requested = viewButton.dataset.view;
    if (requested === "dashboard" && currentUser) return loadDashboard();
    showView(requested);
  }
  const panelButton = event.target.closest("[data-panel]");
  if (panelButton) switchPanel(panelButton.dataset.panel);
  const deleteButton = event.target.closest("[data-delete-link]");
  if (deleteButton && db && currentUser) {
    const id = deleteButton.dataset.deleteLink;
    const { error } = await db.from("links").delete().eq("id", id).eq("user_id", currentUser.id);
    if (error) return showNotice(error.message, true);
    currentLinks = currentLinks.filter(link => link.id !== id);
    renderManageLinks();
    showNotice("Link deleted.");
  }
});

document.getElementById("signupForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!db) return showNotice("Connect Supabase first. Follow the setup guide in README.md.", true);
  const form = event.currentTarget;
  const display_name = form.elements.display_name.value.trim();
  const username = cleanUsername(form.elements.username.value);
  const email = form.elements.email.value.trim();
  const password = form.elements.password.value;
  if (username.length < 3) return showNotice("Your username must contain at least 3 letters, numbers or underscores.", true);

  const { data, error } = await db.auth.signUp({
    email, password,
    options: { data: { display_name, username } }
  });
  if (error) return showNotice(error.message, true);
  form.reset();
  if (data.session) {
    currentUser = data.user;
    await loadDashboard();
    showNotice("Your account has been created.");
  } else {
    showView("login");
    showNotice("Account created. Check your email for the confirmation link, then log in.");
  }
});

document.getElementById("loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!db) return showNotice("Connect Supabase first. Follow the setup guide in README.md.", true);
  const form = event.currentTarget;
  const { data, error } = await db.auth.signInWithPassword({
    email: form.elements.email.value.trim(),
    password: form.elements.password.value
  });
  if (error) return showNotice(error.message, true);
  currentUser = data.user;
  form.reset();
  await loadDashboard();
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  if (!db) return;
  const { error } = await db.auth.signOut();
  if (error) return showNotice(error.message, true);
  currentUser = null;
  currentProfile = null;
  showView("home");
  showNotice("You have logged out.");
});

document.getElementById("settingsForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!db || !currentUser) return;
  const form = event.currentTarget;
  const updates = {
    display_name: form.elements.display_name.value.trim(),
    username: cleanUsername(form.elements.username.value),
    bio: form.elements.bio.value.trim(),
    avatar_url: form.elements.avatar_url.value.trim() || null
  };
  if (updates.username.length < 3) return showNotice("Username must be at least 3 characters.", true);
  if (updates.avatar_url && !safeImage(updates.avatar_url)) return showNotice("Profile photo must be a valid http or https image URL.", true);
  const { data, error } = await db.from("profiles").update(updates)
    .eq("id", currentUser.id).select().single();
  if (error) return showNotice(error.message, true);
  currentProfile = data;
  setProfileSummary(data);
  showNotice("Your profile has been updated.");
});

// Send a password-reset email. Supabase sends the recovery link to the account owner.
document.getElementById("forgotPasswordBtn").addEventListener("click", async () => {
  if (!db) return showNotice("Connect Supabase first.", true);
  const email = document.querySelector('#loginForm input[name="email"]').value.trim();
  if (!email) return showNotice("Enter your email address in the login form first.", true);
  const { error } = await db.auth.resetPasswordForEmail(email, {
    redirectTo: location.origin + location.pathname
  });
  if (error) return showNotice(error.message, true);
  showNotice("If an account exists for that email, a password-reset link has been sent.");
});

// Supabase redirects the user back with a recovery session; this form updates the password.
document.getElementById("resetForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!db) return showNotice("Connect Supabase first.", true);
  const password = event.currentTarget.elements.password.value;
  const { error } = await db.auth.updateUser({ password });
  if (error) return showNotice(error.message, true);
  event.currentTarget.reset();
  showView("dashboard");
  showNotice("Your password has been updated.");
});

// Upload profile images to the user's private folder in the public avatars bucket.
document.getElementById("avatarFile").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;
  if (!db || !currentUser) return showNotice("Log in before uploading a profile photo.", true);
  if (file.size > 3 * 1024 * 1024) {
    event.target.value = "";
    return showNotice("Image must be 3 MB or smaller.", true);
  }
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    event.target.value = "";
    return showNotice("Choose a JPG, PNG or WebP image.", true);
  }
  const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
  const path = `${currentUser.id}/avatar-${Date.now()}.${extension}`;
  const { error: uploadError } = await db.storage.from("avatars").upload(path, file, {
    upsert: true, contentType: file.type
  });
  if (uploadError) return showNotice(uploadError.message, true);
  const { data } = db.storage.from("avatars").getPublicUrl(path);
  document.querySelector('#settingsForm input[name="avatar_url"]').value = data.publicUrl;
  showNotice("Photo uploaded. Click Save changes to publish it on your profile.");
});

document.getElementById("addLinkForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!db || !currentUser) return;
  const form = event.currentTarget;
  const title = form.elements.title.value.trim();
  const url = form.elements.url.value.trim();
  try { new URL(url); } catch { return showNotice("Enter a complete link starting with https://", true); }
  if (!/^https?:$/.test(new URL(url).protocol)) return showNotice("Only http and https links are allowed.", true);
  const { data, error } = await db.from("links").insert({
    user_id: currentUser.id, title, url, sort_order: currentLinks.length
  }).select().single();
  if (error) return showNotice(error.message, true);
  currentLinks.push(data);
  renderManageLinks();
  form.reset();
  showNotice("Your link has been added.");
});

document.getElementById("copyProfileBtn").addEventListener("click", async () => {
  const field = document.getElementById("shareUrl");
  try {
    await navigator.clipboard.writeText(field.value);
    showNotice("Your profile address has been copied.");
  } catch {
    field.select();
    showNotice("Select and copy your profile address.");
  }
});
document.getElementById("publicLoginBtn").addEventListener("click", () => showView("signup"));

async function startApp() {
  const publicUsername = new URLSearchParams(location.search).get("u");
  if (publicUsername) {
    await loadPublicProfile(publicUsername);
    return;
  }
  if (!db) {
    showView("home");
    showNotice("Setup needed: add your Supabase project URL and anon key in app.js, then run database.sql.", true);
    return;
  }
  const { data } = await db.auth.getSession();
  currentUser = data.session?.user || null;
  if (currentUser) await loadDashboard();
  else showView("home");

  db.auth.onAuthStateChange((event, session) => {
    currentUser = session?.user || null;
    if (event === "PASSWORD_RECOVERY") {
      showView("reset");
      return;
    }
    if (!currentUser) showView("home");
  });
}
startApp();
