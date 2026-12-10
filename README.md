# TraceBack AI — Lost Today. Found Tomorrow.

**TraceBack AI** is an AI-powered Lost & Found platform built for the **PROMPTWARS × NIAT_KKH** hackathon. It acts as a digital detective that matches lost and found belongings using multimodal image analysis, semantic description similarity, location zone proximity, and timeline compatibility, then guides users through dynamic ownership verification and safe, human-confirmed recovery.

---

## Problem Statement

Traditional Lost & Found workflows rely on manual searching, scattered physical notices, and unverified claims. TraceBack AI automates and secures the entire lifecycle:
1. **Analyze** uploaded item photos and descriptions into structured attributes.
2. **Identify** potential matches across 5 weighted dimensions.
3. **Verify** ownership dynamically without exposing private finder details.
4. **Notify** users with deduplicated real-time alerts.
5. **Recover** belongings safely via an 8-stage server-validated state machine.

---

## Technology Stack (Google-First)

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide Icons
- **Backend:** Node.js, Express.js, TypeScript, Zod, Helmet, Multer
- **AI:** Google Gemini API (`@google/genai` — `gemini-3.5-flash-lite`) for multimodal image understanding, semantic text similarity, dynamic verification questions, answer assessment, and the **TraceBack Detective** chat assistant
- **Google Cloud & Firebase:** Firebase Authentication, Cloud Firestore, Firebase Storage, Google Cloud Run, Google Cloud Build, Google Cloud Logging
- **Testing:** Vitest, Supertest, React Testing Library

---

## AI Matching Methodology

TraceBack AI evaluates candidate pairs across five dimensions:

| Dimension | Weight | Methodology |
| --- | --- | --- |
| **Image Similarity** | 35% | Attribute-based comparison of structured visual JSON (color, brand, shape, design, patterns, distinctive marks) extracted by Gemini |
| **Description Similarity** | 30% | Gemini semantic comparison + synonym-aware token fusion (e.g., *"wireless headphones"* ↔ *"bluetooth headset"*, *"red mark"* ↔ *"red spot"*) |
| **Location Similarity** | 15% | Normalized campus/area zone matching while protecting exact user coordinates |
| **Time Similarity** | 10% | Chronological compatibility check (penalizes impossible timelines where found precedes lost) |
| **Category Similarity** | 10% | Exact and related category alignment |

$$\text{Final Match Score} = (\text{Image} \times 0.35) + (\text{Description} \times 0.30) + (\text{Location} \times 0.15) + (\text{Time} \times 0.10) + (\text{Category} \times 0.10)$$

**Classifications:**
- **85–100%:** Very Strong Match
- **70–84%:** Strong Match
- **50–69%:** Possible Match
- **Below 50%:** Low Confidence

> **Safety Principle:** A high AI score indicates a *potential match* only—never proof of ownership. Human confirmation and dynamic verification are mandatory.

---

## Agentic Workflow — TraceBack Detective

1. **Image Analysis Agent:** Extracts structured visual attributes from uploaded photos and text (with SHA-256 caching).
2. **Matching Agent:** Scans opposite-type reports, computes 5-dimension scores, ranks candidates, and persists matches.
3. **Verification Agent:** Generates 4 dynamic questions from the item category and protected finder notes (`privateSecrets`), evaluates claimant consistency, and flags uncertain cases for manual review.
4. **Notification Agent:** Delivers deduplicated alerts (`dedupeKey`) across matches, verifications, and recoveries.
5. **Recovery Agent:** Enforces the 8-stage state machine (`Reported` → `Potential Match` → `Verification Pending` → `Verification In Progress` → `Ownership Verified` → `Recovery Arranged` → `Successfully Returned` → `Closed`) and requires **both owner and finder confirmation** before marking an item returned.

---

## Database & Security Architecture

- **Cloud Firestore Collections:** `users`, `lostItems`, `foundItems`, `privateSecrets`, `matches`, `verifications`, `notifications`, `recoveries`, `adminLogs`
- **Security Rules:** Defined in `firestore.rules` and `storage.rules`. `privateSecrets` has `allow read, write: if false;` for all clients and is accessible only by the backend Admin SDK.
- **Hardening:** Firebase ID token verification, role-based access (`user` / `admin`), prompt-injection delimiters (`<UNTRUSTED_USER_TEXT>`), Zod input validation, 5MB JPEG/PNG/WebP upload restrictions, and Express rate limiting.

---

## Local Installation & Demo Mode

1. **Install dependencies:**
   ```bash
   npm install
   npm --prefix server install
   npm --prefix client install
   ```
2. **Configure environment:**
   Copy `.env.example` to `.env` and fill in `GEMINI_API_KEY` and Firebase credentials.
   *(If credentials are not provided, the app runs in **Demo Mode** with pre-seeded sample scenarios and heuristic fallbacks.)*
3. **Run in development:**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:8080/api/health`

---

## Testing

```bash
npm run lint   # TypeScript typecheck for server and client
npm test       # Vitest + Supertest + React Testing Library suites
npm run build  # Production build (client + server)
```

---

## Google Cloud Run Deployment

1. **Authenticate & set project:**
   ```bash
   gcloud auth login
   gcloud config set project YOUR_GCP_PROJECT_ID
   ```
2. **Deploy using Cloud Build & Cloud Run:**
   ```bash
   gcloud builds submit --config cloudbuild.yaml
   ```
   Or deploy directly from source:
   ```bash
   gcloud run deploy traceback-ai \
     --source . \
     --region us-central1 \
     --allow-unauthenticated \
     --port 8080 \
     --set-env-vars "NODE_ENV=production,DEMO_MODE=false"
   ```
3. **Verify health endpoint:**
   `GET https://<YOUR_CLOUD_RUN_URL>/api/health`
