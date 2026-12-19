/**
 * Default seed content for Digital Marketing.
 * Used as instant fallback if Supabase is not connected yet.
 */
window.GDS_DEFAULTS = {
  settings: {
    id: 1,
    brand_name: "Digital Marketing",
    tagline: "Wedding Invitation, Shop Website and Excel Service — all in one place",
    logo_url: "",
    contact_email: "gopalsolanki769897@gmail.com",
    hero_title: "Modern Digital Solutions for Your Wedding, Shop & Business",
    hero_subtitle: "Wedding Invitation, Shop Website and Excel Service — all in one place. Simple, mobile-friendly designs delivered fast via Email.",
    hero_image_url: "",
    hero_cta_text: "Order Now",
    offer_enabled: false,
    offer_text: "Special Offer: Fast delivery & mobile-friendly design on all Wedding and Shop websites!",
    excel_title: "Excel Service",
    excel_subtitle: "Clean, organized and accurate Excel work for your shop, office, or business reporting.",
    excel_price_text: "Email your details for a price quote",
    excel_note: "Note: VBA Macros work is not included.",
    excel_features: [
      "Excel Dashboard",
      "Data Cleaning",
      "Data Entry",
      "Formulas & Calculations",
      "Pivot Table",
      "Charts & Visual Reports",
      "Sales Report"
    ],
    footer_text: "© 2026 Digital Marketing. All rights reserved.",
    color_bg: "#FFFFFF",
    color_navy: "#0F2143",
    color_gold: "#D4AF37"
  },
  services: [
    {
      id: "srv-wedding",
      slug: "wedding",
      title: "Wedding Invitation Website",
      short_desc: "Shareable mobile wedding card with couple photos, events, Google Map, countdown, music & WhatsApp RSVP.",
      icon: "heart",
      starting_price: "Starts at ₹400",
      is_visible: true,
      sort_order: 1
    },
    {
      id: "srv-shop",
      slug: "shop",
      title: "Shop Website",
      short_desc: "Bring your shop online with photos, business timing, map location, product catalog & WhatsApp ordering.",
      icon: "store",
      starting_price: "Starts at ₹999",
      is_visible: true,
      sort_order: 2
    },
    {
      id: "srv-excel",
      slug: "excel",
      title: "Excel Service",
      short_desc: "Excel Dashboard, data cleaning, data entry, formulas, Pivot Table, Charts & sales reports.",
      icon: "table",
      starting_price: "Price on Email",
      is_visible: true,
      sort_order: 3
    }
  ],
  plans: [
    {
      id: "plan-w1",
      service_slug: "wedding",
      name: "Basic",
      price: "₹400",
      badge: "",
      features: [
        "1-page invitation website",
        "Couple name & photo",
        "Wedding date & venue",
        "Google Map location",
        "Live countdown timer"
      ],
      is_popular: false,
      is_visible: true,
      sort_order: 1
    },
    {
      id: "plan-w2",
      service_slug: "wedding",
      name: "Standard",
      price: "₹800",
      badge: "Most Popular",
      features: [
        "Everything in Basic",
        "All wedding events schedule",
        "Photo gallery",
        "Background music",
        "WhatsApp RSVP button"
      ],
      is_popular: true,
      is_visible: true,
      sort_order: 2
    },
    {
      id: "plan-w3",
      service_slug: "wedding",
      name: "Premium",
      price: "₹1,999",
      badge: "Best Value",
      features: [
        "Everything in Standard",
        "Premium design & animation",
        "Couple story section",
        "Family members names",
        "Add-to-Calendar button"
      ],
      is_popular: false,
      is_visible: true,
      sort_order: 3
    },
    {
      id: "plan-s1",
      service_slug: "shop",
      name: "Basic",
      price: "₹999",
      badge: "",
      features: [
        "1-page shop website",
        "Shop photo & details",
        "Shop timing & hours",
        "Google Map location",
        "Call & WhatsApp buttons"
      ],
      is_popular: false,
      is_visible: true,
      sort_order: 4
    },
    {
      id: "plan-s2",
      service_slug: "shop",
      name: "Standard",
      price: "₹1,999",
      badge: "Most Popular",
      features: [
        "Everything in Basic",
        "Products & services list",
        "Photo gallery",
        "Clear price list"
      ],
      is_popular: true,
      is_visible: true,
      sort_order: 5
    },
    {
      id: "plan-s3",
      service_slug: "shop",
      name: "Premium",
      price: "₹2,999",
      badge: "Complete Shop",
      features: [
        "Everything in Standard",
        "Full product catalog",
        "WhatsApp order form"
      ],
      is_popular: false,
      is_visible: true,
      sort_order: 6
    }
  ],
  demos: [
    {
      id: "demo-1",
      title: "Basic Wedding Invitation Sample",
      category: "Wedding Invitation",
      image_url: "",
      demo_url: "samples/basic.html",
      is_visible: true,
      sort_order: 1
    },
    {
      id: "demo-2",
      title: "Standard Wedding Invitation Sample",
      category: "Wedding Invitation",
      image_url: "",
      demo_url: "samples/standard.html",
      is_visible: true,
      sort_order: 2
    },
    {
      id: "demo-3",
      title: "Premium Wedding Invitation Sample",
      category: "Wedding Invitation",
      image_url: "",
      demo_url: "samples/premium.html",
      is_visible: true,
      sort_order: 3
    }
  ],
  faqs: [
    {
      id: "faq-1",
      question: "How long does it take to make a website?",
      answer: "Most Wedding Invitation and Shop websites are ready within 1 to 3 days after you send your photos and details on Email.",
      is_visible: true,
      sort_order: 1
    },
    {
      id: "faq-2",
      question: "Will the website open smoothly on mobile phones?",
      answer: "Yes, every website is built mobile-first so it loads fast and looks clean on Android, iPhone, and desktop browsers.",
      is_visible: true,
      sort_order: 2
    },
    {
      id: "faq-3",
      question: "How do I send my photos and details?",
      answer: "Just fill the order form on this website or click the Email button. You can send all text and photos directly on Email.",
      is_visible: true,
      sort_order: 3
    },
    {
      id: "faq-4",
      question: "What is the price for Excel Service?",
      answer: "Excel pricing depends on your data size and requirements. Please send your work details on Email for a quick quote. Note: VBA Macros work is not included.",
      is_visible: true,
      sort_order: 4
    },
    {
      id: "faq-5",
      question: "Can I check the website before final delivery?",
      answer: "Yes, we share a live preview link so you can check all text, photos, and links before final delivery.",
      is_visible: true,
      sort_order: 5
    }
  ]
};
