export function isValidCOEPEmail(email) {
  return /^[a-zA-Z0-9._%+-]+@coeptech\.ac\.in$/i.test(String(email).trim());
}
