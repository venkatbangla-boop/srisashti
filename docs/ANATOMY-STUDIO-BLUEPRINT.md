# 3D Anatomy Studio: clinic integration
The homepage gets a single below-treatments poster and a navigation link. It does not load the 3D code, models, tracking, or an autoplay video. A same-origin /anatomy/ page owns the model and controls. Exercises, bookings, clinic theme, metadata and external links are unchanged.
- Borrow interaction patterns, not code or media, from Visible Body's Quick Views and Complete Anatomy's regional isolation: quick views into shoulder, spine and knee; focus and isolate; typography that keeps the model visible.
- Render licensed Z-Anatomy reference geometry using the existing Three.js viewer and a low-detail software fallback. Provide an optional 360-degree studio orbit with reduced-motion, stop-on-interaction and restore controls. No moving-joint simulations, diagnosis, CT or unverified medical recommendations.
- Information: selection labels and a dismissible details drawer; curated landmarks with short purpose text, anatomy credit and educational limit. The site language can switch EN/Tamil for navigation and key region controls. Anatomical proper names stay compatible with the source.
- Verified file scopes: index.html (two menu entries, one section and stylesheet link), service-worker.js (offline boundary/cache revision), anatomy/index.html, anatomy/studio.css, anatomy/home-teaser.css, anatomy/studio.js, anatomy/canvas-atlas.js, anatomy/models/, anatomy/vendor/, anatomy/credits.txt, anatomy/poster.webp, and this plan. No clinic JS, booking links, analytics, gallery, branch, SEO, build workflow or URL rewrite changes.
- Verify build, intact baseline page text and booking/WhatsApp, mobile canvas/orbit/reset/region/isolate and language, media CC attribution and permission-safe source links, same-host paths and first-party Pages deployment. Roll back with a single revert of the integration commit, without rewriting history. Cache version follows release.
- Sources: https://www.visiblebody.com/blog/how-to-use-visible-body-to-lecture-in-3d and https://3d4medical.com/updates. Original model attribution included in the viewer.

## Viewer refinement and independent female model
Scope: anatomy/index.html, studio.js, studio.css, credits.txt, female model assets, and this document. Clinic Home, appointments, service worker and existing male assets remain byte-for-byte unchanged.
- Female skeleton uses 143 real Visible Human Female labels from the BoneHub educational atlas (CT-based). Same source coordinates after centering, millimeter-to-meter conversion and mesh simplification. Do not reuse male muscles/nerves. Both models use the same viewer and explicit coverage labels.
- Replace automatic overlay with a compact dock below the model and a separate optional detail view; preserve 44 px touch controls rather than shrinking text.
- Search and focus stop creating camera shots deep inside bones. Preserve the selected identity, use compatible rendering for low graphics devices, and test repeated scene switching, region and isolate/restore.
- Female source: https://bonehub.github.io/Educational-Atlas/ and https://doi.org/10.57967/hf/10464 (CC BY 4.0). Male source and license stay separate.

## T-pose, wider stance, separate muscular study
- Scope: anatomy/index.html, studio.js, credits.txt, original pose GLBs at both detail levels,
  new female-muscles manifest and GLBs, and this blueprint. No change to clinic Home, booking,
  Exercise, service worker, vendor code, viewer CSS, or existing bone/muscle/nerve IDs.
- Arms are placed horizontally out to both sides, elbows extended, and legs lightly abducted
  without lengthening bones. The offline exporter keeps non-target bones and all selection IDs.
  Soft layers are digitally deformed for education; they do not represent measured joint mechanics.
- Female muscle geometry comes from CheRa's CC BY 4.0 sculpture, through Draw Practice Lab's
  attributed regrouping and mirroring. It is visually useful but not a scan or a clinically
  validated model. Female Bones and Muscles are mutually exclusive: different sources, no overlay.
  Female nerve availability is unchanged. Male tissue toggles remain independent.
- Verify both GLB variants, exact ID matching, camera framing, repeated subject/tissue switching
  and narrow viewport. Roll back the viewer patch by reverting one commit.

## Combined female reference layers
- Keep female and male controls equivalent: independently toggle any combination of bones,
  muscles and nerves. In the female study only, make muscles translucent when combined,
  and reduce bone opacity when nerves are on, so structures behind them stay legible.
- Use the same source sculpture and the same pose anchors for female bones and muscles.
  Preserve the separate CT geometry without mixing sources in one coordinate frame.
  New female nerve paths are diagrammatic, referenced to OpenStax, with permanent disclosure.
- Scope: anatomy/index.html, studio.js, canvas-atlas.js, credits.txt, female-study-bones
  and female-nerves packages (full/lite/catalog), and this blueprint. No male geometry,
  existing muscle assets, homepage, booking, Exercise, service worker or vendor changes.
- Verify asset ID parity, all seven non-empty tissue combinations, solo and mixed appearance,
  localization and late load recovery. Revert one commit if necessary.

## Shared visual finish
- Apply the existing female study's ivory, terracotta and gold material colors and matte
  finish to the male display. Both now share the same combined opacity and opaque solo
  views. This is presentation only: original mesh files and selectable labels are untouched.
- Scope: viewer script, script cache revision and this blueprint. Female rendering,
  clinic routes and the source attribution do not change.

## Optional internal-organs studio
- A separate /anatomy/organs/ route, linked below the existing viewer. The original atlas
  does not load the new script, meshes or animation. Tissue viewer CSS/JS and geometry remain
  untouched. Return with the 3D Anatomy Studio link.
- The aligned HRA v1.10 adult female reference meshes support a ghosted exterior and ten
  separately fitted BodyParts3D brain and stomach are identified in the credits.
  organ selections. The heart contains selectable chambers, valves and major vessels.
  Heartbeat and two-direction circulation overlays are opt-in, illustrated, and pause when
  the tab is hidden. Neither motion nor flow is diagnostic, recorded, or quantitatively simulated.
  The exact export group membership and source bounds are recorded in its manifest.
- Scope: one link in anatomy/index.html, anatomy/organs/ and this blueprint. Preserve legacy
  model switching, mobile layout, homepage, booking, exercise and service worker. Single
  revert removes the new route and its link.
