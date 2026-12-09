// src/config/organization.ts
import type { Organization } from "../db/organization";

// The image itself lives here, not inside the typed object.
export const ORGANIZATION_LOGO = require("../../assets/icon.png");

export const ORGANIZATION: Organization = {
  name: "RPC Snacks",
  currency: "INR",
  logoFile: null as unknown as string, // see note below
  address: "",
  contact: "+91 7904805681",
  footer: "Every Snack, A Happy Moment! - WHOLESALE & RETAIL",

};