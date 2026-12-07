# SAF(H)ER — Application Logic Documentation

> **Safer Her, Safer Community.**

This document breaks down each section of the core JavaScript logic individually so the safety timers, GPS tracking, emergency escalation, and map features of **SAF(H)ER** are easy to follow and maintain.

---

## 1. Constants & Application State
Defines storage keys (`KEYS`), core timing constants (`THREE_MINUTES_SEC = 180` and `SEVEN_DAYS_MS`), and runtime state variables for the user `profile`, `activeTrip`, interval timer ID (`tickerId`), Web Audio context (`audioCtx`), Leaflet map instances, and uploaded outfit photo data.

---

## 2. DOM Element References
Groups all HTML element selectors by feature area—navigation tabs, profile and settings inputs, trip setup form controls, live active trip and emergency panel elements, and weekly map controls—so UI updates stay organized.

---

## 3. Audio & Notifications (`playRingtone`, `sendSystemNotification`, `requestNotificationAccess`)
* Synthesizes check-in and escalation tones (`chime`, `pulse`, `bell`, and `urgent`) using the Web Audio API without requiring external audio files, and triggers device vibration when supported.
* Requests browser notification permission and sends system alerts for check-ins and escalations.

---

## 4. Profile Persistence (`loadProfile`, `setSelectedAvatar`, profile & settings listeners)
* Loads and saves user details, blood type, country emergency code (defaulting to Egypt `122`), trusted contact, avatar emoji, and alert ringtone in `localStorage`.
* Syncs the selected avatar across the header and map marker, updates emergency numbers automatically when the country changes, and lets users preview alert tones.

---

## 5. Mandatory GPS & Weekly Log (`getCurrentPositionPromise`, `getWeeklyLogs`, `recordLocationPoint`)
* Wraps `navigator.geolocation.getCurrentPosition` in a promise with high-accuracy options to fetch latitude, longitude, and accuracy.
* Filters stored location points to the last 7 days (`SEVEN_DAYS_MS`) and appends new trip or manual coordinates.

---

## 6. Trip Lifecycle, Check-Ins & Escalation (`enterActiveTripUI`, `triggerCheckinPrompt`, `triggerEmergencyEscalation`, `renderEmergencyDossier`, `startTicker`, `confirmSafeBtn`, `copyAlertBtn`, `endTripBtn`)
* Handles optional rear-camera/file outfit image preview via `FileReader` and validates profile and GPS permission before starting a trip.
* Runs a 1-second interval loop (`startTicker`) that triggers automatic GPS updates every 3 minutes, prompts for periodic check-ins, counts down the escalation window, and activates the emergency dossier, `tel:` dialer handoff, and copyable SOS summary if unconfirmed.

---

## 7. Weekly Map & Place Visit Clustering (`haversineMeters`, `clusterWeeklyPlaces`, `renderWeeklyMap`, `refreshMapBtn`, `demoDataBtn`)
* Uses the Haversine distance formula to group nearby GPS points within `120m` into visit clusters sorted by frequency over the past 7 days.
* Renders the Leaflet map with route polylines, visit-count circle markers, the user's avatar pin, a 7-day places frequency list, and a sample dataset loader for quick demos.

---

## 8. Navigation, HTML Escaping & Initialization (`tabButtons`, `escapeHtml`, startup block)
* Switches active tabs and panels, refreshes Leaflet map sizing when opening the map tab, sanitizes user strings with `escapeHtml` before inserting HTML, and restores saved profile or active trip state on load.
