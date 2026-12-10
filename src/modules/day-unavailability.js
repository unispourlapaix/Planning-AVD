export const normalizeAvailabilityEmail = value => String(value || "").trim().toLowerCase();
export function availabilityEntry({ date, email, user }) {
  email = normalizeAvailabilityEmail(email);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) throw new Error("Date invalide.");
  if (!/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(email)) throw new Error("Email auxiliaire invalide.");
  if (!user?.uid) throw new Error("Connexion nécessaire.");
  return { date, email, updatedBy: normalizeAvailabilityEmail(user.email), updatedAt: new Date().toISOString() };
}
export const availabilityCollection = (db, beneficiaryId) => db.collection("planning-avd-beneficiaries").doc(beneficiaryId).collection("unavailability");
export const availabilityId = entry => `${entry.date}_${entry.email}`;
export function unavailableSlots(entry, auxiliaries, schedule) {
  const ids = new Set(auxiliaries.filter(aux => normalizeAvailabilityEmail(aux.email) === entry.email).map(aux => aux.id));
  const plan = schedule?.[Number(entry.date.slice(-2))] || {};
  return Object.entries(plan).filter(([, slot]) => slot && (slot.workers || [slot.worker]).some?.(id => ids.has(id))).map(([shift]) => shift);
}
