const EMAIL = "contacto@airealestate.com"
const PHONE = "+52 55 5555 0100"

/** The company's contact details, shown across the site and given by the assistant: change them only here. */
export const CONTACT_INFO = {
  email: EMAIL,
  emailHref: `mailto:${EMAIL}`,
  phone: PHONE,
  phoneHref: `tel:${PHONE.replaceAll(" ", "")}`,
  address: "Paseo de la Reforma 350, Ciudad de México",
}
