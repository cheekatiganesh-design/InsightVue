// scripts/main.js — Frontend logic that talks to our Python + MongoDB backend
//
// What is this file?
//   JavaScript running in the browser. When you click "Login" or "POST",
//   this file sends HTTP requests to our Flask backend (app.py).
//
// How does the frontend talk to the backend?
//   Using fetch() — a built-in browser function that sends GET/POST/PUT
//   requests to URLs like /api/posts and receives JSON data back.

document.addEventListener("DOMContentLoaded", () => {
  console.log("JS Loaded (DOMContentLoaded)");

  // All API calls go to this base URL.
  // Because Flask serves both frontend and backend on localhost:5000,
  // we can use a relative path "/api" (same website, no CORS issues).
  const API_BASE = "/api";

  // -----------------------
  // NAVBAR HIGHLIGHT
  // -----------------------
  (function navHighlight() {
    const currentPage = window.location.pathname.split("/").pop();
    const links = document.querySelectorAll("nav a");
    links.forEach((link) => {
      if (link.getAttribute("href") === currentPage) {
        link.style.fontWeight = "bold";
        link.style.color = "#bf1363";
      }
    });
  })();

  // -----------------------
  // ELEMENTS
  // -----------------------
  const writeBtn = document.getElementById("writeBtn");
  const createBtn = document.getElementById("createBtn");
  const emailBtn = document.getElementById("emailBtn");
  const popup = document.getElementById("contactPopup");
  const closeBtn = document.getElementById("closePopup");

  const tweetForm =
    document.getElementById("tweetFormIndex") ||
    document.getElementById("tweetFormExplore") ||
    document.getElementById("tweetForm");
  const contactForm = document.getElementById("contactForm");

  function addBlur() {
    document.querySelector("main")?.classList.add("blur");
    document.querySelector("nav")?.classList.add("blur");
    document.querySelector("footer")?.classList.add("blur");
  }
  function removeBlur() {
    document.querySelector("main")?.classList.remove("blur");
    document.querySelector("nav")?.classList.remove("blur");
    document.querySelector("footer")?.classList.remove("blur");
  }

  // -----------------------
  // AUTH STATE (replaces Firebase auth)
  // -----------------------
  let currentUser = null;
  let userName = "KANISHK MALIK";
  let userProfilePic = "./images/bg3.png";

  // Helper: send JSON requests to our Python backend
  async function apiRequest(path, options = {}) {
    const response = await fetch(`${API_BASE}${path}`, {
      credentials: "include", // send session cookie so backend knows who is logged in
      headers: { "Content-Type": "application/json", ...options.headers },
      ...options,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || "Something went wrong.");
    }

    return data;
  }

  function updateNavbarForUser(isLoggedIn) {
    const loginLink = document.getElementById("loginLink");
    const signInLink = document.getElementById("signInLink");
    const logoutBtn = document.getElementById("logoutBtn");
    const loginIcon = document.getElementById("loginIcon");
    const navBtn = document.getElementById("navBtn");

    if (isLoggedIn) {
      if (logoutBtn) logoutBtn.style.display = "block";
      if (loginLink) loginLink.style.display = "none";
      if (signInLink) signInLink.style.display = "none";
      if (loginIcon) loginIcon.style.display = "none";
      if (navBtn) navBtn.style.display = "none";
    } else {
      if (logoutBtn) logoutBtn.style.display = "none";
      if (loginLink) loginLink.style.display = "block";
      if (signInLink) signInLink.style.display = "block";
      if (loginIcon) loginIcon.style.display = "flex";
      if (navBtn) navBtn.style.display = "block";
    }
  }

  function applyUserToUI(user) {
    if (user) {
      currentUser = user;
      userName = user.name || "USER";
      userProfilePic = user.profilePicture || "./images/bg3.png";
    } else {
      currentUser = null;
      userName = "KANISHK MALIK";
      userProfilePic = "./images/bg3.png";
    }
    updateNavbarForUser(!!user);
    updateUserNameInForms();
    updateProfilePicturesInForms();
  }

  // On every page load, ask the backend: "Am I logged in?"
  async function checkLoginStatus() {
    try {
      const data = await apiRequest("/auth/me");
      applyUserToUI(data.user);
    } catch {
      applyUserToUI(null);
    }
  }

  checkLoginStatus();

  // -----------------------
  // POPUP OPEN/CLOSE
  // -----------------------
  function openTweetPopup() {
    if (!popup) return;

    if (!currentUser) {
      if (confirm("You need to login to create a post. Would you like to go to the login page?")) {
        window.location.href = "./login.html";
      }
      return;
    }

    if (tweetForm) tweetForm.style.display = "block";
    if (contactForm) contactForm.style.display = "none";
    popup.style.display = "flex";
    addBlur();
  }

  if (writeBtn) {
    writeBtn.addEventListener("click", (e) => {
      e.preventDefault();
      openTweetPopup();
    });
  }

  if (createBtn) {
    createBtn.addEventListener("click", (e) => {
      e.preventDefault();
      openTweetPopup();
    });
  }

  if (emailBtn) {
    emailBtn.addEventListener("click", (e) => {
      e.preventDefault();
      if (!popup) return;
      if (contactForm) contactForm.style.display = "block";
      if (tweetForm) tweetForm.style.display = "none";
      popup.style.display = "flex";
      addBlur();
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      if (!popup) return;
      popup.style.display = "none";
      removeBlur();
    });
  }

  // -----------------------
  // LOGOUT
  // -----------------------
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      try {
        await apiRequest("/auth/logout", { method: "POST" });
        applyUserToUI(null);
        alert("Logged out successfully!");
        window.location.href = "./index.html";
      } catch (err) {
        alert(err.message || "Failed to logout.");
      }
    });
  }

  function updateUserNameInForms() {
    document.querySelectorAll(".cardName").forEach((el) => {
      if (el.id === "userNameIndex" || el.id === "userNameExplore" || !el.id) {
        el.textContent = userName;
      }
    });
  }

  function updateProfilePicturesInForms() {
    const profileImgIndex = document.getElementById("profileImgIndex");
    const profileImgExplore = document.getElementById("profileImgExplore");
    if (profileImgIndex) profileImgIndex.src = userProfilePic;
    if (profileImgExplore) profileImgExplore.src = userProfilePic;
  }

  // -----------------------
  // PROFILE PICTURE UPLOAD
  // -----------------------
  function setupProfilePictureUpload() {
    const profileImgIndex = document.getElementById("profileImgIndex");
    const profileImgExplore = document.getElementById("profileImgExplore");
    const uploadInputIndex = document.getElementById("profilePicUploadIndex");
    const uploadInputExplore = document.getElementById("profilePicUploadExplore");
    const urlInputIndex = document.getElementById("profilePicUrlIndex");
    const urlInputExplore = document.getElementById("profilePicUrlExplore");

    function convertFileToBase64(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    function showUrlInput(urlInput) {
      if (!urlInput) return;
      urlInput.style.display = urlInput.style.display === "none" ? "block" : "none";
      if (urlInput.style.display === "block") {
        urlInput.focus();
        urlInput.value = "";
      }
    }

    async function saveProfilePicture(pictureValue) {
      const data = await apiRequest("/users/profile-picture", {
        method: "PUT",
        body: JSON.stringify({ profilePicture: pictureValue }),
      });
      applyUserToUI(data.user);
      alert("Profile picture updated successfully!");
    }

    function handleUrlInput(urlInput) {
      urlInput.addEventListener("keypress", async (e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();

        const url = urlInput.value.trim();
        if (!url) {
          urlInput.style.display = "none";
          return;
        }

        if (!currentUser) {
          alert("Please login to change your profile picture.");
          return;
        }

        try {
          new URL(url);
        } catch {
          alert("Please enter a valid image URL.");
          return;
        }

        const testImg = new Image();
        testImg.onload = async () => {
          try {
            await saveProfilePicture(url);
            urlInput.style.display = "none";
          } catch (err) {
            alert(err.message);
          }
        };
        testImg.onerror = () => alert("Invalid image URL. Please check the URL and try again.");
        testImg.src = url;
      });
    }

    [profileImgIndex, profileImgExplore].forEach((img, index) => {
      if (!img) return;
      const uploadInput = index === 0 ? uploadInputIndex : uploadInputExplore;
      const urlInput = index === 0 ? urlInputIndex : urlInputExplore;
      if (!uploadInput) return;

      img.addEventListener("click", () => {
        if (!currentUser) {
          alert("Please login to change your profile picture.");
          return;
        }
        const choice = confirm("Click OK to upload image file, or Cancel to paste image URL");
        if (choice) {
          uploadInput.click();
        } else {
          showUrlInput(urlInput);
        }
      });

      if (urlInput) handleUrlInput(urlInput);

      uploadInput.addEventListener("change", async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!file.type.startsWith("image/")) {
          alert("Please select an image file.");
          return;
        }

        if (file.size > 500 * 1024) {
          alert("Image size should be less than 500KB. For larger images, use an image URL instead.");
          return;
        }

        if (!currentUser) {
          alert("Please login to upload profile picture.");
          return;
        }

        img.style.opacity = "0.5";
        try {
          const base64String = await convertFileToBase64(file);
          await saveProfilePicture(base64String);
        } catch (err) {
          alert(err.message || "Failed to upload profile picture.");
        } finally {
          img.style.opacity = "1";
        }

        e.target.value = "";
      });
    });
  }

  setTimeout(setupProfilePictureUpload, 500);

  // -----------------------
  // LOGIN FORM  →  POST /api/auth/login
  // -----------------------
  const loginForm = document.getElementById("loginFormSubmit");
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("loginEmail").value.trim();
      const password = document.getElementById("loginPassword").value.trim();
      const errorDiv = document.getElementById("loginError");

      if (!email || !password) {
        errorDiv.textContent = "Please fill all fields.";
        errorDiv.classList.add("show");
        return;
      }

      try {
        await apiRequest("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        errorDiv.classList.remove("show");
        window.location.href = "./index.html";
      } catch (err) {
        errorDiv.textContent = err.message;
        errorDiv.classList.add("show");
      }
    });
  }

  // -----------------------
  // SIGNUP FORM  →  POST /api/auth/signup
  // -----------------------
  const signupForm = document.getElementById("signupFormSubmit");
  if (signupForm) {
    signupForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("signupName").value.trim();
      const email = document.getElementById("signupEmail").value.trim();
      const password = document.getElementById("signupPassword").value.trim();
      const errorDiv = document.getElementById("signupError");
      const successDiv = document.getElementById("signupSuccess");

      if (!name || !email || !password) {
        errorDiv.textContent = "Please fill all fields.";
        errorDiv.classList.add("show");
        successDiv.classList.remove("show");
        return;
      }

      if (password.length < 6) {
        errorDiv.textContent = "Password must be at least 6 characters.";
        errorDiv.classList.add("show");
        successDiv.classList.remove("show");
        return;
      }

      try {
        await apiRequest("/auth/signup", {
          method: "POST",
          body: JSON.stringify({ name, email, password }),
        });
        errorDiv.classList.remove("show");
        successDiv.textContent = "Account created successfully! Redirecting...";
        successDiv.classList.add("show");
        setTimeout(() => {
          window.location.href = "./index.html";
        }, 1500);
      } catch (err) {
        errorDiv.textContent = err.message;
        errorDiv.classList.add("show");
        successDiv.classList.remove("show");
      }
    });
  }

  // -----------------------
  // TWEET FORM  →  POST /api/posts
  // -----------------------
  if (tweetForm) {
    tweetForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      if (!currentUser) {
        alert("Please login to create a post.");
        popup.style.display = "none";
        removeBlur();
        window.location.href = "./login.html";
        return;
      }

      const textarea = tweetForm.querySelector("textarea");
      const content = textarea?.value.trim();
      if (!content) {
        alert("Please type something to post.");
        return;
      }

      const author = tweetForm.querySelector(".cardName")?.textContent || userName;
      const profilePic = tweetForm.querySelector(".cardImg")?.src || userProfilePic;

      try {
        await apiRequest("/posts", {
          method: "POST",
          body: JSON.stringify({ content, author, profilePicture: profilePic }),
        });

        tweetForm.reset();
        popup.style.display = "none";
        removeBlur();
        alert("Post created successfully!");

        if (document.getElementById("postsContainer")) {
          loadPosts();
        } else if (confirm("Post created! Would you like to go to the explore page to see it?")) {
          window.location.href = "./explore.html";
        }
      } catch (err) {
        alert(err.message || "Failed to create post.");
      }
    });
  }

  // -----------------------
  // CONTACT FORM  →  POST /api/messages
  // -----------------------
  if (contactForm) {
    contactForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("contactName")?.value.trim();
      const email = document.getElementById("contactEmail")?.value.trim();
      const message = document.getElementById("contactMessage")?.value.trim();

      if (!name || !email || !message) {
        alert("Please fill all fields.");
        return;
      }

      try {
        await apiRequest("/messages", {
          method: "POST",
          body: JSON.stringify({ name, email, message }),
        });
        contactForm.reset();
        popup.style.display = "none";
        removeBlur();
        alert("Message sent!");
      } catch (err) {
        alert(err.message || "Failed to send message.");
      }
    });
  }

  // -----------------------
  // LOAD POSTS  →  GET /api/posts
  // -----------------------
  async function loadPosts() {
    const postsContainer = document.getElementById("postsContainer");
    if (!postsContainer) return;
    postsContainer.innerHTML = "<p>Loading posts...</p>";

    try {
      const data = await apiRequest("/posts");
      const posts = data.posts || [];

      postsContainer.innerHTML = "";

      if (posts.length === 0) {
        postsContainer.innerHTML =
          "<p style='text-align: center; padding: 2rem;'>No posts yet. Be the first to share your thoughts!</p>";
        return;
      }

      posts.forEach((post) => {
        const card = document.createElement("div");
        card.className = "card border-0 feedCard";

        let when = "Just now";
        if (post.timestamp) {
          try {
            when = new Date(post.timestamp).toLocaleString();
          } catch {
            when = "Recently";
          }
        }

        const profilePic = post.profilePicture || "./images/bg3.png";

        card.innerHTML = `
          <div class="cardImgName">
            <img class="cardImg" width="30" height="30" src="${escapeHtml(profilePic)}" alt="profile" style="border-radius: 50%; object-fit: cover;" />
            <p class="cardName">${escapeHtml(post.author || "Anonymous")}</p>
          </div>
          <div class="cardContent">
            <p class="cardText">${escapeHtml(post.content || "")}</p>
            <div class="postMeta" style="font-size:0.8rem; color:#666; margin-top:8px;">${escapeHtml(when)}</div>
          </div>
        `;
        postsContainer.appendChild(card);
      });

      const searchValue = document.getElementById("searchInput")?.value?.trim().toLowerCase() || "";
      if (searchValue) applySearchFilter(searchValue);
    } catch (err) {
      postsContainer.innerHTML =
        "<p style='text-align: center; padding: 2rem; color: red;'>Failed to load posts. Is the backend running?</p>";
    }
  }

  if (document.getElementById("postsContainer")) {
    loadPosts();
  }

  // -----------------------
  // SEARCH FILTER (client-side only — no backend needed)
  // -----------------------
  const searchInput = document.getElementById("searchInput");
  if (searchInput) {
    searchInput.addEventListener("keyup", (e) => applySearchFilter(e.target.value.toLowerCase()));
  }

  function applySearchFilter(value) {
    document.querySelectorAll(".feedCard").forEach((card) => {
      const text = card.textContent.toLowerCase();
      card.style.display = text.includes(value) ? "block" : "none";
    });
  }

  function escapeHtml(unsafe) {
    if (!unsafe && unsafe !== 0) return "";
    return String(unsafe)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }
});
