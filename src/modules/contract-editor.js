import React from "react";
import { lastWorkDay, parisToday } from "./contract-dates.js";

const h = React.createElement;
const fr = date => date.split("-").reverse().join("/");

export function contractError(dates) {
  if (dates.stopAfterTrial && !dates.trialEnd) return "Indiquez la fin de l’essai.";
  if (dates.trialEnd && dates.contractEnd && dates.contractEnd < dates.trialEnd)
    return "La fin du contrat précède la fin de l’essai. Vérifiez les deux dates.";
  if (dates.stopAfterTrial && dates.contractReason === "dismissal")
    return "Choisissez un seul motif : fin d’essai ou licenciement.";
  if (dates.contractReason === "dismissal" && !dates.contractEnd) return "Indiquez le dernier jour du contrat.";
  return "";
}

export function ContractEditor({ aux, onSave }) {
  const initial = { trialEnd: aux.trialEnd || "", stopAfterTrial: !!aux.stopAfterTrial,
    contractEnd: aux.contractEnd || "", contractReason: aux.contractReason || "ended" };
  const [dates, setDates] = React.useState(initial);
  const panel = React.useRef(null);
  const change = patch => setDates(current => ({ ...current, ...patch }));
  const dirty = Object.keys(initial).some(key => initial[key] !== dates[key]);
  const error = contractError(dates);
  const end = lastWorkDay(dates);
  const summary = lastWorkDay(aux) ? "Dernier jour : " + fr(lastWorkDay(aux))
    : aux.trialEnd ? "Fin d’essai : " + fr(aux.trialEnd) : "";
  const close = () => { setDates(initial); panel.current.open = false; };
  function submit(event) {
    event.preventDefault();
    if (!dirty || error) return;
    if (end && end < parisToday() && aux.active !== false &&
      !window.confirm("Le dernier jour est passé. Désactiver l’affectation de " + aux.name + " maintenant ?")) return;
    onSave(dates);
    panel.current.open = false;
  }
  const dateField = (label, key) => h("label", null, label,
    h("input", { type: "date", value: dates[key], onChange: e => change({ [key]: e.target.value }) }));
  return h("details", { className: "contract-dates", ref: panel },
    h("summary", null, "Essai et contrat", dirty || summary ? h("small", null, dirty ? "Modifications non enregistrées" : summary) : null),
    h("form", { onSubmit: submit },
      dateField("Fin de période d’essai", "trialEnd"),
      h("label", { className: "contract-check" }, h("input", { type: "checkbox", checked: dates.stopAfterTrial,
        onChange: e => change({ stopAfterTrial: e.target.checked }) }), "Passer au statut « Plus en poste » après l’essai"),
      dateField("Fin de contrat", "contractEnd"),
      dates.stopAfterTrial && dates.contractReason !== "dismissal"
        ? h("span", null, "Motif : fin de période d’essai")
        : h("label", null, "Motif affiché à l’auxiliaire",
          h("select", { value: dates.contractReason, onChange: e => change({ contractReason: e.target.value }) },
            h("option", { value: "ended" }, "Fin de contrat"), h("option", { value: "dismissal" }, "Licenciement"))),
      error ? h("span", { className: "field-error", role: "alert" }, error)
        : h("small", { role: "status" }, end ? "Dernier jour inclus : " + fr(end) : "Aucune désactivation programmée"),
      h("div", { className: "action-row" },
        h("button", { type: "button", className: "btn", onClick: close }, "Annuler"),
        h("button", { type: "submit", className: "btn", disabled: !dirty || !!error }, "Enregistrer"))));
}
