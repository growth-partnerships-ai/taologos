/** Safe to import from client components (no Node crypto). */
export const MIN_PASSWORD_LENGTH = 8;
export const DEFAULT_PASSWORD = "admin1234";
export const OWNER_CONTACT_EMAIL = "matshimelis@gmail.com";

export function roleLabel(role: string) {
  return role === "superadmin" ? "Owner" : "Editor";
}

export function newPasswordProblem(password: string): string | null {
  if (!password.trim()) return "Please enter a new password.";
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Your new password needs at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (password === DEFAULT_PASSWORD) {
    return `Please choose something other than the temporary password (${DEFAULT_PASSWORD}).`;
  }
  return null;
}

export const SERVER_TROUBLE = `Something went wrong on our side. Please try again in a few minutes. If it keeps happening, contact ${OWNER_CONTACT_EMAIL}.`;
export const OFFLINE =
  "Couldn't reach the server. Check your internet connection and try again.";
