export function check(
  condition,
  status = 400,
  message = "Check your input and try again.",
) {
  if (!condition)
    throw Object.assign(new Error(message), { status, public: true });
}
export function field(value, max = 120) {
  check(typeof value === "string" && value.trim() && value.length <= max);
  return value.trim();
}
export function emailOf(value) {
  const email = field(value, 254).toLowerCase();
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 400, "Enter a valid email.");
  return email;
}
export function roleOf(doc, id) {
  return doc.owner === id
    ? "owner"
    : doc.members.find((m) => m.id === id)?.role;
}
export function writable(role) {
  return role === "owner" || role === "editor";
}
export function password(value) {
  check(
    typeof value === "string" &&
      value.length >= 8 &&
      Buffer.byteLength(value) <= 72,
    400,
    "Use at least 8 characters and at most 72 bytes.",
  );
  return value;
}
