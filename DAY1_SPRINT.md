# Day 1 Sprint Plan — Dec 18, 2026 (Sarvottam Munchies)

**Goal by Midnight Tonight:**
- Live Swiggy MCP calls working in FastAPI + full Next.js prototype UI built
- Real IIT KGP survey live across groups collecting responses overnight + Unit Economics model ready
- Complete 5-slide deck storyboard + demo script locked with `[DATA]` slots ready for Day 2

---

## 1. You (Tech Lead — Backend, Live Swiggy MCP & AI Agent)
- [ ] **Spin up FastAPI monorepo + private GitHub repo** (`/backend` + `/frontend`) and define clean OpenAPI contracts with Soumya (so frontend & backend build in parallel with zero blocking).
- [ ] **Ship Live Swiggy MCP OAuth 2.1 + PKCE integration** (`POST /auth/register` → Phone+OTP consent → token refresh) and verify live JSON-RPC tool calls against `https://mcp.swiggy.com/food` (`get_addresses`, `search_restaurants`, `get_restaurant_menu`, `update_food_cart`) + optional `mcp.swiggy.com/im`.
- [ ] **Build the AI "Campus Hunger Concierge" endpoint** (`/api/concierge`) that takes natural language (*"25-min break at 12 PM near Nalanda, under ₹130, veg"* or *"1:30 AM craving for 3 in LBS"*) and orchestrates **live Swiggy MCP tools + Campus Canteen/Batch DB** in one unified response.
- [ ] **Build Campus Batching & Canteen OS backend** (in-memory/SQLite DB seeded with realistic IIT KGP Halls—LLR, Patel, Azad, Nehru, RP, BRH, LBS, MMM—plus Tikka/Nalanda canteens, Bell-Slot batch pools with live progress counters, and KDS order-status endpoints).

---

## 2. Soumya (Tech — Next.js Frontend, UX & Canteen KDS)
- [ ] **Scaffold Next.js (App Router + Tailwind + shadcn/ui)** styled cleanly in Swiggy's design language (Swiggy orange `#FC8019`, crisp cards, mobile-first + split demo frame) against the agreed API schema (use typed mocks today → swap to live FastAPI tonight/tomorrow morning).
- [ ] **Build Screen 1 — Daytime "Bell-Sync" Student Flow:** Timetable / Break-Slot selector (*11 AM / 12 PM / 1 PM / 5 PM*), Campus Drop Zone picker (*Nalanda Gate, Vikramshila, Main Bldg, Hostel Gate*), live **Batch Pool Progress Bar** (*"7/10 students joined → ₹0 delivery unlocked!"*), and unified Swiggy + Campus Canteen food cards.
- [ ] **Build Screen 2 — Night Mode + AI Concierge Drawer:** Switch to **Night Canteen & Cross-Hall Batch** view (*every-20-min runner countdown, skip-the-queue pickup toggle, Instamart drink/snack add-on*) + interactive **AI Concierge panel** showing live Swiggy MCP tool-call badges (*"Calling Swiggy Food MCP → Searching open menus..."*) so judges visibly see MCP working.
- [ ] **Build Screen 3 — Zero-Hardware Canteen Lite KDS (`/kds`):** Clean 1-tap vendor tablet/phone screen showing incoming pre-orders grouped by bell-slot / batch wave (`Preparing → Ready for Pickup / Batch Runner`), proving operational feasibility.

---

## 3. Ishan Agrawal (Business — Primary Research & Unit Economics Model)
- [ ] **Design & launch the IIT KGP Google Form (10–12 laser-focused questions)** covering: weekly skipped meals due to class breaks, canteen queue wait times, late-night ordering frequency/spend, willingness to join fixed-slot batch drops for ₹0 delivery, and cross-hall night canteen demand. Blast across KGP Hall WhatsApp groups, batch groups, societies, and `r/iitkgp` **today** (target: 80–150 real responses by tomorrow evening).
- [ ] **Conduct & log 5–8 rapid KGP interviews (5-min calls/WhatsApp voice notes):** Include diverse halls (LBS, MMM, LLR, Patel, SNIG, etc.) + try reaching 1–2 night canteen operators or Hall Council/mess reps for real supply-side quotes on queues, margins, and UPI chaos.
- [ ] **Build the Full Swiggy Unit Economics & Campus Scale Model (Sheet/Python):**
  - Per-order P&L comparison: **Standard 1-to-1 Swiggy Delivery** vs. **Bell-Slot Batched Drop (6–10 orders/rider)** vs. **Skip-the-Queue Canteen Pickup**.
  - Sensitivity table (Batch size 4 vs. 8 vs. 12; AOV ₹90 vs. ₹140; commission/platform fee 0–8%) proving exact breakeven & positive contribution margin.
  - Bottom-up sizing: **IIT KGP Pilot (16k students)** → **Top 100 Residential Campuses (~1.5M students)** GMV, incremental order frequency, and LTV uplift.

---

## 4. Ansh (Business — Strategy, Ecosystem Positioning & 5-Slide Deck Architecture)
- [ ] **Deep Competitive & Swiggy Ecosystem Audit:** Map exact whitespace between **Swiggy 99 Store, Toing, Bolt, Student Rewards, Campus Streaks, Group Ordering** vs. **Swiggy Campus Sync** (so judges see zero overlap and maximum synergy). Include Zomato/EatClub/campus app comparison.
- [ ] **Design the Complete 5-Slide Deck Blueprint & Visual Wireframes (Figma/Canva/Slides):** Lock exact headlines, visual layouts, and narrative arc across all 5 slides with `[DATA]` placeholders synced to Ishan's survey & P&L model:
  1. *Slide 1: Campus Insight & IIT KGP Primary Research*
  2. *Slide 2: Proposed Solution — Swiggy Campus Sync (Day Bell-Sync + Night Canteen OS)*
  3. *Slide 3: End-to-End User Journey (Student, Canteen Partner, Batched Rider, AI/MCP Layer)*
  4. *Slide 4: Business Impact & Unit Economics (Contribution Margin Flip + LTV Flywheel)*
  5. *Slide 5: IIT KGP Pilot → National Rollout, Admin/HMC Risk Mitigation & KPIs*
- [ ] **Write the HMC/Admin & Operational Playbook:** Solve all tough judge objections upfront (campus gate/curfew permissions, canteen zero-commission/SaaS economics, food temperature/batch timing SLA, FSSAI/hygiene compliance).
- [ ] **Draft the 2–3 Minute Prototype Video Walkthrough Script:** Scene-by-scene storyboard synced directly to Soumya's 3 screens + your live Swiggy MCP tool calls so Tech builds *exactly* what the video needs and nothing wasted.

---

## End-of-Day Sync (10:30 PM — 15 mins)
1. **Tech Check:** Verify 1 live `mcp.swiggy.com/food` call + click through Soumya's 3 UI screens.
2. **Research Check:** Count live KGP survey responses (push harder in Hall groups if <50).
3. **Narrative Check:** Confirm Ansh's 5-slide outline + video script match the prototype 1-to-1.
