export type OrganizationForm = {
  name: string;
  address: string;
  contact: string;
};

export type OrganizationErrors = Partial<
  Record<keyof OrganizationForm, string>
>;

export function validateOrganization(
  form: OrganizationForm,
): OrganizationErrors {
  const errors: OrganizationErrors = {};
  if (!form.name.trim()) errors.name = "Enter the organization name";
  const digits = form.contact.replace(/\D/g, "").length;
  if (!/^[+\d\s()-]+$/.test(form.contact.trim()) || digits < 7 || digits > 15) {
    errors.contact = "Enter a valid contact number";
  }
  return errors;
}
