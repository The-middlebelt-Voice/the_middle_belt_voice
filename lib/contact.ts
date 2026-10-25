const publicEmailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export function getPublicContactEmail() {
  const configuredEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();

  if (!configuredEmail || !publicEmailPattern.test(configuredEmail)) {
    return null;
  }

  return configuredEmail;
}
