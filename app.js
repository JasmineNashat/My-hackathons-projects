const KEYS = {
  PROFILE: "gp_profile_v2",
  LOGS: "gp_weekly_logs_v2",
  ACTIVE_TRIP: "gp_active_trip_v2"
};

const THREE_MINUTES_SEC = 180;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

// State
let profile = {
  fullName: "",
  homeAddress: "",
  bloodType: "Unknown",
  country: "EG",
  emergencyNumber: "122",
  trustedContact: "",
  avatar: "👧",
  ringtone: "chime"
};

let activeTrip = null;
let tickerId = null;
let audioCtx = null;
let mapInstance = null;
let mapLayerGroup = null;
let uploadedOutfitDataUrl = "";

// Elements
const tabButtons = document.querySelectorAll(".tab-btn");
const tabPanels = document.querySelectorAll(".tab-panel");
const navAvatar = document.getElementById("navAvatar");

// Profile elements
const profileForm = document.getElementById("profileForm");
const fullNameInput = document.getElementById("fullName");
const homeAddressInput = document.getElementById("homeAddress");
const bloodTypeSelect = document.getElementById("bloodType");
const countrySelect = document.getElementById("countrySelect");
const emergencyNumberInput = document.getElementById("emergencyNumber");
const trustedContactInput = document.getElementById("trustedContact");
const ringtoneSelect = document.getElementById("ringtoneSelect");
const previewSoundBtn = document.getElementById("previewSoundBtn");
const demoDataBtn = document.getElementById("demoDataBtn");
const profileStatusMsg = document.getElementById("profileStatusMsg");
const avatarOptions = document.querySelectorAll(".avatar-option");

// Trip setup elements
const tripSetupCard = document.getElementById("tripSetupCard");
const tripForm = document.getElementById("tripForm");
const tripRouteInput = document.getElementById("tripRoute");
const outfitNotesInput = document.getElementById("outfitNotes");
const outfitPhotoInput = document.getElementById("outfitPhoto");
const outfitPreviewBox = document.getElementById("outfitPreviewBox");
const outfitPreviewImg = document.getElementById("outfitPreviewImg");
const companionNameInput = document.getElementById("companionName");
const companionContactInput = document.getElementById("companionContact");
const checkinIntervalSelect = document.getElementById("checkinInterval");
const escalationWindowSelect = document.getElementById("escalationWindow");
const gpsRequirementBadge = document.getElementById("gpsRequirementBadge");
const tripErrorMsg = document.getElementById("tripErrorMsg");

// Active trip elements
const activeTripCard = document.getElementById("activeTripCard");
const liveStatusPill = document.getElementById("liveStatusPill");
const activeRouteTitle = document.getElementById("activeRouteTitle");
const endTripBtn = document.getElementById("endTripBtn");
const checkinCountdown = document.getElementById("checkinCountdown");
const gpsSyncTimer = document.getElementById("gpsSyncTimer");
const activeHotlineDisplay = document.getElementById("activeHotlineDisplay");
const checkinPromptBox = document.getElementById("checkinPromptBox");
const escalationCountdownText = document.getElementById("escalationCountdownText");
const confirmSafeBtn = document.getElementById("confirmSafeBtn");
const emergencyPanel = document.getElementById("emergencyPanel");
const emergencyDossier = document.getElementById("emergencyDossier");
const callEmergencyLink = document.getElementById("callEmergencyLink");
const copyAlertBtn = document.getElementById("copyAlertBtn");
const liveOutfitText = document.getElementById("liveOutfitText");
const liveCompanionText = document.getElementById("liveCompanionText");
const liveCoordsText = document.getElementById("liveCoordsText");
const forceGpsBtn = document.getElementById("forceGpsBtn");
const simulateMissBtn = document.getElementById("simulateMissBtn");

// Map elements
const refreshMapBtn = document.getElementById("refreshMapBtn");
const placesFrequencyList = document.getElementById("placesFrequencyList");

/* ---------------- Audio & Notifications ---------------- */

function playRingtone(type) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  if (!audioCtx) audioCtx = new AudioCtx();
  if (audioCtx.state === "suspended") audioCtx.resume();

  const now = audioCtx.currentTime;
  const tones = {
    chime: [
      { f: 587.33, t: 0, d: 0.2, w: "sine" },
      { f: 880, t: 0.22, d: 0.28, w: "sine" }
    ],
    pulse: [
      { f: 440, t: 0, d: 0.14, w: "triangle" },
      { f: 440, t: 0.22, d: 0.14, w: "triangle" },
      { f: 523.25, t: 0.44, d: 0.2, w: "triangle" }
    ],
    bell: [
      { f: 783.99, t: 0, d: 0.22, w: "sine" },
      { f: 659.25, t: 0.25, d: 0.3, w: "sine" }
    ],
    urgent: [
      { f: 920, t: 0, d: 0.16, w: "sawtooth" },
      { f: 1100, t: 0.18, d: 0.16, w: "sawtooth" },
      { f: 920, t: 0.36, d: 0.2, w: "sawtooth" }
    ]
  };

  (tones[type] || tones.chime).forEach((note) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = note.w;
    osc.frequency.setValueAtTime(note.f, now + note.t);
    gain.gain.setValueAtTime(0.001, now + note.t);
    gain.gain.exponentialRampToValueAtTime(0.16, now + note.t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + note.t + note.d);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now + note.t);
    osc.stop(now + note.t + note.d + 0.02);
  });

  if (navigator.vibrate) {
    navigator.vibrate([250, 120, 250]);
  }
}

function sendSystemNotification(title, body) {
  if (!("Notification" in window)) return;
  if (Notification.permission === "granted") {
    new Notification(title, { body });
  }
}

function requestNotificationAccess() {
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
  }
}

/* ---------------- Profile Persistence ---------------- */

function loadProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEYS.PROFILE));
    if (saved) profile = { ...profile, ...saved };
  } catch {
    // Keep defaults
  }

  fullNameInput.value = profile.fullName;
  homeAddressInput.value = profile.homeAddress;
  bloodTypeSelect.value = profile.bloodType;
  countrySelect.value = profile.country;
  emergencyNumberInput.value = profile.emergencyNumber;
  trustedContactInput.value = profile.trustedContact;
  ringtoneSelect.value = profile.ringtone;
  setSelectedAvatar(profile.avatar);
}

function setSelectedAvatar(emoji) {
  profile.avatar = emoji;
  navAvatar.textContent = emoji;
  avatarOptions.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.avatar === emoji);
  });
}

avatarOptions.forEach((btn) => {
  btn.addEventListener("click", () => setSelectedAvatar(btn.dataset.avatar));
});

countrySelect.addEventListener("change", () => {
  const opt = countrySelect.options[countrySelect.selectedIndex];
  if (opt?.dataset?.emergency && countrySelect.value !== "OTHER") {
    emergencyNumberInput.value = opt.dataset.emergency;
  }
});

previewSoundBtn.addEventListener("click", () => {
  playRingtone(ringtoneSelect.value);
});

profileForm.addEventListener("submit", (e) => {
  e.preventDefault();
  profile = {
    fullName: fullNameInput.value.trim(),
    homeAddress: homeAddressInput.value.trim(),
    bloodType: bloodTypeSelect.value,
    country: countrySelect.value,
    emergencyNumber: emergencyNumberInput.value.trim() || "112",
    trustedContact: trustedContactInput.value.trim(),
    avatar: profile.avatar,
    ringtone: ringtoneSelect.value
  };
  localStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
  profileStatusMsg.textContent = "Profile & emergency preferences saved.";
  if (mapInstance) renderWeeklyMap();
});

/* ---------------- Mandatory GPS & Weekly Log ---------------- */

function getCurrentPositionPromise() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported by this browser."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy)
        }),
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  });
}

function getWeeklyLogs() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEYS.LOGS)) || [];
    const cutoff = Date.now() - SEVEN_DAYS_MS;
    return raw.filter((item) => item.timestamp >= cutoff);
  } catch {
    return [];
  }
}

function recordLocationPoint(coords, label) {
  const logs = getWeeklyLogs();
  logs.push({
    lat: coords.lat,
    lng: coords.lng,
    label: label || "Active Trip Route",
    timestamp: Date.now()
  });
  localStorage.setItem(KEYS.LOGS, JSON.stringify(logs));
}

/* ---------------- Trip Lifecycle ---------------- */

outfitPhotoInput.addEventListener("change", () => {
  const file = outfitPhotoInput.files?.[0];
  if (!file) {
    uploadedOutfitDataUrl = "";
    outfitPreviewBox.classList.add("hidden");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    uploadedOutfitDataUrl = String(reader.result || "");
    outfitPreviewImg.src = uploadedOutfitDataUrl;
    outfitPreviewBox.classList.remove("hidden");
  };
  reader.readAsDataURL(file);
});

function formatSeconds(sec) {
  const safeSec = Math.max(0, Math.floor(sec));
  const m = String(Math.floor(safeSec / 60)).padStart(2, "0");
  const s = String(safeSec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

async function syncTripGps() {
  if (!activeTrip) return;
  try {
    const coords = await getCurrentPositionPromise();
    activeTrip.lastCoords = coords;
    activeTrip.lastGpsAt = Date.now();
    activeTrip.nextGpsDue = Date.now() + THREE_MINUTES_SEC * 1000;
    recordLocationPoint(coords, activeTrip.route);
    saveActiveTrip();
    liveCoordsText.textContent = `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)} (±${coords.accuracy}m)`;
  } catch {
    liveCoordsText.textContent = activeTrip.lastCoords
      ? `${activeTrip.lastCoords.lat.toFixed(5)}, ${activeTrip.lastCoords.lng.toFixed(5)} (last known)`
      : "GPS signal interrupted — retrying...";
  }
}

function saveActiveTrip() {
  if (activeTrip) {
    localStorage.setItem(KEYS.ACTIVE_TRIP, JSON.stringify(activeTrip));
  } else {
    localStorage.removeItem(KEYS.ACTIVE_TRIP);
  }
}

tripForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  tripErrorMsg.textContent = "";

  if (!profile.fullName) {
    tripErrorMsg.textContent = "Please complete your name and emergency details in 'Profile & Settings' first.";
    return;
  }

  requestNotificationAccess();

  let initialCoords;
  try {
    initialCoords = await getCurrentPositionPromise();
    gpsRequirementBadge.textContent = "GPS Active";
    gpsRequirementBadge.className = "badge safe";
  } catch {
    tripErrorMsg.textContent =
      "Location access is mandatory to start a trip. Please allow GPS permission in your browser settings.";
    return;
  }

  const checkinSec = Number(checkinIntervalSelect.value) || 300;
  const escalationSec = Number(escalationWindowSelect.value) || 600;

  activeTrip = {
    route: tripRouteInput.value.trim(),
    outfitNotes: outfitNotesInput.value.trim(),
    outfitPhoto: uploadedOutfitDataUrl,
    companionName: companionNameInput.value.trim(),
    companionContact: companionContactInput.value.trim(),
    checkinIntervalSec: checkinSec,
    escalationWindowSec: escalationSec,
    nextCheckinDue: Date.now() + checkinSec * 1000,
    nextGpsDue: Date.now() + THREE_MINUTES_SEC * 1000,
    awaitingCheckin: false,
    escalationDeadline: null,
    escalated: false,
    lastCoords: initialCoords
  };

  recordLocationPoint(initialCoords, activeTrip.route);
  saveActiveTrip();
  enterActiveTripUI();
});

function enterActiveTripUI() {
  tripSetupCard.classList.add("hidden");
  activeTripCard.classList.remove("hidden");

  activeRouteTitle.textContent = activeTrip.route;
  activeHotlineDisplay.textContent = profile.emergencyNumber || "112";
  liveOutfitText.textContent = activeTrip.outfitNotes;
  liveCompanionText.textContent = activeTrip.companionContact
    ? `${activeTrip.companionName} (${activeTrip.companionContact})`
    : activeTrip.companionName;

  if (activeTrip.lastCoords) {
    liveCoordsText.textContent = `${activeTrip.lastCoords.lat.toFixed(5)}, ${activeTrip.lastCoords.lng.toFixed(5)}`;
  }

  checkinPromptBox.classList.toggle("hidden", !activeTrip.awaitingCheckin || activeTrip.escalated);
  emergencyPanel.classList.toggle("hidden", !activeTrip.escalated);

  if (activeTrip.escalated) {
    renderEmergencyDossier();
  }

  startTicker();
}

function triggerCheckinPrompt() {
  if (!activeTrip || activeTrip.awaitingCheckin) return;
  activeTrip.awaitingCheckin = true;
  activeTrip.escalationDeadline = Date.now() + activeTrip.escalationWindowSec * 1000;
  saveActiveTrip();

  checkinPromptBox.classList.remove("hidden");
  liveStatusPill.textContent = "Check-In Required";
  liveStatusPill.className = "badge warning";

  playRingtone(profile.ringtone);
  sendSystemNotification(
    "Guardian Ping — Safety Check-In",
    "Tap 'I'm Safe' now. If unconfirmed for 10 minutes, emergency protocol will trigger."
  );
}

function triggerEmergencyEscalation() {
  if (!activeTrip || activeTrip.escalated) return;
  activeTrip.escalated = true;
  activeTrip.awaitingCheckin = false;
  saveActiveTrip();

  checkinPromptBox.classList.add("hidden");
  emergencyPanel.classList.remove("hidden");
  liveStatusPill.textContent = "EMERGENCY ESCALATED";
  liveStatusPill.className = "badge danger";

  playRingtone("urgent");
  sendSystemNotification(
    "URGENT: Guardian Ping Safety Alert",
    `No response from ${profile.fullName}. Preparing call to emergency services (${profile.emergencyNumber}).`
  );

  renderEmergencyDossier();

  // Attempt automatic dialer handoff on mobile browsers
  window.location.href = `tel:${encodeURIComponent(profile.emergencyNumber)}`;
}

function renderEmergencyDossier() {
  const coords = activeTrip.lastCoords;
  const mapsUrl = coords ? `https://maps.google.com/?q=${coords.lat},${coords.lng}` : "Unavailable";

  emergencyDossier.innerHTML = `
    <p><strong>Person:</strong> ${escapeHtml(profile.fullName)} (${profile.avatar})</p>
    <p><strong>Blood Type:</strong> ${escapeHtml(profile.bloodType)}</p>
    <p><strong>Home Address:</strong> ${escapeHtml(profile.homeAddress)}</p>
    <p><strong>Planned Route:</strong> ${escapeHtml(activeTrip.route)}</p>
    <p><strong>Wearing:</strong> ${escapeHtml(activeTrip.outfitNotes)}</p>
    <p><strong>Last Known Companion:</strong> ${escapeHtml(activeTrip.companionName)} ${
      activeTrip.companionContact ? `— ${escapeHtml(activeTrip.companionContact)}` : ""
    }</p>
    <p><strong>Last GPS Coordinates:</strong> ${
      coords ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : "Unknown"
    }</p>
    <p><strong>Map Link:</strong> <a href="${mapsUrl}" target="_blank" rel="noopener">${mapsUrl}</a></p>
    ${
      activeTrip.outfitPhoto
        ? `<img src="${activeTrip.outfitPhoto}" alt="Outfit reference" class="outfit-thumb" />`
        : ""
    }
  `;

  callEmergencyLink.href = `tel:${encodeURIComponent(profile.emergencyNumber)}`;
  callEmergencyLink.textContent = `Call Emergency (${profile.emergencyNumber})`;
}

function startTicker() {
  if (tickerId) clearInterval(tickerId);

  tickerId = setInterval(() => {
    if (!activeTrip) return;
    const now = Date.now();

    // 1. Mandatory 3-minute GPS update loop
    const gpsRem = Math.ceil((activeTrip.nextGpsDue - now) / 1000);
    gpsSyncTimer.textContent = formatSeconds(gpsRem);
    if (gpsRem <= 0) {
      activeTrip.nextGpsDue = now + THREE_MINUTES_SEC * 1000;
      syncTripGps();
    }

    // 2. Check-in & 10-minute escalation loop
    if (!activeTrip.awaitingCheckin && !activeTrip.escalated) {
      const checkRem = Math.ceil((activeTrip.nextCheckinDue - now) / 1000);
      checkinCountdown.textContent = formatSeconds(checkRem);
      if (checkRem <= 0) {
        triggerCheckinPrompt();
      }
    } else if (activeTrip.awaitingCheckin && !activeTrip.escalated) {
      checkinCountdown.textContent = "DUE NOW";
      const escRem = Math.ceil((activeTrip.escalationDeadline - now) / 1000);
      escalationCountdownText.innerHTML = `Please confirm within <strong>${formatSeconds(
        escRem
      )}</strong> before emergency services (${escapeHtml(profile.emergencyNumber)}) are contacted.`;

      if (escRem <= 0) {
        triggerEmergencyEscalation();
      }
    } else {
      checkinCountdown.textContent = "ALERT";
    }
  }, 1000);
}

confirmSafeBtn.addEventListener("click", () => {
  if (!activeTrip) return;
  activeTrip.awaitingCheckin = false;
  activeTrip.escalated = false;
  activeTrip.escalationDeadline = null;
  activeTrip.nextCheckinDue = Date.now() + activeTrip.checkinIntervalSec * 1000;
  saveActiveTrip();

  checkinPromptBox.classList.add("hidden");
  emergencyPanel.classList.add("hidden");
  liveStatusPill.textContent = "Trip Active • GPS Tracking On";
  liveStatusPill.className = "badge safe";
  syncTripGps();
});

forceGpsBtn.addEventListener("click", syncTripGps);
simulateMissBtn.addEventListener("click", triggerCheckinPrompt);

copyAlertBtn.addEventListener("click", async () => {
  if (!activeTrip) return;
  const coords = activeTrip.lastCoords;
  const mapsUrl = coords ? `https://maps.google.com/?q=${coords.lat},${coords.lng}` : "N/A";
  const summary = [
    `SOS ALERT — Guardian Ping`,
    `Name: ${profile.fullName}`,
    `Blood Type: ${profile.bloodType}`,
    `Home: ${profile.homeAddress}`,
    `Route: ${activeTrip.route}`,
    `Wearing: ${activeTrip.outfitNotes}`,
    `Companion: ${activeTrip.companionName} (${activeTrip.companionContact || "N/A"})`,
    `Last GPS: ${mapsUrl}`
  ].join("\n");

  try {
    await navigator.clipboard.writeText(summary);
    copyAlertBtn.textContent = "Copied!";
    setTimeout(() => (copyAlertBtn.textContent = "Copy Full SOS Report"), 2000);
  } catch {
    // Clipboard fallback ignored
  }
});

endTripBtn.addEventListener("click", () => {
  clearInterval(tickerId);
  activeTrip = null;
  saveActiveTrip();
  activeTripCard.classList.add("hidden");
  tripSetupCard.classList.remove("hidden");
});

/* ---------------- Weekly Map & Place Visit Clustering ---------------- */

function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function clusterWeeklyPlaces(logs) {
  const clusters = [];
  logs.forEach((pt) => {
    const match = clusters.find((c) => haversineMeters(c.lat, c.lng, pt.lat, pt.lng) <= 120);
    if (match) {
      match.visits += 1;
      match.lastSeen = Math.max(match.lastSeen, pt.timestamp);
    } else {
      clusters.push({
        lat: pt.lat,
        lng: pt.lng,
        label: pt.label || "Visited Stop",
        visits: 1,
        lastSeen: pt.timestamp
      });
    }
  });
  return clusters.sort((a, b) => b.visits - a.visits);
}

function renderWeeklyMap() {
  if (!window.L) return;

  if (!mapInstance) {
    mapInstance = L.map("weeklyMap").setView([27.1809, 31.1837], 14);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors"
    }).addTo(mapInstance);
    mapLayerGroup = L.layerGroup().addTo(mapInstance);
  }

  mapLayerGroup.clearLayers();
  const logs = getWeeklyLogs();
  const clusters = clusterWeeklyPlaces(logs);

  // Draw route path
  if (logs.length > 1) {
    const pathCoords = logs.map((p) => [p.lat, p.lng]);
    L.polyline(pathCoords, { color: "#1d4ed8", weight: 4, opacity: 0.7 }).addTo(mapLayerGroup);
  }

  // Draw visited place markers with visit counts
  clusters.forEach((place) => {
    L.circleMarker([place.lat, place.lng], {
      radius: Math.min(18, 7 + place.visits * 2),
      color: "#1e3a8a",
      fillColor: "#3b82f6",
      fillOpacity: 0.45
    })
      .bindPopup(
        `<strong>${escapeHtml(place.label)}</strong><br/>Visited <b>${place.visits}</b> time(s) this week`
      )
      .addTo(mapLayerGroup);
  });

  // Draw girl avatar emoji at current/latest position
  const latest = activeTrip?.lastCoords || logs[logs.length - 1];
  if (latest) {
    const girlIcon = L.divIcon({
      className: "girl-map-pin",
      html: `<span>${profile.avatar}</span>`,
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });

    L.marker([latest.lat, latest.lng], { icon: girlIcon })
      .bindPopup(`<strong>${escapeHtml(profile.fullName || "You")}</strong><br/>Current Location`)
      .addTo(mapLayerGroup);

    mapInstance.setView([latest.lat, latest.lng], 15);
  }

  // Render weekly frequency list
  placesFrequencyList.innerHTML = "";
  if (clusters.length === 0) {
    placesFrequencyList.innerHTML =
      "<li><span>No locations logged yet this week. Start a trip or load sample data in Settings.</span></li>";
    return;
  }

  clusters.forEach((c) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <div>
        <strong>${escapeHtml(c.label)}</strong>
        <div class="hint">${c.lat.toFixed(4)}, ${c.lng.toFixed(4)}</div>
      </div>
      <span class="badge safe">${c.visits} visit${c.visits > 1 ? "s" : ""}</span>
    `;
    placesFrequencyList.appendChild(li);
  });
}

refreshMapBtn.addEventListener("click", async () => {
  try {
    const coords = await getCurrentPositionPromise();
    recordLocationPoint(coords, "Manual Location Check");
  } catch {
    // Use existing logs if GPS unavailable
  }
  renderWeeklyMap();
});

demoDataBtn.addEventListener("click", () => {
  const now = Date.now();
  const samplePoints = [
    { lat: 27.1809, lng: 31.1837, label: "Home Neighborhood", timestamp: now - 86400000 * 5 },
    { lat: 27.18095, lng: 31.18375, label: "Home Neighborhood", timestamp: now - 86400000 * 3 },
    { lat: 27.181, lng: 31.1838, label: "Home Neighborhood", timestamp: now - 86400000 * 1 },
    { lat: 27.1865, lng: 31.1892, label: "School / Study Center", timestamp: now - 86400000 * 4 },
    { lat: 27.18655, lng: 31.18925, label: "School / Study Center", timestamp: now - 86400000 * 2 },
    { lat: 27.1752, lng: 31.1915, label: "Sports Club", timestamp: now - 86400000 * 2 }
  ];
  localStorage.setItem(KEYS.LOGS, JSON.stringify(samplePoints));
  profileStatusMsg.textContent = "Sample 7-day route data loaded. Open 'Weekly Map' to view.";
  if (mapInstance) renderWeeklyMap();
});

/* ---------------- Navigation & Helpers ---------------- */

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.tab;
    tabButtons.forEach((b) => b.classList.toggle("active", b === btn));
    tabPanels.forEach((p) => p.classList.toggle("active", p.id === target));
    if (target === "mapTab") {
      setTimeout(() => {
        renderWeeklyMap();
        mapInstance?.invalidateSize();
      }, 60);
    }
  });
});

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Init
loadProfile();
try {
  const savedTrip = JSON.parse(localStorage.getItem(KEYS.ACTIVE_TRIP));
  if (savedTrip) {
    activeTrip = savedTrip;
    enterActiveTripUI();
  }
} catch {
  // No active trip
             }
