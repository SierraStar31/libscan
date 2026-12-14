export function isValidCopyCode(code: string) {
  return /^BK-\d{6}$/.test(code);
}
