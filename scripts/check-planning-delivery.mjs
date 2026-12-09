import assert from "node:assert/strict";
import { deliverySnapshot, deliveryState, deliveryPeriod, saveDelivery } from "../src/modules/planning-delivery.js";
const options = { year: 2026, month: 11, auxiliaries: [
  { id: "A", name: "Alex", email: "alex@example.test", quota: 10 },
  { id: "B", name: "Camille", email: "camille@example.test", quota: 20 },
], schedule: { 1: { morning: { workers: ["A"], hours: 5 }, afternoon: { workers: ["B"], hours: 5 } } } };
const snapshot = deliverySnapshot(options);
assert.equal(deliveryPeriod(options), "2026-12");
assert.equal(deliveryState(snapshot).status, "Provisoire");
assert.deepEqual(deliveryState(snapshot).pending, ["A", "B"]);
const sent = Object.fromEntries(Object.entries(snapshot).map(([id, value]) => [id, { ...value, status: "Provisoire" }]));
assert.deepEqual(deliveryState(snapshot, { sent }).pending, []);
const changed = deliverySnapshot({ ...options, schedule: { ...options.schedule, 2: { morning: { workers: ["A"], hours: 2 } } } });
assert.equal(deliveryState(changed, { sent }).status, "Modifié");
assert.deepEqual(deliveryState(changed, { sent }).pending, ["A"]);
const confirmed = { status: "Modifié", sent: { ...sent, A: { ...changed.A, status: "Modifié" } } };
assert.equal(deliveryState(changed, confirmed).status, "Modifié");
assert.deepEqual(deliveryState(changed, confirmed).pending, []);
const final = { ...confirmed, finalFingerprint: deliveryState(changed).fingerprint };
assert.equal(deliveryState(changed, final).status, "Définitif");
assert.deepEqual(deliveryState(changed, final).pending, ["A", "B"]);
assert.equal(deliveryState(snapshot, final).status, "Modifié");
assert.deepEqual(deliverySnapshot({ ...options, auxiliaries: [...options.auxiliaries].reverse() }), snapshot);
assert.deepEqual(deliverySnapshot({ ...options, startTime: "11:00" }), snapshot);
assert.deepEqual(deliverySnapshot({ ...options, auxiliaries: options.auxiliaries.map(aux => ({ ...aux, active: false })) }), {});
let write;
await saveDelivery({ ...options, beneficiaryId: "group", db: {
  collection: () => ({ doc: id => id }),
  runTransaction: callback => callback({ get: async () => ({ exists: true, data: () => ({ planningDelivery: { "2026-12": confirmed } }) }), set: (...args) => { write = args; } }),
} }, previous => ({ ...previous, finalFingerprint: "test" }));
assert.deepEqual(write[2], { mergeFields: ["planningDelivery.2026-12"] });
assert.equal(write[1].planningDelivery["2026-12"].sent.B.name, "Camille");
console.log("Delivery OK: provisional, affected recipients, partial confirmation, final validation, changes and scoped transaction.");
