import { createContext, useContext } from "react";
import type { Organization } from "../db/organization";

type Value = {
  organization: Organization;
  setOrganization: (organization: Organization) => void;
};

export const OrganizationContext = createContext<Value | null>(null);

export function useOrganization() {
  const value = useContext(OrganizationContext);
  if (!value)
    throw new Error("useOrganization must be used inside OrganizationContext");
  return value;
}
