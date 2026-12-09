import { publishPersonalPlannings } from "./storage.js?v=20260722-custom-hours";
import { openPlanningEmailDialog } from "./planning-email-dialog.js";
import { deliveryRef, deliveryPeriod, deliverySnapshot, deliveryState, saveDelivery } from "./planning-delivery.js";

export async function sharePlanningByEmail(options) {
  if (!options.user?.uid) throw new Error("Connexion admin nécessaire.");
  const valid = options.auxiliaries.filter(aux => aux.active !== false && !aux.removedFromGroup && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(aux.email || "").trim()));
  if (!valid.length) throw new Error("Aucun email auxiliaire valide. Renseignez les adresses dans Réglages.");
  const count = await publishPersonalPlannings(options);
  const doc = await deliveryRef(options).get({ source: "server" });
  const record = doc.data()?.planningDelivery?.[deliveryPeriod(options)] || {};
  const snapshot = deliverySnapshot(options);
  const state = deliveryState(snapshot, record);
  openPlanningEmailDialog({ ...options, planningStatus: state.status, selectedIds: state.pending,
    onConfirmSent: async (ids, startTime) => {
      const sentSnapshot = deliverySnapshot({ ...options, startTime });
      await saveDelivery(options, previous => ({ ...previous, status: state.status, sent: { ...previous.sent, ...Object.fromEntries(ids.map(id => [id, { ...sentSnapshot[id], startTime, status: state.status, confirmedAt: new Date().toISOString() }])) } }));
    }, appUrl: `${window.location.origin}${window.location.pathname}` });
  return count;
}
