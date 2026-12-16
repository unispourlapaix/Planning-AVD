export const parisToday = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(new Date());
export const lastWorkDay = aux => [aux?.contractEnd, aux?.stopAfterTrial && aux.trialEnd].filter(Boolean).sort()[0];
export function afterContract(aux, year, month, day) {
  const end = lastWorkDay(aux);
  return !!end && end < new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
}
export function expireAssignments(list, today) {
  let changed = false;
  const next = list.map(aux => {
    if (aux.active === false || aux.removedFromGroup || !(lastWorkDay(aux) < today)) return aux;
    changed = true;
    return { ...aux, active: false };
  });
  return changed ? next : list;
}
export function employmentNotice(aux) {
  const end = lastWorkDay(aux) || "";
  const reason = end && aux.stopAfterTrial && aux.trialEnd === end ? "trial"
    : end && aux.contractReason === "dismissal" ? "dismissal" : "ended";
  return { end, reason, inactive: aux.active === false };
}
export function employmentMessage(notice, today = parisToday()) {
  if (!notice) return "";
  const expired = notice.end && notice.end < today;
  if (!expired && !notice.inactive) return "";
  const base = "Vous n’êtes plus en poste";
  if (!expired) return base + ".";
  const reason = { trial: "Fin de période d’essai", dismissal: "Licenciement", ended: "Fin de contrat" }[notice.reason];
  return base + ". " + (reason || "Fin de contrat") + " · Dernier jour : " + notice.end.split("-").reverse().join("/") + ".";
}
