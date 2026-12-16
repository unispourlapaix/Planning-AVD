import React from "react";
import { reminders } from "./contract-dates.js";
const h = React.createElement;
const fr = date => date.split("-").reverse().join("/");

export function ContractReminders({ auxiliaries }) {
  const alerts = auxiliaries.flatMap(aux => reminders(aux).map(item => ({ ...item, aux }))).sort((a,b) => a.days - b.days);
  return alerts.length ? h("section", { className: "panel", role: "status" },
    h("strong", null, "Échéances à venir"),
    alerts.map(({ label, date, days, threshold, aux }) => h("p", { key: aux.id + label, className: threshold === 3 ? "field-error" : "" },
      aux.name + " · " + label + " le " + fr(date) + (days ? " · J−" + days : " · Aujourd’hui")))) : null;
}

export function EmploymentJournal({ db, beneficiaryId }) {
  const [rows, setRows] = React.useState([]);
  const [error, setError] = React.useState("");
  React.useEffect(() => {
    if (!db || !beneficiaryId) return;
    return db.collection("planning-avd-beneficiaries").doc(beneficiaryId).collection("employmentLog")
      .orderBy("at", "desc").limit(100).onSnapshot(s => setRows(s.docs.map(doc => ({ ...doc.data(), id: doc.id }))),
        err => setError(err.message));
  }, [db, beneficiaryId]);
  return h("details", { className: "panel" }, h("summary", null, "Journal administratif"),
    h("div", { className: "group-activity-list" }, error || (!rows.length && "Aucun changement enregistré."),
      rows.map(row => h("p", { key: row.id }, [
        row.at?.toDate().toLocaleString("fr-FR"), row.actor, row.name, row.before + " → " + row.after,
        row.trialEnd && "Essai : " + fr(row.trialEnd), row.contractEnd && "Contrat : " + fr(row.contractEnd),
        row.reason === "dismissal" && "Licenciement", row.reason === "trial" && "Arrêt après essai",
      ].filter(Boolean).join(" · ")))));
}
