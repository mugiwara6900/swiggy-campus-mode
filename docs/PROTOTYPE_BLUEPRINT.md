# Swiggy Campus Mode — Prototype Blueprint & Winning UX Spec

**Team:** Sarvottam Munchies (IIT Kharagpur)  
**Competition:** Swiggy Food for Thought 2.0 (Submission: 22 Dec 2026 | 70% 5-Slide Deck, 30% Prototype Video + Swiggy MCP)  
**Aligned Contract:** [`shared/api-contract.md`](../shared/api-contract.md)

---

## 1. Strategic Whitespace & Global Benchmark Matrix

### Why Swiggy Leadership Cares (Zero Overlap with Existing Portfolio)
Swiggy has already cracked **student acquisition and gamified discounts**—do NOT re-pitch what Swiggy ships today:
- **Swiggy Student Rewards:** 3L+ enrollments in 3 months across 3,500+ campuses (>33% from tier-2/3 college towns like Manipal, Patiala, Dehradun).
- **Swiggy Campus Streaks:** Live across 4,800+ campuses in 310 cities (**2,800 in non-metro regions**), paying ₹1.5L+/mo cashback on top IIT campuses.
- **Swiggy 99 Store:** 1 in 7 Swiggy food orders (2.4x YoY growth), 500+ cities.
- **Swiggy Bolt:** 10-min delivery strictly within a **2 km radius**.

**The Unsolved Physical Whitespace:** Residential campuses built outside city centers (IIT KGP, IIT Roorkee, NIT Warangal, BITS Pilani, VIT, Manipal) remain **structural food deserts**:
1. **Far-side town brands (12–24 km away, e.g., Medinipur-side Pizza Hut / OT Road KFC)** fail on ₹49 solo fees, 50+ min transit, cold/soggy arrival (~43°C), or complete unserviceability. Bolt's 2 km cap cannot reach them.
2. **Hyper-local campus supply (Tikka, Tech Market, Nalanda Nescafe by day; Hall Night Canteens by night)** has 15–25 min walk-in queues, zero menu visibility, and remains 100% offline.

**Swiggy Campus Mode** plugs directly into **Student Rewards + Campus Streaks** to solve the physical supply & logistics gap.

### Benchmark Synthesis: What to Replicate (and What to Reject)

| Benchmark | Verified Signal / Scale | Exact UX / Ops Mechanic to Replicate | How Campus Mode Adapts It | Why It Wins Swiggy Judges |
| :--- | :--- | :--- | :--- | :--- |
| **Grubhub Campus** (#1 US College Model) | 360–450+ campuses, 4.5M+ students, **18–19% of Grubhub NA orders**, **+28–30% YoY** while core orders dipped | 1. Live queue count + pickup wait badge (`Fastest` sort)<br>2. Smart locker PIN pickup (Apex) eliminating counter chaos<br>3. Landmark drop pins | 1. `Campus Eats` live **Walk-In vs. Pre-Order Time Saved** pill (`22m → 4m`) + Class-Break slots<br>2. **Zero-capex "Human Smart Locker"**: existing Hall Night Canteen counter (`+₹5/parcel`) + 4-digit OTP | Proves campus is a resilient high-frequency growth engine without $15k/campus locker capex. |
| **Meituan Pinhaofan** (拼好饭) & **Pinduoduo** | Powered Meituan to 120M–150M daily peak orders; compressed per-order fulfillment loss via density | 1. **Stranger-pooled open waves** (no friend coordination friction)<br>2. Dynamic price/fee drop bar + 1-tap group-chat share<br>3. Gate/rack batch drop accepted natively | 1. Open Hall Waves (`1 PM`, `7:30 PM`, `10:30 PM`) with live **Wave-Fill Fee Drop** (`₹49 → ₹25 → ₹15 → ₹0`)<br>2. 1-tap **"Share to LBS WhatsApp"** nudge<br>3. 1 rider → 1 Campus Point stop | Solves Swiggy Group Ordering's limit (friends-only, single-cart) and flips far-town delivery unit economics positive. |
| **DoorDash** (DashPass Student + DoubleDash) | DoubleDash expands basket at $0 extra delivery fee; prominent Scheduled Slot replaces ASAP | 1. **DoubleDash cross-store add-on strip** (`₹0` extra fee, countdown)<br>2. Intentional **Scheduled Slot** selector upfront (never feels "late") | **"Add Swiggy Instamart Drinks/Snacks to Same Wave — ₹0 Extra Fee"** powered by `mcp.swiggy.com/im` | Showcases **multi-vertical Swiggy MCP** (`/food` + `/im`) AND boosts AOV + margin on the same hot-box trip. |
| **Uber Eats Campus** | Landmark geofencing + PIN handoff cuts courier wait & misdelivery | Mandatory **Campus Landmark Pin** (Hall Gate / Nalanda Arch) + **4-Digit Handoff PIN** | Hall selector locks `Campus Point` drop hub + mandatory 4-digit OTP verified in Operator Console | Eliminates rider gate-wait (10–15 min wasted per solo drop) and hostel parcel mix-ups. |
| **Swiggy Food on Train** + **FFT v1 Winners** (IIM-L / IIM-I) | FFT v1 won on ecosystem-native stickiness & ops feasibility; Food on Train proves scheduled-wave DNA | Time-synced route waves with strict cut-off countdowns + non-discounting retention loops | Fixed-time **Cook-to-Depart Sync** waves + **Campus Streaks** milestone alignment (`campus_streak_aligned`) | Speaks Swiggy leadership's exact internal product language (not an outsider pitch). |
| **Swiggy Builders MCP Showcase** | 60+ live JSON-RPC tools (`/food`, `/im`, `/dineout`), OAuth 2.1 + PKCE; **Food/IM orders are COD-only & non-cancellable** | Multi-vertical natural-language intent → transparent tool trace → atomic `update_food_cart` | **AI Campus Concierge** + live **MCP X-Ray Inspector** (`LIVE SWIGGY MCP` vs `CAMPUS SIM` + explicit **COD Safeguard Lock**) | Judges see real Swiggy MCP value, architectural safety discipline, and zero fake-live trickery. |

> **Anti-Bloat Rule:** Reject generic hackathon clutter (no fake social feed, no crypto/NFT loyalty, no 3D robot drone maps, no fake payment gateway). Every UI widget must map directly to **Hot Arrival**, **Unit Economics**, **Queue Elimination**, or **Live Swiggy MCP**.

---

## 2. Top 6 High-Impact UX Mechanics & Micro-Interactions

All 6 map directly to fields already defined in [`shared/api-contract.md`](../shared/api-contract.md):

### 1. The `60°C` Thermal Decay Curve & Hot-Arrival Guarantee (`Tab 1: Campus Express`)
- **Food-Science Anchor:** Hot food leaves the kitchen at ~85°C. **60°C (140°F)** is the universal food-safety / palate hot-holding threshold; pizza crusts and biryani also cross the **condensation/soggy cliff after ~25–30 min** of trapped transit.
- **Exact Visual:** Render a clean dual-line SVG chart from `wave.thermal.curve` (`minute`, `express_c`, `solo_c`) with a **horizontal dashed `60°C Hot & Crisp Threshold` line**:
  - **Swiggy Orange / Fresh Green curve (`Campus Express`):** `85°C → 65°C` at `18 min` post-cook (Cook-to-Depart Sync + Vented Hot-Box) → green **`Hot-Arrival Guaranteed (>60°C)`** badge.
  - **Cold-Warning Blue curve (`Solo Delivery`):** `85°C → 43°C` at `52 min` transit → crosses below `60°C` into shaded *"Lukewarm / Soggy Zone"*.
- **Why It Blows Judges Away:** Turns an abstract ops claim ("batched delivery is fresher") into an instant, physics-backed visual contrast.

### 2. Live Wave-Fill Fee-Drop Trigger + Hall WhatsApp Viral Loop (`Tab 1` & `Cart Drawer`)
- **Demo Seed Trick (for `@backend-mcp`):** Seed `wave-dinner-730pm` at **`orders_joined = 9`** (tier threshold at 10 drops fee `₹25 → ₹15`, and 15 unlocks `₹0 FREE`).
- **Exact Interaction:** When the user joins the 7:30 PM wave in the demo, `POST /api/campus/express/waves/wave-dinner-730pm/join` returns `fee_drop_triggered: true, previous_fee_inr: 25, new_fee_inr: 15`. The frontend fires an inline **Fee-Drop Celebration Banner** (`"Wave hit 10/15! Delivery fee dropped ₹25 → ₹15 for everyone in LBS Hall"`) + **`Campus Streaks Synced`** pill + 1-tap **"Copy LBS Hall WhatsApp Invite"** button (`"5 more orders in LBS before 7:15 PM unlocks ₹0 FREE Pizza Hut & Biryani!"`).

### 3. DoubleDash-Style Swiggy Instamart Zero-Fee Strip (`Tab 1` + `Cart Drawer`)
- **Exact Interaction:** Directly below Express restaurant items and inside the Cart Drawer, display a compact horizontal strip: **"Add Chilled Drinks & Snacks via Swiggy Instamart — ₹0 Extra Fee (Same 7:30 PM Hot-Box Rider)"** pulling from `instamart_addons` / `POST /api/mcp/im/search` (tagged `LIVE SWIGGY MCP` when connected or `CAMPUS MODE SIM` when offline).
- **1-Click Add:** Adds chilled Coke / Thums Up / Lays / Ice Cream straight into `instamart_addons[]` with a `₹0 add-on delivery` badge.

### 4. Grubhub-Style Live Queue-Bypass Badge & Time-of-Day Supply Flip (`Tab 2: Campus Eats`)
- **Exact Interaction:**
  - Every outlet card prominently leads with a high-contrast comparison chip from `walk_in_queue_mins` & `preorder_pickup_mins`: **`Walk-in ~22m → Pre-Order 4m • Save 18m`**.
  - Include a 1-tap sort toggle: **`Fastest for Class Break`** vs `Popular`, plus interactive **Break Slot Pills** (`12:00 PM Nalanda Break`, `1:00 PM Main Bldg`).
  - Flipping the top **Time-of-Day Demo Switcher** from `12:15 PM Class Break` → `11:30 PM Late Night` seamlessly switches the entire marketplace from daytime campus hubs (**Tikka, Tech Market, PFC, Nescafe Nalanda**) to **Hall Night Canteens (LLR, Patel, Azad, Nehru, RP, HJB, Chhedi's)** with a `Skip-the-Queue Pickup` vs `Cross-Hall Wave Drop` toggle.

### 5. Closed-Loop 4-Digit OTP Handoff & Live Canteen Earnings Ticker (`Tab 4: Campus Point Console`)
- **Exact Interaction:**
  - When a student confirms an Express order in the Cart Drawer, they get a real DB-persisted 4-digit OTP (e.g., `4829`) and a 1-click **"Open in Campus Point Console →"** shortcut pill.
  - In Tab 4 (`LBS Hall Night Canteen & Drop Hub`), tapping **`Mark Wave Arrived (65.4°C Verified)`** transitions all pending parcels to `arrived_at_hub`.
  - Include a crisp 4-digit OTP input box (plus a tiny demo-helper pill **`Fill Latest Order OTP`** so the presenter never mistypes during recording!). Submitting verifies via `POST /api/console/handoff/verify-otp`, turns the parcel emerald green (`Handed Off ✓`), and visibly increments the header **Today's Canteen Handoff Earnings** counter by **`+₹5`** with a subtle pulse.

### 6. Live Swiggy MCP X-Ray Inspector + Pinned COD Safeguard (`Tab 3: AI Concierge`)
- **Exact Interaction:**
  - **Left Pane:** 3 high-contrast campus scenario prompt chips tailored to the selected `time_slot`, followed by **3-Way Comparison Decision Cards** (`Campus Eats` vs `Campus Express Wave` vs `Live Swiggy Food MCP`) showing ETA, predicted arrival °C, total cost, and a 1-click **`Add to Cart`** button.
  - **Right Pane (Judge X-Ray):** Streams/renders every step in `tool_trace[]` with:
    - Monospace server & tool name (`mcp.swiggy.com/food → search_restaurants`, `mcp.swiggy.com/im → search_products`, `campus_express → estimate_hot_arrival`)
    - Crisp provenance pill: emerald **`LIVE SWIGGY MCP`** vs amber **`CAMPUS MODE SIM`** vs slate **`FALLBACK`**
    - Real latency badge (`214 ms`) and collapsible JSON/text `result_preview`
    - **Pinned Bottom Safety Bar:** `🛡 COD Safeguard Active — Hard-blocked: place_food_order, checkout, confirm_order (stops at cart preview)` (bound to `safety_blocked_tools`).

---

## 3. Screen-by-Screen Checklist: National Winner vs. Generic Hackathon Slop

### Persistent Command Shell (`@frontend-ui`)
| National Winner Standard | Generic Hackathon Slop (AVOID) |
| :--- | :--- |
| Authentic **Swiggy** orange `#FC8019` wordmark + `Campus Mode` badge + subtle `Powered by Swiggy MCP` subtitle | Generic purple/indigo SaaS gradient header that hides Swiggy's brand |
| Hall Selector (`IIT KGP • LBS Hall`) + **Time-of-Day Switcher** (`12:15 PM Class Break` \| `7:10 PM Dinner Wave` \| `11:30 PM Late Night`) visibly updating tabs in 1 click | Static dummy campus text with no day/evening/night supply transformation |
| **Swiggy MCP Status Pill** (`Connect Swiggy MCP` → OAuth modal with 1-click authorize + manual paste-callback fallback; turns emerald `Swiggy MCP Live` when connected) | Fake hardcoded "Connected" green dot with zero real OAuth flow |
| Persistent Cart button showing item count + live fee-drop badge | Cart state resetting when switching between tabs |

### Tab 1 — Campus Express Hero (`@frontend-ui` + `@backend-mcp`)
| National Winner Standard | Generic Hackathon Slop (AVOID) |
| :--- | :--- |
| Clear problem-vs-solution hero: *"Far-side town favorites (12–24 km), delivered 65°C HOT on fixed waves"* | Generic "Order Food Online" carousel with no campus-desert narrative |
| Live ticking **Order Cut-Off Countdown** (`MM:SS`) + 4-stage **Cook-to-Depart** visual stepper | Static text `"Delivery at 7:30 PM"` with no operational sync story |
| **SVG Thermal Decay Curve** plotting `thermal.curve` against the dashed **`60°C Hot Threshold`** line | Plain text `"Hot food"` or unlabeled fake bar charts |
| **Wave-Fill Fee-Drop Progress Bar** that animates immediately when joining (`₹25 → ₹15`) + 1-tap Hall WhatsApp share copy | Static progress bar that never changes when you place an order |
| **DoubleDash Instamart Add-On Strip** (`₹0 extra fee`) directly below restaurant cards | Single-vertical food cards ignoring Swiggy's Instamart cross-sell moat |

### Tab 2 — Campus Eats (`@frontend-ui` + `@backend-mcp`)
| National Winner Standard | Generic Hackathon Slop (AVOID) |
| :--- | :--- |
| Dynamic switch between **Daytime Campus Hubs** (Tikka, Tech Market, PFC, Nescafe Nalanda) and **Hall Night Canteens** (LLR, Patel, Azad, Nehru, RP, HJB, Chhedi's) | Generic fake restaurants like "Campus Burger 1" with ₹500 metro prices |
| Grubhub-style **`Walk-in 22m → Pre-Order 4m (Save 18m)`** badge + `Fastest` sort + Class-Break Slot Picker | Generic `"30 min delivery"` badges that ignore class-break friction |
| Authentic IIT KGP dishes & pricing (Double Egg Roll ₹65, Paneer Roll ₹75, LLR Aloo Paratha ₹45, Masala Dosa ₹55) | Unrealistic ₹399 bowls that no Indian hostel student buys at 1 AM |

### Tab 3 — AI Campus Concierge + Live MCP Inspector (`@frontend-ui` + `@backend-mcp`)
| National Winner Standard | Generic Hackathon Slop (AVOID) |
| :--- | :--- |
| Split-pane: Left = student concierge with **structured 3-channel comparison cards** (Campus Eats vs Express vs Live Swiggy); Right = **MCP Tool-Call X-Ray Inspector** | Full-screen generic ChatGPT clone dumping walls of plain markdown text |
| Honest provenance pills on every card & tool step (`LIVE SWIGGY MCP` vs `CAMPUS MODE SIM` vs `FALLBACK`) + real latency `ms` | Pretending hardcoded JSON mocks are live Swiggy API responses |
| Explicit **`COD Safeguard Active`** lock indicator proving `place_food_order` / `checkout` / `confirm_order` cannot fire | Unconstrained checkout button or silence on Swiggy MCP's COD-only constraint |
| Clicking **`Add to Wave Cart`** / **`Sync Swiggy Cart`** actually updates cart state (and invokes live `update_food_cart` when MCP is authenticated) | Dead buttons inside chat responses |

### Tab 4 — Campus Point Console (`@frontend-ui` + `@backend-mcp`)
| National Winner Standard | Generic Hackathon Slop (AVOID) |
| :--- | :--- |
| Clean 2-column tablet KDS: Left = **Incoming Express Wave** (`Mark Wave Arrived` w/ temp check + **4-Digit OTP Handoff**); Right = **Campus Eats Pre-Order Queue** (`Queued → Preparing → Ready`) | Overloaded admin table with 15 columns no night-canteen operator could tap at 1 AM |
| **Real cross-tab persistence**: Order placed in Tab 1/2 appears immediately here with its real 4-digit OTP; verifying OTP credits **`+₹5`** to Canteen Handoff Earnings live | Hardcoded sample orders disconnected from the student checkout flow |
| Subtle **`Fill Latest Demo OTP`** helper button so demo recording is smooth and zero-friction | Clunky modal or needing to memorize/copy database IDs |

### Tab 5 — Swiggy Ops & Unit Economics (`@frontend-ui` + `@backend-mcp`)
| National Winner Standard | Generic Hackathon Slop (AVOID) |
| :--- | :--- |
| Crisp executive comparison cards: **Solo Delivery vs. Campus Express** (Delivery cost/order, Rider trips saved %, On-Time Hot % >60°C, Avg arrival °C, Canteen monthly incremental earnings) | Unlabeled vanity numbers with no solo-vs-batched baseline |
| Shows BOTH **Live Prototype Session Counters** (updates live as orders/OTPs happen!) AND **Modeled IIT KGP Pilot KPIs** clearly badged **`MODELED SIMULATION`** + explicit footer: *"Prototype simulation — reconcile unit costs with Swiggy disclosed financials"* | Presenting modeled assumptions as verified Swiggy internal financials |

### Backend & Safety Checklist (`@backend-mcp`)
- [ ] `wave-dinner-730pm` seeded at **`orders_joined = 9`** (or configurable) so 1 demo checkout visibly triggers `fee_drop_triggered: true` (`₹25 → ₹15`).
- [ ] `BLOCKED_TOOLS = {"place_food_order", "checkout", "confirm_order"}` raises `PermissionError` inside `mcp_client.py` and is verified by `pytest`.
- [ ] Concierge tool loop invokes BOTH live `mcp.swiggy.com/food` (`search_restaurants`, `get_restaurant_menu`) and `mcp.swiggy.com/im` (`search_products`) when authenticated, returning real latencies and clean `result_preview` strings.
- [ ] If a concierge prompt asks to *"place the order right now / checkout COD"*, return a visible `status: "blocked"` entry in `tool_trace` explaining the COD safety lock and routing to `Campus Express Simulated Confirm`.
- [ ] Zero secrets (`GEMINI_API_KEY`, OAuth tokens) ever logged, returned in `/api/health`, or committed.

---

## 4. The Killer 2.5-Minute Demo Video Arc (150 Seconds)

**Pre-Recording Prep (Done 5 min before pressing Record):**
1. Authenticate Swiggy MCP via Phone + OTP so the top pill glows emerald **`Swiggy MCP Live`** (verify `GET /api/mcp/tools` returns live tools).
2. Reset/seed SQLite cleanly so `wave-dinner-730pm` sits at **`9 / 15` (`₹25` fee — 1 order away from dropping to `₹15`!)** for `IIT KGP • LBS Hall`.
3. Record at **1920×1080 (100% browser zoom, clean desktop, no bookmarks bar)**.

| Time | Duration | Screen & Action | Exact Visual Proof on Screen | Voiceover Beat (Tight & Crisp) |
| :--- | :---: | :--- | :--- | :--- |
| **0:00 – 0:18** | 18s | **Tab 1 — Campus Express** (`7:10 PM Dinner Wave`, `LBS Hall`) | Hover over the **Thermal Decay Curve** (`65°C` Express vs `43°C` Solo crossing below the dashed `60°C` Hot Threshold) + point at `Swiggy MCP Live` pill. | *"Residential campuses like IIT Kharagpur are food deserts by design. Far-side town brands like Pizza Hut take 52 minutes, cost ₹49 in delivery, and arrive cold at 43°C. Meet **Swiggy Campus Mode**—built natively for Swiggy's ecosystem and powered by live Swiggy MCP."* |
| **0:18 – 0:52** | 34s | **Tab 1 — Campus Express + DoubleDash Instamart + Checkout Drawer** | 1. Show `7:30 PM Dinner Wave` (`9/15 joined • ₹25 fee • Cut-off ticking`).<br>2. Click **Add Farmhouse Pizza (Pizza Hut Medinipur)**.<br>3. Click **+ Add Chilled Coke 750ml** from the **DoubleDash Instamart ₹0 Extra Fee** strip.<br>4. Open Cart Drawer → Click **`Confirm Campus Express Wave (Demo — No Real COD Order)`**. | *"Instead of solo trips, **Campus Express** runs fixed-time Cook-to-Depart waves in insulated hot-boxes. I add a Medinipur Pizza Hut pizza, attach a chilled Coke from Swiggy Instamart at zero extra delivery fee—just like DoubleDash—and join the 7:30 PM LBS wave. Watch the Pinduoduo-style wave bar: my order is #10, immediately dropping fees from ₹25 to ₹15 for the whole hall—while syncing with Campus Streaks. Notice our safety lock: we stop cleanly at simulated confirmation with zero real COD orders placed, issuing OTP **4829**."* |
| **0:52 – 1:16** | 24s | **Tab 2 — Campus Eats** (Day → Night Flip) | 1. Toggle top switcher to **`12:15 PM Class Break`** → show **Tikka & Tech Market** with **`Walk-in 22m → Pre-Order 4m • Save 18m`** badge + select `12:00 PM Nalanda Break`.<br>2. Toggle to **`11:30 PM Late Night`** → instantly flips to **LLR, Patel, Azad Hall Night Canteens** (`Skip-Queue Pickup` / `Cross-Hall Drop`). | *"During class breaks, **Campus Eats** brings offline campus spots like Tikka and Nalanda Nescafe online with Grubhub-style live queue savings—cutting a 22-minute rush to a 4-minute grab. Flip to 11:30 PM, and the entire marketplace transforms into IIT KGP's iconic hall night canteens."* |
| **1:16 – 1:52** | 36s | **Tab 3 — AI Campus Concierge (Live Swiggy MCP Showcase)** | Click 1-tap prompt chip: **`"Hot Pizza Hut from Medinipur side for 3 in LBS under ₹900"`** (or **`"40 min before lab, ₹150 veg"`**). Wait 2–3s as **Right-Side MCP X-Ray Inspector** lights up with emerald **`LIVE SWIGGY MCP`** calls (`mcp.swiggy.com/food → search_restaurants`, `get_restaurant_menu`, `mcp.swiggy.com/im → search_products`) + amber **`CAMPUS SIM`** (`estimate_hot_arrival`) + pinned **`COD Safeguard Active`** bar. Expand 1 live MCP response preview! | *"Now look at our **AI Campus Concierge**, wired live to **Swiggy MCP**. Ask for dinner for three in LBS under ₹900: on the right, watch real JSON-RPC calls hit `mcp.swiggy.com/food` and `/im` live—clearly distinguished by green LIVE badges versus amber Campus Mode simulations. It compares live solo Swiggy, Campus Eats, and the next Express wave by price, ETA, and predicted hot arrival—and hard-blocks COD checkout by architecture."* |
| **1:52 – 2:16** | 24s | **Tab 4 — Campus Point Console** (`LBS Hall Night Canteen & Drop Hub`) | 1. Click **`Mark Wave Arrived (65.4°C)`** on the incoming 7:30 PM wave.<br>2. Enter (or click Quick-Fill for) the **exact 4-digit OTP** from 0:48 → Click **`Verify & Hand Off`**.<br>3. Watch parcel flip to `Handed Off ✓` and **Canteen Handoff Earnings** jump **`+₹5` live**.<br>4. Tap 1 Campus Eats order `Preparing → Ready`. | *"Finally, how do we solve the last 100 meters without spending ₹12 lakh on smart lockers? Existing hall night canteens become **Campus Points**. One rider makes one stop, drops the hot-box at 65°C, and the canteen verifies our exact 4-digit OTP—earning ₹5 per parcel with zero hardware capex while managing pre-order queues on the same screen."* |
| **2:16 – 2:30** | 14s | **Tab 5 — Swiggy Ops & Unit Economics** | Scroll smoothly over **Live Session Counters** + **Solo vs. Express Unit Economics Table** (Rider trips saved, 65°C vs 43°C hot arrival, contribution margin flip) + point to the transparent `Modeled Simulation` disclaimer. | *"In Swiggy Ops, live session data pairs transparently with our modeled IIT KGP pilot: one rider replaces up to 15 solo trips, flipping far-town campus orders from cold and loss-making into hot, margin-positive daily habit across India's 2,800+ non-metro campuses. Thank you!"* |

### Transparency & Swiggy Builders Compliance Checklist (Mandatory for Video)
- [ ] **Brand:** `"Swiggy Campus Mode • Powered by Swiggy MCP"` visible throughout; never impersonates an official shipped Swiggy product.
- [ ] **Provenance Honesty:** Narrate aloud and visually show green **`LIVE SWIGGY MCP`** badges vs amber **`CAMPUS MODE SIM`** badges.
- [ ] **COD Safety:** Explicitly mention and show that `place_food_order`, `checkout`, and `confirm_order` are hard-blocked—checkout stops safely at Swiggy cart preview / simulated Express confirmation.
- [ ] **Privacy & Confidentiality:** Blur/avoid exposing personal phone number/OTP during OAuth (authenticate *before* recording) and upload video as **Unlisted / Link-Only** per competition rules.

---

## 5. Executive "Aha" Data Points for Video & Deck Synergy

Keep these verified benchmarks consistent between the prototype labels, demo voiceover, and the 5-slide business case PDF:
1. **Why Campus Is a Proven Category Killer:** Grubhub Campus powers **18–19% of Grubhub's North American orders** and grew **+28–30% YoY** even as core urban delivery slowed—driven by captive student density, queue-skipping mobile pre-order, and centralized drop hubs.
2. **Why Swiggy Already Has the Distribution Moat:** Swiggy **Campus Streaks** is already active in **4,800+ campuses across 310 cities—2,800 of them in non-metro towns**, and **Student Rewards** signed **3 lakh students in 3 months** (>33% tier-2/3). Campus Mode monetizes this exact footprint by fixing physical supply and far-town delivery economics.
3. **Why Batching Flips Economics:** Meituan's **Pinhaofan** proved that spatial-temporal batching at university dorm gates collapses per-order fulfillment cost by replacing 1-rider-1-order routes with single-stop high-density drops.
4. **Why `60°C` Matters:** Food-science hot-holding threshold is **60°C (140°F)**, and steam condensation triggers the **soggy threshold at ~25–30 min**. Cook-to-Depart sync + vented insulated hot-boxes keep Express orders at **~65°C (18 min post-cook)** vs **~43°C (52 min solo)**—turning "cold pizza regret" into repeat habit.
5. **Financial Integrity Rule:** Keep all IIT KGP pilot unit-economics metrics strictly badged **`Modeled Simulation`** in Tab 5 and reconcile final cost assumptions against Swiggy's publicly disclosed financials in the 5-slide deck.
