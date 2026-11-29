const CACHE_NAME = "sri-sashti-v65-approved-runner-loop";
const ASSETS = [
  "/",
  "/index.html",
  "/palladam-physiotherapy-clinic/",
  "/palladam-physiotherapy-clinic/index.html",
  "/senjeri-pirivu-physiotherapy-clinic/",
  "/senjeri-pirivu-physiotherapy-clinic/index.html",
  "/manifest.webmanifest",
  "/assets/css/styles.css",
  "/assets/css/branch-seo.css",
  "/assets/js/app.js",
  "/assets/videos/sashti-logo-motion.webm",
  "/assets/videos/sashti-logo-motion.mp4",
  "/assets/videos/sashti-logo-poster.webp",
  "/favicon.ico",
  "/favicon-48x48.png",
  "/favicon-96x96.png",
  "/assets/images/prenatal-care-gallery.webp",
  "/assets/images/postnatal-care-gallery.webp",
  "/assets/images/urinary-incontinence-pelvic-floor-care-gallery.webp",
  "/assets/images/gallery/clinic-view-consultation-area.webp",
  "/assets/images/gallery/clinic-view-exercise-guidance.webp",
  "/assets/images/gallery/gallery-back-pain-care.webp",
  "/assets/images/gallery/gallery-doctor-assessment.webp",
  "/assets/images/gallery/gallery-electrotherapy-modalities.webp",
  "/assets/images/gallery/gallery-facial-palsy-neuro-care.webp",
  "/assets/images/gallery/gallery-fracture-rehabilitation.webp",
  "/assets/images/gallery/gallery-knee-arthritis-care.webp",
  "/assets/images/gallery/gallery-musculoskeletal-pain-care.webp",
  "/assets/images/gallery/gallery-neck-pain-care.webp",
  "/assets/images/gallery/gallery-shoulder-mobility-care.webp",
  "/assets/images/core-stability-exercise-card.webp",
  "/assets/images/pre-post-operative-rehabilitation-card.webp",
  "/assets/images/sports-injury-rehab-card.webp",
  "/assets/images/fracture-rehabilitation-card.webp",
  "/assets/images/facial-palsy-neuro-care-card.webp",
  "/assets/images/gallery-core-stability-exercise.webp",
  "/assets/images/gallery-post-operative-rehab.webp",
  "/assets/images/gallery-sports-injury-rehab.webp",
  "/assets/images/clinic-view-consultation-area.webp",
  "/assets/images/clinic-view-treatment-bed.webp",
  "/assets/images/clinic-view-electrotherapy-setup.webp",
  "/assets/images/clinic-view-exercise-area.webp",
  "/assets/images/clinic-view-recovery-support-space.webp",
  "/assets/images/card-crops/clinic-view-consultation-area.webp",
  "/assets/images/card-crops/clinic-view-exercise-guidance.webp",
  "/assets/images/card-crops/gallery-back-pain-care.webp",
  "/assets/images/card-crops/gallery-doctor-assessment.webp",
  "/assets/images/card-crops/gallery-electrotherapy-modalities.webp",
  "/assets/images/card-crops/gallery-facial-palsy-neuro-care.webp",
  "/assets/images/card-crops/gallery-fracture-rehabilitation.webp",
  "/assets/images/card-crops/gallery-knee-arthritis-care.webp",
  "/assets/images/card-crops/gallery-musculoskeletal-pain-care.webp",
  "/assets/images/card-crops/gallery-neck-pain-care.webp",
  "/assets/images/card-crops/gallery-shoulder-mobility-care.webp",
  "/assets/icons/icon-192.png",
  "/assets/icons/icon-512.png",
  "/assets/icons/icon-96.png",
  "/assets/icons/apple-touch-icon.png",
  "/assets/icons/favicon.ico",
  "/assets/icons/favicon-48x48.png",
  "/assets/icons/favicon-96x96.png",
  "/assets/icons/pwa/icon-192.png",
  "/assets/icons/pwa/icon-512.png",
  "/assets/icons/pwa/icon-96.png",
  "/assets/icons/pwa/apple-touch-icon.png",
  "/assets/icons/logo-transparent.png",
  "/assets/icons/ui/call.svg",
  "/assets/icons/ui/whatsapp-chat.svg",
  "/assets/icons/ui/directions.svg",
  "/assets/icons/ui/book-calendar.svg",
  "/assets/icons/ui/install-app.svg",
  "/assets/icons/ui/treatment.svg",
  "/assets/icons/ui/doctor.svg",
  "/assets/icons/ui/branch.svg",
  "/assets/icons/ui/gallery.svg",
  "/assets/icons/ui/home-exercise.svg",
  "/assets/icons/ui/trust-badge.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.map(key => key !== CACHE_NAME && caches.delete(key)))));
  self.clients.claim();
});

/** Serve valid byte ranges for the original logo videos, including from offline cache.
 * Partial responses never replace the cached complete clip; other routes are unchanged.
 */
async function serveLogoVideo(request, url) {
  const stored = await caches.match(url.pathname);
  if (!stored || stored.status !== 200) return fetch(request);
  const range = request.headers.get("Range");
  if (!range) return stored;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  if (!match || (!match[1] && !match[2])) return fetch(request);
  const bytes = await stored.arrayBuffer();
  const length = bytes.byteLength;
  const start = match[1] ? Number(match[1]) : Math.max(0, length - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), length - 1) : length - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= length || end < start)
    return new Response(null, {status: 416, headers: {"Content-Range": "bytes */" + length}});
  const headers = new Headers(stored.headers);
  // The body is decoded before slicing; keep the original media type, not stale encoding metadata.
  headers.delete("Content-Encoding");
  headers.set("Accept-Ranges", "bytes");
  headers.set("Content-Range", "bytes " + start + "-" + end + "/" + length);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(bytes.slice(start, end + 1), {status: 206, headers});
}

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/assets/videos/sashti-logo-motion.mp4" ||
      url.pathname === "/assets/videos/sashti-logo-motion.webm") {
    event.respondWith(serveLogoVideo(event.request, url));
    return;
  }
  // The optional atlas assets should load on demand, never enter the clinic offline cache,
  // and never receive a cached HTML fallback in place of a missing model.
  if (url.pathname === "/anatomy" || url.pathname.startsWith("/anatomy/")) return;
  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
      if (!response.ok) return response;
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
      return response;
    }).catch(() => caches.match("/index.html")))
  );
});
