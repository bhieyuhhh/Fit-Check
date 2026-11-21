
"use strict";

// ==========================================
// FIT CHECK - SHARED PAGE UTILITIES
// ==========================================

const $ = id => document.getElementById(id);


// ==========================================
// SUPABASE CONNECTION
// ==========================================

window.getFitCheckSupabaseClient = function () {

  if (window.supabaseClient) {
    return Promise.resolve(window.supabaseClient);
  }

  if (!window.supabase) {
    return Promise.reject(
      new Error("Supabase SDK did not load.")
    );
  }

  window.supabaseClient = window.supabase.createClient(
    window.SUPABASE_URL ||
      "https://qzbzwqmwdtwubzxnmgyo.supabase.co",

    window.SUPABASE_PUBLISHABLE_KEY ||
      "sb_publishable_q4URHrdgijmrDR600IoBOQ_lH87NhRw"
  );

  return Promise.resolve(window.supabaseClient);
};


// ==========================================
// SAMPLE CLOTHING IMAGE
// ==========================================

const sample = "data:image/svg+xml;utf8," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400"><rect width="800" height="400" fill="#e9eaee"/><path d="M320 80l40-14 40 22 40-22 40 14 130 150-34 30-70-60v150H294V200l-70 60-34-30z" fill="#e1cdb0" stroke="#cdb892" stroke-width="3"/><path d="M400 88v270" stroke="#cdb892" stroke-width="2"/></svg>'
);


// ==========================================
// PASSING DATA BETWEEN PAGES
// ==========================================

window.__fcMem = window.__fcMem || {};

const fcSave = (k, v) => {

  try {
    sessionStorage.setItem(k, v);

  } catch {
    window.__fcMem[k] = v;
  }

};

const fcLoad = k => {

  try {
    return sessionStorage.getItem(k);

  } catch {
    return window.__fcMem[k] || null;
  }

};


// ==========================================
// SHRINK UPLOADED PHOTOS
// ==========================================

const fcShrink = (src, max = 900) => new Promise(res => {

  const i = new Image();

  i.onload = () => {

    const s = Math.min(
      1,
      max / Math.max(i.width, i.height)
    );

    const c = document.createElement("canvas");

    c.width = Math.round(i.width * s);
    c.height = Math.round(i.height * s);

    c.getContext("2d").drawImage(
      i,
      0,
      0,
      c.width,
      c.height
    );

    res(c.toDataURL("image/jpeg", 0.85));

  };

  i.onerror = () => res(src);

  i.src = src;

});


// ==========================================
// TOAST NOTIFICATION
// ==========================================

const toast = msg => {

  const t = $("toast");

  if (!t) return;

  t.textContent = msg;

  t.classList.add("show");

  clearTimeout(toast.t);

  toast.t = setTimeout(
    () => t.classList.remove("show"),
    2200
  );

};


// ==========================================
// FIT CHECK - BROWSER-BASED AI CLASSIFICATION
// ==========================================

let fitCheckModel = null;
let fitCheckClasses = null;
let fitCheckModelPromise = null;
let fitCheckAudienceModel = null;
let fitCheckAudiences = null;


// Load model and clothing labels once
async function loadFitCheckModel() {

  if (
    fitCheckModel &&
    fitCheckClasses &&
    fitCheckAudienceModel &&
    fitCheckAudiences
  ) {
    return;
  }

  if (fitCheckModelPromise) {
    return fitCheckModelPromise;
  }

  fitCheckModelPromise = (async () => {

    try {

      if (!window.tf) {
        throw new Error("TensorFlow.js is not loaded.");
      }

      console.log("Loading FIT CHECK AI model...");

      const clothingModelUrl =
        `${window.SUPABASE_URL}/storage/v1/object/public/fitcheck-models/clothing/model.json`;

      const [
        model,
        response,
        audienceModel,
        audienceResponse
      ] = await Promise.all([

        tf.loadGraphModel(
          clothingModelUrl
        ),

        fetch("./models/clothing_classes.json"),

        tf.loadLayersModel(
          "./models/audience_tfjs/model.json"
        ),

        fetch("./models/audience_tfjs/audience_classes.json")

      ]);

      if (!response.ok) {
        throw new Error("Unable to load clothing labels.");
      }

      if (!audienceResponse.ok) {
        throw new Error("Unable to load clothing audience labels.");
      }

      const classes = await response.json();
      const audiences = await audienceResponse.json();

      if (
        !Array.isArray(classes) ||
        classes.length !== 10 ||
        classes.some(
          label =>
            typeof label !== "string" ||
            !label.trim()
        ) ||
        new Set(classes).size !== classes.length
      ) {

        throw new Error("Invalid clothing class labels.");

      }

      if (
        !Array.isArray(audiences) ||
        audiences.length !== 3 ||
        audiences.some(
          label =>
            !["female", "male", "unisex"].includes(label)
        ) ||
        new Set(audiences).size !== audiences.length
      ) {

        throw new Error("Invalid clothing audience labels.");

      }

      fitCheckModel = model;
      fitCheckClasses = classes;
      fitCheckAudienceModel = audienceModel;
      fitCheckAudiences = audiences;

      console.log("FIT CHECK AI model loaded!");

      console.log(
        "Clothing classes:",
        fitCheckClasses
      );

    } catch (error) {

      fitCheckModelPromise = null;

      console.error(
        "FIT CHECK Model Loading Error:",
        error
      );

      throw error;

    }

  })();

  return fitCheckModelPromise;

}


// Classify an uploaded image
window.classifyImage = async function (src) {

  let inputTensor = null;
  let outputTensor = null;
  let audienceOutputTensor = null;

  try {

    await loadFitCheckModel();

    const image = new Image();

    await new Promise((resolve, reject) => {

      image.onload = resolve;

      image.onerror = () => reject(
        new Error("Unable to read the selected image.")
      );

      image.src = src;

    });

    // Model already includes its Rescaling layer
    inputTensor = tf.tidy(() => {

      return tf.browser
        .fromPixels(image)
        .resizeBilinear([224, 224])
        .toFloat()
        .expandDims(0);

    });

    outputTensor = fitCheckModel.predict(inputTensor);
    audienceOutputTensor = fitCheckAudienceModel.predict(inputTensor);

    const scores = await outputTensor.data();

    if (
      scores.length !== fitCheckClasses.length ||
      Array.from(scores).some(
        score =>
          !Number.isFinite(score) ||
          score < 0 ||
          score > 1
      )
    ) {

      throw new Error(
        "The classification model returned invalid prediction scores."
      );

    }

    const scoreTotal = Array.from(scores).reduce(
      (total, score) => total + score,
      0
    );

    if (Math.abs(scoreTotal - 1) > 0.01) {

      throw new Error(
        "The classification model returned invalid prediction probabilities."
      );

    }

    const topPredictions = Array.from(scores)
      .map((confidence, index) => ({

        category: fitCheckClasses[index],

        confidence: confidence * 100

      }))
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 3);

    const bestPrediction = topPredictions[0];

    const audienceScores = await audienceOutputTensor.data();

    if (
      audienceScores.length !== fitCheckAudiences.length ||
      Array.from(audienceScores).some(
        score =>
          !Number.isFinite(score) ||
          score < 0 ||
          score > 1
      )
    ) {

      throw new Error(
        "The audience model returned invalid prediction scores."
      );

    }

    const audienceScoreTotal = Array.from(audienceScores).reduce(
      (total, score) => total + score,
      0
    );

    if (Math.abs(audienceScoreTotal - 1) > 0.01) {

      throw new Error(
        "The audience model returned invalid prediction probabilities."
      );

    }

    const audiencePredictions = Array.from(audienceScores)
      .map((confidence, index) => ({
        category: fitCheckAudiences[index],
        confidence: confidence * 100
      }))
      .sort((a, b) => b.confidence - a.confidence);

    const bestAudiencePrediction = audiencePredictions[0];

    console.log(
      "FIT CHECK Prediction:",
      topPredictions
    );
    console.log(
      "FIT CHECK Audience Prediction:",
      audiencePredictions
    );

    return {

      type: bestPrediction.category,

      gender:
        bestAudiencePrediction.category[0].toUpperCase() +
        bestAudiencePrediction.category.slice(1),

      confidence: bestPrediction.confidence,

      topPredictions

    };

  } catch (error) {

    console.error(
      "FIT CHECK AI Error:",
      error
    );

    throw error;

  } finally {

    if (inputTensor) {
      inputTensor.dispose();
    }

    if (outputTensor) {
      outputTensor.dispose();
    }

    if (audienceOutputTensor) {
      audienceOutputTensor.dispose();
    }

  }

};


// ==========================================
// LOGO FALLBACK
// ==========================================

if ($("logo")) {

  $("logo").addEventListener("error", function () {

    this.src =
      "data:image/svg+xml;utf8," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#0b3a5b"/><path d="M9 6h6l2 3-2 1v8H9v-8L7 9z" fill="#7dd3fc"/></svg>'
      );

  }, { once: true });

}


// ==========================================
// USER PROFILE INFORMATION
// ==========================================

window.setUserName = name => {
  const displayName = document.body.classList.contains("admin-page")
    ? "Admin"
    : name || "";

  if ($("userName")) {
    $("userName").textContent = displayName;
  }

  document.querySelectorAll("[data-user]").forEach(e => {

    e.textContent = displayName;

  });

};

window.getFitCheckUserForRole = async expectedRole => {
  try {
    const client = await window.getFitCheckSupabaseClient();
    const { data, error } = await client.auth.getUser();

    if (error) {
      if (
        error.name === "AuthSessionMissingError" ||
        error.message?.includes("Auth session missing")
      ) {
        window.location.replace("login.html");
        return null;
      }

      throw error;
    }

    const user = data.user;

    if (!user) {
      window.location.replace("login.html");
      return null;
    }

    const { data: profile, error: profileError } = await client
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError) throw profileError;

    if (profile.role !== expectedRole) {
      const destination = profile.role === "admin"
        ? "admin_dashboard.html"
        : profile.role === "user"
          ? "user_dashboard.html"
          : "login.html";

      window.location.replace(destination);
      return null;
    }

    return user;
  } catch (error) {
    console.error("Could not verify the signed-in user's role:", error);
    toast("Unable to verify your account. Please try again.");
    return null;
  }
};


// ==========================================
// USER PROFILE AVATAR
// ==========================================

window.setUserAvatar = url => {

  const avatar = $("avatarBtn");

  if (!avatar) return;

  const icon = avatar.querySelector("svg");

  let previousImage = avatar.querySelector("img");

  if (previousImage) {
    previousImage.remove();
  }

  if (icon) {
    icon.hidden = false;
  }

  if (!url) {
    return;
  }

  let safeUrl;

  try {

    // Allow uploaded local image data.
    if (
      typeof url === "string" &&
      /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(url)
    ) {

      safeUrl = url;

    } else {

      // Allow HTTPS profile pictures from Google or other providers.
      const parsedUrl = new URL(url);

      if (parsedUrl.protocol !== "https:") {
        return;
      }

      safeUrl = parsedUrl.href;

    }

  } catch (error) {

    console.error(
      "Invalid profile picture URL:",
      error
    );

    return;

  }

  const image = document.createElement("img");

  image.alt = "";

  image.referrerPolicy = "no-referrer";

  // Keep the uploaded image inside the header avatar.
  image.style.width = "100%";
  image.style.height = "100%";
  image.style.objectFit = "cover";
  image.style.borderRadius = "50%";
  image.style.display = "block";

  image.onload = () => {

    if (
      avatar.contains(image) &&
      icon
    ) {

      icon.hidden = true;

    }

  };

  image.onerror = () => {

    const isCurrentImage = avatar.contains(image);

    image.remove();

    if (isCurrentImage && icon) {
      icon.hidden = false;
    }

  };

  avatar.appendChild(image);

  image.src = safeUrl;

};


// ==========================================
// LOAD CURRENT USER AVATAR
// ==========================================

// Supabase Storage is the primary source of uploaded profile pictures.
// localStorage is only a fallback for older pictures saved by this browser.

window.loadFitCheckAvatar = async () => {

  try {

    const client = await window.getFitCheckSupabaseClient();

    const { data, error } = await client.auth.getUser();

    if (error) {
      throw error;
    }

    const user = data.user;

    if (!user) {
      window.setUserAvatar("");
      return;
    }

    const metadata = user.user_metadata || {};

    let profilePicture = "";

    // Load the uploaded picture from the private Supabase Storage bucket.
    const picturePath = metadata.profile_picture_path;

    if (
      typeof picturePath === "string" &&
      picturePath.startsWith(user.id + "/")
    ) {

      const { data: signedData, error: signedError } =
        await client.storage
          .from("profile-pictures")
          .createSignedUrl(picturePath, 3600);

      if (!signedError && signedData && signedData.signedUrl) {

        profilePicture = signedData.signedUrl;

      } else if (signedError) {

        console.warn(
          "Could not create a signed profile picture URL:",
          signedError.message
        );

      }

    }

    // Older browser-local picture is only used if Storage has no picture.
    if (!profilePicture) {

      try {

        profilePicture = localStorage.getItem(
          "fitcheck_profile_picture_" + user.id
        ) || "";

      } catch (storageError) {

        console.error(
          "Unable to read the saved fallback profile picture:",
          storageError
        );

      }

    }

    // Use the Google/provider picture if no uploaded picture is available.
    if (!profilePicture) {

      profilePicture =
        metadata.avatar_url ||
        metadata.picture ||
        metadata.photo_url ||
        metadata.profile_image ||
        metadata.profile_picture ||
        "";

    }

    window.setUserAvatar(profilePicture);

  } catch (error) {

    console.error("Could not load user avatar:", error);

    window.setUserAvatar("");

  }

};


// ==========================================
// AUTHENTICATION CHANGES
// ==========================================

window.getFitCheckSupabaseClient()
  .then(async client => {

    const loadProfile = async () => {
      const { data, error } = await client.auth.getUser();

      if (error) {
        if (
          error.name === "AuthSessionMissingError" ||
          error.message?.includes("Auth session missing")
        ) {
          window.setUserName("");
          window.setUserAvatar("");
          return;
        }

        throw error;
      }

      const user = data.user;

      if (!user) {
        window.setUserName("");
        window.setUserAvatar("");
        return;
      }

      const metadata = user.user_metadata || {};
      const displayName =
        metadata.full_name?.trim() ||
        metadata.name?.trim() ||
        user.email?.split("@")[0] ||
        "User";

      window.setUserName(displayName);
      await window.loadFitCheckAvatar();
    };

    client.auth.onAuthStateChange(() => {
      setTimeout(() => {
        loadProfile().catch(error => {
          console.error(
            "Could not refresh the signed-in user profile:",
            error
          );
        });
      }, 0);
    });

    await loadProfile();
  })
  .catch(error => {

    console.error(
      "Could not load the signed-in user profile:",
      error
    );

  });


// ==========================================
// ACCOUNT DROPDOWN
// ==========================================

if ($("menu") && $("avatarBtn")) {

  const menu = $("menu");

  const avatarBtn = $("avatarBtn");

  const menuArrow = $("menuArrow");

  function setMenu(open) {

    menu.hidden = !open;

    avatarBtn.setAttribute(
      "aria-expanded",
      String(open)
    );

    if (menuArrow) {

      menuArrow.setAttribute(
        "aria-expanded",
        String(open)
      );

    }

  }

  function toggleMenu(event) {

    event.stopPropagation();

    setMenu(menu.hidden);

  }

  avatarBtn.addEventListener(
    "click",
    toggleMenu
  );

  if (menuArrow) {

    menuArrow.addEventListener(
      "click",
      toggleMenu
    );

  }

  // Close when clicking outside the menu.
  document.addEventListener("click", event => {

    if (!event.target.closest(".user")) {
      setMenu(false);
    }

  });

  // Close when pressing Escape.
  document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
      setMenu(false);
    }

  });

  // Handle menu buttons.
  menu.addEventListener("click", event => {

    const button = event.target.closest("button");

    if (!button) return;

    if (/log\s*out/i.test(button.textContent)) {

      setMenu(false);

      if (window.openLogout) {

        window.openLogout({

          role: document.body.classList.contains("admin-page")
            ? "admin"
            : "user"

        });

      }

    }

  });

}


// ==========================================
// LOGOUT BUTTON
// ==========================================

if ($("logoutBtn")) {

  $("logoutBtn").addEventListener("click", () => {

    if (window.openLogout) {

      window.openLogout({

        role: document.body.classList.contains("admin-page")
          ? "admin"
          : "user"

      });

    }

  });

}