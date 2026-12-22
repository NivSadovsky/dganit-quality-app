// Shared constants for the production-floor and subcontractor checks.

export const CHECK_STATES = ["OK", "NOT_OK"] as const;
export type CheckState = (typeof CHECK_STATES)[number];

// The three things checked on every machine, in the order of the paper sheet.
export const PRODUCTION_CHECKS = [
  { key: "edges", noteKey: "edgesNote", label: "קצוות" },
  { key: "welding", noteKey: "weldingNote", label: "הלחמה" },
  { key: "holes", noteKey: "holesNote", label: "תפר/בד" },
] as const;

export const MAX_SUBCONTRACTOR_PRODUCTS = 20;
export const MAX_SUBCONTRACTOR_PHOTOS = 10; // general photos of the inspection
export const MAX_PRODUCT_PHOTOS = 3;
