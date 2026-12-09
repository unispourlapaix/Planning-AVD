import React from "react";
import { deliveryRef, deliveryPeriod, deliverySnapshot, deliveryState, saveDelivery } from "./planning-delivery.js";
const h = React.createElement;
export function PlanningDeliveryPanel({ options, onShare }) {
  const [record, setRecord] = React.useState({});
  const [ready, setReady] = React.useState(false);
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const period = deliveryPeriod(options);
  React.useEffect(() => {
    setReady(false); setRecord({}); setError("");
    if (!options.db || !options.user || !options.beneficiaryId) return;
    return deliveryRef(options).onSnapshot(doc => { setRecord(doc.data()?.planningDelivery?.[period] || {}); setReady(true); }, failure => setError(failure.message));
  }, [options.db, options.user?.uid, options.beneficiaryId, period]);
  const snapshot = React.useMemo(() => deliverySnapshot(options), [options.auxiliaries, options.schedule, period]);
  const state = deliveryState(snapshot, record);
  const validate = async () => {
    if (!window.confirm("Valider cette version du mois comme définitive ? L'envoi restera à confirmer séparément.")) return;
    setBusy(true);
    try { await saveDelivery(options, previous => ({ ...previous, finalFingerprint: state.fingerprint })); } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  };
  return h("section", { className: "panel" },
    h("div", { className: "title-row" }, h("strong", null, `Planning · ${ready ? state.status : "Vérification des envois…"}`),
      h("button", { className: "btn", disabled: !ready || busy, onClick: onShare }, "Préparer l'envoi"),
      h("button", { className: "btn", disabled: !ready || busy || state.status === "Définitif", onClick: validate }, "Valider définitif")),
    error ? h("p", { role: "alert" }, error) : null,
    ready && state.pending.length ? h("details", null, h("summary", null, `Envoi à confirmer · ${state.pending.length} auxiliaire(s)`), h("p", null, state.pending.map(id => snapshot[id].name).join(", "))) : ready ? h("p", null, Object.keys(snapshot).length ? "Envois confirmés pour cette version." : "Aucun auxiliaire avec une adresse email valide.") : null);
}
