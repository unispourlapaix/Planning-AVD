import assert from "node:assert/strict";
import { accessDeadline, contractStatus, reminders, employmentMessage, employmentNotice } from "../src/modules/contract-dates.js";
const aux = { active: true, trialEnd: "2026-12-31", contractEnd: "2027-03-01" };
for (const days of [15, 7, 3]) {
  const date = "2026-12-" + (31 - days);
  assert.equal(reminders(aux, date)[0].threshold, days);
}
assert.deepEqual(reminders(aux, "2026-12-15"), []);
assert.equal(contractStatus(aux, "2026-12-31"), "En période d’essai");
assert.equal(contractStatus(aux, "2027-01-01"), "En poste");
assert.equal(contractStatus({ ...aux, onLeave: true }, "2027-01-01"), "En congé");
assert.equal(contractStatus({ ...aux, stopAfterTrial: true }, "2027-01-01"), "Plus en poste · Fin de période d’essai");
assert.equal(employmentMessage(employmentNotice(aux), "2027-03-01"), "");
assert.match(employmentMessage(employmentNotice(aux), "2027-03-02"), /Fin de contrat/);
assert.equal(accessDeadline("2026-12-31").toISOString(), "2026-12-31T23:00:00.000Z");
assert.equal(accessDeadline("2026-03-29").toISOString(), "2026-03-29T22:00:00.000Z");
assert.equal(accessDeadline("2026-10-25").toISOString(), "2026-10-25T23:00:00.000Z");
console.log("Statuts, rappels, dernier jour inclus et changements d’heure OK");
