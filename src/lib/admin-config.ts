// Admin emails — only these users can access the admin dashboard
export const ADMIN_EMAILS = [
  "iiimmcc30@gmail.com",   // مالك المشروع
  "metab4973@gmail.com",   // أدمن
  "madunitesp@gmail.com",  // أدمن
] as const;

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.toLowerCase() as typeof ADMIN_EMAILS[number]);
}
