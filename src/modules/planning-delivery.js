import { SHIFT_DEFS } from "./constants.js";
import { manualWorkerIds } from "./manual-workers.js";
import { slotWorkerHours, shiftTimeRange } from "./shift-hours.js";
export const deliveryPeriod = ({ year, month }) => `${year}-${String(month + 1).padStart(2, "0")}`;
export const deliveryRef = options => options.db.collection("planning-avd-beneficiaries").doc(options.beneficiaryId);
export function deliverySnapshot(options) {
  return Object.fromEntries(options.auxiliaries.filter(aux => aux.active !== false && !aux.removedFromGroup && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(aux.email || "").trim())).sort((a, b) => a.id.localeCompare(b.id)).map(aux => {
    const rows = [];
    for (const [day, plan] of Object.entries(options.schedule || {}).sort(([a], [b]) => Number(a) - Number(b))) {
      for (const shift of SHIFT_DEFS) {
        const entry = plan[shift.id];
        if (manualWorkerIds(entry?.workers || entry?.worker || []).includes(aux.id)) {
          rows.push([day, shift.id, slotWorkerHours(entry, shift.id, aux.id), shiftTimeRange({ plan, shift: shift.id, worker: aux.id, startTime: "08:00" })]);
        }
      }
    }
    return [aux.id, { email: aux.email.trim().toLowerCase(), name: aux.name,
      signature: JSON.stringify([aux.name, Number(aux.quota) || 0, rows]) }];
  }));
}
export function deliveryState(snapshot, record = {}) {
  const fingerprint = JSON.stringify(snapshot);
  const changed = Object.keys(snapshot).filter(id => record.sent?.[id]?.signature !== snapshot[id].signature || record.sent?.[id]?.email !== snapshot[id].email);
  const wasSent = Object.keys(record.sent || {}).length > 0;
  const status = record.finalFingerprint === fingerprint ? "Définitif" : (wasSent && changed.length) || record.finalFingerprint || record.status === "Modifié" ? "Modifié" : "Provisoire";
  const pending = Object.keys(snapshot).filter(id => changed.includes(id) || (status === "Définitif" && record.sent?.[id]?.status !== status));
  return { status, pending, fingerprint };
}
export async function saveDelivery(options, update) {
  const ref = deliveryRef(options), period = deliveryPeriod(options);
  await options.db.runTransaction(async tx => {
    const doc = await tx.get(ref);
    if (!doc.exists) throw new Error("Sauvegardez le dossier avant de partager.");
    const record = doc.data().planningDelivery?.[period] || {};
    tx.set(ref, { planningDelivery: { [period]: update(record) } }, { mergeFields: [`planningDelivery.${period}`] });
  });
}
