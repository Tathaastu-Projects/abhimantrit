/**
 * Public business identity for storefront + payment gateway reviews (Easebuzz, etc.).
 * Keep brand/legal names aligned with your Easebuzz KYC application.
 */
export const BUSINESS = {
  /** Short brand name */
  brandName: "Siddhmantrit",
  /** Public display name on policies / share title */
  displayName: "Siddhmantrit by Tathasstu",
  /** Parent / group company */
  parentCompany: "THRIVELABS TECH PRIVATE LIMITED",
  /** Legal entity name */
  legalName: "THRIVELABS TECH PRIVATE LIMITED",
  founder: "Dr. Priyanka Singh",
  tagline: "Sacred Rudraksha, gemstones, crystals & spiritual jewellery",
  companyAbout:
    "Siddhmantrit is a subsidiary of THRIVELABS TECH PRIVATE LIMITED and operates within its group of companies, offering astrology, spiritual guidance, and holistic healing services through its platform.",
  email: "care@tathasstu.com",
  phone: "+91-9756303737",
  /** Digits with country code for wa.me (no + or spaces). */
  whatsapp: "919756303737",
  addressLines: [
    "2nd Floor 201, Plot, Stellar 1423, Sector 142",
    "Gali Number 3, Sector 142, Noida",
    "Uttar Pradesh, 201304",
  ],
  hours: "Mon–Sat, 10:00 AM – 6:00 PM IST",
  certifications: ["✅ X-Ray & Lab-Certified", "📦 Free-Insured Worldwide Shipping"],
  /** Cash on Delivery allowed only when payable total is at or below this amount (INR). */
  codMaxAmount: 1500,
  social: {
    instagram: "https://www.instagram.com/siddhmantrit_tathasstu/",
    facebook: "https://www.facebook.com/people/Siddmantrit-by-Tathasstu/61595156585612/",
    youtube: "",
  },
} as const;

/** Footer / legal copyright line */
export function copyrightLine(year = new Date().getFullYear()) {
  return `© ${year} ${BUSINESS.legalName}. All rights reserved.`;
}

export function supportEmail(override?: string | null) {
  return (override && override.trim()) || BUSINESS.email;
}

export function supportPhone(override?: string | null) {
  const fromApi = override?.trim();
  if (fromApi && !/x+/i.test(fromApi)) return fromApi;
  return BUSINESS.phone.trim() || "";
}

export function businessAddressText() {
  return BUSINESS.addressLines.join(", ");
}
