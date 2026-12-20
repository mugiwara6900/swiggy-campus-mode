import type {
  BreakSlot,
  CampusEatsOrderRequest,
  CampusEatsOrderResponse,
  CampusEatsResponse,
  CampusOrder,
  CampusOutlet,
  CampusPointConsoleResponse,
  ConciergeChatResponse,
  CorridorMergeResponse,
  ExpressWave,
  ExpressWavesResponse,
  FeeTier,
  Hall,
  HallsResponse,
  HealthResponse,
  InstamartAddon,
  JoinWaveRequest,
  JoinWaveResponse,
  OpsSummaryResponse,
  OrderStatus,
  RateHandoffResponse,
  SwiggyAuthStatusResponse,
  TimeSlot,
  VerifyOtpResponse,
  WaveArriveResponse,
} from "./types";

export const MOCK_HALLS: Hall[] = [
  {
    id: "lbs",
    code: "LBS",
    name: "Lal Bahadur Shastri Hall",
    campus_point_name: "LBS Hall Night Canteen & Drop Hub",
    lat: 22.3204,
    lng: 87.3025,
    handoff_fee_inr: 5,
    active_students: 2150,
    distance_to_main_gate_km: 1.9,
    night_canteen_open: true,
  },
  {
    id: "mmm",
    code: "MMM",
    name: "Madan Mohan Malaviya Hall",
    campus_point_name: "MMM Hall Canteen & Campus Point",
    lat: 22.3212,
    lng: 87.3011,
    handoff_fee_inr: 5,
    active_students: 1980,
    distance_to_main_gate_km: 2.1,
    night_canteen_open: true,
  },
  {
    id: "llr",
    code: "LLR",
    name: "Lala Lajpat Rai Hall",
    campus_point_name: "LLR Night Canteen & Drop Hub",
    lat: 22.3221,
    lng: 87.3068,
    handoff_fee_inr: 5,
    active_students: 960,
    distance_to_main_gate_km: 1.4,
    night_canteen_open: true,
  },
  {
    id: "patel",
    code: "Patel",
    name: "Patel Hall of Residence",
    campus_point_name: "Patel Night Canteen & Drop Hub",
    lat: 22.3228,
    lng: 87.3085,
    handoff_fee_inr: 5,
    active_students: 920,
    distance_to_main_gate_km: 1.2,
    night_canteen_open: true,
  },
  {
    id: "azad",
    code: "Azad",
    name: "Azad Hall of Residence",
    campus_point_name: "Azad Night Canteen & Drop Hub",
    lat: 22.3235,
    lng: 87.3072,
    handoff_fee_inr: 5,
    active_students: 940,
    distance_to_main_gate_km: 1.3,
    night_canteen_open: true,
  },
  {
    id: "nehru",
    code: "Nehru",
    name: "Nehru Hall of Residence",
    campus_point_name: "Nehru Night Canteen & Drop Hub",
    lat: 22.3231,
    lng: 87.3054,
    handoff_fee_inr: 5,
    active_students: 910,
    distance_to_main_gate_km: 1.5,
    night_canteen_open: true,
  },
  {
    id: "rp",
    code: "RP",
    name: "Rajendra Prasad Hall",
    campus_point_name: "RP Night Canteen & Drop Hub",
    lat: 22.3208,
    lng: 87.3095,
    handoff_fee_inr: 5,
    active_students: 980,
    distance_to_main_gate_km: 1.1,
    night_canteen_open: true,
  },
  {
    id: "brh",
    code: "BRH",
    name: "Bidhan Chandra Roy Hall",
    campus_point_name: "BRH Gate & Night Canteen Hub",
    lat: 22.3176,
    lng: 87.3065,
    handoff_fee_inr: 5,
    active_students: 890,
    distance_to_main_gate_km: 1.6,
    night_canteen_open: true,
  },
  {
    id: "snig",
    code: "SNIG",
    name: "Sarojini Naidu / Indira Gandhi Hall",
    campus_point_name: "SNIG Gate Campus Point",
    lat: 22.3189,
    lng: 87.3112,
    handoff_fee_inr: 5,
    active_students: 1120,
    distance_to_main_gate_km: 0.9,
    night_canteen_open: true,
  },
  {
    id: "mt",
    code: "MT",
    name: "Mother Teresa Hall",
    campus_point_name: "MT Hall Drop Counter",
    lat: 22.3181,
    lng: 87.3103,
    handoff_fee_inr: 5,
    active_students: 1050,
    distance_to_main_gate_km: 1.0,
    night_canteen_open: true,
  },
];

export const MOCK_FEE_TIERS: FeeTier[] = [
  { min_orders: 1, fee_inr: 25, label: "Pilot Cap (1–4 • Escrowed)" },
  { min_orders: 5, fee_inr: 25, label: "Break-Even Hit (5–9)" },
  { min_orders: 10, fee_inr: 15, label: "Campus Wave (10–14)" },
  { min_orders: 15, fee_inr: 0, label: "FREE • Streak (15+)" },
];

export const MOCK_INSTAMART_ADDONS: InstamartAddon[] = [
  {
    id: "im-coke-750",
    name: "Coca-Cola 750ml Chilled",
    category: "Cold Drinks",
    price_inr: 45,
    weight_label: "750 ml",
    badge: "₹0 Extra Wave Fee",
    source: "campus_mode_sim",
  },
  {
    id: "im-thumsup-750",
    name: "Thums Up 750ml",
    category: "Cold Drinks",
    price_inr: 45,
    weight_label: "750 ml",
    badge: "Pizza Pairing",
    source: "campus_mode_sim",
  },
  {
    id: "im-amul-protein-lassi",
    name: "Amul High-Protein Rose Lassi",
    category: "Protein",
    price_inr: 35,
    weight_label: "200 ml • 15g protein",
    badge: "Gym Favorite",
    source: "campus_mode_sim",
  },
  {
    id: "im-redbull-250",
    name: "Red Bull Energy Drink",
    category: "Late Night Fuel",
    price_inr: 125,
    weight_label: "250 ml",
    badge: "All-Nighter",
    source: "campus_mode_sim",
  },
  {
    id: "im-lays-magic",
    name: "Lay's India's Magic Masala",
    category: "Snacks",
    price_inr: 20,
    weight_label: "50 g",
    badge: "Hostel Staple",
    source: "campus_mode_sim",
  },
  {
    id: "im-epigamia-greek",
    name: "Epigamia Greek Yogurt",
    category: "Protein",
    price_inr: 60,
    weight_label: "90 g • 7g protein",
    badge: "Healthy Add-on",
    source: "campus_mode_sim",
  },
];

export const MOCK_BREAK_SLOTS: BreakSlot[] = [
  {
    id: "slot-11am-nalanda",
    label: "11:00 AM Nalanda Break",
    pickup_time: "11:00 AM",
    drop_zone: "Nalanda Complex Gate",
    cutoff_mins_left: 14,
  },
  {
    id: "slot-12pm-nalanda",
    label: "12:00 PM Nalanda Break",
    pickup_time: "12:00 PM",
    drop_zone: "Nalanda / Tikka Counter",
    cutoff_mins_left: 11,
  },
  {
    id: "slot-1pm-main",
    label: "1:00 PM Main Bldg Lunch",
    pickup_time: "1:00 PM",
    drop_zone: "Main Building / PFC",
    cutoff_mins_left: 24,
  },
  {
    id: "slot-5pm-vikramshila",
    label: "5:00 PM Post-Lab Snacks",
    pickup_time: "5:00 PM",
    drop_zone: "Vikramshila / Scholars' Ave",
    cutoff_mins_left: 19,
  },
];

export const MOCK_EVENING_SLOTS: BreakSlot[] = [
  {
    id: "slot-715pm-tikka",
    label: "7:15 PM Evening Snacks",
    pickup_time: "7:15 PM",
    drop_zone: "Tikka / Tech Market Counter",
    cutoff_mins_left: 8,
  },
  {
    id: "slot-745pm-pfc",
    label: "7:45 PM Pre-Dinner Pickup",
    pickup_time: "7:45 PM",
    drop_zone: "PFC / Sahara Express Shelf",
    cutoff_mins_left: 16,
  },
  {
    id: "slot-830pm-hall",
    label: "8:30 PM Post-Society Dinner",
    pickup_time: "8:30 PM",
    drop_zone: "Scholars' Ave / Chhedi's Gate",
    cutoff_mins_left: 28,
  },
  {
    id: "slot-915pm-night",
    label: "9:15 PM Late Counter Grab",
    pickup_time: "9:15 PM",
    drop_zone: "Puri Gate / Hall Drop Shelf",
    cutoff_mins_left: 40,
  },
];

function computeWaveFee(ordersJoined: number): {
  fee: number;
  nextFee: number | null;
  toNext: number;
  toFree: number;
} {
  if (ordersJoined >= 15) {
    return { fee: 0, nextFee: null, toNext: 0, toFree: 0 };
  }
  if (ordersJoined >= 10) {
    return { fee: 15, nextFee: 0, toNext: 15 - ordersJoined, toFree: 15 - ordersJoined };
  }
  // Retroactive ₹25 Pilot Launch Fee Cap protects Students #1–#4 from anti-sniping ₹49 penalty
  return { fee: 25, nextFee: 15, toNext: 10 - ordersJoined, toFree: 15 - ordersJoined };
}

function buildCurve(expressMins: number, soloMins: number, startC = 80, ambientC = 24) {
  const kExpress = 0.0115;
  const kSolo = 0.0205;
  const maxMin = Math.max(soloMins, 55);
  const sampleMinutes = Array.from(
    new Set([0, 8, expressMins, 25, 35, 45, soloMins, maxMin])
  ).sort((a, b) => a - b);
  return sampleMinutes.map((m) => {
    const expM = Math.min(m, expressMins);
    const express_c = Number(
      (ambientC + (startC - ambientC) * Math.exp(-kExpress * expM)).toFixed(1)
    );
    const solo_c = Number(
      (ambientC + (startC - ambientC) * Math.exp(-kSolo * m)).toFixed(1)
    );
    return { minute: m, express_c, solo_c };
  });
}

const INITIAL_WAVES: ExpressWave[] = [
  {
    id: "wave-dinner-730pm",
    name: "8:00 PM Dinner Express (Hall Pickup)",
    slot_key: "dinner",
    time_slot: "evening",
    cluster_id: "cluster-medinipur",
    cluster_name: "Medinipur Bypass / Colonelgola Cluster",
    distance_km: 14.5,
    cutoff_time: "7:15 PM",
    cutoff_countdown_secs: 1140,
    cook_start_time: "7:16 PM",
    depart_time: "7:36 PM",
    eta_campus_point: "8:00 PM",
    rider_name: "Arindam D. (Hot-Box #01)",
    hot_box_id: "HBX-KGP-01",
    status: "open",
    orders_joined: 9,
    target_free_threshold: 15,
    max_capacity: 15,
    corridor_merged: false,
    corridor_partner_hall: null,
    current_fee_inr: 25,
    solo_fee_inr: 49,
    savings_per_student_inr: 24,
    next_tier_fee_inr: 15,
    orders_to_next_tier: 1,
    orders_to_free_delivery: 6,
    campus_streak_aligned: true,
    thermal: {
      cook_finish_c: 80,
      ambient_c: 24,
      express_post_cook_mins: 27,
      express_arrival_c: 65.1,
      solo_transit_mins: 54,
      solo_arrival_c: 42.5,
      temp_advantage_c: 22.6,
      hot_arrival_guaranteed: true,
      guarantee_badge: "Hot-Arrival Guarantee (≥60°C • Est. 65.1°C)",
      curve: buildCurve(27, 54, 80, 24),
    },
    timeline: [
      {
        step: 1,
        label: "Order Cut-Off",
        time_label: "7:15 PM",
        status: "active",
        detail: "Students join shared cluster wave; delivery fee drops automatically as fill grows.",
      },
      {
        step: 2,
        label: "Cook-to-Depart Sync",
        time_label: "7:16 PM",
        status: "upcoming",
        detail: "Partner kitchens start firing all wave orders in sync so food never sits idle.",
      },
      {
        step: 3,
        label: "Insulated Hot-Box Dispatch",
        time_label: "7:36 PM",
        status: "upcoming",
        detail: "1 consolidated Swiggy Express rider loads thermal hot-box and departs nonstop for KGP.",
      },
      {
        step: 4,
        label: "Campus Point OTP Drop",
        time_label: "8:00 PM",
        status: "upcoming",
        detail: "1-stop drop at LBS Hall Night Canteen & Drop Hub; students collect hot parcels with 4-digit OTP.",
      },
    ],
    restaurants: [
      {
        id: "exp-pizzahut-medinipur",
        name: "Pizza Hut — Medinipur Side",
        cluster_id: "cluster-medinipur",
        cuisine: "Pan Pizzas, 99-Store Combos & Sides",
        rating: 4.3,
        distance_km: 14.5,
        solo_eta_mins: 54,
        solo_arrival_c: 42.5,
        express_post_cook_mins: 27,
        express_arrival_c: 65.1,
        tags: ["14.5 km Bypass Cluster", "65.1°C Hot-Box vs 42.5°C Cold Solo"],
        menu: [
          {
            id: "ph-0",
            parent_id: "exp-pizzahut-medinipur",
            name: "Swiggy 99-Store / Campus Personal Margherita Pizza",
            price_inr: 129,
            is_veg: true,
            protein_g: 14,
            calories: 460,
            prep_mins: 9,
            tag: "Slide 3 Hero • ₹129",
            popular: true,
          },
          {
            id: "ph-1",
            parent_id: "exp-pizzahut-medinipur",
            name: "Farmhouse Pan Pizza (Medium)",
            price_inr: 349,
            is_veg: true,
            protein_g: 24,
            calories: 780,
            prep_mins: 12,
            tag: "Group Hero",
            popular: true,
          },
          {
            id: "ph-2",
            parent_id: "exp-pizzahut-medinipur",
            name: "Tandoori Paneer Pan Pizza (Medium)",
            price_inr: 389,
            is_veg: true,
            protein_g: 28,
            calories: 820,
            prep_mins: 12,
            tag: "Bestseller",
            popular: true,
          },
          {
            id: "ph-3",
            parent_id: "exp-pizzahut-medinipur",
            name: "Chicken Supreme Pan Pizza (Medium)",
            price_inr: 429,
            is_veg: false,
            protein_g: 34,
            calories: 860,
            prep_mins: 12,
            tag: "Meat Lovers",
            popular: true,
          },
          {
            id: "ph-4",
            parent_id: "exp-pizzahut-medinipur",
            name: "Garlic Bread Stix + Cheesy Dip",
            price_inr: 119,
            is_veg: true,
            protein_g: 9,
            calories: 360,
            prep_mins: 8,
            tag: "Crisp Side",
            popular: true,
          },
        ],
      },
      {
        id: "exp-dominos-colonelgola",
        name: "Domino's Pizza — Colonelgola",
        cluster_id: "cluster-medinipur",
        cuisine: "Hand-Tossed Pizzas & Sides",
        rating: 4.4,
        distance_km: 14.4,
        solo_eta_mins: 54,
        solo_arrival_c: 42.5,
        express_post_cook_mins: 27,
        express_arrival_c: 65.1,
        tags: ["≤350m Cluster", "Staggered KDS"],
        menu: [
          {
            id: "dom-1",
            parent_id: "exp-dominos-colonelgola",
            name: "Peppy Paneer Pizza (Medium)",
            price_inr: 369,
            is_veg: true,
            protein_g: 26,
            calories: 790,
            prep_mins: 11,
            tag: "Bestseller",
            popular: true,
          },
          {
            id: "dom-2",
            parent_id: "exp-dominos-colonelgola",
            name: "Chicken Dominator (Medium)",
            price_inr: 449,
            is_veg: false,
            protein_g: 36,
            calories: 880,
            prep_mins: 12,
            tag: "High Protein",
            popular: true,
          },
          {
            id: "dom-3",
            parent_id: "exp-dominos-colonelgola",
            name: "Choco Lava Cake",
            price_inr: 109,
            is_veg: true,
            protein_g: 4,
            calories: 310,
            prep_mins: 6,
            tag: "Warm Molten",
            popular: true,
          },
        ],
      },
      {
        id: "exp-medinipur-biryani",
        name: "Medinipur Biryani House",
        cluster_id: "cluster-medinipur",
        cuisine: "Royal Kolkata & Awadhi Biryani",
        rating: 4.5,
        distance_km: 14.7,
        solo_eta_mins: 54,
        solo_arrival_c: 42.5,
        express_post_cook_mins: 27,
        express_arrival_c: 65.1,
        tags: ["14.7 km Bypass", "Previously Unserviceable"],
        menu: [
          {
            id: "mbh-1",
            parent_id: "exp-medinipur-biryani",
            name: "Special Mutton Dum Biryani",
            price_inr: 310,
            is_veg: false,
            protein_g: 34,
            calories: 760,
            prep_mins: 10,
            tag: "Signature",
            popular: true,
          },
          {
            id: "mbh-2",
            parent_id: "exp-medinipur-biryani",
            name: "Kolkata Chicken Dum Biryani",
            price_inr: 235,
            is_veg: false,
            protein_g: 30,
            calories: 690,
            prep_mins: 9,
            tag: "Bestseller",
            popular: true,
          },
          {
            id: "mbh-3",
            parent_id: "exp-medinipur-biryani",
            name: "Subz Handi Dum Biryani",
            price_inr: 195,
            is_veg: true,
            protein_g: 16,
            calories: 580,
            prep_mins: 9,
            tag: "Veg Dum",
            popular: false,
          },
        ],
      },
    ],
  },
  {
    id: "wave-lunch-1pm",
    name: "1:00 PM Lunch Express",
    slot_key: "lunch",
    time_slot: "day",
    cluster_id: "cluster-ot-road",
    cluster_name: "OT Road & Inda Anchor Cluster",
    distance_km: 10.5,
    cutoff_time: "12:20 PM",
    cutoff_countdown_secs: 600,
    cook_start_time: "12:25 PM",
    depart_time: "12:42 PM",
    eta_campus_point: "1:00 PM",
    rider_name: "Subhajit M. (Hot-Box #04)",
    hot_box_id: "HBX-KGP-04",
    status: "open",
    orders_joined: 14,
    target_free_threshold: 15,
    max_capacity: 15,
    corridor_merged: false,
    corridor_partner_hall: null,
    current_fee_inr: 15,
    solo_fee_inr: 49,
    savings_per_student_inr: 34,
    next_tier_fee_inr: 0,
    orders_to_next_tier: 1,
    orders_to_free_delivery: 1,
    campus_streak_aligned: true,
    thermal: {
      cook_finish_c: 80,
      ambient_c: 24,
      express_post_cook_mins: 22,
      express_arrival_c: 67.5,
      solo_transit_mins: 50,
      solo_arrival_c: 44.1,
      temp_advantage_c: 23.4,
      hot_arrival_guaranteed: true,
      guarantee_badge: "Hot-Arrival Guarantee (≥60°C • Est. 67.5°C)",
      curve: buildCurve(22, 50, 80, 24),
    },
    timeline: [
      {
        step: 1,
        label: "Order Cut-Off",
        time_label: "12:20 PM",
        status: "active",
        detail: "14/15 joined • 1 more order unlocks ₹0 FREE delivery for everyone!",
      },
      {
        step: 2,
        label: "Cook-to-Depart Sync",
        time_label: "12:25 PM",
        status: "upcoming",
        detail: "Synced with 1 PM class dismissal so meals land hot as lectures end.",
      },
      {
        step: 3,
        label: "Insulated Hot-Box Dispatch",
        time_label: "12:42 PM",
        status: "upcoming",
        detail: "1 rider • 18m direct OT Road Inda → KGP Gate run at 35 km/h.",
      },
      {
        step: 4,
        label: "Campus Point OTP Drop",
        time_label: "1:00 PM",
        status: "upcoming",
        detail: "Grab 67.5°C hot parcel at Hall Drop Hub with 4-digit OTP.",
      },
    ],
    restaurants: [
      {
        id: "exp-kfc-otroad",
        name: "KFC — OT Road Inda",
        cluster_id: "cluster-ot-road",
        cuisine: "Burgers, Fried Chicken, Rice Bowls",
        rating: 4.2,
        distance_km: 10.5,
        solo_eta_mins: 50,
        solo_arrival_c: 44.1,
        express_post_cook_mins: 22,
        express_arrival_c: 67.5,
        tags: ["10.5 km Anchor Cluster", "67.5°C Hot-Box vs 44.1°C Solo"],
        menu: [
          {
            id: "kfc-1",
            parent_id: "exp-kfc-otroad",
            name: "Classic Zinger Burger",
            price_inr: 209,
            is_veg: false,
            protein_g: 24,
            calories: 540,
            prep_mins: 8,
            tag: "Bestseller",
            popular: true,
          },
          {
            id: "kfc-2",
            parent_id: "exp-kfc-otroad",
            name: "Veg Zinger Burger",
            price_inr: 189,
            is_veg: true,
            protein_g: 14,
            calories: 480,
            prep_mins: 8,
            tag: "Veg Crunch",
            popular: true,
          },
        ],
      },
      {
        id: "exp-wowchina-otroad",
        name: "Wow! China — OT Road",
        cluster_id: "cluster-ot-road",
        cuisine: "Indo-Chinese Bowls & Momos",
        rating: 4.3,
        distance_km: 10.3,
        solo_eta_mins: 50,
        solo_arrival_c: 44.1,
        express_post_cook_mins: 22,
        express_arrival_c: 67.5,
        tags: ["≤350m Cluster", "Staggered KDS"],
        menu: [
          {
            id: "wow-1",
            parent_id: "exp-wowchina-otroad",
            name: "Chilli Paneer Hakka Noodle Bowl",
            price_inr: 199,
            is_veg: true,
            protein_g: 18,
            calories: 580,
            prep_mins: 9,
            tag: "Veg Bowl",
            popular: true,
          },
          {
            id: "wow-2",
            parent_id: "exp-wowchina-otroad",
            name: "Chicken Schezwan Rice Bowl",
            price_inr: 219,
            is_veg: false,
            protein_g: 25,
            calories: 610,
            prep_mins: 9,
            tag: "Bestseller",
            popular: true,
          },
        ],
      },
    ],
  },
  {
    id: "wave-night-1030pm",
    name: "10:30 PM Late Night Express",
    slot_key: "late_night",
    time_slot: "night",
    cluster_id: "cluster-malancha",
    cluster_name: "Malancha Road Anchor Cluster",
    distance_km: 11.8,
    cutoff_time: "9:50 PM",
    cutoff_countdown_secs: 840,
    cook_start_time: "9:55 PM",
    depart_time: "10:10 PM",
    eta_campus_point: "10:30 PM",
    rider_name: "Rohan B. (Hot-Box #07)",
    hot_box_id: "HBX-KGP-07",
    status: "open",
    orders_joined: 4,
    target_free_threshold: 15,
    max_capacity: 15,
    corridor_merged: false,
    corridor_partner_hall: null,
    current_fee_inr: 25,
    solo_fee_inr: 49,
    savings_per_student_inr: 24,
    next_tier_fee_inr: 15,
    orders_to_next_tier: 6,
    orders_to_free_delivery: 11,
    campus_streak_aligned: true,
    thermal: {
      cook_finish_c: 80,
      ambient_c: 24,
      express_post_cook_mins: 24,
      express_arrival_c: 66.5,
      solo_transit_mins: 52,
      solo_arrival_c: 43.3,
      temp_advantage_c: 23.2,
      hot_arrival_guaranteed: true,
      guarantee_badge: "Hot-Arrival Guarantee (≥60°C • Est. 66.5°C)",
      curve: buildCurve(24, 52, 80, 24),
    },
    timeline: [
      {
        step: 1,
        label: "Order Cut-Off",
        time_label: "9:50 PM",
        status: "active",
        detail: "4/15 joined (break-even n*=4 hit; T-15m Corridor Merge ready for LBS + MMM).",
      },
      {
        step: 2,
        label: "Cook-to-Depart Sync",
        time_label: "9:55 PM",
        status: "upcoming",
        detail: "Final town kitchens fire batch orders together.",
      },
      {
        step: 3,
        label: "Insulated Hot-Box Dispatch",
        time_label: "10:10 PM",
        status: "upcoming",
        detail: "1 rider • Dedicated late-night insulated wave to Campus Points.",
      },
      {
        step: 4,
        label: "Campus Point OTP Drop",
        time_label: "10:30 PM",
        status: "upcoming",
        detail: "Collect hot 66.5°C parcel at Hall Night Canteen counter with 4-digit OTP.",
      },
    ],
    restaurants: [
      {
        id: "exp-burgerpoint-malancha",
        name: "Burger Point — Malancha Road",
        cluster_id: "cluster-malancha",
        cuisine: "Gourmet Burgers, Wraps & Fries",
        rating: 4.3,
        distance_km: 11.8,
        solo_eta_mins: 52,
        solo_arrival_c: 43.3,
        express_post_cook_mins: 24,
        express_arrival_c: 66.5,
        tags: ["11.8 km Late-Night Grill", "66.5°C Hot Arrival"],
        menu: [
          {
            id: "bp-1",
            parent_id: "exp-burgerpoint-malancha",
            name: "Crispy Double Chicken Burger",
            price_inr: 175,
            is_veg: false,
            protein_g: 29,
            calories: 590,
            prep_mins: 8,
            tag: "Late-Night Hit",
            popular: true,
          },
          {
            id: "bp-2",
            parent_id: "exp-burgerpoint-malancha",
            name: "Loaded Paneer Makhani Burger",
            price_inr: 155,
            is_veg: true,
            protein_g: 18,
            calories: 520,
            prep_mins: 8,
            tag: "Veg Crunch",
            popular: true,
          },
        ],
      },
      {
        id: "exp-baskin-malancha",
        name: "Baskin Robbins — Malancha Road",
        cluster_id: "cluster-malancha",
        cuisine: "Ice Creams & Sundaes (Cold-Pack Compartment)",
        rating: 4.5,
        distance_km: 11.9,
        solo_eta_mins: 52,
        solo_arrival_c: 43.3,
        express_post_cook_mins: 24,
        express_arrival_c: 66.5,
        tags: ["Dual-Zone Dry-Ice Pack", "Birthday Treat"],
        menu: [
          {
            id: "br-1",
            parent_id: "exp-baskin-malancha",
            name: "Mississippi Mud Mini Tub",
            price_inr: 195,
            is_veg: true,
            protein_g: 5,
            calories: 380,
            prep_mins: 3,
            tag: "Bestseller",
            popular: true,
          },
        ],
      },
    ],
  },
];

export const MOCK_OUTLETS: CampusOutlet[] = [
  {
    id: "eats-tikka",
    name: "Tikka Complex (KGP Classic)",
    category: "Rolls • Maggi • Cold Coffee",
    location_label: "Near Main Building & Nalanda Walk",
    hall_id: null,
    open_hours: "8:00 AM – 10:00 PM",
    time_slots: ["day", "evening"],
    walk_in_queue_mins: 22,
    preorder_pickup_mins: 4,
    time_saved_mins: 18,
    rating: 4.6,
    is_night_canteen: false,
    supports_cross_hall_drop: false,
    badge: "Skip 22m Break Rush",
    menu: [
      {
        id: "tik-1",
        parent_id: "eats-tikka",
        name: "Double Paneer Tikka Roll",
        price_inr: 75,
        is_veg: true,
        protein_g: 18,
        calories: 440,
        prep_mins: 5,
        tag: "KGP Icon",
        popular: true,
      },
      {
        id: "tik-2",
        parent_id: "eats-tikka",
        name: "Cheese Butter Masala Maggi + Cold Coffee",
        price_inr: 95,
        is_veg: true,
        protein_g: 11,
        calories: 490,
        prep_mins: 6,
        tag: "Class-Break Combo",
        popular: true,
      },
      {
        id: "tik-3",
        parent_id: "eats-tikka",
        name: "Double Egg Chicken Roll",
        price_inr: 90,
        is_veg: false,
        protein_g: 27,
        calories: 510,
        prep_mins: 6,
        tag: "High Protein",
        popular: true,
      },
    ],
  },
  {
    id: "eats-nescafe-nalanda",
    name: "Nescafe Nalanda Kiosk",
    category: "Coffee • Sandwiches • Quick Bites",
    location_label: "Nalanda Academic Complex",
    hall_id: null,
    open_hours: "8:30 AM – 8:30 PM",
    time_slots: ["day", "evening"],
    walk_in_queue_mins: 19,
    preorder_pickup_mins: 3,
    time_saved_mins: 16,
    rating: 4.4,
    is_night_canteen: false,
    supports_cross_hall_drop: false,
    badge: "Right Outside Lecture Hall",
    menu: [
      {
        id: "nes-1",
        parent_id: "eats-nescafe-nalanda",
        name: "Iced Frappe + Grilled Paneer Sandwich",
        price_inr: 125,
        is_veg: true,
        protein_g: 16,
        calories: 430,
        prep_mins: 4,
        tag: "Pre-Lab Fuel",
        popular: true,
      },
      {
        id: "nes-2",
        parent_id: "eats-nescafe-nalanda",
        name: "Cappuccino + Corn Cheese Toastie",
        price_inr: 110,
        is_veg: true,
        protein_g: 12,
        calories: 380,
        prep_mins: 4,
        tag: "Fast Pickup",
        popular: false,
      },
    ],
  },
  {
    id: "eats-techm",
    name: "Tech Market Dosa & Chai Corner",
    category: "South Indian • Thalis • Snacks",
    location_label: "Tech Market (Technology Market)",
    hall_id: null,
    open_hours: "7:30 AM – 9:30 PM",
    time_slots: ["day", "evening"],
    walk_in_queue_mins: 18,
    preorder_pickup_mins: 5,
    time_saved_mins: 13,
    rating: 4.5,
    is_night_canteen: false,
    supports_cross_hall_drop: true,
    badge: "Under ₹120 Meals",
    menu: [
      {
        id: "tm-1",
        parent_id: "eats-techm",
        name: "Paneer Masala Dosa + Filter Coffee",
        price_inr: 105,
        is_veg: true,
        protein_g: 17,
        calories: 480,
        prep_mins: 6,
        tag: "Bestseller",
        popular: true,
      },
      {
        id: "tm-2",
        parent_id: "eats-techm",
        name: "Chole Bhature Plate (2 pcs)",
        price_inr: 80,
        is_veg: true,
        protein_g: 14,
        calories: 620,
        prep_mins: 5,
        tag: "Campus Classic",
        popular: true,
      },
    ],
  },
  {
    id: "eats-pfc",
    name: "PFC (Pan Loop Food Court)",
    category: "North Indian • Bowls • Shakes",
    location_label: "Pan Loop Road",
    hall_id: null,
    open_hours: "11:00 AM – 11:00 PM",
    time_slots: ["day", "evening"],
    walk_in_queue_mins: 24,
    preorder_pickup_mins: 6,
    time_saved_mins: 18,
    rating: 4.3,
    is_night_canteen: false,
    supports_cross_hall_drop: true,
    badge: "18m Queue Saved",
    menu: [
      {
        id: "pfc-1",
        parent_id: "eats-pfc",
        name: "Paneer Tikka Rice Bowl",
        price_inr: 145,
        is_veg: true,
        protein_g: 23,
        calories: 560,
        prep_mins: 8,
        tag: "High Protein",
        popular: true,
      },
      {
        id: "pfc-2",
        parent_id: "eats-pfc",
        name: "Chicken Schezwan Fried Rice",
        price_inr: 155,
        is_veg: false,
        protein_g: 28,
        calories: 640,
        prep_mins: 8,
        tag: "Evening Hit",
        popular: true,
      },
    ],
  },
  {
    id: "eats-nc-llr",
    name: "LLR Hall Night Canteen",
    category: "Parathas • Egg Bhurji • Chai",
    location_label: "LLR Hall Ground Floor",
    hall_id: "llr",
    open_hours: "10:00 PM – 3:00 AM",
    time_slots: ["night", "evening"],
    walk_in_queue_mins: 26,
    preorder_pickup_mins: 5,
    time_saved_mins: 21,
    rating: 4.7,
    is_night_canteen: true,
    supports_cross_hall_drop: true,
    badge: "Iconic KGP Night Canteen",
    menu: [
      {
        id: "llr-1",
        parent_id: "eats-nc-llr",
        name: "4-Egg Cheese Bhurji + 2 Tawa Parathas",
        price_inr: 130,
        is_veg: false,
        protein_g: 31,
        calories: 590,
        prep_mins: 7,
        tag: "1 AM High Protein",
        popular: true,
      },
      {
        id: "llr-2",
        parent_id: "eats-nc-llr",
        name: "Double Aloo Cheese Paratha + Curd",
        price_inr: 95,
        is_veg: true,
        protein_g: 15,
        calories: 540,
        prep_mins: 7,
        tag: "Midnight Classic",
        popular: true,
      },
    ],
  },
  {
    id: "eats-nc-patel",
    name: "Patel Hall Night Canteen",
    category: "Grilled Sandwiches • Paneer • Shakes",
    location_label: "Patel Hall Mess Wing",
    hall_id: "patel",
    open_hours: "10:00 PM – 3:00 AM",
    time_slots: ["night"],
    walk_in_queue_mins: 23,
    preorder_pickup_mins: 4,
    time_saved_mins: 19,
    rating: 4.6,
    is_night_canteen: true,
    supports_cross_hall_drop: true,
    badge: "Cross-Hall Wave Drop",
    menu: [
      {
        id: "pat-1",
        parent_id: "eats-nc-patel",
        name: "High-Protein Paneer Bhurji Bowl (200g)",
        price_inr: 145,
        is_veg: true,
        protein_g: 34,
        calories: 520,
        prep_mins: 6,
        tag: "Gym Bro Fav",
        popular: true,
      },
      {
        id: "pat-2",
        parent_id: "eats-nc-patel",
        name: "Oreo Thick Shake + Peri Peri Fries",
        price_inr: 120,
        is_veg: true,
        protein_g: 10,
        calories: 580,
        prep_mins: 5,
        tag: "Bestseller",
        popular: true,
      },
    ],
  },
  {
    id: "eats-nc-azad",
    name: "Azad Hall Night Canteen",
    category: "Chicken Rolls • Fried Rice • Omelettes",
    location_label: "Azad Hall Courtyard",
    hall_id: "azad",
    open_hours: "10:00 PM – 3:00 AM",
    time_slots: ["night"],
    walk_in_queue_mins: 21,
    preorder_pickup_mins: 5,
    time_saved_mins: 16,
    rating: 4.6,
    is_night_canteen: true,
    supports_cross_hall_drop: true,
    badge: "Open till 3 AM",
    menu: [
      {
        id: "azd-1",
        parent_id: "eats-nc-azad",
        name: "Triple-Egg Chicken Omelette Roll",
        price_inr: 115,
        is_veg: false,
        protein_g: 35,
        calories: 530,
        prep_mins: 6,
        tag: "35g Protein",
        popular: true,
      },
      {
        id: "azd-2",
        parent_id: "eats-nc-azad",
        name: "Chilli Garlic Egg Fried Rice",
        price_inr: 110,
        is_veg: false,
        protein_g: 22,
        calories: 610,
        prep_mins: 7,
        tag: "Midnight Hit",
        popular: true,
      },
    ],
  },
  {
    id: "eats-chhedis",
    name: "Chhedi's (Puri Gate Classic)",
    category: "Bournvita • Toast • Masala Omelette",
    location_label: "Puri Gate / Scholars' Ave",
    hall_id: null,
    open_hours: "9:30 PM – 3:30 AM",
    time_slots: ["night"],
    walk_in_queue_mins: 28,
    preorder_pickup_mins: 5,
    time_saved_mins: 23,
    rating: 4.8,
    is_night_canteen: true,
    supports_cross_hall_drop: true,
    badge: "KGP Legend • Skip Queue",
    menu: [
      {
        id: "chh-1",
        parent_id: "eats-chhedis",
        name: "Chhedi's Special Bread Omelette + Hot Bournvita",
        price_inr: 85,
        is_veg: false,
        protein_g: 19,
        calories: 430,
        prep_mins: 5,
        tag: "Legendary",
        popular: true,
      },
      {
        id: "chh-2",
        parent_id: "eats-chhedis",
        name: "Cheese Chilli Toast + Adrak Chai",
        price_inr: 70,
        is_veg: true,
        protein_g: 11,
        calories: 380,
        prep_mins: 4,
        tag: "Zero Queue",
        popular: true,
      },
    ],
  },
];

const INITIAL_ORDERS: CampusOrder[] = [
  {
    id: "ord-sim-101",
    order_type: "express_wave",
    hall_id: "lbs",
    hall_code: "LBS",
    campus_point_name: "LBS Hall Night Canteen & Drop Hub",
    wave_id: "wave-dinner-730pm",
    wave_name: "8:00 PM Dinner Express (Hall Pickup)",
    outlet_id: null,
    outlet_name: "Pizza Hut — Medinipur Side",
    student_name: "Rohan Verma",
    student_roll: "22EE10018",
    items: [
      {
        item_id: "ph-1",
        name: "Farmhouse Pan Pizza (Medium)",
        quantity: 1,
        price_inr: 349,
        restaurant_name: "Pizza Hut — Medinipur Side",
        is_veg: true,
      },
    ],
    instamart_addons: [
      { item_id: "im-coke-750", name: "Coca-Cola 750ml Chilled", quantity: 1, price_inr: 45 },
    ],
    subtotal_inr: 394,
    delivery_fee_inr: 25,
    savings_inr: 24,
    total_inr: 419,
    pickup_slot: null,
    delivery_mode: "campus_point_otp",
    pickup_otp: "4829",
    status: "confirmed",
    estimated_arrival_c: 65.1,
    handoff_fee_inr: 5,
    created_at: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    handed_off_at: null,
    rating_temp: null,
    rating_wait_mins: null,
    source: "campus_mode_sim",
  },
  {
    id: "ord-sim-102",
    order_type: "express_wave",
    hall_id: "lbs",
    hall_code: "LBS",
    campus_point_name: "LBS Hall Night Canteen & Drop Hub",
    wave_id: "wave-dinner-730pm",
    wave_name: "8:00 PM Dinner Express (Hall Pickup)",
    outlet_id: null,
    outlet_name: "Medinipur Biryani House",
    student_name: "Ananya Sen",
    student_roll: "23CS30011",
    items: [
      {
        item_id: "mbh-2",
        name: "Kolkata Chicken Dum Biryani",
        quantity: 1,
        price_inr: 235,
        restaurant_name: "Medinipur Biryani House",
        is_veg: false,
      },
    ],
    instamart_addons: [],
    subtotal_inr: 235,
    delivery_fee_inr: 25,
    savings_inr: 24,
    total_inr: 260,
    pickup_slot: null,
    delivery_mode: "campus_point_otp",
    pickup_otp: "7315",
    status: "handed_off",
    estimated_arrival_c: 65.1,
    handoff_fee_inr: 5,
    created_at: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    handed_off_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    rating_temp: null,
    rating_wait_mins: null,
    source: "campus_mode_sim",
  },
  {
    id: "ord-sim-201",
    order_type: "campus_eats",
    hall_id: "lbs",
    hall_code: "LBS",
    campus_point_name: "LBS Hall Night Canteen & Drop Hub",
    wave_id: null,
    wave_name: null,
    outlet_id: "eats-tikka",
    outlet_name: "Tikka Complex (KGP Classic)",
    student_name: "Devansh Patel",
    student_roll: "22ME10054",
    items: [
      { item_id: "tik-1", name: "Double Paneer Tikka Roll", quantity: 2, price_inr: 75, is_veg: true },
    ],
    instamart_addons: [],
    subtotal_inr: 150,
    delivery_fee_inr: 0,
    savings_inr: 18,
    total_inr: 150,
    pickup_slot: "12:00 PM Nalanda Break",
    delivery_mode: "skip_queue_pickup",
    pickup_otp: "9104",
    status: "queued",
    estimated_arrival_c: 71.0,
    handoff_fee_inr: 0,
    created_at: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
    handed_off_at: null,
    rating_temp: null,
    rating_wait_mins: null,
    source: "campus_mode_sim",
  },
  {
    id: "ord-sim-202",
    order_type: "campus_eats",
    hall_id: "lbs",
    hall_code: "LBS",
    campus_point_name: "LBS Hall Night Canteen & Drop Hub",
    wave_id: null,
    wave_name: null,
    outlet_id: "eats-nc-llr",
    outlet_name: "LLR Hall Night Canteen",
    student_name: "Kabir Roy",
    student_roll: "21EC10009",
    items: [
      {
        item_id: "llr-1",
        name: "4-Egg Cheese Bhurji + 2 Tawa Parathas",
        quantity: 1,
        price_inr: 130,
        is_veg: false,
      },
    ],
    instamart_addons: [],
    subtotal_inr: 130,
    delivery_fee_inr: 0,
    savings_inr: 21,
    total_inr: 130,
    pickup_slot: "Immediate Pickup",
    delivery_mode: "skip_queue_pickup",
    pickup_otp: "6248",
    status: "preparing",
    estimated_arrival_c: 72.0,
    handoff_fee_inr: 0,
    created_at: new Date(Date.now() - 8 * 60 * 1000).toISOString(),
    handed_off_at: null,
    rating_temp: null,
    rating_wait_mins: null,
    source: "campus_mode_sim",
  },
];

// Stateful in-memory offline simulation store (used ONLY if backend is unreachable)
const offlineState = {
  waves: JSON.parse(JSON.stringify(INITIAL_WAVES)) as ExpressWave[],
  orders: JSON.parse(JSON.stringify(INITIAL_ORDERS)) as CampusOrder[],
};

export function mockHealth(): HealthResponse {
  return {
    status: "degraded",
    service: "swiggy-campus-mode-offline-sim",
    timestamp: new Date().toISOString(),
    gemini: {
      configured: false,
      ready: false,
      model: "gemini-3.1-flash-lite",
      mode: "offline_fallback",
      note: "Backend offline — using built-in Campus Mode simulator.",
    },
    swiggy_mcp: {
      authenticated: false,
      client_registered: false,
      redirect_uri: "http://localhost:3000/callback",
      expires_at: null,
      blocked_tools: ["place_food_order", "checkout", "confirm_order"],
    },
    db: {
      ready: true,
      halls_count: MOCK_HALLS.length,
      eats_count: MOCK_OUTLETS.length,
      waves_count: offlineState.waves.length,
    },
  };
}

export function mockAuthStatus(): SwiggyAuthStatusResponse {
  return {
    authenticated: false,
    client_registered: false,
    redirect_uri: "http://localhost:3000/callback",
    expires_at: null,
    scopes: ["mcp:tools", "mcp:resources", "mcp:prompts"],
    session_ids: {},
    blocked_tools: ["place_food_order", "checkout", "confirm_order"],
    last_error: "Backend API not reachable at configured NEXT_PUBLIC_API_URL.",
  };
}

export function mockHalls(): HallsResponse {
  return {
    halls: MOCK_HALLS,
    default_hall_id: "lbs",
    source: "campus_mode_sim",
  };
}

export function mockEats(timeSlot: TimeSlot, hallId: string): CampusEatsResponse {
  const filtered = MOCK_OUTLETS.filter((o) => o.time_slots.includes(timeSlot));
  return {
    time_slot: timeSlot,
    hall_id: hallId,
    outlets: filtered.length > 0 ? filtered : MOCK_OUTLETS,
    break_slots: timeSlot === "evening" ? MOCK_EVENING_SLOTS : MOCK_BREAK_SLOTS,
    instamart_addons: MOCK_INSTAMART_ADDONS,
    source: "campus_mode_sim",
  };
}

export function mockWaves(hallId: string, timeSlot?: TimeSlot): ExpressWavesResponse {
  const hall = MOCK_HALLS.find((h) => h.id === hallId) ?? MOCK_HALLS[0];
  const waves = [...offlineState.waves];
  if (timeSlot) {
    waves.sort((a, b) => (a.time_slot === timeSlot ? -1 : b.time_slot === timeSlot ? 1 : 0));
  }
  return {
    hall_id: hall.id,
    hall,
    waves,
    fee_tiers: MOCK_FEE_TIERS,
    instamart_addons: MOCK_INSTAMART_ADDONS,
    source: "campus_mode_sim",
  };
}

export function mockJoinWave(waveId: string, req: JoinWaveRequest): JoinWaveResponse {
  const wave = offlineState.waves.find((w) => w.id === waveId) ?? offlineState.waves[0];
  const hall = MOCK_HALLS.find((h) => h.id === req.hall_id) ?? MOCK_HALLS[0];
  const prevFee = wave.current_fee_inr;
  wave.orders_joined = Math.min(wave.max_capacity, wave.orders_joined + 1);
  const tier = computeWaveFee(wave.orders_joined);
  wave.current_fee_inr = tier.fee;
  wave.next_tier_fee_inr = tier.nextFee;
  wave.orders_to_next_tier = tier.toNext;
  wave.orders_to_free_delivery = tier.toFree;
  wave.savings_per_student_inr = wave.solo_fee_inr - wave.current_fee_inr;

  const subtotal =
    req.items.reduce((s, i) => s + i.price_inr * i.quantity, 0) +
    req.instamart_addons.reduce((s, i) => s + i.price_inr * i.quantity, 0);
  const otp = String(Math.floor(1000 + Math.random() * 9000));
  const order: CampusOrder = {
    id: `ord-wave-${Date.now().toString().slice(-4)}`,
    order_type: "express_wave",
    hall_id: hall.id,
    hall_code: hall.code,
    campus_point_name: hall.campus_point_name,
    wave_id: wave.id,
    wave_name: wave.name,
    outlet_id: null,
    outlet_name: req.items[0]?.restaurant_name || wave.restaurants[0]?.name || "Campus Express",
    student_name: req.student_name,
    student_roll: req.student_roll,
    items: req.items,
    instamart_addons: req.instamart_addons,
    subtotal_inr: subtotal,
    delivery_fee_inr: wave.current_fee_inr,
    savings_inr: wave.solo_fee_inr - wave.current_fee_inr,
    total_inr: subtotal + wave.current_fee_inr,
    pickup_slot: null,
    delivery_mode: "campus_point_otp",
    pickup_otp: otp,
    status: wave.status === "arrived" ? "arrived_at_hub" : "confirmed",
    estimated_arrival_c: wave.thermal.express_arrival_c,
    handoff_fee_inr: hall.handoff_fee_inr,
    created_at: new Date().toISOString(),
    handed_off_at: null,
    source: "campus_mode_sim",
  };
  offlineState.orders.unshift(order);

  return {
    order,
    updated_wave: { ...wave },
    fee_drop_triggered: wave.current_fee_inr < prevFee,
    previous_fee_inr: prevFee,
    new_fee_inr: wave.current_fee_inr,
    disclaimer:
      "Simulated Campus Express order confirmed (offline mode). No real Swiggy COD order was placed.",
    source: "campus_mode_sim",
  };
}

export function mockPlaceEatsOrder(req: CampusEatsOrderRequest): CampusEatsOrderResponse {
  const hall = MOCK_HALLS.find((h) => h.id === req.hall_id) ?? MOCK_HALLS[0];
  const outlet = MOCK_OUTLETS.find((o) => o.id === req.outlet_id) ?? MOCK_OUTLETS[0];
  const subtotal =
    req.items.reduce((s, i) => s + i.price_inr * i.quantity, 0) +
    req.instamart_addons.reduce((s, i) => s + i.price_inr * i.quantity, 0);
  const fee = req.delivery_mode === "cross_hall_drop" ? 10 : 0;
  const otp = String(Math.floor(1000 + Math.random() * 9000));

  const order: CampusOrder = {
    id: `ord-eats-${Date.now().toString().slice(-4)}`,
    order_type: "campus_eats",
    hall_id: hall.id,
    hall_code: hall.code,
    campus_point_name: hall.campus_point_name,
    wave_id: null,
    wave_name: null,
    outlet_id: outlet.id,
    outlet_name: outlet.name,
    student_name: req.student_name,
    student_roll: req.student_roll,
    items: req.items,
    instamart_addons: req.instamart_addons,
    subtotal_inr: subtotal,
    delivery_fee_inr: fee,
    savings_inr: outlet.time_saved_mins,
    total_inr: subtotal + fee,
    pickup_slot: req.pickup_slot,
    delivery_mode: req.delivery_mode,
    pickup_otp: otp,
    status: "queued",
    estimated_arrival_c: 72,
    handoff_fee_inr: 0,
    created_at: new Date().toISOString(),
    handed_off_at: null,
    source: "campus_mode_sim",
  };
  offlineState.orders.unshift(order);

  return {
    order,
    estimated_ready_mins: outlet.preorder_pickup_mins,
    time_saved_mins: outlet.time_saved_mins,
    disclaimer: "Simulated Campus Eats pre-order confirmed (offline mode).",
    source: "campus_mode_sim",
  };
}

export function mockConsole(hallId: string): CampusPointConsoleResponse {
  const hall = MOCK_HALLS.find((h) => h.id === hallId) ?? MOCK_HALLS[0];
  const hallWaveOrders = offlineState.orders.filter(
    (o) => o.order_type === "express_wave" && (o.hall_id === hall.id || hall.id === "lbs")
  );
  const hallEatsOrders = offlineState.orders.filter((o) => o.order_type === "campus_eats");
  const verifiedCount = hallWaveOrders.filter((o) => o.status === "handed_off").length;
  const pendingCount = hallWaveOrders.filter((o) => o.status !== "handed_off").length;

  return {
    hall,
    incoming_waves: offlineState.waves.map((w) => {
      const ordersForWave = hallWaveOrders.filter((o) => o.wave_id === w.id);
      return {
        wave_id: w.id,
        wave_name: w.name,
        cluster_name: w.cluster_name,
        eta_campus_point: w.eta_campus_point,
        rider_name: w.rider_name,
        hot_box_id: w.hot_box_id,
        status: w.status,
        total_parcels_for_hall: Math.max(ordersForWave.length, 4),
        total_wave_orders: w.orders_joined,
        verified_count: ordersForWave.filter((o) => o.status === "handed_off").length,
        expected_arrival_c: w.thermal.express_arrival_c,
      };
    }),
    wave_orders: hallWaveOrders,
    eats_orders: hallEatsOrders,
    stats: {
      total_parcels_today: hallWaveOrders.length + 12,
      verified_handoffs: verifiedCount + 5,
      pending_handoffs: pendingCount,
      handoff_earnings_inr: (verifiedCount + 5) * hall.handoff_fee_inr,
      handoff_fee_per_parcel_inr: hall.handoff_fee_inr,
      active_eats_queue: hallEatsOrders.filter((o) => o.status !== "handed_off").length,
    },
    source: "campus_mode_sim",
  };
}

export function mockWaveArrive(waveId: string): WaveArriveResponse {
  const wave = offlineState.waves.find((w) => w.id === waveId) ?? offlineState.waves[0];
  wave.status = "arrived";
  const updated: CampusOrder[] = [];
  for (const ord of offlineState.orders) {
    if (ord.wave_id === wave.id && ord.status !== "handed_off") {
      ord.status = "arrived_at_hub";
      updated.push(ord);
    }
  }
  return {
    wave_id: wave.id,
    status: "arrived",
    arrived_at: new Date().toISOString(),
    measured_temp_c: wave.thermal.express_arrival_c,
    orders_ready_count: updated.length,
    orders: updated,
    source: "campus_mode_sim",
  };
}

export function mockUpdateOrderStatus(orderId: string, status: OrderStatus): { order: CampusOrder; source: "campus_mode_sim" } {
  const ord = offlineState.orders.find((o) => o.id === orderId) ?? offlineState.orders[0];
  ord.status = status;
  if (status === "handed_off") {
    ord.handed_off_at = new Date().toISOString();
  }
  return { order: { ...ord }, source: "campus_mode_sim" };
}

export function mockVerifyOtp(otp: string, orderId?: string, hallId?: string): VerifyOtpResponse {
  const match = offlineState.orders.find(
    (o) =>
      o.pickup_otp === otp.trim() &&
      o.status !== "handed_off" &&
      (!orderId || o.id === orderId)
  );
  if (!match) {
    throw new Error("Invalid OTP or order already handed off.");
  }
  match.status = "handed_off";
  match.handed_off_at = new Date().toISOString();
  const hall = MOCK_HALLS.find((h) => h.id === (hallId || match.hall_id)) ?? MOCK_HALLS[0];
  const verifiedTotal =
    offlineState.orders.filter((o) => o.order_type === "express_wave" && o.status === "handed_off")
      .length + 5;
  return {
    verified: true,
    order: { ...match },
    handoff_fee_credited_inr: hall.handoff_fee_inr,
    hall_total_earnings_inr: verifiedTotal * hall.handoff_fee_inr,
    message: `OTP verified! Parcel handed off and ₹${hall.handoff_fee_inr} credited to ${hall.campus_point_name}.`,
    source: "campus_mode_sim",
  };
}

export function mockCorridorMerge(waveId: string, hallId: string): CorridorMergeResponse {
  const wave = offlineState.waves.find((w) => w.id === waveId) ?? offlineState.waves[0];
  const hall = MOCK_HALLS.find((h) => h.id === hallId) ?? MOCK_HALLS[0];
  const partnerMap: Record<string, string> = {
    lbs: "MMM",
    mmm: "LBS",
    snig: "MT",
    mt: "SNIG",
    patel: "Azad",
    azad: "Patel",
    nehru: "LLR",
    llr: "Nehru",
    rp: "BRH",
    brh: "RP",
  };
  const partnerCode = partnerMap[hall.id] ?? "MMM";
  const corridorLabel = `${hall.code} + ${partnerCode}`;
  const prevOrders = wave.orders_joined;
  const prevFee = wave.current_fee_inr;
  const worstCaseC = Number(
    (
      wave.thermal.ambient_c +
      (wave.thermal.cook_finish_c - wave.thermal.ambient_c) *
        Math.exp(-0.0115 * (wave.thermal.express_post_cook_mins + 3))
    ).toFixed(1)
  );

  if (wave.corridor_merged) {
    return {
      merged: true,
      already_merged: true,
      wave: { ...wave },
      corridor_label: corridorLabel,
      partner_hall_code: wave.corridor_partner_hall || partnerCode,
      previous_orders: prevOrders,
      new_orders: prevOrders,
      previous_fee_inr: prevFee,
      new_fee_inr: prevFee,
      worst_case_stop1_temp_c: worstCaseC,
      cancellation_sla: "0% cancellations",
      message: `${corridorLabel} corridor already merged (${prevOrders}/15 • ₹${prevFee} fee • ${worstCaseC}°C Stop #1).`,
      source: "campus_mode_sim",
    };
  }

  wave.orders_joined = Math.max(prevOrders + 7, 11);
  wave.corridor_merged = true;
  wave.corridor_partner_hall = partnerCode;
  const tier = computeWaveFee(wave.orders_joined);
  wave.current_fee_inr = tier.fee;
  wave.next_tier_fee_inr = tier.nextFee;
  wave.orders_to_next_tier = tier.toNext;
  wave.orders_to_free_delivery = tier.toFree;
  wave.savings_per_student_inr = wave.solo_fee_inr - wave.current_fee_inr;

  return {
    merged: true,
    already_merged: false,
    wave: { ...wave },
    corridor_label: corridorLabel,
    partner_hall_code: partnerCode,
    previous_orders: prevOrders,
    new_orders: wave.orders_joined,
    previous_fee_inr: prevFee,
    new_fee_inr: wave.current_fee_inr,
    worst_case_stop1_temp_c: worstCaseC,
    cancellation_sla: "0% cancellations",
    message: `T-15m Corridor Merge (${corridorLabel}): pooled ${prevOrders}→${wave.orders_joined}/15, dropped fee ₹${prevFee}→₹${wave.current_fee_inr} (2-stop curfew-safe drop, ${worstCaseC}°C > 60°C).`,
    source: "campus_mode_sim",
  };
}

export function mockRateHandoff(
  orderId: string,
  ratingTemp: "hot" | "warm" | "cold",
  waitMins?: number
): RateHandoffResponse {
  const match = offlineState.orders.find((o) => o.id === orderId) ?? offlineState.orders[0];
  match.rating_temp = ratingTemp;
  match.rating_wait_mins = waitMins ?? 1;
  const rated = offlineState.orders.filter((o) => Boolean(o.rating_temp));
  const hotCount = rated.filter((o) => o.rating_temp === "hot").length;
  return {
    order: { ...match },
    total_ratings_count: rated.length,
    hot_ratings_count: hotCount,
    live_hot_rating_pct: rated.length > 0 ? Math.round((hotCount / rated.length) * 1000) / 10 : 0,
    source: "campus_mode_sim",
  };
}

export function mockResetDemo(): {
  reset: boolean;
  message: string;
  source: "campus_mode_sim";
} {
  offlineState.waves = JSON.parse(JSON.stringify(INITIAL_WAVES)) as ExpressWave[];
  offlineState.orders = JSON.parse(JSON.stringify(INITIAL_ORDERS)) as CampusOrder[];
  return {
    reset: true,
    message:
      "Offline demo state reset cleanly: 8 PM Dinner Wave at 9/15, 10:30 PM Night Wave at 4/15, fresh OTPs & telemetry.",
    source: "campus_mode_sim",
  };
}

export function mockOpsSummary(): OpsSummaryResponse {
  const waveOrders = offlineState.orders.filter((o) => o.order_type === "express_wave");
  const eatsOrders = offlineState.orders.filter((o) => o.order_type === "campus_eats");
  const verified = offlineState.orders.filter((o) => o.status === "handed_off").length;
  const rated = offlineState.orders.filter((o) => Boolean(o.rating_temp));
  const hotCount = rated.filter((o) => o.rating_temp === "hot").length;
  const avgFill = Math.round(
    (offlineState.waves.reduce((s, w) => s + w.orders_joined / Math.max(1, w.max_capacity), 0) /
      offlineState.waves.length) *
      1000
  ) / 10;

  return {
    is_modeled: true,
    source: "campus_mode_sim",
    disclaimer:
      "Modeled IIT Kharagpur pilot economics (R=₹180, H=₹5, S=₹60 illustrative) — reconcile delivery & hub operating costs with Swiggy disclosed financials before production rollout.",
    live_prototype_metrics: {
      total_wave_orders: waveOrders.length,
      total_eats_orders: eatsOrders.length,
      verified_handoffs: verified,
      live_canteen_earnings_inr: verified * 5,
      active_waves_count: offlineState.waves.length,
      avg_wave_fill_pct: avgFill,
      total_ratings_count: rated.length,
      hot_ratings_count: hotCount,
      live_hot_rating_pct: rated.length > 0 ? Math.round((hotCount / rated.length) * 1000) / 10 : null,
    },
    pilot_spec: {
      halls_count: 4,
      daily_slots: 2,
      campuses_screened: 50,
      framing: "Extends Swiggy Eco Saver with fixed departures + shared hall Campus Points",
      phase1_monthly_canteen_range_inr: "₹10.4k–₹13k/mo",
      full_kgp_halls_count: 10,
      full_kgp_daily_slots: 3,
      full_kgp_monthly_canteen_range_inr: "₹36.4k–₹42k/mo",
    },
    breakeven_model: {
      formula: "Smallest integer n where R/n + H < S",
      default_inputs: {
        run_cost_R_inr: 180,
        handoff_fee_H_inr: 5,
        solo_trip_cost_S_inr: 60,
        min_orders_n: 4,
      },
      disclaimer:
        "Illustrative route inputs (R=₹180, H=₹5, S=₹60) — replace with Swiggy disclosures / local quotes",
      is_modeled: true,
    },
    modeled_pilot_kpis: {
      is_modeled: true,
      campus_name: "Phase 1: 4 KGP Pilot Halls (2 Slots) → Full KGP: 10 Core Halls",
      addressable_students: 16000,
      avg_wave_fill_pct: Math.max(avgFill, 74.0),
      rider_trips_saved_pct: 88.5,
      rider_trips_saved_daily: 246,
      on_time_hot_pct: 94.2,
      solo_baseline_hot_pct: 31.0,
      avg_express_arrival_c: 65.1,
      avg_solo_arrival_c: 42.5,
      monthly_canteen_handoff_revenue_inr: 13000,
      full_kgp_monthly_canteen_revenue_inr: 42000,
      per_order_delivery_cost_solo_inr: 60,
      per_order_delivery_cost_express_inr: 20,
      contribution_margin_lift_inr: 40,
    },
    wave_breakdown: offlineState.waves.map((w) => ({
      wave_id: w.id,
      name: w.name,
      cluster_name: w.cluster_name,
      orders_joined: w.orders_joined,
      max_capacity: w.max_capacity,
      fill_pct: Math.round((w.orders_joined / Math.max(1, w.max_capacity)) * 1000) / 10,
      current_fee_inr: w.current_fee_inr,
      rider_trips_saved: Math.max(0, w.orders_joined - 1),
      express_arrival_c: w.thermal.express_arrival_c,
      status: w.status,
    })),
    unit_economics_comparison: [
      {
        metric: "Fulfillment Cost / Order (R/n + H)",
        solo_delivery: "₹60 / order (1:1 run)",
        campus_express: "₹20 / order @ n=12 (₹15 run + ₹5 H)",
        delta_label: "-67% cost (incl. H)",
        is_modeled: true,
      },
      {
        metric: "8 PM Arrival Temp (Newton T₀=80°C)",
        solo_delivery: "42.5°C (Cold • 54m solo)",
        campus_express: "65.1°C (Hot • 27m post-cook)",
        delta_label: "+22.6°C hotter",
        is_modeled: true,
      },
      {
        metric: "Student Delivery Fee (Retroactive)",
        solo_delivery: "₹49 (or Unserviceable)",
        campus_express: "₹25 cap → ₹15 (10+) → ₹0 (15+)",
        delta_label: "Up to 100% saved",
        is_modeled: true,
      },
      {
        metric: "Hall Night Canteen Earnings (+₹5/drop)",
        solo_delivery: "₹0 (Completely offline)",
        campus_express:
          "Phase 1 (4 halls): ₹10.4k–₹13k/mo • Full KGP (10 halls): ₹36.4k–₹42k/mo",
        delta_label: "₹2.6k–₹4.2k/hall/mo",
        is_modeled: true,
      },
    ],
  };
}

export function mockConcierge(message: string, hallId: string, timeSlot: TimeSlot): ConciergeChatResponse {
  const lower = message.toLowerCase();
  const hall = MOCK_HALLS.find((h) => h.id === hallId) ?? MOCK_HALLS[0];

  if (lower.includes("cod") || lower.includes("place") || lower.includes("checkout")) {
    return {
      reply: `🛡️ **Swiggy Builders COD Safeguard Triggered:** Real checkout tools (\`place_food_order\`, \`checkout\`, \`confirm_order\`) are **hard-blocked** because Swiggy MCP orders are COD-only and non-cancellable. Your cart preview is ready — use **Confirm Campus Express Wave (Demo)** in the Cart Drawer instead!`,
      mode: "fallback_campus_sim",
      recommendations: [
        {
          id: "rec-safe-wave",
          title: "Safe Simulated 8:00 PM Dinner Express",
          subtitle: "Pizza Hut — Medinipur Side • Farmhouse Pan Pizza",
          channel: "campus_express",
          source: "campus_mode_sim",
          price_inr: 349,
          delivery_fee_inr: 15,
          eta_label: "Depart 7:36 PM → 8:00 PM Hall Drop (27m post-cook)",
          temp_label: "65.1°C Hot-Box vs 42.5°C Cold Solo",
          why_this: "Commits strictly to local prototype DB with verifiable 4-digit OTP — zero real COD order placed.",
          wave_id: "wave-dinner-730pm",
          restaurant_id: "exp-pizzahut-medinipur",
          item_id: "ph-1",
          item_name: "Farmhouse Pan Pizza (Medium)",
          action_label: "Add Safe Demo Wave",
        },
      ],
      tool_trace: [
        {
          step: 1,
          server: "mcp.swiggy.com/food",
          tool_name: "place_food_order",
          source: "campus_fallback",
          status: "blocked",
          latency_ms: 2,
          args_summary: `blocked_by="BLOCKED_TOOLS guard (COD-only safety policy)"`,
          result_preview: `PermissionError: Tool 'place_food_order' is hard-blocked in backend/app/mcp_client.py. Routed to safe Cart Preview.`,
        },
      ],
      cart_preview: null,
      suggested_followups: [
        "I have ₹150 for dinner. Can I get pizza at my hall by 8 pm?",
        "40 min before lab, ₹150 veg",
      ],
    };
  }

  if (lower.includes("150") && (lower.includes("pizza") || lower.includes("8 pm") || lower.includes("dinner"))) {
    return {
      reply: `**Yes!** On the **8:00 PM Dinner Express Wave** to ${hall.code} Hall, the **Swiggy 99-Store / Campus Personal Margherita Pizza** is **₹129**. Joining moves the wave from 9→10 orders and retroactively drops delivery fee to **₹15** — total **₹129 + ₹15 = ₹144 ≤ ₹150** (vs ₹178 cold solo at 42.5°C), arriving piping hot at **65.1°C**! You can also bundle Instamart drinks at ₹0 extra fee, or pick a ₹75 Tikka Roll via Campus Eats.`,
      mode: "fallback_campus_sim",
      recommendations: [
        {
          id: "rec-8pm-wave-pizza",
          title: "Swiggy 99-Store / Campus Personal Margherita Pizza",
          subtitle: "Pizza Hut — Medinipur Side • 8:00 PM Dinner Express",
          channel: "campus_express",
          source: "campus_mode_sim",
          price_inr: 129,
          delivery_fee_inr: 15,
          eta_label: "Depart 7:36 PM → 8:00 PM Hall Drop",
          temp_label: "65.1°C Hot-Box vs 42.5°C Cold Solo",
          why_this: "Total ₹129 + ₹15 wave fee = ₹144 (≤ ₹150 budget! vs ₹178 cold solo)",
          wave_id: "wave-dinner-730pm",
          restaurant_id: "exp-pizzahut-medinipur",
          item_id: "ph-0",
          item_name: "Swiggy 99-Store / Campus Personal Margherita Pizza",
          action_label: "Join 8:00 PM Wave",
        },
        {
          id: "rec-under-150-eats",
          title: "Double Paneer Tikka Roll",
          subtitle: "Tikka Complex • Near Nalanda & Main Building",
          channel: "campus_eats",
          source: "campus_mode_sim",
          price_inr: 75,
          delivery_fee_inr: 0,
          eta_label: "4m pre-order (save 18m queue)",
          temp_label: "72°C Fresh Counter Pickup",
          why_this: "₹75 • ₹0 pickup fee • skips 22m walk-in queue.",
          outlet_id: "eats-tikka",
          item_id: "tik-1",
          item_name: "Double Paneer Tikka Roll",
          action_label: "Pre-Order Pickup (₹0 Fee)",
        },
      ],
      tool_trace: [
        {
          step: 1,
          server: "mcp.swiggy.com/food",
          tool_name: "search_restaurants",
          source: "campus_fallback",
          status: "fallback",
          latency_ms: 148,
          args_summary: `query="pizza", budget_inr=150, hall="${hall.id}"`,
          result_preview: `Checked Medinipur Pizza Hut & Domino's — solo delivery adds ₹49 (₹178 total, 42.5°C cold).`,
        },
        {
          step: 2,
          server: "campus_express",
          tool_name: "get_express_waves",
          source: "campus_mode_sim",
          status: "ok",
          latency_ms: 14,
          args_summary: `hall_id="${hall.id}", time_slot="evening"`,
          result_preview: `wave-dinner-730pm: 9/15 joined; joining drops fee to ₹15 -> ₹129 + ₹15 = ₹144 <= ₹150 at 65.1°C.`,
        },
        {
          step: 3,
          server: "mcp.swiggy.com/im",
          tool_name: "search_products",
          source: "campus_fallback",
          status: "fallback",
          latency_ms: 112,
          args_summary: `query="cold drink snacks"`,
          result_preview: `Same-wave Instamart add-ons (₹0 extra fee): Coca-Cola 750ml (₹45), Amul Protein Lassi (₹35).`,
        },
        {
          step: 4,
          server: "campus_eats",
          tool_name: "search_campus_eats",
          source: "campus_mode_sim",
          status: "ok",
          latency_ms: 11,
          args_summary: `time_slot="evening", max_price=150`,
          result_preview: `Surfaced under-₹150 Campus Eats pickup alternatives (Tikka Double Paneer Roll ₹75).`,
        },
      ],
      cart_preview: null,
      suggested_followups: [
        "Hot Pizza Hut from Medinipur side for 3 in LBS under ₹900",
        "1 AM high-protein under ₹200",
      ],
    };
  }

  if (lower.includes("pizza") || lower.includes("medinipur") || lower.includes("hot") || lower.includes("lbs")) {
    return {
      reply: `For 3 students in ${hall.code} Hall craving hot Pizza Hut from Medinipur, the **8:00 PM Dinner Express Wave** beats solo ordering by **+22.6°C** (**65.1°C** vs **42.5°C** cold solo) and drops delivery from **₹25 → ₹15** as you push the wave from **9→10/15**!`,
      mode: "fallback_campus_sim",
      recommendations: [
        {
          id: "rec-wave-ph",
          title: "Pizza Hut — Medinipur Side • 8:00 PM Wave",
          subtitle: "2× Farmhouse Pan Pizza + Garlic Bread Stix",
          channel: "campus_express",
          source: "campus_mode_sim",
          price_inr: 817,
          delivery_fee_inr: 15,
          eta_label: "Depart 7:36 PM → 8:00 PM Hall Drop (27m post-cook)",
          temp_label: "65.1°C Hot-Box vs 42.5°C Cold Solo",
          why_this: "Pushes wave 9→10/15, retroactively dropping fee ₹25→₹15; arrives +22.6°C hotter than solo delivery.",
          wave_id: "wave-dinner-730pm",
          restaurant_id: "exp-pizzahut-medinipur",
          item_id: "ph-1",
          item_name: "Farmhouse Pan Pizza (Medium)",
          action_label: "Join 8:00 PM Wave",
        },
        {
          id: "rec-live-solo",
          title: "Swiggy Food Live (Solo Delivery Baseline)",
          subtitle: "Pizza Hut Medinipur — 1-to-1 rider",
          channel: "swiggy_mcp_food",
          source: "campus_fallback",
          price_inr: 817,
          delivery_fee_inr: 49,
          eta_label: "54 min solo transit",
          temp_label: "42.5°C Cold Risk",
          why_this: "Shown for comparison: 27 min longer post-cook transit causes soggy crust & ₹49 delivery fee.",
          item_id: "ph-1",
          item_name: "Farmhouse Pan Pizza (Medium)",
          action_label: "Compare Solo Cart",
        },
      ],
      tool_trace: [
        {
          step: 1,
          server: "mcp.swiggy.com/food",
          tool_name: "search_restaurants",
          source: "campus_fallback",
          status: "fallback",
          latency_ms: 142,
          args_summary: `query="Pizza Hut Medinipur", lat=${hall.lat}, lng=${hall.lng}`,
          result_preview: `Found Pizza Hut (14.5 km, 54m solo ETA). Connect Swiggy MCP OAuth for live account results.`,
        },
        {
          step: 2,
          server: "campus_express",
          tool_name: "get_express_waves",
          source: "campus_mode_sim",
          status: "ok",
          latency_ms: 18,
          args_summary: `hall_id="${hall.id}", time_slot="${timeSlot}"`,
          result_preview: `wave-dinner-730pm: 9/15 joined, fee ₹25 → next order drops to ₹15.`,
        },
        {
          step: 3,
          server: "campus_express",
          tool_name: "estimate_hot_arrival",
          source: "campus_mode_sim",
          status: "ok",
          latency_ms: 9,
          args_summary: `express=27m, solo=54m`,
          result_preview: `Express: 65.1°C (27m post-cook) vs Solo: 42.5°C (54m transit) → +22.6°C advantage.`,
        },
        {
          step: 4,
          server: "mcp.swiggy.com/im",
          tool_name: "search_products",
          source: "campus_fallback",
          status: "fallback",
          latency_ms: 112,
          args_summary: `query="cold drink snacks"`,
          result_preview: `Same-wave Instamart add-ons (₹0 extra fee): Coca-Cola 750ml (₹45), Thums Up 750ml (₹45).`,
        },
      ],
      cart_preview: {
        channel: "campus_express",
        source: "campus_mode_sim",
        items: [
          {
            item_id: "ph-1",
            name: "Farmhouse Pan Pizza (Medium)",
            quantity: 2,
            price_inr: 349,
            restaurant_name: "Pizza Hut — Medinipur Side",
            is_veg: true,
          },
          {
            item_id: "ph-4",
            name: "Garlic Bread Stix + Cheesy Dip",
            quantity: 1,
            price_inr: 119,
            restaurant_name: "Pizza Hut — Medinipur Side",
            is_veg: true,
          },
        ],
        subtotal_inr: 817,
        delivery_fee_inr: 15,
        savings_inr: 34,
        total_inr: 832,
        can_place_real_order: false,
        safety_note: "No real Swiggy COD order is placed — place_food_order is hard-blocked for safety.",
      },
      suggested_followups: [
        "Add chilled Coke 750ml from Instamart to this wave",
        "What about 1 AM high-protein under ₹200?",
      ],
    };
  }

  if (lower.includes("1 am") || lower.includes("protein") || lower.includes("night")) {
    return {
      reply: `At 1 AM around ${hall.code} Hall, external town restaurants are closed or surge-priced. **Campus Eats Night Canteens** have high-protein options under ₹150 ready in 4–5 min (skipping the 25-min midnight queue) + **Epigamia 25g Protein Shake** add-on!`,
      mode: "fallback_campus_sim",
      recommendations: [
        {
          id: "rec-patel-protein",
          title: "Patel Hall Night Canteen",
          subtitle: "High-Protein Paneer Bhurji Bowl (34g Protein)",
          channel: "campus_eats",
          source: "campus_mode_sim",
          price_inr: 145,
          delivery_fee_inr: 0,
          eta_label: "4 min pickup (saves 19m walk-in queue)",
          temp_label: "74°C Fresh off Tawa",
          why_this: "34g protein under ₹150 with zero delivery fee or ₹10 cross-hall drop to LBS.",
          outlet_id: "eats-nc-patel",
          item_id: "pat-1",
          item_name: "High-Protein Paneer Bhurji Bowl (200g)",
          action_label: "Pre-Order Skip Queue",
        },
        {
          id: "rec-llr-egg",
          title: "LLR Hall Night Canteen",
          subtitle: "4-Egg Cheese Bhurji + 2 Tawa Parathas (31g Protein)",
          channel: "campus_eats",
          source: "campus_mode_sim",
          price_inr: 130,
          delivery_fee_inr: 0,
          eta_label: "5 min pickup (saves 21m queue)",
          temp_label: "73°C Fresh Hot",
          why_this: "Top-rated KGP midnight protein staple, ready via 4-digit OTP pickup.",
          outlet_id: "eats-nc-llr",
          item_id: "llr-1",
          item_name: "4-Egg Cheese Bhurji + 2 Tawa Parathas",
          action_label: "Pre-Order Skip Queue",
        },
      ],
      tool_trace: [
        {
          step: 1,
          server: "campus_eats",
          tool_name: "search_campus_eats",
          source: "campus_mode_sim",
          status: "ok",
          latency_ms: 14,
          args_summary: `time_slot="night", max_price=200, min_protein=25`,
          result_preview: `Found 3 night canteen items ≥30g protein under ₹150 (Patel, LLR, Azad).`,
        },
        {
          step: 2,
          server: "mcp.swiggy.com/im",
          tool_name: "search_products",
          source: "campus_fallback",
          status: "fallback",
          latency_ms: 118,
          args_summary: `query="high protein shake"`,
          result_preview: `Epigamia Turbo 25g Protein Shake (₹99) available as DoubleDash add-on.`,
        },
      ],
      cart_preview: null,
      suggested_followups: [
        "Compare with 10:30 PM Late Night Express Wave",
        "40 min before lab, ₹150 veg near Nalanda",
      ],
    };
  }

  return {
    reply: `With 40 minutes before lab and a ₹150 veg budget near Nalanda, skip the 22-minute Tikka walk-in rush! **Campus Eats Class-Break Pre-Order** gets your meal ready in **3–4 minutes** with guaranteed pickup before your bell.`,
    mode: "fallback_campus_sim",
    recommendations: [
      {
        id: "rec-tikka-roll",
        title: "Tikka Complex • 12:00 PM Nalanda Break",
        subtitle: "Double Paneer Tikka Roll + Cheese Maggi Combo",
        channel: "campus_eats",
        source: "campus_mode_sim",
        price_inr: 75,
        delivery_fee_inr: 0,
        eta_label: "4 min pickup vs 22m walk-in queue",
        temp_label: "72°C Freshly Grilled",
        why_this: "Zero delivery fee, ₹75 veg, saves 18 minutes before your lab starts.",
        outlet_id: "eats-tikka",
        item_id: "tik-1",
        item_name: "Double Paneer Tikka Roll",
        action_label: "Pre-Order for 12 PM Break",
      },
      {
        id: "rec-nescafe",
        title: "Nescafe Nalanda Kiosk",
        subtitle: "Iced Frappe + Grilled Paneer Sandwich",
        channel: "campus_eats",
        source: "campus_mode_sim",
        price_inr: 125,
        delivery_fee_inr: 0,
        eta_label: "3 min pickup right outside Nalanda",
        temp_label: "Hot Toastie + Chilled Frappe",
        why_this: "Closest pickup to Nalanda labs; fits ₹150 budget cleanly.",
        outlet_id: "eats-nescafe-nalanda",
        item_id: "nes-1",
        item_name: "Iced Frappe + Grilled Paneer Sandwich",
        action_label: "Pre-Order Skip Queue",
      },
    ],
    tool_trace: [
      {
        step: 1,
        server: "campus_eats",
        tool_name: "search_campus_eats",
        source: "campus_mode_sim",
        status: "ok",
        latency_ms: 15,
        args_summary: `time_slot="day", veg_only=true, budget_inr=150`,
        result_preview: `Matched Tikka Complex (4m pickup) & Nescafe Nalanda (3m pickup).`,
      },
      {
        step: 2,
        server: "mcp.swiggy.com/food",
        tool_name: "search_restaurants",
        source: "campus_fallback",
        status: "fallback",
        latency_ms: 132,
        args_summary: `query="veg quick meal near IIT Kharagpur"`,
        result_preview: `External town ETA 45+ mins exceeds 40m lab window — Campus Eats recommended.`,
      },
    ],
    cart_preview: null,
    suggested_followups: [
      "Hot Pizza Hut from Medinipur side for 3 in LBS",
      "1 AM high-protein under ₹200",
    ],
  };
}
