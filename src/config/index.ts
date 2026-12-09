// src/config/organization.ts
import type { Organization } from "../db/organization";

// The image itself lives here, not inside the typed object.
export const ORGANIZATION_LOGO = require("../../assets/logo.jpeg");

export const ORGANIZATION: Organization = {
  name: "RPC Snacks & Whole Sales",
  currency: "INR",
  logoFile: null as unknown as string, // see note below
  address: "",
  contact: "9360908285",
  footer: "Trusted by 1000 Customers",
};