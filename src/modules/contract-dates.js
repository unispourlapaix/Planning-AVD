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
export function contractStatus(aux, today = parisToday()) {
  const end = lastWorkDay(aux);
  if (end && end < today) return employmentNotice(aux).reason === "trial" ? "Plus en poste · Fin de période d’essai" : employmentNotice(aux).reason === "dismissal" ? "Licenciement" : "Contrat terminé";
  if (aux.removedFromGroup || aux.active === false) return "Plus en poste";
  if (aux.onLeave) return "En congé";
  return aux.trialEnd >= today ? "En période d’essai" : "En poste";
}

export function reminders(aux, today = parisToday()) {
  if (aux.active === false || aux.removedFromGroup || lastWorkDay(aux) < today) return [];
  return [[aux.trialEnd, "Fin d’essai"], [aux.contractEnd, "Fin de contrat"]].flatMap(([date, label]) => {
    const days = (Date.parse(date) - Date.parse(today)) / 86400000;
    if (!date || date > lastWorkDay(aux) || days < 0 || days > 15 || !Number.isFinite(days)) return [];
    return [{ label, days, threshold: days <= 3 ? 3 : days <= 7 ? 7 : 15, date }];
  });
}

// Paris is UTC+1 or UTC+2 at the following local midnight.
export function accessDeadline(end) {
  if (!end) return null;
  const candidate = new Date(Date.parse(end) + 22 * 3600000);
  const hour = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(candidate);
  return parseInt(hour, 10) === 0 ? candidate : new Date(candidate.getTime() + 3600000);
}
