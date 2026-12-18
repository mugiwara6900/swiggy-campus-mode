# Project Context — Swiggy Food for Thought 2.0

**Team Name:** Sarvottam Munchies  
**Institute:** IIT Kharagpur  
**Timeline:** Dec 18, 2026 → **Submission Deadline: Dec 22, 2026** (4 days remaining)  
**Confidentiality Rule:** No public sharing, public repos, or public showcase of prototype/materials without Swiggy's prior approval. Keep GitHub repos private and demo video unlisted/link-only.

---

## 1. Team & Parallel Tracks

| Member | Location (Winter Break) | Track | Core Strengths / Responsibilities |
| :--- | :--- | :--- | :--- |
| **User (Tech Lead)** | Guwahati | Tech / Prototype | Architecture, Swiggy MCP OAuth/API integration, FastAPI + Next.js |
| **Soumya** | Ahmedabad | Tech / Prototype | FastAPI + Next.js build, UI/UX polish, demo recording |
| **Ansh** | Ahmedabad | Business / Research / Deck | Survey execution, storytelling, 5-slide business case PDF |
| **Ishan Agrawal** | Indore | Business / Research / Deck | Primary research synthesis, unit economics, GTM/pilot plan, deck |

**Preferred Tech Stack:** Next.js (Frontend) + FastAPI (Backend)

---

## 2. Competition Deliverables & Judging Weights

### A. Business Case PDF — **70% Weightage** (Max 5 Slides)
Must cover:
1. **Campus Insight** (+ mandatory primary campus-level validation: survey, interviews, observations, experiment, or concept test)
2. **Proposed Solution** (product / AI / ops / partnership clearly linked to Swiggy's ecosystem)
3. **User Journey & Experience** (students, restaurant/canteen partners, delivery/runners, internal ops)
4. **Business Impact** (adoption, order frequency, AOV, retention, unit economics / contribution margin, LTV)
5. **Execution Plan** (pilot at IIT KGP → scale across residential campuses, cost, dependencies, risks, KPIs)

### B. Prototype Video Walkthrough — **30% Weightage** (Webapp Recommended)
Must demonstrate:
- **Problem–Solution Fit** (same idea as the business case, not separate)
- **Core User Journey** end-to-end
- **Swiggy MCP Usage** (real/relevant integration wherever applicable)
- **Feasibility** (working core experience; production-hardening not required)

---

## 3. Swiggy MCP Technical Reference (Swiggy Builders Club)

Swiggy exposes official MCP servers via **Stateless JSON-RPC 2.0 over Streamable HTTP**, documented at `mcp.swiggy.com/builders` and `github.com/Swiggy/swiggy-mcp-server-manifest`.

### Endpoints & Capabilities
| Vertical | Endpoint | Tools | Key Capabilities |
| :--- | :--- | :---: | :--- |
| **Swiggy Food** | `POST https://mcp.swiggy.com/food` | 20 | `get_addresses`, `search_restaurants`, `get_restaurant_menu` / `search_menu`, `update_food_cart` / `get_food_cart`, `place_food_order`, `track_food_order` |
| **Swiggy Instamart** | `POST https://mcp.swiggy.com/im` | 16 | `get_addresses`, `create_address`, `search_products`, `your_go_to_items`, `get_cart`, `update_cart`, `clear_cart`, payment status |
| **Swiggy Dineout** | `POST https://mcp.swiggy.com/dineout` | 11 | `search_restaurants_dineout`, `get_restaurant_details`, `get_available_slots`, `book_table`, `create_cart`, payment & `confirm_order` |
| **Swiggy Scenes** | `POST https://mcp.swiggy.com/scenes` | 15 | Event/show discovery and ticket booking |

### Authentication Flow (OAuth 2.1 + PKCE + Dynamic Client Registration RFC 7591)
- Discovery: `https://mcp.swiggy.com/.well-known/oauth-authorization-server`
- Dynamic Client Registration: `POST https://mcp.swiggy.com/auth/register` (no manual API key needed!)
- User Consent (Phone + OTP): `GET https://mcp.swiggy.com/auth/authorize` with `code_challenge` (S256)
- Token Exchange: `POST https://mcp.swiggy.com/auth/token` → returns Bearer JWT (`access_token` + `refresh_token`)
- Tool Calls: `POST https://mcp.swiggy.com/<vertical>` with `Authorization: Bearer <token>` and JSON-RPC 2.0 payload (`tools/list`, `tools/call`)

---

## 4. Swiggy's Existing Student Portfolio (2025–2026)
*Important: Do NOT pitch features Swiggy already operates—position our solution on the genuine whitespace.*
- **Swiggy Student Rewards:** College email / physical ID verification → ₹1 Swiggy One Lite (3 mo), food discounts, ₹50 off IM, extra 20% off Dineout.
- **Campus Streaks:** Twice-weekly collective campus order milestones → up to ₹75 Swiggy Cash.
- **99 Store:** Flat ₹99 single-serve meals + Eco Saver free delivery (~1 in 7 orders).
- **Toing (Standalone App):** Budget food app for students/young earners with table menu prices & zero platform/packaging fees (Pune, Delhi-NCR, Guwahati, etc.).
- **Bolt:** 10-minute delivery within 2 km.
- **Group Ordering & EatRight Leaderboards:** Shared carts + healthy-eating campus rankings.

---

## 5. Campus Context (IIT Kharagpur)
- ~15,000–16,000+ students living on a massive 2,100-acre residential campus across 20+ Halls of Residence (LLR, Azad, Nehru, Patel, RP, BRH, LBS, MMM, MS, SNIG, etc.).
- External Swiggy delivery burns student monthly allowances quickly and thins out sharply late at night (past 11 PM–midnight).
- Hall night canteens (LLR, Patel, Azad, Nehru, RP, BRH, etc.) are the true student lifeline (₹40–₹120 items), but operate completely offline—cash/UPI chaos, long queues, zero menu/stock visibility, and no cross-hall fulfillment.

---

## 6. Research Integrity & Analytics Plan
- **Primary Research (Real Data Only):** Do NOT synthetically generate or pad survey responses. Target **80–150 genuine IIT KGP responses** via Hall/batch WhatsApp groups + `r/iitkgp` + **5–10 quick phone/WhatsApp interviews** (students + 1–2 night canteen operators/hall reps if reachable).
- **Legitimate ML/Stats Layer:** Use clustering (persona segmentation on real responses), bootstrap confidence intervals, and Monte Carlo / sensitivity unit-economics modeling to extrapolate from real KGP data (`N = actual`) to national residential campus TAM/SAM/SOM.

---

## 7. Open Decisions (To Lock Today — Dec 18)
- [ ] **Final Solution Concept:** Refine Night Canteen / Campus Canteen idea vs. alternative Swiggy MCP-native concepts
- [ ] **Vertical Strategy:** Deep single-vertical core (Swiggy Food / Campus) with strategic cross-vertical hooks (Instamart / Dineout / Student Rewards)
- [ ] **Google Form Survey:** Finalize 10–12 sharp questions & launch tonight
- [ ] **Prototype Scope:** Define exact Swiggy MCP live flows + simulated campus extension for Next.js + FastAPI
