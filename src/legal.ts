/**
 * Fill these in before launch. Until `name`, `address` and `email` are all set,
 * the Impressum link stays hidden and the page says it is not configured.
 * Germany generally requires a provider identification (Impressum) for public sites;
 * check with a lawyer or a trusted generator that this fits your situation.
 */
export const LEGAL = {
  name: "",
  address: "",
  email: "",
};

export const legalConfigured = Boolean(LEGAL.name && LEGAL.address && LEGAL.email);
