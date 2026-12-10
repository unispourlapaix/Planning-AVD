import React from "react";
import { availabilityEntry, availabilityCollection, availabilityId, normalizeAvailabilityEmail, unavailableSlots } from "./day-unavailability.js";
const h = React.createElement;
export function DayUnavailabilityPanel({ authState, beneficiaryId, year, month, isAdmin = false, auxiliaries = [], schedule = {} }) {
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const [date, setDate] = React.useState(`${prefix}-01`);
  const [email, setEmail] = React.useState("");
  const [records, setRecords] = React.useState([]);
  const [error, setError] = React.useState("");
  const [ready, setReady] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const ownEmail = normalizeAvailabilityEmail(authState.user?.email);
  React.useEffect(() => {
    setRecords([]); setReady(false); setError(""); setDate(`${prefix}-01`); setEmail("");
    if (!authState.db || !authState.user || !beneficiaryId) return;
    return availabilityCollection(authState.db, beneficiaryId).where("date", ">=", `${prefix}-01`).where("date", "<=", `${prefix}-31`).onSnapshot(snapshot => {
      setRecords(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })).sort((a, b) => a.date.localeCompare(b.date))); setReady(true);
    }, failure => { setReady(false); setError(`Lecture des indisponibilités impossible : ${failure.message}`); });
  }, [authState.db, authState.user?.uid, beneficiaryId, prefix]);
  const members = [...new Map(auxiliaries.filter(aux => aux.active !== false && !aux.removedFromGroup && aux.email).map(aux => [normalizeAvailabilityEmail(aux.email), aux])).values()];
  const label = address => members.find(aux => normalizeAvailabilityEmail(aux.email) === address)?.name || (address === ownEmail ? "Vous" : address);
  const act = async operation => {
    setBusy(true); setError("");
    try { await operation(); } catch (failure) { setError(`Enregistrement impossible : ${failure.message}`); } finally { setBusy(false); }
  };
  const submit = event => {
    event.preventDefault();
    act(async () => {
      const entry = availabilityEntry({ date, email: isAdmin ? email : ownEmail, user: authState.user });
      if (!date.startsWith(`${prefix}-`)) throw new Error("Choisissez un jour du mois affiché.");
      await availabilityCollection(authState.db, beneficiaryId).doc(availabilityId(entry)).set(entry);
    });
  };
  return h("details", { className: "day-unavailability" },
    h("summary", null, `Indisponibilités · ${records.length}`),
    error ? h("p", { role: "alert" }, error) : null,
    h("form", { onSubmit: submit, className: "unavailability-form" },
      isAdmin ? h("label", null, "Auxiliaire", h("select", { required: true, value: email, onChange: event => setEmail(event.target.value) }, h("option", { value: "" }, "Choisir"), members.map(aux => h("option", { key: aux.id, value: normalizeAvailabilityEmail(aux.email) }, aux.name)))) : null,
      h("label", null, "Journée entière", h("input", { type: "date", required: true, value: date, min: `${prefix}-01`, max: `${prefix}-${new Date(year, month + 1, 0).getDate()}`, onChange: event => setDate(event.target.value) })),
      h("button", { className: "btn", type: "submit", disabled: !ready || busy }, busy ? "Enregistrement…" : "Déclarer l'indisponibilité")),
    h("ul", { className: "unavailability-list" }, records.map(entry => {
      const conflict = unavailableSlots(entry, auxiliaries, schedule).length > 0;
      return h("li", { key: entry.id }, h("span", null, `${entry.date.split("-").reverse().join("/")} · ${label(entry.email)} · Journée indisponible`, conflict ? h("strong", { className: "field-error" }, " · Créneaux à revoir") : null),
        isAdmin || entry.email === ownEmail ? h("button", { className: "btn", type: "button", disabled: busy, onClick: () => { if (window.confirm("Annuler cette indisponibilité ? Le planning restera inchangé.")) act(() => availabilityCollection(authState.db, beneficiaryId).doc(entry.id).delete()); } }, "Annuler") : null);
    })),
    ready && !records.length ? h("p", { className: "muted" }, "Aucune indisponibilité déclarée ce mois-ci.") : null);
}
