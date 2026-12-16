import React from "react";
import { ContractReminders, EmploymentJournal } from "./modules/employment-panel.js";
import { contractStatus, employmentMessage } from "./modules/contract-dates.js";
import { EmploymentAlert } from "./modules/employment-alert.js";
import { afterContract, expireAssignments, lastWorkDay, parisToday } from "./modules/contract-dates.js";
import { PlanningDeliveryPanel } from "./modules/planning-delivery-panel.js";
import { DayUnavailabilityPanel } from "./modules/day-unavailability-panel.js";
import { removeManualPrimaryWorker } from "./modules/manual-workers.js";
import { AuxiliaryIdentityEditor } from "./modules/auxiliary-identity-editor.js";
import { updateMemberIdentity } from "./modules/member-identity.js";
import { copyMonthWithinQuotas } from "./modules/month-template.js";
import { openCalendarLandscape } from "./modules/calendar-landscape.js";
import { setNotPerformed } from "./modules/attendance.js";
import { applyPreviousDay } from "./modules/previous-day-template.js";
import { DayTemplatePicker } from "./modules/previous-day-picker.js";
import { showShortcutHelp } from "./modules/web-only.js";
import { listedAuxiliaries, retireAuxiliaries, syncAuxiliaryMember, availableAuxiliaryMembers, assignExistingMember } from "./modules/auxiliary-membership.js";
import { TWO_DAY_MODE } from "./modules/two-day-template.js";
import { DEFAULT_AUXILIARIES, DAYS_SHORT, MAX_AUXILIARIES, MONTHS, PALETTE, SHIFT_DEFS, SHIFT_LABEL } from "./modules/constants.js?v=20260726-normal-slots";
import { dayName, monthGrid, monthWeeks, monthContextCells } from "./modules/dates.js";
import { buildSchedule, canWorkShift } from "./modules/scheduler-handover.js?v=20260726-normal-slots";
import { initGoogleAuth, signInWithGoogle, signOut } from "./modules/auth.js?v=20260702-login-refresh";
import {
  createPlanningChangeRequest,
  createNewBeneficiaryAdmin,
  createBeneficiaryId,
  defaultState,
  deleteMemberAccess,
  discardLocalState,
  ensureBeneficiaryIdentity,
  ensureBeneficiaryGroup,
  getUserAccess,
  loadBeneficiaryState,
  grantMemberRole,
  loadRestoreBackup,
  loadState,
  markMonthCleared,
  publishPersonalPlannings,
  requestAccessRole,
  repairBeneficiaryMembers,
  resolveAccessRequest,
  resolvePlanningChangeRequest,
  saveState,
  setMemberAccess,
  subscribeAdminChangeRequests,
  subscribeAccessRequests,
  subscribeOwnAccessRequest,
  subscribeAccessMembers,
  subscribeBeneficiaryDashboard,
  subscribeUserBeneficiaries,
  subscribeUserAccess,
  subscribePersonalChangeRequests,
  subscribePersonalPlanning,
} from "./modules/storage.js?v=20260726-empty-slot";
import { buildCleanPlanningHtml } from "./modules/clean-planning.js?v=20260722-custom-hours";
import { buildManualOverrideList, manualOverrideKey } from "./modules/manual-overrides.js?v=20260726-empty-slot";
import { buildReportHtml } from "./modules/report.js?v=20260722-custom-hours";
import { buildRotationAudit } from "./modules/rotation-audit.js?v=20260726-manual-weekend-free";
import { calculateAssignedHours, calculatePerformedHours, summarizeHours } from "./modules/hour-accounting.js?v=20260722-custom-hours";
import { applyManualAssignments, assignmentsFromSchedule, buildEmptySchedule, clearMonthAssignments, copyPreviousMonthAssignments, removeAutomaticNightMorningAssignments, replaceMonthAssignments } from "./modules/manual-schedule.js?v=20260726-empty-slot";
import { emptyManualSlot, isManualEmptySlot, manualWorkerIds, setManualPrimaryWorker, toggleManualDoubleWorker, clearManualReinforcements } from "./modules/manual-workers.js?v=20260726-empty-slot";
import { mealForDate, mealWeekForDate, shoppingListText, WEEKLY_SHOPPING } from "./modules/meal-planning.js";
import { sharePlanningByEmail } from "./modules/planning-share.js?v=20260722-custom-hours";
import { shiftDisplayLabel } from "./modules/shift-labels.js?v=20260726-normal-slots";
import { breakNoticeForSlot, personalBreakNoticeForSlot } from "./modules/break-rules.js?v=20260722-custom-hours";
import { defaultHoursForShift, hasCustomSlotHours, hasCustomWorkerHours, normalizeHourOverrides, normalizeSlotHour, shiftWorkerHourKey, slotHours, slotWorkerHours } from "./modules/shift-hours.js?v=20260722-custom-hours";
import { TaskPanel } from "./modules/task-panel.js?v=20260627-beneficiary-scope";
import { subscribeTasks, taskScheduleLabel } from "./modules/tasks.js?v=20260702-scroll-lists";
import { AUXILIARY_JOB_OBJECTIVE_TEXT, AUXILIARY_JOB_OBJECTIVE_TITLE, AUXILIARY_JOB_SECTIONS, AUXILIARY_JOB_TITLE, AUXILIARY_WELCOME_CLOSE, AUXILIARY_WELCOME_CONTEXT, AUXILIARY_WELCOME_INTRO, AUXILIARY_WELCOME_PILLARS, AUXILIARY_WELCOME_QUOTE, AUXILIARY_WELCOME_TITLE, buildAuxiliaryJobMeta } from "./modules/auxiliary-welcome.js?v=20260911-onboarding";
import { Button, Checkbox, Field, h, Select, TextInput } from "./ui.js?v=20260702-member-actions";

const { useEffect, useMemo, useRef, useState } = React;

const ROTATION_OPTIONS = [
  { value: TWO_DAY_MODE, label: "2 jours · week-end sur 3", detail: "Lun-mar / jeu-ven / sam-dim. Relais mercredi. Mise au lit 2 h par une autre personne." },
  { value: 1, label: "Jour par jour", detail: "Matin, apres-midi et nuit recalcules chaque jour." },
  { value: "split-day", label: "Journée + soir", detail: "Même auxiliaire matin/apres-midi, puis un autre le soir." },
  { value: 2, label: "Roulement 2 jours", detail: "La personne finit le matin, la suivante commence l'apres-midi." },
  { value: 3, label: "Roulement 3 jours", detail: "Bloc plus stable, toujours termine au matin." },
  { value: 4, label: "Roulement 4 jours", detail: "Longue presence, passage au suivant apres le matin." },
];
const AUX_DAY_OPTIONS = [
  { value: "all", label: "Tous les jours", short: "Tous" },
  { value: "weekdays", label: "Semaine seulement", short: "Semaine" },
  { value: "weekend", label: "Week-end seulement", short: "Week-end" },
  { value: "saturday", label: "Samedi seulement", short: "Samedi" },
  { value: "sunday", label: "Dimanche seulement", short: "Dimanche" },
  { value: "custom", label: "Jours precis", short: "Perso" },
];
const AUX_SHIFT_OPTIONS = [
  { value: "all", label: "Jour et nuit", short: "Tout" },
  { value: "day", label: "Jour seulement", short: "Jour" },
  { value: "morning", label: "Matin seulement", short: "Matin" },
  { value: "afternoon", label: "Après-midi/soir", short: "Soir" },
  { value: "night", label: "Nuits seulement", short: "Nuit" },
];
const AUX_WEEKDAY_OPTIONS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const normalizeRotationMode = value => {
  if (value === TWO_DAY_MODE) return TWO_DAY_MODE;
  if (value === "split-day") return "split-day";
  const number = Number(value);
  return [1, 2, 3, 4].includes(number) ? number : 1;
};
const TASK_PRIORITY_LABELS = { normal: "Normale", important: "Importante", urgent: "Urgente" };
const UI_TEXT = {
  "action.print": { fr: "Imprimer", en: "Print" },
  "action.report": { fr: "Rapport", en: "Report" },
  "action.backup": { fr: "Sauvegarde", en: "Backup" },
  "action.restore": { fr: "Restaurer", en: "Restore" },
  "action.restoreCloud": { fr: "Secours cloud", en: "Cloud restore" },
  "action.publish": { fr: "Sauvegarder cloud", en: "Save cloud" },
  "action.login": { fr: "Connexion", en: "Sign in" },
  "action.loginPending": { fr: "Connexion en cours", en: "Signing in" },
  "action.logout": { fr: "Déconnexion", en: "Sign out" },
  "month.previous": { fr: "Mois précédent", en: "Previous month" },
  "month.next": { fr: "Mois suivant", en: "Next month" },
  "view.month": { fr: "Mois", en: "Month" },
  "view.week": { fr: "Semaine", en: "Week" },
  "view.life": { fr: "Repas et tâches", en: "Meals and tasks" },
  "view.hours": { fr: "Heures", en: "Hours" },
  "view.settings": { fr: "Réglages", en: "Settings" },
};
const ICON_PATHS = {
  calendar: ["M7 3v4M17 3v4M4 9h16M6 5h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z"],
  week: ["M4 5h16M4 12h16M4 19h16M8 5v14M16 5v14"],
  clock: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2"],
  settings: ["M4 7h10M18 7h2M4 17h2M10 17h10M8 14v6M16 4v6"],
  file: ["M6 3h8l4 4v14H6V3ZM14 3v5h5M8 13h8M8 17h6"],
  sparkles: ["M12 3l1.7 5.1L19 10l-5.3 1.9L12 17l-1.7-5.1L5 10l5.3-1.9L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15ZM5 14l.7 1.8L8 16.5l-2.3.7L5 19l-.7-1.8L2 16.5l2.3-.7L5 14Z"],
  star: ["M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8L12 3.5Z"],
  save: ["M5 4h12l2 2v14H5V4ZM8 4v6h8V4M8 20v-6h8v6"],
  restore: ["M4 7v6h6M5 13a7 7 0 1 0 2-7"],
  cloud: ["M7 18a4 4 0 0 1 .7-7.9A6 6 0 0 1 19 12a3 3 0 0 1 0 6H7ZM10 15l2 2 4-5"],
  login: [
    "M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4",
    "M10 17l5-5-5-5M15 12H3",
    "M8 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 12a6 6 0 0 1 10-4.5",
  ],
  logout: [
    "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4",
    "M14 17l5-5-5-5M19 12H8",
    "M16 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM10 21a6 6 0 0 1 10-4.5",
  ],
  print: ["M7 8V3h10v5M7 17H5a3 3 0 0 1 0-6h14a3 3 0 0 1 0 6h-2M7 14h10v7H7v-7Z"],
  mail: ["M4 6h16v12H4V6ZM4 7l8 6 8-6"],
  meal: ["M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M15 3v18M15 3c4 2 5 8 0 11"],
  copy: ["M9 7V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-2M5 7h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"],
  chevronLeft: ["M15 6l-6 6 6 6"],
  chevronRight: ["M9 6l6 6-6 6"],
  close: ["M6 6l12 12M18 6L6 18"],
};
const dayTone = (year, month, day) => {
  const index = new Date(year, month, day).getDay();
  return index === 6 ? " saturday" : index === 0 ? " sunday" : "";
};
const alternateDayTone = day => Number(day) % 2 === 0 ? " even-day" : " odd-day";
function EvenDayStar({ day }) {
  if (Number(day) % 2 !== 0) return null;
  return h("span", { className: "even-day-star", title: "Jour pair", "aria-label": "Jour pair" }, h(Icon, { name: "star" }));
}
function Icon({ name }) {
  return h("svg", {
    className: "icon",
    viewBox: "0 0 24 24",
    "aria-hidden": "true",
  }, (ICON_PATHS[name] || []).map((d, index) => h("path", { key: index, d })));
}
function IconLabel({ icon, label }) {
  return h(React.Fragment, null, h(Icon, { name: icon }), h("span", null, label));
}
const uiLanguage = () => {
  let saved = "";
  try {
    saved = localStorage.getItem("planning-avd-language") || "";
  } catch {}
  const lang = String(saved || document.documentElement.lang || navigator.language || "fr").toLowerCase();
  return lang.startsWith("en") ? "en" : "fr";
};
const uiLabel = key => UI_TEXT[key]?.[uiLanguage()] || UI_TEXT[key]?.fr || key;
const uiHint = key => {
  const item = UI_TEXT[key] || {};
  return [item.fr, item.en].filter(Boolean).join(" / ") || key;
};
const tooltipAttrs = (key, className = "", attrs = {}) => ({
  ...attrs,
  className: `${className} has-tooltip`.trim(),
  title: uiHint(key),
  "aria-label": uiLabel(key),
  "data-tooltip": uiHint(key),
  "data-ui-key": key,
});
function MenuIconButton({ icon, textKey, className = "", action, view, ...props }) {
  const attrs = {
    ...(action ? { "data-action": action } : {}),
    ...(view ? { "data-view": view } : {}),
  };
  return h(Button, { ...tooltipAttrs(textKey, `icon-only menu-icon ${className}`, attrs), ...props }, h(Icon, { name: icon }));
}
function MenuTabButton({ icon, textKey, view, active, onClick }) {
  return h(Button, {
    ...tooltipAttrs(textKey, "tab icon-tab", { "data-view": view, "data-action": `view-${view}` }),
    active,
    onClick,
  }, h(Icon, { name: icon }));
}

function DayActivityButton({ year, month, day, onOpen }) {
  const meal = mealForDate(year, month, day);
  return h("button", {
    className: "day-activity-btn",
    "aria-label": `Activités du ${day} ${MONTHS[month]}`,
    type: "button",
    title: `Activités du jour : repas, courses et détails. Repas : ${meal.title}`,
    onClick: () => onOpen?.({ year, month, day }),
  }, h("span", { className: "activity-plus" }, "+"), h("span", null, "Détail"));
}

function MealPlannerModal({ selectedDate, onClose, dayOutings = {}, onDayOutingsChange }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [outingInput, setOutingInput] = useState("");
  const week = selectedDate ? mealWeekForDate(selectedDate.year, selectedDate.month, selectedDate.day) : [];
  useEffect(() => {
    if (!selectedDate || !week.length) return;
    const selectedKey = `${selectedDate.year}-${selectedDate.month}-${selectedDate.day}`;
    setSelectedIndex(Math.max(0, week.findIndex(item => item.dateKey === selectedKey)));
  }, [selectedDate?.year, selectedDate?.month, selectedDate?.day]);
  const meal = week[selectedIndex] || week[0] || null;
  const outingKey = meal?.dateKey || "";
  useEffect(() => {
    if (!outingKey) return;
    setOutingInput("");
  }, [outingKey]);
  if (!selectedDate || !meal) return null;
  const outings = Array.isArray(dayOutings?.[outingKey]) ? dayOutings[outingKey] : [];
  const canEditOutings = typeof onDayOutingsChange === "function";
  const copyShopping = async () => {
    await navigator.clipboard?.writeText(shoppingListText(week));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  const setSavedOutings = next => {
    if (outingKey) onDayOutingsChange?.(outingKey, next);
  };
  const addOuting = () => {
    const title = outingInput.trim();
    if (!title || !canEditOutings) return;
    setSavedOutings([...outings, { id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, title }]);
    setOutingInput("");
  };
  const removeOuting = id => setSavedOutings(outings.filter(item => item.id !== id));

  return h("div", { className: "modal-backdrop", onClick: onClose },
    h("section", { className: "meal-planner", onClick: event => event.stopPropagation() },
      h("div", { className: "title-row" },
        h("div", null,
          h("h3", null, "Repas et courses de la semaine"),
          h("div", { className: "muted" }, "Rotation sur 7 jours · quantites pour environ 4 personnes"),
        ),
        h(Button, { className: "icon-btn", title: "Fermer", onClick: onClose }, h(Icon, { name: "close" })),
      ),
      h("div", { className: "meal-week-tabs" }, week.map((item, index) => h("button", {
        className: `meal-day-tab${index === selectedIndex ? " active" : ""}`,
        key: item.dateKey,
        onClick: () => setSelectedIndex(index),
      }, h("b", null, item.dayName.slice(0, 3)), h("span", null, item.short)))),
      h("div", { className: "meal-planner-grid" },
        h("article", { className: "recipe-card" },
          h("div", { className: "recipe-date" }, `${meal.dayName} ${meal.day}/${meal.month + 1}`),
          h("h3", null, meal.title),
          h("h4", null, "Ingredients"),
          h("ul", null, meal.ingredients.map(item => h("li", { key: item }, item))),
          h("h4", null, "Recette"),
          h("ol", null, meal.steps.map(item => h("li", { key: item }, item))),
          h("section", { className: "day-outings" },
            h("div", { className: "title-row" },
              h("div", null,
                h("h4", null, "Sorties du jour"),
                h("div", { className: "muted" }, "Rendez-vous, promenade, courses rapides ou activité à prévoir."),
              ),
            ),
            canEditOutings ? h("div", { className: "outing-form" },
                h("input", {
                  value: outingInput,
                  onChange: event => setOutingInput(event.target.value),
                  onKeyDown: event => { if (event.key === "Enter") addOuting(); },
                  placeholder: "Ajouter une sortie",
                }),
                h(Button, { active: true, onClick: addOuting }, "+"),
              ) : null,
            outings.length
              ? h("ul", { className: `outing-list${canEditOutings ? "" : " readonly"}` }, outings.map(item => h("li", { key: item.id },
                  h("span", null, item.title),
                  canEditOutings ? h(Button, { className: "outing-remove", title: "Retirer", onClick: () => removeOuting(item.id) }, "x") : null,
                )))
              : h("div", { className: "muted" }, "Aucune sortie notée pour ce jour."),
          ),
        ),
        h("aside", { className: "shopping-card" },
          h("div", { className: "title-row" },
            h("h3", null, "Courses de la semaine"),
            h(Button, { onClick: copyShopping }, h(IconLabel, { icon: "copy", label: copied ? "Copiee" : "Copier" })),
          ),
          h("div", { className: "shopping-groups" }, WEEKLY_SHOPPING.map(group => h("section", { key: group.category },
            h("h4", null, group.category),
            h("ul", null, group.items.map(item => h("li", { key: item }, item))),
          ))),
        ),
      ),
    ),
  );
}

const cloneDefaultAux = () => DEFAULT_AUXILIARIES.map(aux => ({ ...aux, customDays: [...aux.customDays] }));
const normalizeAuxiliaries = (saved) => {
  const defaults = cloneDefaultAux();
  if (Array.isArray(saved?.auxiliaries)) {
    return saved.auxiliaries.map((aux, index) => {
      const base = defaults[index] || {
        ...defaults[0],
        id: aux?.id || `P${index + 1}`,
        name: `Auxiliaire ${index + 1}`,
        lead: false,
        night: false,
      };
      return {
        ...base,
        ...aux,
        id: aux?.id || base.id,
        name: (aux?.name || saved?.names?.[aux?.id] || base.name || `Auxiliaire ${index + 1}`).trim(),
        active: aux?.active !== false,
        coverage: aux?.coverage ?? /^marie\b/i.test(aux?.name || ""),
        customDays: Array.isArray(aux?.customDays) ? aux.customDays : base.customDays,
      };
    });
  }
  if (saved?.names && typeof saved.names === "object") {
    return defaults.map(aux => ({ ...aux, name: saved.names[aux.id] || aux.name }));
  }
  return defaults;
};
const colorFor = index => PALETTE[index % PALETTE.length];
const auxName = (auxiliaries, id) => {
  const index = auxiliaries.findIndex(aux => aux.id === id);
  const aux = auxiliaries[index];
  return aux?.name || `Auxiliaire ${index >= 0 ? index + 1 : ""}`.trim() || "A definir";
};
const planningNames = (auxiliaries, ids) => ids
  .slice(0, 1)
  .map(id => auxName(auxiliaries, id))
  .join("");
const shortAuxName = (auxiliaries, id) => auxName(auxiliaries, id).slice(0, 3);
const shiftWorkerIds = entry => Array.isArray(entry?.workers) ? entry.workers.filter(Boolean) : (entry?.worker ? [entry.worker] : []);
const displayHours = summarizeHours;
const assignmentSummary = (raw = {}, fallbackQuota = 0) => {
  const quota = Number(raw.quota ?? fallbackQuota) || Number(fallbackQuota) || 0;
  const total = Number(raw.total) || 0;
  const remaining = Math.max(0, Math.round((quota - total) * 100) / 100);
  const over = Math.max(0, Math.round((total - quota) * 100) / 100);
  const percent = quota > 0 ? Math.min(100, Math.round((Math.min(total, quota) / quota) * 100)) : 0;
  return { ...raw, total, quota, remaining, over, percent };
};
const overrideKey = manualOverrideKey;
const clearSlotHourOverrides = (current = {}, key = "") =>
  Object.fromEntries(Object.entries(current).filter(([itemKey]) => itemKey !== key && !itemKey.startsWith(`${key}::`)));
const pruneSlotWorkerHourOverrides = (current = {}, key = "", workers = []) => {
  const keep = new Set(workers.map(String));
  return Object.fromEntries(Object.entries(current).filter(([itemKey]) => {
    if (!itemKey.startsWith(`${key}::`)) return true;
    return keep.has(itemKey.slice(`${key}::`.length));
  }));
};
const requestSlotKey = (day, shift) => `${day}-${shift}`;
const requestStatusLabel = status => ({
  pending: "En attente",
  approved: "Validée",
  rejected: "Refusée",
}[status] || "Demande");
const extractBackupJson = text => {
  const raw = String(text || "").trim();
  const match = raw.match(/----- DEBUT SAUVEGARDE PLANNING-AVD -----(.*?)----- FIN SAUVEGARDE PLANNING-AVD -----/s);
  return (match ? match[1] : raw).trim();
};
const formatCloudTime = () => new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
const timestampToDate = value => {
  if (!value) return null;
  if (typeof value.toDate === "function") return value.toDate();
  if (Number.isFinite(value.seconds)) return new Date(value.seconds * 1000);
  if (Number.isFinite(value._seconds)) return new Date(value._seconds * 1000);
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
};
const formatDashboardDate = value => {
  const date = timestampToDate(value);
  return date ? date.toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "Pas encore";
};
const periodKey = (year, month) => `${year}-${String(month + 1).padStart(2, "0")}`;
const normalizeDayOutings = value => Object.fromEntries(Object.entries(value && typeof value === "object" ? value : {})
  .map(([key, items]) => [key, (Array.isArray(items) ? items : [])
    .map((item, index) => {
      const title = typeof item === "string" ? item : item?.title;
      return {
        id: String(item?.id || `${key}-${index}`),
        title: String(title || "").trim(),
      };
    })
    .filter(item => item.title)])
  .filter(([, items]) => items.length));
const normalizeClearedMonths = value => Object.fromEntries(Object.entries(value && typeof value === "object" ? value : {})
  .filter(([key, clearedAt]) => /^\d{4}-\d{2}$/.test(key) && clearedAt)
  .map(([key, clearedAt]) => [key, String(clearedAt)]));
const withoutClearedMonth = (clearedMonths, year, month) => {
  const next = normalizeClearedMonths(clearedMonths);
  delete next[periodKey(year, month)];
  return next;
};
const stateSignature = state => JSON.stringify(state);
const ADMIN_ROLE_TIMEOUT_MS = 4500;
const normalizeTypedEmail = value => String(value || "").trim().toLowerCase();
const hasIncompleteAuxEmail = auxiliaries => (Array.isArray(auxiliaries) ? auxiliaries : [])
  .some(aux => aux?.active !== false && normalizeTypedEmail(aux.email) && !MEMBER_EMAIL_PATTERN.test(normalizeTypedEmail(aux.email)));
const firstIncompleteAuxEmail = auxiliaries => (Array.isArray(auxiliaries) ? auxiliaries : [])
  .find(aux => aux?.active !== false && normalizeTypedEmail(aux.email) && !MEMBER_EMAIL_PATTERN.test(normalizeTypedEmail(aux.email)));
const openHtmlDocument = ({ html, fileName, blockedMessage }) => {
  const win = window.open("", "_blank");
  if (win) {
    win.document.write(html);
    win.document.close();
    win.focus();
    return true;
  }
  const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  alert(blockedMessage);
  return false;
};

function TopBar({ authState, sessionRole, isAdmin, roleReady, cloudStatus, view, setView, year, month, setYear, setMonth, beneficiaryName, loginPending = false, onLogin, onLogout, onCleanView, onReport, onShareBackup, onRestoreBackup, onRestoreCloudBackup, onPublish }) {
  const disconnected = !authState.user;
  const moveMonth = delta => {
    const date = new Date(year, month + delta, 1);
    setYear(date.getFullYear());
    setMonth(date.getMonth());
  };
  const statusKind = cloudStatus?.kind || (authState.user ? "idle" : "local");
  const statusText = cloudStatus?.text || (authState.user ? "Cloud pret" : "Local uniquement");
  const roleKind = !authState.user ? "local" : !roleReady ? "saving" : isAdmin ? "saved" : "local";
  const roleText = !authState.user
    ? "Non connecté"
    : !roleReady
      ? "Rôle..."
      : isAdmin
        ? "Administrateur"
        : sessionRole?.role === "viewer"
          ? ACCESS_ROLE_LABELS.viewer
          : "Auxiliaire";

  const tabs = [
    ["week", "week", "view.week"],
    ["life", "meal", "view.life"],
    ["hours", "clock", "view.hours"],
    ["config", "settings", "view.settings"],
  ];

  return h("header", { className: `topbar${disconnected ? " disconnected" : ""}` },
    h("div", { className: "title-row" },
      h("div", null,
        h("h1", null, "Planning-AVD"),
        h("div", { className: "cloud-line" },
          h("span", { className: `role-pill ${roleKind}` }, roleText),
          h("span", { className: `cloud-status ${statusKind}` }, statusText),
          beneficiaryName ? h("span", { className: "muted" }, `Bénéficiaire : ${beneficiaryName}`) : null,
          h("span", { className: "muted" }, authState.user ? authState.user.email : "Connexion Google disponible"),
        ),
      ),
      h("div", { className: "action-row" },
        h(Button, { className: "web-shortcut", title: "Créer un raccourci vers le site", onClick: showShortcutHelp }, h(IconLabel, { icon: "star", label: "Raccourci" })),
        h(MenuIconButton, { icon: "print", textKey: "action.print", action: "print", onClick: onCleanView }),
        h(MenuIconButton, { icon: "file", textKey: "action.report", action: "report", onClick: onReport }),
        h(MenuIconButton, { icon: "save", textKey: "action.backup", action: "backup", onClick: onShareBackup }),
        h(MenuIconButton, { icon: "restore", textKey: "action.restore", action: "restore", onClick: onRestoreBackup }),
        authState.user && isAdmin ? h(MenuIconButton, { icon: "restore", textKey: "action.restoreCloud", action: "restore-cloud", onClick: onRestoreCloudBackup }) : null,
        authState.user && isAdmin ? h(MenuIconButton, { icon: "cloud", textKey: "action.publish", action: "publish", active: true, onClick: onPublish }) : null,
        authState.user
          ? h(MenuIconButton, { icon: "logout", textKey: "action.logout", action: "logout", active: true, onClick: onLogout })
          : h(MenuIconButton, { icon: "login", textKey: loginPending ? "action.loginPending" : "action.login", action: "login", onClick: onLogin, disabled: loginPending }),
      ),
    ),
    disconnected ? h("div", { className: "offline-notice" },
      h(Icon, { name: "login" }),
      h("span", null, loginPending ? "Connexion Google en cours..." : "Vous êtes déconnecté : les données cloud et les partages sont grisés jusqu'à la connexion."),
    ) : null,
    authState.error ? h("div", { className: "muted" }, authState.error) : null,
    h("div", { className: "month-row" },
      h(MenuIconButton, { icon: "chevronLeft", textKey: "month.previous", className: "month-nav-btn", action: "month-previous", onClick: () => moveMonth(-1) }),
      h("h2", { style: { margin: 0 } }, h(Button, { ...tooltipAttrs("view.month", "month-title-btn", { "data-view": "month", "data-action": "view-month" }), active: view === "month", onClick: () => setView("month") }, h(IconLabel, { icon: "calendar", label: `${MONTHS[month]} ${year}` }))),
      h(MenuIconButton, { icon: "chevronRight", textKey: "month.next", className: "month-nav-btn", action: "month-next", onClick: () => moveMonth(1) }),
    ),
    h("nav", { className: "tabs" }, tabs.map(tab => h(MenuTabButton, {
      key: tab[0],
      view: tab[0],
      icon: tab[1],
      textKey: tab[2],
      active: view === tab[0],
      onClick: () => setView(tab[0]),
    }))),
  );
}

function ChangeRequestModal({ edit, planning, authState, onClose, onSubmit, saving }) {
  const [targetKey, setTargetKey] = useState("");
  const [message, setMessage] = useState("");
  if (!edit) return null;
  const userEmail = String(authState.user?.email || "").toLowerCase();
  const personalName = String(planning?.name || "").trim().toLowerCase();
  const team = (planning?.team || []).filter(member =>
    String(member.email || "").toLowerCase() !== userEmail
    && String(member.name || "").trim().toLowerCase() !== personalName);
  const targetKeyFor = (member, index) => String(member.email || member.name || `member-${index}`);
  const target = team.find((member, index) => targetKeyFor(member, index) === targetKey);
  return h("div", { className: "modal-backdrop", onClick: onClose },
    h("section", { className: "slot-editor change-request-modal", onClick: event => event.stopPropagation() },
      h("div", { className: "title-row" },
        h("div", null,
          h("h3", null, "Demande d'échange"),
          h("div", { className: "muted" }, `${SHIFT_LABEL[edit.shift]} · ${edit.day} ${MONTHS[edit.month]}`),
        ),
        h(Button, { className: "icon-btn", title: "Fermer", onClick: onClose }, h(Icon, { name: "close" })),
      ),
      h(Field, { label: "Proposer un échange avec" }, h(Select, { value: targetKey, onChange: setTargetKey },
        h("option", { value: "" }, "À définir par l'admin"),
        team.map((member, index) => h("option", { key: targetKeyFor(member, index), value: targetKeyFor(member, index) }, member.name || member.email)),
      )),
      h(Field, { label: "Message pour l'admin" }, h("textarea", {
        value: message,
        onChange: event => setMessage(event.target.value),
        placeholder: "Exemple : je peux échanger avec Sarah, ou je ne peux pas faire ce soir.",
        rows: 4,
      })),
      h("div", { className: "request-actions" },
        h(Button, { onClick: onClose }, "Annuler"),
        h(Button, {
          active: true,
          disabled: saving,
          onClick: () => onSubmit({ targetEmail: target?.email || "", targetName: target?.name || "", message }),
        }, saving ? "Envoi..." : "Envoyer la demande"),
      ),
    ),
  );
}

function PersonalChangeRequestsPanel({ requests, error }) {
  if (!requests.length && !error) return null;
  const visible = requests.slice(0, 5);
  return h("section", { className: "panel request-panel" },
    h("div", { className: "title-row" },
      h("div", null,
        h("h3", null, "Mes demandes"),
        h("div", { className: "muted" }, error || `${requests.length} demande(s) pour ce mois.`),
      ),
    ),
    h("div", { className: "request-list" }, visible.map(request => h("div", { key: request.id, className: `request-item ${request.status || "pending"}` },
      h("span", { className: "manual-chip" }, `${request.day} ${MONTHS[request.month]}`),
      h("span", null,
        h("b", null, SHIFT_LABEL[request.shift] || request.shift),
        h("small", null, `${requestStatusLabel(request.status)}${request.targetName ? ` · ${request.targetName}` : ""}`),
      ),
    ))),
  );
}

function PersonalTaskOverview({ authState, beneficiaryId, year, month, onOpenTasks }) {
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!authState.db || !authState.user || !beneficiaryId) {
      setTasks([]);
      return;
    }
    setError("");
    return subscribeTasks({
      db: authState.db,
      user: authState.user,
      beneficiaryId,
      onChange: setTasks,
      onError: nextError => setError(`Tâches indisponibles : ${nextError.message}`),
    });
  }, [authState.db, authState.user, beneficiaryId]);

  if (!authState.user || !beneficiaryId) return null;
  const openTasks = tasks.filter(task => task.completed !== true);
  const visibleTasks = openTasks.slice(0, 8);
  return h("section", { className: "panel personal-task-overview" },
    h("div", { className: "title-row" },
      h("div", null,
        h("h3", null, "Tâches à voir"),
        h("div", { className: "muted" }, error || `${openTasks.length} ouverte(s) pour ce dossier.`),
      ),
      h(Button, { onClick: onOpenTasks }, h(IconLabel, { icon: "meal", label: "Tout voir" })),
    ),
    visibleTasks.length
      ? h("div", { className: "personal-task-scroll" }, visibleTasks.map(task => {
          const schedule = taskScheduleLabel(task, { year, month });
          const meta = [
            task.assignedName ? `Pour ${task.assignedName}` : "",
            schedule,
            TASK_PRIORITY_LABELS[task.priority] || TASK_PRIORITY_LABELS.normal,
          ].filter(Boolean).join(" · ");
          return h("article", { key: task.id, className: `personal-task-item priority-${task.priority || "normal"}` },
            h("span", { className: "task-dot" }),
            h("span", { className: "task-main" },
              h("b", null, task.title || "Tâche"),
              h("small", null, meta || "Sans créneau"),
            ),
          );
        }))
      : h("div", { className: "task-empty" }, error ? "Impossible de charger les tâches pour le moment." : "Aucune tâche ouverte."),
  );
}

function PersonalDayCard({ day, entries, entriesByDay = {}, calendarByDay = {}, year, month, requestBySlot, onOpenMeal, onRequestChange, canRequest = true, currentWeek = false }) {
  const hasPresence = entries.length > 0;
  const today = new Date();
  const isToday = today.getFullYear() === year && today.getMonth() === month && today.getDate() === Number(day);
  return h("div", { className: `day-card personal-day${alternateDayTone(day)}${dayTone(year, month, day)}${hasPresence ? " presence-day" : " rest-day"}${isToday ? " today" : ""}${currentWeek ? " current-week-day" : ""}` },
    h("div", { className: "day-head" }, h("span", null, day), h("span", null, dayName(year, month, day))),
    SHIFT_DEFS.map(shift => {
      const entry = entries.find(item => item.shift === shift.id);
      const request = requestBySlot?.[requestSlotKey(day, shift.id)];
      const label = shiftDisplayLabel({ shift: shift.id, entriesByDay, calendarByDay, day });
      const notice = entry ? personalBreakNoticeForSlot({ shift: shift.id, entriesByDay, day }) : null;
      const content = [
        h("span", { className: "slot-label", key: "label" }, label),
        h("span", { key: "text" }, entry ? "Présent" : "Repos"),
        notice ? h("span", { key: "notice", className: `break-badge ${notice.type}`, title: notice.title }, notice.label) : null,
        request ? h("span", { key: "request", className: `request-badge ${request.status || "pending"}` }, requestStatusLabel(request.status)) : null,
      ];
      if (entry && canRequest) return h("button", {
        className: `personal-slot scheduled requestable-slot ${request ? "has-request" : ""}`,
        key: shift.id,
        title: request ? "Demande déjà envoyée" : "Demander un échange",
        disabled: request?.status === "pending",
        onClick: () => onRequestChange({ year, month, day, shift: shift.id }),
      }, content);
      return h("div", { className: `personal-slot${entry ? " scheduled" : ""}`, key: shift.id },
        h("span", { className: "slot-label" }, label),
        h("span", null, entry ? "Présent" : "Repos"),
      );
    }),
    h(DayActivityButton, { year, month, day, onOpen: onOpenMeal }),
  );
}

function PersonalView({ authState, sessionRole, year, month, setYear, setMonth, planning, access = [], selectedBeneficiaryId = "", onSelectBeneficiary, error, onLogout }) {
  const [personalView, setPersonalView] = useState("week");
  const [mealDate, setMealDate] = useState(null);
  const [requestEdit, setRequestEdit] = useState(null);
  const [requestSaving, setRequestSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [changeRequests, setChangeRequests] = useState([]);
  const [changeRequestError, setChangeRequestError] = useState("");
  const canContribute = sessionRole?.canContribute !== false;
  const personalRoleText = sessionRole?.role === "viewer" ? ACCESS_ROLE_LABELS.viewer : "Auxiliaire";
  const activeAccess = access.filter(item => item.active !== false);
  const selectedAccess = activeAccess.find(item => item.beneficiaryId === selectedBeneficiaryId) || null;
  const selectedId = selectedBeneficiaryId || planning?.beneficiaryId || activeAccess[0]?.beneficiaryId || "";
  const visiblePlanning = !selectedId || String(planning?.beneficiaryId || "") === selectedId ? planning : null;
  const primaryAccess = selectedAccess || activeAccess.find(item => item.beneficiaryId === visiblePlanning?.beneficiaryId) || activeAccess[0] || null;
  const accessBeneficiaryId = selectedId || visiblePlanning?.beneficiaryId || primaryAccess?.beneficiaryId || "";
  const accessBeneficiaryName = primaryAccess?.beneficiaryName || visiblePlanning?.beneficiaryName || "";
  useEffect(() => {
    const openLife = () => setPersonalView("life");
    window.addEventListener("planning-avd-open-life", openLife);
    return () => window.removeEventListener("planning-avd-open-life", openLife);
  }, []);
  useEffect(() => {
    if (!visiblePlanning && !accessBeneficiaryId) return;
    window.__planningAvdCurrentState = {
      ...(window.__planningAvdCurrentState || {}),
      year,
      month,
      beneficiaryId: accessBeneficiaryId,
      beneficiaryName: accessBeneficiaryName,
      personal: true,
    };
  }, [visiblePlanning, year, month, accessBeneficiaryId, accessBeneficiaryName]);
  useEffect(() => {
    const openMeal = event => setMealDate(event.detail);
    const requestChange = event => {
      if (!canContribute) return;
      const detail = event.detail || {};
      if (!detail.day || !detail.shift) return;
      setRequestEdit({
        year,
        month,
        day: Number(detail.day),
        shift: detail.shift,
      });
    };
    window.addEventListener("planning-avd-open-meal", openMeal);
    window.addEventListener("planning-avd-request-change", requestChange);
    return () => {
      window.removeEventListener("planning-avd-open-meal", openMeal);
      window.removeEventListener("planning-avd-request-change", requestChange);
    };
  }, [year, month, canContribute]);
  useEffect(() => {
    if (!authState.db || !authState.user || !canContribute || !accessBeneficiaryId) {
      setChangeRequests([]);
      return;
    }
    setChangeRequestError("");
    return subscribePersonalChangeRequests({
      db: authState.db,
      user: authState.user,
      year,
      month,
      beneficiaryId: accessBeneficiaryId,
      onChange: setChangeRequests,
      onError: error => setChangeRequestError(`Demandes indisponibles : ${error.message}`),
    });
  }, [authState.db, authState.user, year, month, accessBeneficiaryId, canContribute]);
  const moveMonth = delta => {
    const date = new Date(year, month + delta, 1);
    setYear(date.getFullYear());
    setMonth(date.getMonth());
  };
  const byDay = Object.fromEntries(Array.from({ length: new Date(year, month + 1, 0).getDate() }, (_, index) => [index + 1, []]));
  (visiblePlanning?.entries || []).forEach(entry => { if (byDay[entry.day]) byDay[entry.day].push(entry); });
  const calendarByDay = Object.fromEntries((visiblePlanning?.calendar || []).map(item => [item.day, item]));
  const workedDays = Object.entries(byDay).filter(([, entries]) => entries.length);
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;
  const weekGroups = monthWeeks(year, month).map(days => days.filter(day => day && byDay[day]));
  const currentWeekIndex = isCurrentMonth ? weekGroups.findIndex(days => days.includes(today.getDate())) : -1;
  const orderedWeekGroups = currentWeekIndex > -1
    ? [...weekGroups.slice(currentWeekIndex), ...weekGroups.slice(0, currentWeekIndex)]
    : weekGroups;
  const requestBySlot = Object.fromEntries(changeRequests.map(request => [requestSlotKey(request.day, request.shift), request]));
  const beneficiaryLabel = accessBeneficiaryName ? `Bénéficiaire : ${accessBeneficiaryName}` : "Planning personnel transmis par votre administrateur.";
  const pendingMessage = activeAccess.length
    ? "Votre accès au bénéficiaire est actif. Le planning du mois n'a pas encore été transmis."
    : "Votre administrateur n'a pas encore transmis de planning pour ce mois.";
  const logout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await onLogout?.();
    } catch (error) {
      alert(`Déconnexion impossible : ${error.message}`);
      setLoggingOut(false);
    }
  };
  const sendChangeRequest = async ({ targetEmail, targetName, message }) => {
    if (!requestEdit) return;
    if (!canContribute) return alert("Votre acces est en lecture seule.");
    setRequestSaving(true);
    try {
      await createPlanningChangeRequest({
        db: authState.db,
        user: authState.user,
        planning: visiblePlanning,
        year: requestEdit.year,
        month: requestEdit.month,
        day: requestEdit.day,
        shift: requestEdit.shift,
        targetEmail,
        targetName,
        message,
      });
      setRequestEdit(null);
    } catch (error) {
      alert(`Demande impossible : ${error.message}`);
    } finally {
      setRequestSaving(false);
    }
  };
  return h("main", { className: `app personal-app${personalView === "life" ? " life-view" : ""}` },
    h("header", { className: "topbar" },
      h("div", { className: "title-row" },
        h("div", null,
          h("h1", null, "Mon planning"),
          h("div", { className: "cloud-line" },
            h("span", { className: "role-pill local" }, personalRoleText),
            h("span", { className: `cloud-status ${visiblePlanning || activeAccess.length ? "saved" : "saving"}` }, visiblePlanning ? "Planning reçu" : activeAccess.length ? "Accès actif" : "En attente"),
            h("span", { className: "muted" }, authState.user?.email || ""),
          ),
        ),
        h("div", { className: "action-row" },
          h(Button, { className: "web-shortcut", title: "Créer un raccourci vers le site", onClick: showShortcutHelp }, h(IconLabel, { icon: "star", label: "Raccourci" })),
          h(MenuIconButton, { icon: "print", textKey: "action.print", action: "print", onClick: () => window.print() }),
          h(MenuIconButton, { icon: "logout", textKey: "action.logout", action: "logout", active: true, onClick: logout, disabled: loggingOut }),
        ),
      ),
      h("div", { className: "month-row" },
        h(MenuIconButton, { icon: "chevronLeft", textKey: "month.previous", className: "month-nav-btn", action: "month-previous", onClick: () => moveMonth(-1) }),
        h("h2", { style: { margin: 0 } }, h(Button, { ...tooltipAttrs("view.month", "month-title-btn", { "data-view": "month", "data-action": "view-month" }), active: personalView === "month", onClick: () => setPersonalView("month") }, h(IconLabel, { icon: "calendar", label: `${MONTHS[month]} ${year}` }))),
        h(MenuIconButton, { icon: "chevronRight", textKey: "month.next", className: "month-nav-btn", action: "month-next", onClick: () => moveMonth(1) }),
      ),
      h("nav", { className: "tabs personal-tabs" },
        h(MenuTabButton, { active: personalView === "week", view: "week", icon: "week", textKey: "view.week", onClick: () => setPersonalView("week") }),
        h(MenuTabButton, { active: personalView === "month", view: "month", icon: "calendar", textKey: "view.month", onClick: () => setPersonalView("month") }),
        h(MenuTabButton, { active: personalView === "life", view: "life", icon: "meal", textKey: "view.life", onClick: () => setPersonalView("life") }),
      ),
    ),
    h("section", { className: "layout" },
      error && !visiblePlanning ? h("div", { className: "panel muted" }, error) : null,
      activeAccess.length > 1 ? h("div", { className: "panel personal-beneficiary-picker" },
        h("div", null,
          h("h3", null, "Bénéficiaire"),
          h("div", { className: "muted" }, "Choisir le dossier à afficher."),
        ),
        h(Select, { value: accessBeneficiaryId, onChange: value => onSelectBeneficiary?.(value) },
          activeAccess.map(item => h("option", { key: item.beneficiaryId, value: item.beneficiaryId }, item.beneficiaryName || "Bénéficiaire sans nom")),
        ),
      ) : null,
      personalView === "life" && accessBeneficiaryId ? h(TaskPanel, { authState, auxiliaries: visiblePlanning?.team || [], year, month, beneficiaryId: accessBeneficiaryId, canContribute }) : null,
      personalView !== "life" && accessBeneficiaryId ? h(PersonalTaskOverview, { authState, beneficiaryId: accessBeneficiaryId, year, month, onOpenTasks: () => setPersonalView("life") }) : null,
      personalView !== "life" && accessBeneficiaryId && canContribute ? h(DayUnavailabilityPanel, { key: accessBeneficiaryId, authState, beneficiaryId: accessBeneficiaryId, year, month }) : null,
      personalView !== "life" && visiblePlanning
        ? h("div", { className: "panel personal-summary" },
            h("div", null, h("h3", null, visiblePlanning.name || "Mon planning"), h("div", { className: "muted" }, beneficiaryLabel)),
          )
        : null,
      personalView !== "life" && !visiblePlanning
        ? h("div", { className: "panel personal-empty-panel" },
            h("h3", null, "Planning en attente"),
            h("div", { className: "muted" }, error || pendingMessage),
            activeAccess.length ? h("div", { className: "personal-access-list" }, activeAccess.map(item => h("article", { key: item.beneficiaryId || item.id },
              h("b", null, item.beneficiaryName || "Bénéficiaire sans nom"),
              h("small", null, ACCESS_ROLE_LABELS[item.role] || item.role || "Accès actif"),
            ))) : null,
            h("div", { className: "personal-empty-actions" },
              h(Button, { active: true, onClick: logout, disabled: loggingOut }, h(IconLabel, { icon: "logout", label: loggingOut ? "Sortie..." : "Se déconnecter" })),
            ),
          )
        : null,
      personalView !== "life" && canContribute ? h(PersonalChangeRequestsPanel, { requests: changeRequests, error: changeRequestError }) : null,
      visiblePlanning && personalView === "week"
        ? h("div", { className: "week-grid personal-planning-scroll" }, orderedWeekGroups.map(days => {
            const currentWeek = isCurrentMonth && days.includes(today.getDate());
            return h("section", { className: `panel personal-week-panel${currentWeek ? " current-week" : ""}`, key: days.join("-") },
              h("h3", null, currentWeek ? `Semaine actuelle · ${days[0]} ${MONTHS[month]}` : `Semaine du ${days[0]} ${MONTHS[month]}`),
              h("div", { className: "week-days" }, days.map(day => h(PersonalDayCard, { key: day, day, entries: byDay[day], entriesByDay: byDay, calendarByDay, year, month, requestBySlot, onOpenMeal: setMealDate, onRequestChange: setRequestEdit, canRequest: canContribute, currentWeek }))),
            );
          }))
        : null,
      visiblePlanning && personalView === "month"
        ? h("div", { className: "personal-month-list personal-planning-scroll" }, workedDays.map(([day, entries]) => h(PersonalDayCard, { key: day, day, entries, entriesByDay: byDay, calendarByDay, year, month, requestBySlot, onOpenMeal: setMealDate, onRequestChange: setRequestEdit, canRequest: canContribute })))
        : null,
    ),
    h(ChangeRequestModal, { edit: requestEdit, planning: visiblePlanning, authState, onClose: () => setRequestEdit(null), onSubmit: sendChangeRequest, saving: requestSaving }),
    h(MealPlannerModal, { selectedDate: mealDate, onClose: () => setMealDate(null), dayOutings: visiblePlanning?.dayOutings || {} }),
  );
}

function AssignmentProgress({ auxiliaries, assignedHours }) {
  return h("section", { className: "assignment-progress" }, auxiliaries.map((aux, index) => {
    const data = assignmentSummary(assignedHours[aux.id], aux.quota);
    const c = colorFor(index);
    const status = data.over > 0 ? `Dépassement ${data.over}h` : data.remaining > 0 ? `Reste ${data.remaining}h` : "Quota attribué";
    return h("div", { className: `panel assignment-card${data.over > 0 ? " over" : data.remaining === 0 ? " complete" : ""}`, key: aux.id },
      h("div", { className: "title-row" },
        h("div", null,
          h("div", { className: "pill", style: { background: c.light, color: c.text } }, aux.name || aux.id),
          h("div", { className: "muted", style: { marginTop: 6 } }, `${data.total}h attribuées / ${data.quota}h`),
        ),
        h("b", { style: { color: data.over > 0 ? "#a02828" : c.text } }, status),
      ),
      h("div", { className: "progress assignment-bar" }, h("span", { style: { width: `${data.percent}%`, background: data.over > 0 ? "#E08A8A" : c.solid } })),
      h("div", { className: "assignment-meta" },
        h("span", null, `Matin ${data.morning || 0}h`),
        h("span", null, `Après-midi ${data.afternoon || 0}h`),
        h("span", null, `Mise au lit ${data.bedtime || 0}h`),
        h("span", null, `Veille ${data.night || 0}h`),
      ),
    );
  }));
}

export function RotationAudit({ checks, children }) {
  const visible = checks.slice(0, 6);
  const critical = checks.filter(item => item.level === "danger" || item.level === "warning").length;
  const title = critical ? `${critical} point${critical > 1 ? "s" : ""} à corriger` : checks[0]?.level === "ok" ? "Planning cohérent" : "Voir les points de contrôle";
  return h("details", { className: "panel audit-panel" },
    h("summary", null,
      h("strong", null, "Contrôle du planning"),
      h("span", { className: "muted" }, ` · ${title}`),
    ),
    h("div", { className: "audit-list" }, visible.map((item, index) => h("div", { key: `${item.title}-${index}`, className: `audit-item ${item.level}` },
      h("span", { className: "audit-dot" }),
      h("span", null, h("b", null, item.title), h("small", null, item.detail)),
    ))),
    checks.length > visible.length ? h("div", { className: "muted", style: { marginTop: 8 } }, `${checks.length - visible.length} autre(s) point(s) detecte(s).`) : null,
    children,
  );
}

function ManualOverridesPanel({ items, onReset }) {
  if (!items.length) return null;
  const visible = items.slice(0, 8);
  return h("section", { className: "manual-panel" },
    h("div", { className: "title-row" },
      h("div", null,
        h("h3", null, "Emploi du temps saisi"),
        h("div", { className: "muted" }, `${items.length} creneau(x) affecte(s) ce mois-ci.`),
      ),
    ),
    h("div", { className: "manual-list" }, visible.map(item => h("div", { key: item.key, className: "manual-item" },
      h("span", { className: "manual-chip" }, `${item.day} ${item.monthLabel}`),
      h("span", null,
        h("b", null, item.shiftLabel),
        h("small", null, `${item.workerName}${item.extraNames?.length ? ` + ${item.extraNames.join(", ")}` : ""}${item.customHours !== null && item.customHours !== item.defaultHours ? ` · ${item.customHours === "par auxiliaire" ? "heures par auxiliaire" : `${item.customHours}h`}` : ""}`),
      ),
      h(Button, { onClick: () => onReset(item.key, item.empty) }, item.empty ? "Retirer" : "Vider"),
    ))),
    items.length > visible.length ? h("div", { className: "muted", style: { marginTop: 8 } }, `${items.length - visible.length} autre(s) affectation(s).`) : null,
  );
}

function PlanningFillPanel({ assignmentCount, rotationDays, onApplyExample, onCopyPreviousMonth, onClearMonth }) {
  const selected = ROTATION_OPTIONS.find(option => normalizeRotationMode(rotationDays) === option.value) || ROTATION_OPTIONS[0];
  return h("section", { className: "panel manual-mode-panel" },
    h("div", { className: "title-row" },
      h("div", null,
        h("h3", null, "Planning manuel du mois"),
        h("div", { className: "muted" }, "L'admin compose l'emploi du temps. Les roulements servent seulement d'exemples pour remplir rapidement si besoin."),
      ),
      h("span", { className: "cloud-status local" }, `${assignmentCount} créneau(x)`),
    ),
    h("div", { className: "summary", style: { marginTop: 8 } },
      h("span", null, `Exemple sélectionné : ${selected.label}`),
      h(Button, { onClick: onCopyPreviousMonth }, "Reprendre le mois · quotas max"),
      h(Button, { active: true, onClick: onApplyExample }, "Remplir avec l'exemple"),
      h(Button, { onClick: onClearMonth }, "Vider le mois"),
    ),
  );
}

function AdminChangeRequestsPanel({ requests, error, auxiliaries, onApprove, onReject }) {
  const [choices, setChoices] = useState({});
  if (!requests.length && !error) return null;
  const active = auxiliaries.filter(aux => aux.active !== false);
  const defaultWorker = request => active.find(aux => String(aux.email || "").toLowerCase() === String(request.targetEmail || "").toLowerCase())
    || active.find(aux => String(aux.name || "").trim().toLowerCase() === String(request.targetName || "").trim().toLowerCase())
    || null;
  return h("section", { className: "panel request-panel admin-request-panel" },
    h("div", { className: "title-row" },
      h("div", null,
        h("h3", null, "Demandes d'échange"),
        h("div", { className: "muted" }, error || `${requests.filter(request => request.status === "pending").length} demande(s) en attente.`),
      ),
    ),
    h("div", { className: "request-list" }, requests.slice(0, 8).map(request => {
      const suggested = defaultWorker(request);
      const selected = choices[request.id] ?? suggested?.id ?? "";
      const pending = request.status === "pending";
      return h("div", { key: request.id, className: `request-item ${request.status || "pending"}` },
        h("span", { className: "manual-chip" }, `${request.day} ${MONTHS[request.month]}`),
        h("span", null,
          h("b", null, `${request.requesterName || request.requesterEmail} · ${SHIFT_LABEL[request.shift] || request.shift}`),
          h("small", null, `${requestStatusLabel(request.status)}${request.targetName ? ` · propose ${request.targetName}` : ""}`),
          request.message ? h("em", null, request.message) : null,
        ),
        pending ? h("div", { className: "request-admin-actions" },
          h(Select, { value: selected, onChange: value => setChoices(current => ({ ...current, [request.id]: value })) },
            h("option", { value: "" }, "Choisir"),
            active.map(aux => h("option", { key: aux.id, value: aux.id }, aux.name || aux.email || aux.id)),
          ),
          h(Button, { active: true, onClick: () => onApprove(request, selected) }, "Valider"),
          h(Button, { onClick: () => onReject(request) }, "Refuser"),
        ) : h("span", { className: "request-resolved" }, request.resolvedWorkerName || requestStatusLabel(request.status)),
      );
    })),
    requests.length > 8 ? h("div", { className: "muted", style: { marginTop: 8 } }, `${requests.length - 8} autre(s) demande(s).`) : null,
  );
}

export function DayCard({ day, year, month, schedule, plan, auxiliaries, overrides, onEditSlot, onOpenMeal, previous = false, nextMonth = false }) {
  if (!day) return h("div", { className: "day-card empty" });
  const today = new Date();
  const isToday = today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;
  return h("article", { className: `day-card${previous ? " previous-month" : ""}${alternateDayTone(day)}${dayTone(year, month, day)}${isToday ? " today" : ""}`, "aria-label": `${dayName(year, month, day)} ${day} ${MONTHS[month]}` },
    h("div", { className: "day-head" },
      previous ? h("span", null, `${day} ${MONTHS[month]}`) : h("button", { type: "button", className: "day-edit-button", title: "Remplir cette journée", "aria-label": `Remplir la journée du ${day} ${MONTHS[month]}`, onClick: () => onEditSlot({ day, shift: "morning", fillDay: true }) }, nextMonth ? `${day} ${MONTHS[month]}` : day),
      h("span", { className: "day-head-meta" }, h("span", null, dayName(year, month, day)), isToday ? h("small", null, "Aujourd’hui") : null),
    ),
    SHIFT_DEFS.map(shift => {
      const workers = shiftWorkerIds(plan?.[shift.id]);
      const worker = workers[0];
      const extraWorkers = workers.slice(1);
      const index = Math.max(0, auxiliaries.findIndex(aux => aux.id === worker));
      const workerColor = worker ? colorFor(index) : null;
      const overrideValue = overrides?.[overrideKey(year, month, day, shift.id)];
      const manual = !!overrideValue;
      const manualEmpty = isManualEmptySlot(overrideValue);
      const label = shiftDisplayLabel({ shift: shift.id, schedule, day, worker });
      const notice = breakNoticeForSlot({ shift: shift.id, schedule, day, worker });
      const entry = plan?.[shift.id];
      const unavailable = workers.filter(id => {
        const aux = auxiliaries.find(item => item.id === id);
        return !aux || !canWorkShift(aux, shift.id, year, month, day);
      });
      const customHours = worker
        ? hasCustomWorkerHours(entry, shift.id, worker) || slotHours(entry, shift.id) !== defaultHoursForShift(shift.id)
        : hasCustomSlotHours(entry, shift.id);
      const visibleHours = worker ? slotWorkerHours(entry, shift.id, worker) : slotHours(entry, shift.id);
      return h("button", {
        className: `slot editable-slot${!worker ? " unassigned-slot" : ""}${unavailable.length ? " availability-warning" : ""}`,
        key: shift.id,
        title: [manual ? "Créneau saisi" : "", label, notice?.title].filter(Boolean).join(" · "),
        onClick: previous ? undefined : () => onEditSlot({ day, shift: shift.id }),
        disabled: previous,
        "aria-label": `${day} ${MONTHS[month]}, ${label}, ${worker ? auxName(auxiliaries, worker) : "non attribué"}${previous ? " : mois précédent" : " : modifier"}`,
      },
        h("span", { className: "slot-label", title: label }, label),
        unavailable.length ? h("small", { className: "availability-warning-label" }, `Hors disponibilités : ${unavailable.map(id => auxName(auxiliaries, id)).join(", ")}`) : null,
        h("span", { className: "slot-content" },
          h("span", {
            className: `slot-name slot-person-pill${worker ? "" : " empty"}`,
            style: workerColor ? { color: workerColor.text, background: workerColor.light, borderColor: workerColor.solid } : null,
          }, extraWorkers.length ? h("span", { className: "reinforcement-marker", role: "img", "aria-label": "Titulaire avec renfort", title: "Titulaire avec renfort" }, "|") : null,
          workers.length ? planningNames(auxiliaries, workers) : "Non attribué"),
          extraWorkers.length ? h("span", { className: "double-stack", title: `Doublon : ${extraWorkers.map(id => auxName(auxiliaries, id)).join(", ")}` },
            extraWorkers.map(id => h("span", { className: "double-chip", key: id }, auxName(auxiliaries, id))),
          ) : null,
          worker ? h("span", { className: "hour-badge", title: customHours ? "Durée personnalisée" : "Durée prévue" }, `${visibleHours} h`) : null,
          entry?.notPerformed?.length ? h("small", { className: "field-error" }, `Non effectué : ${entry.notPerformed.map(id => auxName(auxiliaries, id)).join(", ")}`) : null,
          notice ? h("span", { className: `break-badge ${notice.type}`, title: notice.title }, notice.label) : null,
        ),
      );
    }),
    previous ? null : h(DayActivityButton, { year, month, day, onOpen: onOpenMeal }),
  );
}

export function MonthView({ year, month, schedule, auxiliaries, overrides, hourOverrides = {}, onEditSlot, onOpenMeal, onNextMonth }) {
  const previousDate = new Date(year, month - 1, 1);
  const previousParams = { year: previousDate.getFullYear(), month: previousDate.getMonth() };
  const previousSchedule = applyManualAssignments({ ...previousParams, schedule: buildEmptySchedule(previousParams), assignments: overrides || {}, hourOverrides });
  const nextDate = new Date(year, month + 1, 1);
  const nextParams = { year: nextDate.getFullYear(), month: nextDate.getMonth() };
  const nextSchedule = applyManualAssignments({ ...nextParams, schedule: buildEmptySchedule(nextParams), assignments: overrides || {}, hourOverrides });
  return h("section", { className: "layout" },
    h("div", { className: "calendar-mobile-tools" }, h(Button, { onClick: openCalendarLandscape, title: "Paysage / quitter le plein écran" }, "Paysage / plein écran")),
    h("div", { className: "calendar" },
      ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"].map((day, index) => h("div", { key: `d-${index}`, className: `dow${index === 5 ? " saturday" : index === 6 ? " sunday" : ""}` }, day)),
      monthContextCells(year, month, true).map((cell, index) => {
        const next = cell && !cell.previous && (cell.month !== month || cell.year !== year);
        const visibleSchedule = cell?.previous ? previousSchedule : next ? nextSchedule : schedule;
        return h(DayCard, { key: index, day: cell?.day, year: cell?.year ?? year, month: cell?.month ?? month, previous: cell?.previous, nextMonth: next, schedule: visibleSchedule, plan: cell ? visibleSchedule[cell.day] : null, auxiliaries, overrides, onEditSlot: next ? edit => onNextMonth?.(cell.year, cell.month, edit) : onEditSlot, onOpenMeal });
      }),
    ),
  );
}

function WeekView({ year, month, schedule, auxiliaries, overrides, onEditSlot, onOpenMeal }) {
  return h("section", { className: "week-grid" }, monthWeeks(year, month).map((days, index) => {
    const visible = days.filter(Boolean);
    return h("div", { className: "calendar-week", key: index },
      h("h3", null, `${visible[0]}–${visible.at(-1)} ${MONTHS[month]}`),
      h("div", { className: "week-days" }, days.map((day, cell) => h(DayCard, { key: cell, day, year, month, schedule, plan: schedule[day], auxiliaries, overrides, onEditSlot, onOpenMeal }))),
    );
  }));
}

function HoursView({ auxiliaries, hours }) {
  return h("section", { className: "hours-grid" },
    h("div", { className: "panel" },
      h("h3", null, "Heures reellement effectuees"),
      h("p", { className: "muted" }, "Le compteur commence a 0. Une journee est ajoutee seulement lorsqu'elle est terminee. Les doublons de comblage sont confirmes a la cloture du mois."),
    ),
    auxiliaries.map((aux, index) => {
      const hData = displayHours(hours[aux.id], aux.quota);
      const c = colorFor(index);
      return h("div", { className: "panel", key: aux.id },
        h("div", { className: "title-row" },
          h("b", { style: { color: c.text } }, aux.name),
          h("b", null, `${hData.total || 0}h / ${hData.quota || aux.quota}h`),
        ),
        h("div", { className: "summary", style: { marginTop: 8 } },
          h("span", null, `Matin : ${hData.morning || 0}h`),
          h("span", null, `Apres-midi : ${hData.afternoon || 0}h`),
          h("span", null, `Mise au lit : ${hData.bedtime || 0}h`),
          h("span", null, `Veille de nuit : ${hData.night || 0}h`),
          h("span", null, `Non effectué : ${hData.absentHours || 0} h · ${hData.absentSlots || 0} créneau(x)`),
          h("span", null, `En pause : ${hData.pause}h`),
        ),
      );
    }),
  );
}

function WorkerPill({ aux, index, active = false, selected = false, primary = false, disabled = false, preferred = true, summary = "", hoursValue = "", hoursActive = false, hoursDisabled = false, hoursInvalid = false, onClick, onHoursChange, onHoursReset }) {
  const color = colorFor(index);
  const stateText = primary ? "Titulaire" : active || selected ? "Sélectionné" : preferred ? "Disponible" : "Hors option";
  const canEditHours = hoursActive && !disabled && !hoursDisabled;
  return h("div", {
    className: `worker-pill${active || selected ? " active" : ""}${primary ? " primary-worker" : ""}${preferred ? "" : " out-of-preference"}`,
    style: {
      "--worker-color": color.solid,
      "--worker-bg": color.light,
      "--worker-text": color.text,
    },
  },
    h("button", {
      type: "button",
      className: "worker-pill-button",
      disabled,
      title: preferred ? `${aux.name} · ${summary || stateText}` : `${aux.name} · hors options, autorisé en manuel`,
      onClick,
    },
      h("span", { className: "worker-pill-dot" }),
      h("span", { className: "worker-pill-main" },
        h("b", null, aux.name || "Auxiliaire"),
        h("small", null, [stateText, summary].filter(Boolean).join(" · ")),
      ),
    ),
    canEditHours ? h("span", { className: `worker-hour-control${hoursInvalid ? " invalid" : ""}` },
      h("input", {
        value: hoursValue,
        inputMode: "decimal",
        "aria-label": `Heures de ${aux.name || "auxiliaire"}`,
        onClick: event => event.stopPropagation(),
        onChange: event => onHoursChange?.(event.target.value),
      }),
      h("span", null, "h"),
      onHoursReset ? h("button", {
        type: "button",
        title: "Revenir à la durée du créneau",
        onClick: event => {
          event.stopPropagation();
          onHoursReset();
        },
      }, "x") : null,
    ) : null,
  );
}

function SlotEditor({ edit, year, month, auxiliaries, schedule, overrides, hourOverrides, assignedHours, onChoose, onToggleDouble, onClearReinforcements, onRemovePrimary, onReset, onSetHours, onResetHours, onApplyDayTemplate, onAttendance, onClose }) {
  const [hourInputs, setHourInputs] = useState({});
  const key = edit ? overrideKey(year, month, edit.day, edit.shift) : "";
  const entry = edit ? schedule[edit.day]?.[edit.shift] : null;
  const currentWorkers = edit ? manualWorkerIds(overrides[key] || entry) : [];
  const currentWorkerKey = currentWorkers.join("|");
  const current = currentWorkers[0] || "";
  const currentDoubles = currentWorkers.slice(1);
  const manualEmpty = edit ? isManualEmptySlot(overrides[key]) : false;
  const available = auxiliaries.filter(aux => aux.active !== false && (!edit || !afterContract(aux, year, month, edit.day)));
  const defaultHours = edit ? defaultHoursForShift(edit.shift) : 0;
  const inheritedHours = edit ? slotHours(entry, edit.shift) : defaultHours;
  const currentNames = currentWorkers.map(id => auxName(auxiliaries, id));
  useEffect(() => {
    if (!edit) return;
    setHourInputs(Object.fromEntries(currentWorkers.map(worker => [
      worker,
      String(slotWorkerHours(entry, edit.shift, worker)).replace(".", ","),
    ])));
  }, [key, currentWorkerKey, inheritedHours]);
  if (!edit) return null;
  const workerHourKeyFor = worker => shiftWorkerHourKey(year, month, edit.day, edit.shift, worker);
  const workerHourValue = worker => hourInputs[worker] ?? String(slotWorkerHours(entry, edit.shift, worker)).replace(".", ",");
  const workerHourInvalid = worker => {
    const raw = String(workerHourValue(worker) || "").trim();
    return raw !== "" && normalizeSlotHour(raw) === null;
  };
  const workerHourReset = worker => {
    setHourInputs(currentInputs => ({ ...currentInputs, [worker]: String(inheritedHours).replace(".", ",") }));
    onResetHours(workerHourKeyFor(worker));
  };
  const workerHourChange = (worker, value) => {
    setHourInputs(currentInputs => ({ ...currentInputs, [worker]: value }));
    const raw = String(value || "").trim();
    if (!raw) {
      onResetHours(workerHourKeyFor(worker));
      return;
    }
    const parsed = normalizeSlotHour(raw);
    if (parsed !== null) onSetHours(workerHourKeyFor(worker), parsed, inheritedHours);
  };
  const workerHourSummary = worker => `${slotWorkerHours(entry, edit.shift, worker)}h`;
  const invalidWorkerCount = currentWorkers.filter(workerHourInvalid).length;
  return h("div", { className: "modal-backdrop", onClick: onClose },
    h("section", { className: "slot-editor", onClick: event => event.stopPropagation() },
      h("div", { className: "title-row" },
        h("div", null,
          h("h3", null, `${SHIFT_LABEL[edit.shift]} · ${edit.day} ${MONTHS[month]}`),
          h("div", { className: "muted" }, "Cliquez une pastille pour choisir. Les restrictions restent indicatives en mode manuel."),
        ),
        h(Button, { className: "icon-btn", title: "Fermer", onClick: onClose }, h(Icon, { name: "close" })),
      ),
      h(DayTemplatePicker, { key: `${year}-${month}-${edit.day}-${!!edit.fillDay}`, year, month, day: edit.day, overrides, hourOverrides, auxiliaries, onApply: onApplyDayTemplate, defaultOpen: !!edit.fillDay }),
      currentWorkers.some(id => !canWorkShift(auxiliaries.find(aux => aux.id === id), edit.shift, year, month, edit.day)) ? h("p", { role: "status", className: "availability-warning-label" }, "Anomalie : un intervenant est placé hors de ses disponibilités. L'affectation reste autorisée.") : null,
      h("div", { className: `slot-editor-current${manualEmpty ? " empty" : ""}` },
        h("span", null, manualEmpty ? "Créneau vidé" : currentNames.length ? "Actuel" : "À définir"),
        h("b", null, manualEmpty ? "Aucun auxiliaire" : currentNames.length ? currentNames.join(" + ") : "Choisir un titulaire"),
      ),
      h("div", { className: "slot-hour-help" },
        h("b", null, `Défaut du créneau : ${inheritedHours || defaultHours}h`),
        h("small", { className: invalidWorkerCount ? "field-error" : "muted" },
          invalidWorkerCount ? "Corrigez les heures en rouge. Valeur attendue entre 0 et 24h." : "La durée se règle directement sur chaque pastille sélectionnée.",
        ),
      ),
      h("div", { className: "slot-editor-section" },
        h("b", null, "Titulaire"),
        current ? h(Button, { onClick: () => onRemovePrimary(key) }, "Retirer le titulaire") : null,
        h("div", { className: "worker-pill-grid main-pill-grid" }, available.map((aux, index) => {
          const data = assignmentSummary(assignedHours?.[aux.id], aux.quota);
          const preferred = canWorkShift(aux, edit.shift, year, month, edit.day);
          const hourLabel = data.over > 0 ? `+${data.over}h` : `reste ${data.remaining}h`;
          return h(WorkerPill, {
            key: aux.id,
            active: current === aux.id,
            aux,
            index,
            preferred,
            summary: current === aux.id ? `${workerHourSummary(aux.id)} · ${hourLabel}` : hourLabel,
            hoursActive: current === aux.id,
            hoursValue: workerHourValue(aux.id),
            hoursInvalid: workerHourInvalid(aux.id),
            onHoursChange: value => workerHourChange(aux.id, value),
            onHoursReset: hasCustomWorkerHours(entry, edit.shift, aux.id) ? () => workerHourReset(aux.id) : null,
            onClick: () => onChoose(key, aux.id),
          });
        })),
      ),
      h("div", { className: "slot-editor-section" },
        h("b", null, "Renforts"),
        currentDoubles.length ? h(Button, { onClick: () => onClearReinforcements(key) }, "Retirer les renforts") : null,
        h("div", { className: "muted" }, current ? "Ajouter une ou plusieurs pastilles sur le même créneau." : "Choisissez d'abord le titulaire."),
        h("div", { className: "worker-pill-grid support-pill-grid" }, available.map((aux, index) => {
        const data = assignmentSummary(assignedHours?.[aux.id], aux.quota);
        const preferred = canWorkShift(aux, edit.shift, year, month, edit.day);
        const hourLabel = data.over > 0 ? `+${data.over}h` : `reste ${data.remaining}h`;
        const selected = currentDoubles.includes(aux.id);
        const primary = current === aux.id;
        return h(WorkerPill, {
          key: aux.id,
          selected,
          disabled: !current || primary,
          primary,
          aux,
          index,
          preferred,
          summary: selected ? `${workerHourSummary(aux.id)} · ${hourLabel}` : hourLabel,
          hoursActive: selected,
          hoursValue: workerHourValue(aux.id),
          hoursInvalid: workerHourInvalid(aux.id),
          onHoursChange: value => workerHourChange(aux.id, value),
          onHoursReset: hasCustomWorkerHours(entry, edit.shift, aux.id) ? () => workerHourReset(aux.id) : null,
          onClick: () => onToggleDouble(key, aux.id),
        });
      }))),
      h("div", { className: "slot-editor-section" }, currentWorkers.map(worker => h("div", { key: worker },
        h("b", null, auxName(auxiliaries, worker)),
        h(Checkbox, { label: "Créneau non effectué", checked: entry?.notPerformed?.includes(worker) || false, onChange: absent => onAttendance(worker, edit.shift, absent) }),
        h(Checkbox, { label: "Journée non effectuée", checked: SHIFT_DEFS.filter(slot => shiftWorkerIds(schedule[edit.day]?.[slot.id]).includes(worker)).every(slot => schedule[edit.day]?.[slot.id]?.notPerformed?.includes(worker)), onChange: absent => onAttendance(worker, null, absent) }),
      ))),
      h("div", { className: "slot-editor-actions" },
        overrides[key] ? h(Button, { onClick: () => onReset(key, manualEmpty) }, manualEmpty ? "Retirer la saisie vide" : "Vider ce créneau") : null,
        h(Button, { active: true, onClick: onClose }, "Terminer"),
      ),
    ),
  );
}

const ACCESS_ROLE_LABELS = {
  owner: "Proprietaire",
  admin: "Administrateur",
  auxiliary: "Auxiliaire",
  viewer: "Bénéficiaire lecture seule",
};
const ACCESS_MEMBER_FILTERS = [
  { id: "all", label: "Tous" },
  { id: "admin", label: "Admins" },
  { id: "auxiliary", label: "Auxiliaires" },
  { id: "viewer", label: "Lecture" },
  { id: "inactive", label: "Inactifs" },
];
const MEMBER_EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const normalizeBeneficiaryLabel = value => String(value || "")
  .trim()
  .toLocaleLowerCase("fr")
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "");

const FIRST_ROLE_CHOICES = [
  {
    role: "auxiliary",
    title: "Auxiliaire",
    detail: "Je dois consulter mon planning, mes tâches et faire des demandes d'échange.",
  },
  {
    role: "viewer",
    title: ACCESS_ROLE_LABELS.viewer,
    detail: "Je veux consulter le planning du bénéficiaire sans modifier l'organisation.",
  },
  {
    role: "admin",
    title: "Administrateur",
    detail: "Je crée ou gère le planning d'un bénéficiaire et les auxiliaires affectés.",
  },
];

function AuxiliaryWelcomePanel() {
  return h("details", { className: "auxiliary-welcome", open: true },
    h("summary", null,
      h("span", null, "Message d'accueil"),
      h("b", null, AUXILIARY_WELCOME_TITLE),
    ),
    h("div", { className: "auxiliary-welcome-body" },
      AUXILIARY_WELCOME_INTRO.map((text, index) => h("p", { key: `intro-${index}` }, text)),
      h("blockquote", null, AUXILIARY_WELCOME_QUOTE),
      AUXILIARY_WELCOME_CONTEXT.map((text, index) => h("p", { key: `context-${index}` }, text)),
      h("p", null, "Votre rôle d'Assistant de vie se découpe en trois piliers fondamentaux :"),
      h("div", { className: "auxiliary-welcome-pillars" }, AUXILIARY_WELCOME_PILLARS.map(item => h("article", { key: item.title },
        h("b", null, item.title),
        h("span", null, item.text),
      ))),
      h("p", { className: "auxiliary-welcome-close" }, AUXILIARY_WELCOME_CLOSE),
    ),
  );
}

function AuxiliaryJobPostPanel({ beneficiaryName }) {
  const meta = buildAuxiliaryJobMeta({ beneficiaryName });
  return h("details", { className: "auxiliary-welcome auxiliary-job-post" },
    h("summary", null,
      h("span", null, "Fiche de poste"),
      h("b", null, AUXILIARY_JOB_TITLE),
    ),
    h("div", { className: "auxiliary-welcome-body" },
      h("div", { className: "job-meta-grid" }, meta.map(item => h("article", { key: item.label },
        h("small", null, item.label),
        h("b", null, item.text),
      ))),
      h("article", { className: "job-objective" },
        h("b", null, AUXILIARY_JOB_OBJECTIVE_TITLE),
        h("p", null, AUXILIARY_JOB_OBJECTIVE_TEXT),
      ),
      AUXILIARY_JOB_SECTIONS.map(section => h("section", { key: section.title, className: "job-section" },
        h("h4", null, section.title),
        section.groups.map(group => h("article", { key: group.title },
          h("b", null, group.title),
          h("ul", null, group.items.map(item => h("li", { key: item }, item))),
        )),
      )),
    ),
  );
}

function FirstConnectionPanel({ authState, onLogout }) {
  const [role, setRole] = useState("auxiliary");
  const [beneficiaryName, setBeneficiaryName] = useState("");
  const [message, setMessage] = useState("");
  const [request, setRequest] = useState(null);
  const [saving, setSaving] = useState(false);
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [error, setError] = useState("");
  const selected = FIRST_ROLE_CHOICES.find(choice => choice.role === role) || FIRST_ROLE_CHOICES[0];
  const adminMode = role === "admin";

  useEffect(() => {
    if (!authState.db || !authState.user) {
      setRequest(null);
      return;
    }
    setError("");
    return subscribeOwnAccessRequest({
      db: authState.db,
      user: authState.user,
      onChange: setRequest,
      onError: error => setError(`Demande d'accès indisponible : ${error.message}`),
    });
  }, [authState.db, authState.user]);

  const submit = async () => {
    if (adminMode) return becomeNewBeneficiaryAdmin();
    if (saving) return;
    setSaving(true);
    try {
      await requestAccessRole({ db: authState.db, user: authState.user, role, beneficiaryName, message });
      setMessage("");
      setError("");
      alert(`Demande envoyée : ${selected.title}.`);
    } catch (error) {
      setError(`Demande impossible : ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const becomeNewBeneficiaryAdmin = async () => {
    if (creatingAdmin) return;
    if (!beneficiaryName.trim()) {
      setError("Indiquez d'abord le nom du nouveau bénéficiaire.");
      return;
    }
    const ok = window.confirm(`Créer un nouveau bénéficiaire "${beneficiaryName.trim()}" et devenir administrateur ?`);
    if (!ok) return;
    setCreatingAdmin(true);
    try {
      await createNewBeneficiaryAdmin({ db: authState.db, user: authState.user, beneficiaryName });
      alert("Nouvel espace bénéficiaire créé. L'application va se recharger en mode administrateur.");
      window.location.reload();
    } catch (error) {
      setError(`Création admin impossible : ${error.message}`);
    } finally {
      setCreatingAdmin(false);
    }
  };

  const statusText = request?.status === "approved"
    ? "Accès validé : rechargez l'application pour entrer."
    : request?.status === "rejected"
      ? "Demande refusée : vous pouvez corriger le rôle ou le message puis renvoyer."
      : request?.status === "pending"
        ? "Demande envoyée : un administrateur doit valider l'accès."
        : adminMode
          ? "Indiquez le bénéficiaire pour créer immédiatement votre espace administrateur."
          : "Choisissez votre rôle de connexion.";

  return h("main", { className: "app first-role-app" },
    h("section", { className: "panel first-role-panel" },
      h("div", { className: "title-row" },
        h("div", null,
          h("h1", null, "Première connexion"),
          h("div", { className: "muted" }, authState.user?.email || ""),
        ),
        h(Button, { onClick: onLogout }, h(IconLabel, { icon: "logout", label: "Sortir" })),
      ),
      h("div", { className: "first-role-status" }, statusText),
      h("h3", null, "Vous vous connectez pour :"),
      h("div", { className: "first-role-grid" }, FIRST_ROLE_CHOICES.map(choice => h(Button, {
        key: choice.role,
        active: role === choice.role,
        className: "first-role-choice",
        onClick: () => setRole(choice.role),
      },
        h("b", null, choice.title),
        h("small", null, choice.detail),
      ))),
      role === "auxiliary" ? h(React.Fragment, null,
        h(AuxiliaryWelcomePanel),
        h(AuxiliaryJobPostPanel, { beneficiaryName }),
      ) : null,
      h("div", { className: "form-grid" },
        h(Field, { label: "Bénéficiaire concerné" }, h(TextInput, {
          value: beneficiaryName,
          onChange: setBeneficiaryName,
          placeholder: "Ex : Payet Emmanuel",
        })),
        adminMode ? null : h(Field, { label: "Message pour l'administrateur" }, h(TextInput, {
          value: message,
          onChange: setMessage,
          placeholder: "Ex : nouvelle auxiliaire, famille, second admin...",
        })),
      ),
      error ? h("div", { className: "task-error" }, error) : null,
      h("div", { className: "request-actions" },
        h(Button, { active: true, disabled: saving || creatingAdmin, onClick: submit }, adminMode ? creatingAdmin ? "Création..." : "Créer l'espace admin" : saving ? "Envoi..." : "Envoyer la demande"),
        request?.status === "approved" ? h(Button, { onClick: () => window.location.reload() }, "Recharger") : null,
      ),
      adminMode ? null : h("div", { className: "new-beneficiary-admin-banner" },
        h("div", null,
          h("b", null, "Nouveau bénéficiaire ?"),
          h("small", null, "Créez un nouvel accompagnement et devenez son administrateur."),
        ),
        h(Button, { active: true, disabled: creatingAdmin, onClick: becomeNewBeneficiaryAdmin }, creatingAdmin ? "Création..." : "Devenir admin d'un nouveau bénéficiaire"),
      ),
    ),
  );
}

function GroupDashboard({ dashboard, beneficiaryName, pendingExchangeCount = 0 }) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const members = dashboard?.members || [];
  const activeMembers = members.filter(member => member.active !== false);
  const adminCount = activeMembers.filter(member => ["admin", "owner"].includes(member.role)).length;
  const auxiliaryCount = activeMembers.filter(member => member.role === "auxiliary").length;
  const viewerCount = activeMembers.filter(member => member.role === "viewer").length;
  const beneficiary = dashboard?.beneficiary || {};
  const activity = dashboard?.activity || [];
  const cards = [
    { label: "Admins", value: adminCount, detail: "gestion du dossier" },
    { label: "Auxiliaires", value: auxiliaryCount, detail: `${viewerCount} lecture seule` },
    { label: "Tâches ouvertes", value: dashboard?.openTasks || 0, detail: `${dashboard?.totalTasks || 0} au total` },
    { label: "Échanges", value: pendingExchangeCount, detail: "demandes en attente" },
  ];
  return h("section", { className: "panel group-dashboard" },
    h("div", { className: "group-beneficiary-header" },
      h("span", null, "Bénéficiaire"),
      h("b", null, beneficiaryName || beneficiary.beneficiaryName || "Dossier bénéficiaire actif"),
    ),
    h("div", { className: "title-row" },
      h("div", null,
        h("h3", null, "Tableau du groupe"),
        h("div", { className: "muted" }, "Vue rapide du dossier, des accès et des transmissions."),
      ),
      h("span", { className: "role-pill saved" }, `${activeMembers.length} actif(s)`),
    ),
    h("div", { className: "group-dashboard-grid" }, cards.map(card => h("article", { key: card.label, className: "group-dashboard-card" },
      h("strong", null, card.value),
      h("span", null, card.label),
      h("small", null, card.detail),
    ))),
    h("div", { className: "group-dashboard-timeline" },
      h("div", null,
        h("span", null, "Dernière sauvegarde"),
        h("b", null, formatDashboardDate(beneficiary.latestSavedAt || beneficiary.updatedAt)),
      ),
      h("div", null,
        h("span", null, "Planning transmis"),
        h("b", null, beneficiary.latestPublishedAt ? `${formatDashboardDate(beneficiary.latestPublishedAt)} · ${beneficiary.latestPublishedPeriod || ""}` : "Pas encore"),
      ),
    ),
    h("div", { className: `group-activity${historyOpen ? " open" : ""}` },
      h("button", {
        type: "button",
        className: "group-activity-toggle",
        "aria-expanded": historyOpen,
        onClick: () => setHistoryOpen(open => !open),
      },
        h("div", null,
          h("h3", null, "Historique récent"),
          h("div", { className: "muted" }, activity.length ? `${activity.length} action(s) visible(s). Cliquez pour ${historyOpen ? "masquer" : "ouvrir"} la liste.` : "Aucune action récente pour le moment."),
        ),
        h("span", { className: "history-chevron" }, historyOpen ? "-" : "+"),
      ),
      historyOpen && activity.length
        ? h("div", { className: "group-activity-list" }, activity.map(item => h("article", { key: item.id, className: `group-activity-item ${item.type || "info"}` },
            h("div", null,
              h("b", null, item.label || "Action"),
              h("small", null, [
                formatDashboardDate(item.createdAt),
                item.actorName || item.actorEmail || "",
                item.detail || "",
              ].filter(Boolean).join(" · ")),
            ),
          )))
        : null,
      historyOpen && !activity.length
        ? h("div", { className: "muted" }, "L'historique se remplira aux prochaines sauvegardes et transmissions.")
        : null,
    ),
  );
}

function CloudConflictNotice({ conflict, onKeepCloud, onKeepLocal }) {
  if (!conflict) return null;
  const actor = String(conflict.updatedBy || "").trim();
  const dateText = formatDashboardDate(conflict.currentBeneficiaryUpdatedAt || conflict.currentUpdatedAt);
  return h("section", { className: "panel cloud-conflict-banner" },
    h("div", null,
      h("h3", null, "Modification cloud détectée"),
      h("div", { className: "muted" }, actor
        ? `Dernière modification par ${actor} · ${dateText}`
        : `Une autre version existe dans le cloud · ${dateText}`),
      h("small", null, "Choisissez la version à garder avant toute sauvegarde. Garder le local écrase volontairement le cloud."),
    ),
    h("div", { className: "cloud-conflict-actions" },
      h(Button, { onClick: onKeepCloud }, h(IconLabel, { icon: "cloud", label: "Garder le cloud" })),
      h(Button, { active: true, onClick: onKeepLocal }, h(IconLabel, { icon: "save", label: "Garder le local" })),
    ),
  );
}

function ShareReminder({ dashboard, year, month, onSharePlanning }) {
  const today = new Date();
  const currentPeriod = periodKey(year, month);
  const isFirstDayOfSelectedMonth = today.getFullYear() === year && today.getMonth() === month && today.getDate() === 1;
  const latestPeriod = dashboard?.beneficiary?.latestPublishedPeriod || "";
  if (!isFirstDayOfSelectedMonth || latestPeriod === currentPeriod) return null;
  return h("section", { className: "panel share-reminder" },
    h("div", null,
      h("h3", null, "Rappel du 1er"),
      h("div", { className: "muted" }, `Pensez à partager le planning de ${MONTHS[month]} ${year} aux auxiliaires.`),
    ),
    h(Button, { active: true, onClick: onSharePlanning }, h(IconLabel, { icon: "mail", label: "Partager par email" })),
  );
}

function AdminAccessPanel({ authState, isAdmin, globalAdmin = false, beneficiaryId, beneficiaryName, onSaveMember, onSetMemberAccess, onDeleteMember, onRepairMembers, onResolveAccessRequest }) {
  const [members, setMembers] = useState([]);
  const [accessRequests, setAccessRequests] = useState([]);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("auxiliary");
  const [saving, setSaving] = useState(false);
  const [repairingMembers, setRepairingMembers] = useState(false);
  const [memberBusy, setMemberBusy] = useState("");
  const [accessError, setAccessError] = useState("");
  const [memberFilter, setMemberFilter] = useState("all");
  const connectedEmail = authState.user?.email || "";

  useEffect(() => {
    if (!authState.db || !authState.user || !isAdmin) {
      setMembers([]);
      return;
    }
    setAccessError("");
    return subscribeAccessMembers({
      db: authState.db,
      user: authState.user,
      beneficiaryId,
      onChange: setMembers,
      onError: error => setAccessError(`Liste des acces indisponible : ${error.message}`),
    });
  }, [authState.db, authState.user, isAdmin, beneficiaryId]);

  useEffect(() => {
    if (!authState.db || !authState.user || !isAdmin || !globalAdmin) {
      setAccessRequests([]);
      return;
    }
    return subscribeAccessRequests({
      db: authState.db,
      user: authState.user,
      onChange: setAccessRequests,
      onError: error => setAccessError(`Demandes de connexion indisponibles : ${error.message}`),
    });
  }, [authState.db, authState.user, isAdmin, globalAdmin]);

  const submit = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const result = await onSaveMember({ email, name, role });
      setEmail("");
      setName("");
      setRole("auxiliary");
      alert(`${result.email} est maintenant ${ACCESS_ROLE_LABELS[result.role] || "membre"}. La personne devra se connecter ou recharger l'app.`);
    } catch (error) {
      alert(`Invitation impossible : ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const toggleAccess = async member => {
    const memberEmail = String(member.email || "").trim().toLowerCase();
    if (!MEMBER_EMAIL_PATTERN.test(memberEmail)) {
      alert("Cet acces n'a pas d'email valide. Réinvitez la personne avec son adresse complete.");
      return;
    }
    const nextActive = !member.active;
    const label = nextActive ? "reactiver" : "desactiver";
    if (!nextActive && !window.confirm(`Desactiver l'acces de ${member.name || member.email} ?`)) return;
    setMemberBusy(memberEmail);
    try {
      await onSetMemberAccess({
        email: memberEmail,
        role: member.role === "owner" ? "admin" : member.role,
        active: nextActive,
      });
    } catch (error) {
      alert(`Impossible de ${label} cet acces : ${error.message}`);
    } finally {
      setMemberBusy("");
    }
  };

  const changeRole = async (member, nextRole) => {
    const memberEmail = String(member.email || "").trim().toLowerCase();
    if (!MEMBER_EMAIL_PATTERN.test(memberEmail)) {
      alert("Cet acces n'a pas d'email valide. Réinvitez la personne avec son adresse complete.");
      return;
    }
    if (String(connectedEmail || "").toLowerCase() === memberEmail && nextRole !== "admin") {
      alert("Votre propre acces administrateur reste protege.");
      return;
    }
    const nextLabel = ACCESS_ROLE_LABELS[nextRole] || nextRole;
    if (nextRole === "auxiliary" && !window.confirm(`Retirer les droits administrateur de ${member.name || member.email} et garder son accès auxiliaire ?`)) return;
    if (nextRole === "admin" && !window.confirm(`Donner les droits administrateur à ${member.name || member.email} ?`)) return;
    setMemberBusy(memberEmail);
    try {
      const result = await onSaveMember({ email: memberEmail, name: member.name || "", role: nextRole });
      alert(`${result.email} est maintenant ${ACCESS_ROLE_LABELS[result.role] || nextLabel}.`);
    } catch (error) {
      alert(`Changement de role impossible : ${error.message}`);
    } finally {
      setMemberBusy("");
    }
  };

  const deleteAccess = async member => {
    const memberEmail = String(member.email || "").trim().toLowerCase();
    if (!MEMBER_EMAIL_PATTERN.test(memberEmail)) {
      alert("Cet acces n'a pas d'email valide. Réinvitez la personne avec son adresse complete.");
      return;
    }
    if (!window.confirm(`Supprimer ${member.name || member.email} de ce bénéficiaire ?`)) return;
    setMemberBusy(memberEmail);
    try {
      await onDeleteMember({ email: memberEmail });
      alert(`${memberEmail} a été retiré du groupe.`);
    } catch (error) {
      alert(`Suppression impossible : ${error.message}`);
    } finally {
      setMemberBusy("");
    }
  };

  const answerRequest = async (request, status) => {
    try {
      await onResolveAccessRequest({ request, status });
      alert(status === "approved" ? `${request.email} est validé.` : `${request.email} est refusé.`);
    } catch (error) {
      alert(`Réponse impossible : ${error.message}`);
    }
  };
  const repairMembers = async () => {
    if (repairingMembers || !onRepairMembers) return;
    setRepairingMembers(true);
    try {
      const result = await onRepairMembers();
      alert(result.removed
        ? `Doublons fusionnés : ${result.removed} fiche(s) retirée(s).`
        : "Aucun doublon trouvé dans ce groupe.");
    } catch (error) {
      alert(`Fusion impossible : ${error.message}`);
    } finally {
      setRepairingMembers(false);
    }
  };
  const memberCounts = {
    all: members.length,
    admin: members.filter(member => ["admin", "owner"].includes(member.role) && member.active !== false).length,
    auxiliary: members.filter(member => member.role === "auxiliary" && member.active !== false).length,
    viewer: members.filter(member => member.role === "viewer" && member.active !== false).length,
    inactive: members.filter(member => member.active === false).length,
  };
  const filteredMembers = members.filter(member => {
    if (memberFilter === "all") return true;
    if (memberFilter === "inactive") return member.active === false;
    if (member.active === false) return false;
    if (memberFilter === "admin") return ["admin", "owner"].includes(member.role);
    return member.role === memberFilter;
  });
  const currentBeneficiaryLabel = normalizeBeneficiaryLabel(beneficiaryName);
  const visibleAccessRequests = accessRequests.filter(request => {
    const requestBeneficiaryLabel = normalizeBeneficiaryLabel(request.beneficiaryName);
    return !currentBeneficiaryLabel || !requestBeneficiaryLabel || requestBeneficiaryLabel === currentBeneficiaryLabel;
  });

  return h("section", { className: "panel admin-access-panel" },
    h("div", { className: "title-row" },
      h("div", null,
        h("h3", null, "Membres et roles"),
        h("div", { className: "muted" }, connectedEmail ? `Groupe ${beneficiaryName || "bénéficiaire"} · ${connectedEmail}` : "Connexion Google nécessaire."),
      ),
      h("span", { className: `role-pill ${isAdmin ? "saved" : "local"}` }, isAdmin ? "Administrateur" : "Auxiliaire"),
    ),
    isAdmin
      ? h(React.Fragment, null,
          h("div", { className: "admin-form access-form" },
            h(Field, { label: "Email utilisateur" }, h(TextInput, {
              type: "email",
              value: email,
              onChange: setEmail,
              placeholder: "adresse@email.com",
            })),
            h(Field, { label: "Nom affiche" }, h(TextInput, {
              value: name,
              onChange: setName,
              placeholder: "Prenom ou equipe",
            })),
            h(Field, { label: "Role" }, h(Select, { value: role, onChange: setRole },
              h("option", { value: "auxiliary" }, ACCESS_ROLE_LABELS.auxiliary),
              h("option", { value: "admin" }, ACCESS_ROLE_LABELS.admin),
              h("option", { value: "viewer" }, ACCESS_ROLE_LABELS.viewer),
            )),
            h(Button, { active: true, disabled: saving || !email.trim(), onClick: submit }, saving ? "Ajout..." : "Inviter"),
            h("div", { className: "muted access-help" }, "Admin : réglages et sauvegarde. Auxiliaire : planning, tâches et demandes. Lecture seule : consultation protégée."),
          ),
          accessError ? h("div", { className: "task-error" }, accessError) : null,
          h("div", { className: "access-member-tabs" }, ACCESS_MEMBER_FILTERS.map(filter => h(Button, {
            key: filter.id,
            active: memberFilter === filter.id,
            disabled: memberCounts[filter.id] === 0 && memberFilter !== filter.id,
            onClick: () => setMemberFilter(filter.id),
          }, `${filter.label} ${memberCounts[filter.id]}`)),
          h(Button, { disabled: repairingMembers, onClick: repairMembers }, repairingMembers ? "Fusion..." : "Fusionner doublons")),
          h("div", { className: "access-member-list" }, filteredMembers.length
            ? filteredMembers.map(member => {
                const isSelf = String(member.email || "").toLowerCase() === String(connectedEmail || "").toLowerCase();
                const rowBusy = memberBusy === String(member.email || "").toLowerCase();
                return h("article", { key: member.email, className: `access-member ${member.active ? "active" : "inactive"}` },
                  h("div", null,
                    h("b", null, member.name || member.email),
                    h("small", null, member.email),
                  ),
                  h("span", { className: `role-pill ${member.role === "admin" || member.role === "owner" ? "saved" : member.role === "viewer" ? "saving" : "local"}` }, ACCESS_ROLE_LABELS[member.role] || member.role),
                  member.active !== false && member.role === "admin" ? h(Button, {
                    disabled: isSelf || rowBusy,
                    title: isSelf ? "Votre propre acces reste protege" : "Retirer les droits admin sans supprimer l'auxiliaire",
                    onClick: () => changeRole(member, "auxiliary"),
                  }, rowBusy ? "..." : "Rendre auxiliaire") : null,
                  member.active !== false && !["admin", "owner"].includes(member.role) ? h(Button, {
                    disabled: rowBusy,
                    title: "Donner les droits admin à ce membre",
                    onClick: () => changeRole(member, "admin"),
                  }, rowBusy ? "..." : "Rendre admin") : null,
                  h(Checkbox, {
                    checked: member.active,
                    disabled: isSelf || member.role === "owner" || rowBusy,
                    onChange: () => toggleAccess(member),
                    label: member.active ? "Actif" : "Désactivé",
                  }),
                  h(Button, {
                    className: "danger-btn",
                    disabled: isSelf || member.role === "owner" || rowBusy,
                    title: isSelf ? "Votre propre acces reste protege" : "Supprimer du groupe",
                    onClick: () => deleteAccess(member),
                  }, rowBusy ? "..." : "Supprimer"),
                );
              })
            : h("div", { className: "muted" }, members.length ? "Aucun membre dans cet onglet." : "Aucun membre charge pour le moment.")),
          h("div", { className: "access-request-list" },
            h("div", { className: "title-row" },
              h("div", null,
                h("h3", null, "Demandes de première connexion"),
                h("div", { className: "muted" }, `${visibleAccessRequests.filter(item => item.status === "pending").length} en attente pour ce groupe.`),
              ),
            ),
            globalAdmin && visibleAccessRequests.length
              ? visibleAccessRequests.slice(0, 12).map(request => {
                  const pending = request.status === "pending";
                  return h("article", { key: request.id || request.email, className: `access-request ${request.status || "pending"}` },
                    h("div", null,
                      h("b", null, request.name || request.email),
                      h("small", null, [
                        request.email,
                        ACCESS_ROLE_LABELS[request.role] || request.role,
                        request.beneficiaryName ? `Bénéficiaire : ${request.beneficiaryName}` : "",
                      ].filter(Boolean).join(" · ")),
                      request.message ? h("em", null, request.message) : null,
                    ),
                    h("span", { className: `cloud-status ${pending ? "saving" : request.status === "approved" ? "saved" : "local"}` }, pending ? "En attente" : request.status === "approved" ? "Validée" : "Refusée"),
                    pending ? h("div", { className: "request-admin-actions" },
                      h(Button, { active: true, onClick: () => answerRequest(request, "approved") }, "Valider"),
                      h(Button, { onClick: () => answerRequest(request, "rejected") }, "Refuser"),
                    ) : null,
                  );
                })
              : h("div", { className: "muted" }, globalAdmin ? "Aucune demande de première connexion." : "Invitez directement les membres de ce bénéficiaire avec leur email."),
          ),
        )
      : h("div", { className: "muted" }, "Mode auxiliaire : accès au planning personnel, demandes d'échange, tâches et courses. Demandez à un administrateur d'ajouter votre email pour gérer l'app."),
  );
}

function ConfigView({ hours, period, authState, beneficiaryId, beneficiaryName, beneficiaryOptions = [], onSelectBeneficiary, onCreateBeneficiary, beneficiarySwitching = false, setBeneficiaryName, auxiliaries, setAuxiliaries, onRemoveAuxiliary, rotationDays, setRotationDays, onApplyRotationExample }) {
  const [former, setFormer] = useState(false);
  const archived = aux => !!aux.removedFromGroup || aux.active === false || lastWorkDay(aux) < parisToday();
  const beneficiaryChoices = [
    ...beneficiaryOptions,
    ...(beneficiaryId && !beneficiaryOptions.some(item => item.beneficiaryId === beneficiaryId)
      ? [{ beneficiaryId, beneficiaryName: beneficiaryName || "Bénéficiaire actuel" }]
      : []),
  ];
  const [members, setMembers] = useState([]);
  const [memberError, setMemberError] = useState("");
  const [selectedMember, setSelectedMember] = useState("");
  useEffect(() => {
    setMembers([]);
    setSelectedMember("");
    setMemberError("");
    if (!authState?.db || !authState.user || !beneficiaryId) return;
    return subscribeAccessMembers({ db: authState.db, user: authState.user, beneficiaryId, onChange: setMembers, onError: error => { setMembers([]); setMemberError(error.message); } });
  }, [authState?.db, authState?.user?.uid, beneficiaryId]);
  const availableMembers = availableAuxiliaryMembers(members, auxiliaries);
  const patchAux = (id, patch) => setAuxiliaries(list => list.map(aux => ({
    ...aux,
    ...(patch.lead === true && aux.id !== id ? { lead: false } : {}),
    ...(aux.id === id ? patch : {}),
  })));
  const addAux = () => setAuxiliaries(list => {
    if (listedAuxiliaries(list).length >= MAX_AUXILIARIES) return list;
    const member = availableAuxiliaryMembers(members, list).find(item => item.email === selectedMember);
    if (!member) return list;
    return assignExistingMember(list, member, {
      ...DEFAULT_AUXILIARIES[0],
      phone: "",
      address: "",
      lead: false,
      night: false,
      quota: 72,
      customDays: [0, 1, 2, 3, 4, 5, 6],
    });
  });
  return h("section", { className: "layout" },
    h("div", { className: "panel beneficiary-panel" },
      h("div", { className: "title-row" },
        h("div", null,
          h("h3", null, "Bénéficiaire"),
          h("div", { className: "muted" }, "Personne accompagnée par ce planning."),
        ),
      ),
      h("div", { className: "form-grid" },
        h(Field, { label: "Dossier actif" }, h(Select, {
          value: beneficiaryId,
          disabled: beneficiarySwitching,
          onChange: value => onSelectBeneficiary?.(value),
        },
          beneficiaryChoices.map(item => h("option", {
            key: item.beneficiaryId,
            value: item.beneficiaryId,
          }, item.beneficiaryName || "Bénéficiaire sans nom")),
        )),
        h(Field, { label: "Nouveau dossier" }, h(Button, {
          active: true,
          disabled: beneficiarySwitching,
          onClick: onCreateBeneficiary,
        }, "+ Créer")),
      ),
      h(Field, { label: "Nom du bénéficiaire" }, h(TextInput, {
        value: beneficiaryName,
        onChange: setBeneficiaryName,
        placeholder: "Ex : Payet Emmanuel",
      })),
      h("div", { className: "muted beneficiary-id" }, `Identifiant unique : ${beneficiaryId || "création en cours"}`),
    ),
      h("div", { className: "panel" },
      h("div", { className: "title-row" },
        h("div", null,
          h("h3", null, "Exemples de remplissage"),
          h("div", { className: "muted" }, "Choisir un exemple. Il ne change pas le planning tant que vous ne remplissez pas le mois."),
        ),
      ),
      h("div", { className: "rotation-options" }, ROTATION_OPTIONS.map(option => h(Button, {
        key: option.value,
        active: normalizeRotationMode(rotationDays) === option.value,
        onClick: () => setRotationDays(option.value),
      }, h("span", null, option.label), h("small", null, option.detail)))),
      h("div", { className: "action-row", style: { marginTop: 10 } },
        h(Button, { active: true, onClick: onApplyRotationExample }, "Remplir le mois avec cet exemple"),
      ),
    ),
    h("div", { className: "panel title-row" },
      h("div", null,
        h("h3", null, "Auxiliaires affectés"),
        h("div", { className: "muted" }, `${listedAuxiliaries(auxiliaries).filter(aux => aux.active !== false).length}/${listedAuxiliaries(auxiliaries).length} affecté(s) au bénéficiaire, maximum ${MAX_AUXILIARIES}`),
      ),
      h("div", null,
        h(Select, { value: selectedMember, onChange: setSelectedMember, "aria-label": "Membre à affecter" },
          h("option", { value: "" }, "Choisir un membre"),
          availableMembers.map(member => h("option", { key: member.email, value: member.email }, `${member.name || member.email} · ${member.email}`))),
        h(Button, { onClick: addAux, disabled: !availableMembers.some(member => member.email === selectedMember) || listedAuxiliaries(auxiliaries).length >= MAX_AUXILIARIES }, "Affecter"),
        memberError ? h("small", { role: "alert" }, memberError) : !availableMembers.length ? h("small", null, "Aucun membre disponible. Ajoutez un membre dans Membres et rôles.") : null,
      ),
    ),
    h(EmploymentJournal, { key: beneficiaryId, db: authState.db, beneficiaryId }),
    h("div", { className: "action-row" },
      h(Button, { active: !former, onClick: () => setFormer(false) }, "En poste"),
      h(Button, { active: former, onClick: () => setFormer(true) }, "Anciens (" + auxiliaries.filter(archived).length + ")")),
    h("div", { className: "aux-grid" }, auxiliaries.map((aux, index) => archived(aux) !== former ? null : aux.removedFromGroup ? h("article", { key: aux.id, className: "aux-card" },
      h("strong", null, aux.name), h("p", null, contractStatus(aux)), h("p", null, period + " · " + (hours[aux.id]?.total || 0) + " h comptabilisées"),
      h("p", null, [aux.trialEnd && "Fin d’essai : " + aux.trialEnd, aux.contractEnd && "Fin de contrat : " + aux.contractEnd].filter(Boolean).join(" · "))) : h("div", { className: "aux-card", key: aux.id },
      h("strong", null, contractStatus(aux)),
      former ? h("p", null, period + " · " + (hours[aux.id]?.total || 0) + " h comptabilisées") :
        h(Checkbox, { checked: !!aux.onLeave, label: "En congé", onChange: onLeave => patchAux(aux.id, { onLeave }) }),
      h("div", { className: "title-row" },
        h("b", { style: { color: colorFor(index).text } }, aux.name || aux.id),
        h(Checkbox, { checked: aux.active, onChange: value => {
          if (value && lastWorkDay(aux) < parisToday()) return alert("Modifiez la date de fin avant de réactiver cette affectation.");
          patchAux(aux.id, { active: value });
        }, label: "Affecté" }),
        h("details", { className: "contract-dates" },
          h("summary", null, "Essai et contrat",
            aux.trialEnd ? " · Fin d’essai : " + aux.trialEnd.split("-").reverse().join("/") : "",
            lastWorkDay(aux) ? (lastWorkDay(aux) < parisToday() ? " · Terminé le " : " · Dernier jour : ") + lastWorkDay(aux).split("-").reverse().join("/") : ""),
          h("form", { key: JSON.stringify([aux.trialEnd, aux.contractEnd, aux.stopAfterTrial]), className: "unavailability-form", onSubmit: event => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const dates = { trialEnd: data.get("trialEnd"), contractEnd: data.get("contractEnd"), stopAfterTrial: data.has("stopAfterTrial") };
            dates.contractReason = data.get("contractReason");
            if (dates.contractReason === "dismissal" && (!dates.contractEnd || (dates.stopAfterTrial && dates.trialEnd <= dates.contractEnd))) return alert("Précisez la date de licenciement sans fin d’essai antérieure ou simultanée.");
            if (dates.stopAfterTrial && !dates.trialEnd) return alert("Indiquez la date de fin d’essai.");
            if (lastWorkDay(dates) < parisToday() && aux.active && !confirm("Cette date est passée. Désactiver cette affectation maintenant ?")) return;
            patchAux(aux.id, dates);
          } },
            h("label", null, "Fin de période d’essai", h("input", { type: "date", name: "trialEnd", defaultValue: aux.trialEnd || "" })),
            h("label", null, h("input", { type: "checkbox", name: "stopAfterTrial", defaultChecked: !!aux.stopAfterTrial }), "Désactiver après l’essai"),
            h("label", null, "Fin de contrat (dernier jour inclus)", h("input", { type: "date", name: "contractEnd", defaultValue: aux.contractEnd || "" })),
            h("label", null, "Motif affiché à l’auxiliaire", h("select", { name: "contractReason", defaultValue: aux.contractReason || "ended" },
              h("option", { value: "ended" }, "Fin de contrat"), h("option", { value: "dismissal" }, "Licenciement"))),
            h("button", { className: "btn", type: "submit" }, "Enregistrer les dates"))),
        h(Button, { title: "Retirer uniquement l'affectation au planning", "aria-label": `Retirer l'affectation de ${aux.name || aux.id}`, onClick: () => onRemoveAuxiliary(aux.id) }, h(IconLabel, { icon: "close", label: "Retirer" })),
      ),
      h("div", { className: "form-grid" },
        h("div", { className: "field" }, h("span", null, "Email"), h("span", { style: { overflowWrap: "anywhere" } }, aux.email || "Non renseigné")),
        h(Field, { label: "Telephone" }, h(TextInput, { value: aux.phone, onChange: value => patchAux(aux.id, { phone: value }) })),
        h(Field, { label: "Quota mensuel" }, h(TextInput, { type: "number", value: aux.quota, onChange: value => patchAux(aux.id, { quota: Number(value) || 0 }) })),
      ),
      h(AuxiliaryIdentityEditor, { key: `${aux.id}:${aux.name}:${aux.email}`, auxiliary: aux, onSave: async values => {
        const identity = await updateMemberIdentity({ db: authState.db, user: authState.user, beneficiaryId, oldEmail: aux.email, ...values });
        setAuxiliaries(list => list.map(item => String(item.email || "").trim().toLowerCase() === String(aux.email || "").trim().toLowerCase() ? { ...item, ...identity } : item));
      } }),
      h(Field, { label: "Adresse complete" }, h("textarea", { value: aux.address || "", onChange: event => patchAux(aux.id, { address: event.target.value }), rows: 2 })),
      h("details", null,
        h("summary", null, "Placement des heures · modèle 2 jours"),
        h(Checkbox, { checked: aux.templatePlaceHours !== false, onChange: value => patchAux(aux.id, { templatePlaceHours: value }), label: "Placer les heures dans cet exemple" }),
        h("div", { className: "form-grid" },
          h(Field, { label: "Matin (h)" }, h(TextInput, { type: "number", min: 0, max: 12, step: 0.5, value: aux.templateMorningHours ?? 7, onChange: value => patchAux(aux.id, { templateMorningHours: Math.max(0, Math.min(12, Number(value) || 0)), templateAfternoonHours: Math.min(aux.templateAfternoonHours ?? 5, 12 - Math.max(0, Math.min(12, Number(value) || 0))) }) })),
          h(Field, { label: "Après-midi (h)" }, h(TextInput, { type: "number", min: 0, max: 12 - (aux.templateMorningHours ?? 7), step: 0.5, value: aux.templateAfternoonHours ?? 5, onChange: value => patchAux(aux.id, { templateAfternoonHours: Math.max(0, Math.min(12 - (aux.templateMorningHours ?? 7), Number(value) || 0)) }) })),
          h(Field, { label: "Groupe week-end" }, h(Select, { value: aux.templateWeekendPhase ?? "", onChange: value => patchAux(aux.id, { templateWeekendPhase: value === "" ? null : Number(value) }) },
            h("option", { value: "" }, "Selon l'ordre de l'équipe"),
            [0, 1, 2].map(value => h("option", { key: value, value }, `Groupe ${value + 1} sur 3`)),
          )),
        ),
        h("small", { className: "muted" }, "Journée : 12 h maximum dans ce modèle. Mise au lit : 19 h 30–21 h 30, autre intervenant autorisé le soir. Pause à organiser avec un relais ; aucune déduction automatique. Repos réservé : 11 h entre services et 35 h par semaine. À vérifier selon le contrat, les autres employeurs et les horaires réels."),
      ),
      h("div", { className: "form-grid" },
        h(Field, { label: "Jours autorises" }, h(Select, { value: aux.days, onChange: value => patchAux(aux.id, { days: value }) },
          h("option", { value: "all" }, "Tous les jours"),
          h("option", { value: "weekdays" }, "Semaine seulement"),
          h("option", { value: "weekend" }, "Week-end seulement"),
          h("option", { value: "saturday" }, "Samedi seulement"),
          h("option", { value: "sunday" }, "Dimanche seulement"),
          h("option", { value: "custom" }, "Jours precis"),
        )),
        h(Field, { label: "Mode de travail" }, h(Select, { value: aux.shift, onChange: value => patchAux(aux.id, { shift: value, night: value === "all" || value === "night" }) },
          h("option", { value: "all" }, "Jour et nuit"),
          h("option", { value: "day" }, "Jour seulement"),
          h("option", { value: "morning" }, "Matin"),
          h("option", { value: "afternoon" }, "Soir"),
          h("option", { value: "night" }, "Nuits seulement"),
        )),
      ),
      aux.days === "custom" ? h("div", { className: "tabs" }, DAYS_SHORT.map((label, dayIndex) => {
        const checked = (aux.customDays || []).includes(dayIndex);
        return h(Button, {
          key: label + dayIndex,
          active: checked,
          onClick: () => patchAux(aux.id, { customDays: checked ? aux.customDays.filter(item => item !== dayIndex) : [...(aux.customDays || []), dayIndex] }),
        }, label);
      })) : null,
      h(Checkbox, { checked: aux.lead, onChange: value => patchAux(aux.id, { lead: value }), label: "Chef d'equipe : doublon pendant son tour" }),
      h(Checkbox, { checked: !!aux.coverage, onChange: value => patchAux(aux.id, { coverage: value }), label: "Comblage en doublon" }),
      aux.shift === "all"
        ? h("div", { className: "muted" }, "Jour et nuit : surveillance de nuit incluse.")
        : h(Checkbox, { checked: aux.night, onChange: value => patchAux(aux.id, { night: value }), label: "Peut faire la surveillance de nuit 12h" }),
    ))),
  );
}

export default function App() {
  const [stateLoaded, setStateLoaded] = useState(false);
  const loadedAccountRef = useRef(null);
  const [authState, setAuthState] = useState({ user: null, auth: null, db: null, ready: false, error: "" });
  const [loginPending, setLoginPending] = useState(false);
  const [year, setYear] = useState(defaultState().year);
  const [month, setMonth] = useState(defaultState().month);
  const [view, setView] = useState("month");
  const [rotationDays, setRotationDays] = useState(defaultState().rotationDays);
  const [beneficiaryId, setBeneficiaryId] = useState(defaultState().beneficiaryId);
  const [beneficiaryName, setBeneficiaryName] = useState(defaultState().beneficiaryName);
  const [auxiliaries, setAuxiliaries] = useState(cloneDefaultAux);
  const [overrides, setOverrides] = useState({});
  const [hourOverrides, setHourOverrides] = useState({});
  const [clearedMonths, setClearedMonths] = useState({});
  const [dayOutings, setDayOutings] = useState({});
  const [slotEdit, setSlotEdit] = useState(null);
  const [mealDate, setMealDate] = useState(null);
  const [sessionRole, setSessionRole] = useState({ ready: true, isAdmin: false, role: "guest", canContribute: false, isMember: false, globalAdmin: false });
  const [personalPlanning, setPersonalPlanning] = useState(null);
  const [personalAccess, setPersonalAccess] = useState([]);
  const [personalBeneficiaryId, setPersonalBeneficiaryId] = useState("");
  const [personalError, setPersonalError] = useState("");
  const [adminChangeRequests, setAdminChangeRequests] = useState([]);
  const [adminChangeError, setAdminChangeError] = useState("");
  const [syncedGroup, setSyncedGroup] = useState("");
  const [groupError, setGroupError] = useState("");
  const groupKey = JSON.stringify([authState.user?.uid, beneficiaryId]);
  const beneficiaryGroupReady = stateLoaded && syncedGroup === groupKey;
  const [beneficiaryOptions, setBeneficiaryOptions] = useState([]);
  const [beneficiarySwitching, setBeneficiarySwitching] = useState(false);
  const [groupDashboard, setGroupDashboard] = useState(null);
  const [cloudStatus, setCloudStatus] = useState({ kind: "local", text: "Local uniquement" });
  const [cloudConflict, setCloudConflict] = useState(null);
  const [accountingNow, setAccountingNow] = useState(() => new Date());
  const cloudBaseUpdatedAtRef = useRef(undefined);
  const cloudBeneficiaryUpdatedAtRef = useRef(undefined);
  const cloudWriteReadyRef = useRef(false);
  const lastSavedSignatureRef = useRef("");
  const beneficiaryGroupSignatureRef = useRef("");
  const rememberCloudVersion = result => {
    if (!result?.cloud) return;
    cloudBaseUpdatedAtRef.current = result.updatedAt || cloudBaseUpdatedAtRef.current;
    cloudBeneficiaryUpdatedAtRef.current = result.beneficiaryUpdatedAt || result.updatedAt || cloudBeneficiaryUpdatedAtRef.current;
  };
  const setCloudResult = result => {
    if (result?.cloud) {
      cloudWriteReadyRef.current = true;
      setCloudConflict(null);
      setCloudStatus({ kind: "saved", text: `Cloud sauvegardé ${formatCloudTime()}` });
      return;
    }
    if (result?.reason === "conflict") {
      cloudWriteReadyRef.current = false;
      setCloudConflict(result);
      setCloudStatus({ kind: "error", text: "Cloud modifié ailleurs" });
      return;
    }
    if (result?.reason === "not-connected") {
      setCloudStatus({ kind: "local", text: "Local enregistré" });
      return;
    }
    if (result?.reason === "pending-email") {
      setCloudStatus({ kind: "local", text: "Email à terminer" });
      return;
    }
    setCloudStatus({ kind: "error", text: "Cloud non sauvegardé" });
  };
  const buildPlanningState = updates => ({
    year,
    month,
    view,
    rotationDays,
    beneficiaryId,
    beneficiaryName,
    auxiliaries,
    overrides,
    hourOverrides,
    clearedMonths,
    dayOutings,
    ...updates,
  });
  const persistLocalDraft = nextState => {
    saveState({ db: null, user: null, state: nextState }).catch(error => {
      console.warn("Sauvegarde locale immediate impossible.", error);
    });
  };

  useEffect(() => {
    initGoogleAuth(next => setAuthState(next)).catch(error => setAuthState({ user: null, auth: null, db: null, ready: true, error: error.message }));
  }, []);

  useEffect(() => {
    if (authState.ready && authState.user) setLoginPending(false);
  }, [authState.ready, authState.user]);

  useEffect(() => {
    const openLife = () => setView("life");
    window.addEventListener("planning-avd-open-life", openLife);
    return () => window.removeEventListener("planning-avd-open-life", openLife);
  }, []);

  useEffect(() => {
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2);
    const id = setTimeout(() => setAccountingNow(new Date()), Math.max(1000, nextMidnight.getTime() - now.getTime()));
    return () => clearTimeout(id);
  }, [accountingNow]);

  useEffect(() => {
    if (!authState.ready) return;
    if (!authState.user) {
      setSessionRole({ ready: true, isAdmin: false, role: "guest", canContribute: false, isMember: false, globalAdmin: false });
      return;
    }
    let active = true;
    let settled = false;
    setSessionRole({ ready: false, isAdmin: false, role: "guest", canContribute: false, isMember: false, globalAdmin: false });
    const unsubscribe = subscribeUserAccess({
      db: authState.db,
      user: authState.user,
      onChange: access => {
        settled = true;
        if (active) setSessionRole({ ready: true, ...access });
      },
      onError: error => console.warn("Role utilisateur indisponible.", error),
    });
    const timeout = setTimeout(async () => {
      if (!active || settled) return;
      const access = await getUserAccess({ db: authState.db, user: authState.user })
        .catch(error => {
          console.warn("Role utilisateur direct indisponible.", error);
          return { isAdmin: false, role: "guest", canContribute: false, isMember: false, globalAdmin: false };
        });
      if (active && !settled) setSessionRole({ ready: true, ...access });
    }, ADMIN_ROLE_TIMEOUT_MS);
    return () => {
      active = false;
      clearTimeout(timeout);
      unsubscribe?.();
    };
  }, [authState.ready, authState.user?.uid, authState.user?.email, authState.db]);

  const firstConnectionMode = !!authState.user && sessionRole.ready && !sessionRole.isAdmin && !sessionRole.isMember;
  const personalMode = !!authState.user && sessionRole.ready && !sessionRole.isAdmin && sessionRole.isMember;

  useEffect(() => {
    if (!stateLoaded || !sessionRole.isAdmin || cloudConflict || !auxiliaries.some(lastWorkDay)) return;
    const check = () => setAuxiliaries(list => expireAssignments(list, parisToday()));
    check();
    const timer = window.setInterval(check, 60000);
    window.addEventListener("focus", check);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", check); };
  }, [stateLoaded, sessionRole.isAdmin, cloudConflict, auxiliaries]);
  const activeAux = useMemo(() => auxiliaries.filter(aux => aux.active !== false), [auxiliaries]);

  useEffect(() => {
    if (!authState.db || !authState.user || !sessionRole.ready || !sessionRole.isAdmin) {
      setBeneficiaryOptions([]);
      return;
    }
    return subscribeUserBeneficiaries({
      db: authState.db,
      user: authState.user,
      onChange: setBeneficiaryOptions,
      onError: error => console.warn("Liste des bénéficiaires indisponible.", error),
    });
  }, [authState.db, authState.user, sessionRole.ready, sessionRole.isAdmin]);

  useEffect(() => {
    if (!authState.db || !authState.user || !sessionRole.ready || !sessionRole.isAdmin || !beneficiaryGroupReady || !beneficiaryId) {
      setGroupDashboard(null);
      return;
    }
    return subscribeBeneficiaryDashboard({
      db: authState.db,
      user: authState.user,
      beneficiaryId,
      onChange: setGroupDashboard,
      onError: error => setGroupError("Lecture du tableau de bord impossible : " + error.message),
    });
  }, [authState.db, authState.user, sessionRole.ready, sessionRole.isAdmin, beneficiaryGroupReady, beneficiaryId]);

  useEffect(() => {
    const remoteUpdatedAt = String(groupDashboard?.beneficiary?.value?.updatedAt || "").trim();
    if (!authState.user || !sessionRole.isAdmin || !remoteUpdatedAt || cloudBeneficiaryUpdatedAtRef.current === undefined) return;
    if (remoteUpdatedAt === cloudBeneficiaryUpdatedAtRef.current) return;
    const updatedBy = groupDashboard?.beneficiary?.updatedBy || "";
    setCloudConflict({
      local: true,
      cloud: false,
      reason: "conflict",
      scope: "beneficiary",
      currentBeneficiaryUpdatedAt: remoteUpdatedAt,
      updatedBy,
    });
    setCloudStatus({ kind: "error", text: "Cloud modifié ailleurs" });
  }, [groupDashboard, authState.user, sessionRole.isAdmin]);

  useEffect(() => {
    if (!personalMode) {
      setPersonalPlanning(null);
      setPersonalAccess([]);
      setPersonalBeneficiaryId("");
      return;
    }
    setPersonalError("");
    setPersonalPlanning(null);
    return subscribePersonalPlanning({
      db: authState.db,
      user: authState.user,
      year,
      month,
      beneficiaryId: personalBeneficiaryId,
      onAccess: access => {
        setPersonalAccess(access);
        if (access?.length) setPersonalError("");
      },
      onChange: planning => {
        setPersonalPlanning(planning);
        if (planning) setPersonalError("");
        if (planning && Number.isInteger(planning.year) && Number.isInteger(planning.month) && (planning.year !== year || planning.month !== month)) {
          setYear(planning.year);
          setMonth(planning.month);
        }
      },
      onError: error => setPersonalError(`Lecture du planning impossible : ${error.message}`),
    });
  }, [personalMode, authState.db, authState.user, year, month, personalBeneficiaryId, parisToday()]);

  useEffect(() => {
    if (!personalMode) return;
    const ids = personalAccess
      .filter(item => item.active !== false && item.beneficiaryId)
      .map(item => item.beneficiaryId);
    if (!ids.length) return;
    setPersonalBeneficiaryId(current => ids.includes(current) ? current : ids[0]);
  }, [personalMode, personalAccess]);

  useEffect(() => {
    if (!stateLoaded || !authState.db || !authState.user || loadedAccountRef.current !== authState.user.uid || !sessionRole.ready || !sessionRole.isAdmin || !beneficiaryId) {
      setSyncedGroup("");
      beneficiaryGroupSignatureRef.current = "";
      return;
    }
    if (hasIncompleteAuxEmail(activeAux)) {
      setGroupError("Synchronisation du groupe en attente : adresse e-mail incomplète.");
      return;
    }
    setGroupError("");
    const signature = stateSignature({
      groupKey,
      beneficiaryId,
      beneficiaryName,
      auxiliaries: activeAux.map(aux => ({
        id: aux.id,
        name: aux.name,
        email: aux.email,
        active: aux.active !== false,
      })),
    });
    if (signature === beneficiaryGroupSignatureRef.current) {
      setSyncedGroup(groupKey);
      return;
    }
    let active = true;
    setSyncedGroup("");
    ensureBeneficiaryGroup({
      db: authState.db,
      user: authState.user,
      state: { beneficiaryId, beneficiaryName, auxiliaries: activeAux },
    }).then(() => {
      if (!active) return;
      beneficiaryGroupSignatureRef.current = signature;
      setSyncedGroup(groupKey);
    }).catch(error => {
      if (active) setGroupError("Synchronisation du groupe impossible : " + error.message);
    });
    return () => { active = false; };
  }, [stateLoaded, authState.db, authState.user, sessionRole.ready, sessionRole.isAdmin, beneficiaryId, beneficiaryName, activeAux]);

  useEffect(() => {
    if (!authState.db || !authState.user || !sessionRole.ready || !sessionRole.isAdmin || !beneficiaryGroupReady) {
      setAdminChangeRequests([]);
      return;
    }
    setAdminChangeError("");
    return subscribeAdminChangeRequests({
      db: authState.db,
      auxiliaries: activeAux,
      beneficiaryId,
      year,
      month,
      onChange: setAdminChangeRequests,
      onError: error => setAdminChangeError(`Demandes indisponibles : ${error.message}`),
    });
  }, [authState.db, authState.user, sessionRole.ready, sessionRole.isAdmin, beneficiaryGroupReady, activeAux, beneficiaryId, year, month]);

  useEffect(() => {
    const allowed = personalAccess.filter(item => !employmentMessage(item.employment));
    const personalAccessItem = allowed.find(item => item.beneficiaryId === personalBeneficiaryId)
      || allowed[0]
      || null;
    const activeBeneficiaryId = personalMode
      ? String(personalAccessItem?.beneficiaryId || "").trim()
      : beneficiaryId;
    const activeBeneficiaryName = personalMode
      ? String(personalAccessItem?.beneficiaryName || "").trim()
      : beneficiaryName;
    window.__planningAvdCurrentState = {
      year,
      month,
      view,
      rotationDays,
      beneficiaryId: activeBeneficiaryId,
      beneficiaryName: activeBeneficiaryName,
      auxiliaries,
      overrides,
      hourOverrides,
      clearedMonths,
      dayOutings: personalMode ? (activeBeneficiaryId && activeBeneficiaryId === personalPlanning?.beneficiaryId ? personalPlanning.dayOutings || {} : {}) : dayOutings,
      personal: personalMode,
    };
  }, [year, month, view, rotationDays, beneficiaryId, beneficiaryName, auxiliaries, overrides, hourOverrides, clearedMonths, dayOutings, personalMode, personalBeneficiaryId, personalPlanning, personalAccess, accountingNow]);

  useEffect(() => {
    if (!authState.ready) return;
    const accountKey = authState.user?.uid || "guest";
    if (loadedAccountRef.current === accountKey) return;
    let active = true;
    loadedAccountRef.current = null;
    setStateLoaded(false);
    cloudWriteReadyRef.current = false;
    cloudBaseUpdatedAtRef.current = undefined;
    cloudBeneficiaryUpdatedAtRef.current = undefined;
    setCloudStatus({ kind: "saving", text: authState.user ? "Chargement du planning cloud..." : "Chargement local..." });
    loadState({ db: authState.db, user: authState.user }).then(saved => {
      if (!active) return;
      const identifiedSaved = saved ? ensureBeneficiaryIdentity(saved) : null;
      const nextState = {
        year: identifiedSaved?.year || year,
        month: Number.isInteger(identifiedSaved?.month) ? identifiedSaved.month : month,
        view: identifiedSaved?.view || view,
        rotationDays: normalizeRotationMode(identifiedSaved?.rotationDays ?? rotationDays),
        beneficiaryId: String(identifiedSaved?.beneficiaryId || beneficiaryId).trim(),
        beneficiaryName: String(identifiedSaved?.beneficiaryName || "").trim(),
        auxiliaries: identifiedSaved?.auxiliaries || identifiedSaved?.names ? normalizeAuxiliaries(identifiedSaved) : auxiliaries,
        overrides: identifiedSaved?.overrides && typeof identifiedSaved.overrides === "object" ? identifiedSaved.overrides : overrides,
        hourOverrides: normalizeHourOverrides(identifiedSaved?.hourOverrides || hourOverrides),
        clearedMonths: normalizeClearedMonths(identifiedSaved?.clearedMonths),
        dayOutings: identifiedSaved?.dayOutings && typeof identifiedSaved.dayOutings === "object" ? normalizeDayOutings(identifiedSaved.dayOutings) : dayOutings,
      };
      const cloudMeta = saved?.__cloud || {};
      cloudWriteReadyRef.current = !authState.user || cloudMeta.ready === true;
      cloudBaseUpdatedAtRef.current = authState.user && cloudMeta.ready === true ? cloudMeta.updatedAt || "" : undefined;
      cloudBeneficiaryUpdatedAtRef.current = authState.user && cloudMeta.ready === true ? cloudMeta.beneficiaryUpdatedAt || cloudMeta.updatedAt || "" : undefined;
      lastSavedSignatureRef.current = stateSignature(nextState);
      setCloudConflict(cloudMeta.conflict ? { reason: "conflict", updatedBy: cloudMeta.updatedBy, currentUpdatedAt: cloudMeta.updatedAt, currentBeneficiaryUpdatedAt: cloudMeta.beneficiaryUpdatedAt } : null);
      if (cloudMeta.conflict) {
        setCloudStatus({ kind: "error", text: "Versions différentes : choisissez local ou cloud" });
      } else if (authState.user && cloudMeta.ready === false) {
        setCloudStatus({ kind: "error", text: "Lecture cloud bloquée" });
      } else if (authState.user && cloudMeta.ready === true && cloudMeta.exists) {
        setCloudStatus({ kind: "saved", text: "Cloud chargé" });
      } else if (authState.user && cloudMeta.ready === true && !cloudMeta.exists) {
        setCloudStatus({ kind: "local", text: "Aucune sauvegarde cloud" });
      }
      setYear(nextState.year);
      setMonth(nextState.month);
      setView(nextState.view);
      setRotationDays(nextState.rotationDays);
      setBeneficiaryId(nextState.beneficiaryId);
      setBeneficiaryName(nextState.beneficiaryName);
      setAuxiliaries(nextState.auxiliaries);
      setOverrides(nextState.overrides);
      setHourOverrides(nextState.hourOverrides);
      setClearedMonths(nextState.clearedMonths);
      setDayOutings(nextState.dayOutings);
      loadedAccountRef.current = accountKey;
      setStateLoaded(true);
    }).catch(error => {
      if (!active) return;
      setCloudStatus({ kind: "error", text: `Lecture du planning impossible : ${error.message}` });
    });
    return () => { active = false; };
  }, [authState.ready, authState.user?.uid, authState.db]);

  useEffect(() => {
    if (!stateLoaded || loadedAccountRef.current !== (authState.user?.uid || "guest")) return;
    if (authState.user && !sessionRole.ready) {
      setCloudStatus({ kind: "saving", text: "Vérification du compte..." });
      return;
    }
    if (authState.user && !sessionRole.isAdmin) {
      setCloudStatus({ kind: "local", text: "Mode auxiliaire" });
      return;
    }
    const currentState = { year, month, view, rotationDays, beneficiaryId, beneficiaryName, auxiliaries, overrides, hourOverrides, clearedMonths, dayOutings };
    const signature = stateSignature(currentState);
    if (signature === lastSavedSignatureRef.current) {
      setCloudStatus(previous => previous.text === "Vérification du compte..."
        ? { kind: cloudWriteReadyRef.current ? "saved" : "error", text: cloudWriteReadyRef.current ? "Compte vérifié · planning chargé" : "Lecture cloud indisponible" }
        : previous);
      return;
    }
    // Persist immediately so reconnecting during the cloud debounce cannot lose edits.
    persistLocalDraft(currentState);
    if (hasIncompleteAuxEmail(auxiliaries)) {
      setCloudStatus({ kind: "local", text: "Email à terminer" });
      const id = setTimeout(() => saveState({
        db: null,
        user: null,
        state: currentState,
      }).then(() => {
        lastSavedSignatureRef.current = signature;
      }), 450);
      return () => clearTimeout(id);
    }
    if (authState.user && !cloudWriteReadyRef.current) {
      persistLocalDraft(currentState);
      setCloudStatus({ kind: "error", text: "Local conservé · cloud protégé" });
      return;
    }
    setCloudStatus({ kind: authState.user ? "saving" : "local", text: authState.user ? "Sauvegarde cloud..." : "Local enregistré" });
    const id = setTimeout(() => saveState({
      db: authState.db,
      user: authState.user,
      state: currentState,
      expectedUpdatedAt: authState.user ? cloudBaseUpdatedAtRef.current : undefined,
      expectedBeneficiaryUpdatedAt: authState.user ? cloudBeneficiaryUpdatedAtRef.current : undefined,
    }).then(result => {
      setCloudResult(result);
      rememberCloudVersion(result);
      if (result?.cloud || result?.reason === "not-connected") lastSavedSignatureRef.current = signature;
    }), 450);
    return () => clearTimeout(id);
  }, [stateLoaded, authState.user, authState.db, sessionRole.ready, sessionRole.isAdmin, year, month, view, rotationDays, beneficiaryId, beneficiaryName, auxiliaries, overrides, hourOverrides, clearedMonths, dayOutings]);

  const rotationExample = useMemo(() => buildSchedule({ year, month, auxiliaries: activeAux, rotationDays }), [year, month, activeAux, rotationDays]);
  const emptySchedule = useMemo(() => buildEmptySchedule({ year, month }), [year, month]);
  const schedule = useMemo(() => applyManualAssignments({ schedule: emptySchedule, assignments: overrides, hourOverrides, year, month }), [emptySchedule, overrides, hourOverrides, year, month]);
  const assignedHours = useMemo(() => calculateAssignedHours(schedule, auxiliaries), [schedule, auxiliaries]);
  const hours = useMemo(
    () => calculatePerformedHours(schedule, auxiliaries, { year, month, now: accountingNow }),
    [schedule, auxiliaries, year, month, accountingNow],
  );
  const rotationChecks = useMemo(() => buildRotationAudit({ year, month, auxiliaries: activeAux, schedule, hours, rotationDays }), [year, month, activeAux, schedule, hours, rotationDays]);
  const manualOverrides = useMemo(() => buildManualOverrideList({ overrides, hourOverrides, year, month, auxiliaries }), [overrides, hourOverrides, year, month, auxiliaries]);
  const planningView = ["month", "week", "hours"].includes(view);
  const applyRotationExample = () => {
    if (manualOverrides.length && !window.confirm("Remplacer les créneaux déjà saisis de ce mois par l'exemple sélectionné ?")) return;
    const nextAssignments = rotationDays === TWO_DAY_MODE ? assignmentsFromSchedule({ schedule: rotationExample.schedule, year, month }) : removeAutomaticNightMorningAssignments({
      assignments: assignmentsFromSchedule({ schedule: rotationExample.schedule, year, month }),
      year,
      month,
    });
    const nextOverrides = replaceMonthAssignments({ current: overrides, next: nextAssignments, year, month });
    const nextHourOverrides = { ...clearMonthAssignments({ current: hourOverrides, year, month }), ...(rotationExample.hourOverrides || {}) };
    const nextClearedMonths = withoutClearedMonth(clearedMonths, year, month);
    persistLocalDraft(buildPlanningState({ overrides: nextOverrides, hourOverrides: nextHourOverrides, clearedMonths: nextClearedMonths }));
    setOverrides(nextOverrides);
    setHourOverrides(nextHourOverrides);
    setClearedMonths(nextClearedMonths);
    setCloudStatus({ kind: "local", text: "Exemple appliqué" });
    if (rotationExample.warnings?.length) alert(rotationExample.warnings.join("\n"));
  };
  const copyPreviousMonthPlanning = () => {
    const previous = new Date(year, month - 1, 1);
    if (manualOverrides.length && !window.confirm(`Remplacer les créneaux déjà saisis de ${MONTHS[month]} ${year} par ceux de ${MONTHS[previous.getMonth()]} ${previous.getFullYear()} ?`)) return;
    const copiedOverrides = copyPreviousMonthAssignments({ current: overrides, year, month });
    if (!copiedOverrides.count) {
      alert(`Aucun planning saisi trouvé sur ${MONTHS[copiedOverrides.sourceMonth]} ${copiedOverrides.sourceYear}.`);
      return;
    }
    const filled = copyMonthWithinQuotas({ year, month, overrides, hourOverrides, auxiliaries });
    const nextClearedMonths = withoutClearedMonth(clearedMonths, year, month);
    persistLocalDraft(buildPlanningState({ overrides: filled.overrides, hourOverrides: filled.hourOverrides, clearedMonths: nextClearedMonths }));
    setOverrides(filled.overrides);
    setHourOverrides(filled.hourOverrides);
    setClearedMonths(nextClearedMonths);
    setCloudStatus({ kind: "local", text: `Mois repris · ${filled.reduced} créneau(x) ajusté(s) aux quotas` });
    const missing = auxiliaries.filter(aux => (filled.remaining.get(aux.id) || 0) > 0);
    if (missing.length) alert(`Le modèle ne suffit pas à atteindre tous les quotas. Reste à attribuer :\n${missing.map(aux => `${aux.name} : ${filled.remaining.get(aux.id) / 100} h`).join("\n")}`);
  };
  const clearMonthPlanning = () => {
    const confirmed = window.confirm("Vider tous les créneaux saisis de ce mois ?");
    if (!confirmed) return;
    const nextOverrides = clearMonthAssignments({ current: overrides, year, month });
    const nextHourOverrides = clearMonthAssignments({ current: hourOverrides, year, month });
    const nextClearedMonths = markMonthCleared({ clearedMonths, year, month });
    persistLocalDraft(buildPlanningState({ overrides: nextOverrides, hourOverrides: nextHourOverrides, clearedMonths: nextClearedMonths }));
    setOverrides(nextOverrides);
    setHourOverrides(nextHourOverrides);
    setClearedMonths(nextClearedMonths);
    setCloudStatus({ kind: "local", text: "Mois vidé" });
  };
  const requireSafeCloudWrite = () => {
    if (!authState.user || cloudWriteReadyRef.current) return true;
    alert("Sauvegarde bloquée par sécurité : cet appareil n'a pas réussi à lire le cloud. Rechargez l'app avant de sauvegarder.");
    setCloudStatus({ kind: "error", text: "Cloud protégé : rechargez" });
    return false;
  };
  const saveStateWithOverwriteOption = async currentState => {
    return saveState({
      db: authState.db,
      user: authState.user,
      state: currentState,
      expectedUpdatedAt: authState.user ? cloudBaseUpdatedAtRef.current : undefined,
      expectedBeneficiaryUpdatedAt: authState.user ? cloudBeneficiaryUpdatedAtRef.current : undefined,
    });
  };
  const keepCloudVersion = () => {
    if (!window.confirm("Remplacer le planning affiché par le cloud ? Une copie locale de récupération sera conservée.")) return;
    discardLocalState();
    window.location.reload();
  };
  const keepLocalVersion = async () => {
    if (!authState.user || !sessionRole.isAdmin) return;
    if (!window.confirm("Remplacer le planning cloud par votre version locale ? Les changements des autres administrateurs pourront être remplacés.")) return;
    const currentState = buildPlanningState({});
    const signature = stateSignature(currentState);
    try {
      setCloudStatus({ kind: "saving", text: "Écrasement cloud..." });
      const forcedResult = await saveState({
        db: authState.db,
        user: authState.user,
        state: currentState,
        force: true,
      });
      const result = forcedResult?.cloud ? { ...forcedResult, forced: true } : forcedResult;
      setCloudResult(result);
      if (!result?.cloud) {
        alert(`Écrasement cloud impossible : ${result?.error || "réessayez plus tard."}`);
        return;
      }
      rememberCloudVersion(result);
      lastSavedSignatureRef.current = signature;
      alert("Version locale gardée : le cloud a été écrasé volontairement.");
    } catch (error) {
      alert(`Écrasement cloud impossible : ${error.message}`);
      setCloudStatus({ kind: "error", text: "Cloud non sauvegardé" });
    }
  };
  const updateDayOutings = (key, items) => setDayOutings(current => {
    const cleaned = normalizeDayOutings({ [key]: items })[key] || [];
    const next = { ...current };
    if (cleaned.length) next[key] = cleaned;
    else delete next[key];
    return next;
  });

  const openReport = () => {
    const html = buildReportHtml({ year, month, beneficiaryName, auxiliaries: activeAux, schedule, hours });
    openHtmlDocument({
      html,
      fileName: `rapport-planning-avd-${year}-${String(month + 1).padStart(2, "0")}.html`,
      blockedMessage: "Le navigateur a bloqué l'ouverture du rapport. Je l'ai téléchargé à la place.",
    });
  };

  const openCleanView = () => {
    const startTime = window.prompt("Heure de début de journée pour l'impression (HH:MM)", "08:00");
    if (startTime === null) return;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime.trim())) return alert("Saisissez une heure valide, par exemple 08:00.");
    const html = buildCleanPlanningHtml({ year, month, beneficiaryName, auxiliaries, schedule, startTime: startTime.trim() });
    openHtmlDocument({
      html,
      fileName: `planning-avd-impression-${year}-${String(month + 1).padStart(2, "0")}.html`,
      blockedMessage: "Le navigateur a bloqué l'ouverture de la vue imprimée. Je l'ai téléchargée à la place.",
    });
  };

  const publishPlanning = async () => {
    if (!requireSafeCloudWrite()) return;
    if (!activeAux.some(aux => String(aux.email || "").trim())) {
      alert("Sauvegarde bloquée : ajoutez au moins un email auxiliaire avant de transmettre le planning.");
      return;
    }
    const incompleteEmailAux = firstIncompleteAuxEmail(activeAux);
    if (incompleteEmailAux) {
      alert(`Sauvegarde bloquée : terminez l'email de ${incompleteEmailAux.name || "cet auxiliaire"} avant de transmettre le planning.`);
      return;
    }
    try {
      setCloudStatus({ kind: "saving", text: "Sauvegarde cloud..." });
      const currentState = { year, month, view, rotationDays, beneficiaryId, beneficiaryName, auxiliaries, overrides, hourOverrides, clearedMonths, dayOutings };
      const signature = stateSignature(currentState);
      const cloudResult = await saveStateWithOverwriteOption(currentState);
      setCloudResult(cloudResult);
      if (!cloudResult?.cloud) {
        alert(cloudResult?.reason === "overwrite-cancelled"
          ? "Sauvegarde annulée : la version cloud a été conservée."
          : cloudResult?.reason === "conflict"
          ? "Sauvegarde bloquée : une version cloud plus récente existe. Rechargez l'app avant de republier."
          : `Sauvegarde cloud impossible : ${cloudResult?.error || "réessayez plus tard."}`);
        return;
      }
      rememberCloudVersion(cloudResult);
      lastSavedSignatureRef.current = signature;
      const count = await publishPersonalPlannings({ db: authState.db, user: authState.user, year, month, beneficiaryId, beneficiaryName, auxiliaries: activeAux, schedule, hours, dayOutings });
      alert(`Planning sauvegardé pour ${count} auxiliaire(s). ${cloudResult?.forced ? "Cloud écrasé volontairement." : "Sauvegarde cloud à jour."}`);
    } catch (error) {
      alert(`Sauvegarde impossible : ${error.message}`);
    }
  };

  const sharePlanningEmail = async () => {
    if (!requireSafeCloudWrite()) return;
    if (!activeAux.some(aux => String(aux.email || "").trim())) {
      alert("Partage bloqué : ajoutez au moins un email auxiliaire avant d'envoyer le planning.");
      return;
    }
    const incompleteEmailAux = firstIncompleteAuxEmail(activeAux);
    if (incompleteEmailAux) {
      alert(`Partage bloqué : terminez l'email de ${incompleteEmailAux.name || "cet auxiliaire"} avant d'envoyer le planning.`);
      return;
    }
    try {
      setCloudStatus({ kind: "saving", text: "Préparation partage..." });
      const currentState = { year, month, view, rotationDays, beneficiaryId, beneficiaryName, auxiliaries, overrides, hourOverrides, clearedMonths, dayOutings };
      const signature = stateSignature(currentState);
      const cloudResult = await saveStateWithOverwriteOption(currentState);
      setCloudResult(cloudResult);
      if (!cloudResult?.cloud) {
        alert(cloudResult?.reason === "overwrite-cancelled"
          ? "Partage annulé : la version cloud a été conservée."
          : cloudResult?.reason === "conflict"
          ? "Partage bloqué : une version cloud plus récente existe. Rechargez l'app avant d'envoyer."
          : `Partage impossible : ${cloudResult?.error || "réessayez plus tard."}`);
        return;
      }
      rememberCloudVersion(cloudResult);
      lastSavedSignatureRef.current = signature;
      const count = await sharePlanningByEmail({ db: authState.db, user: authState.user, year, month, beneficiaryId, beneficiaryName, auxiliaries: activeAux, schedule, hours, dayOutings });
      setCloudStatus({ kind: "saved", text: `Email prêt · ${count} auxiliaire(s)` });
    } catch (error) {
      alert(`Partage impossible : ${error.message}`);
      setCloudStatus({ kind: "error", text: "Partage impossible" });
    }
  };

  const saveAccessMember = async ({ email, name, role }) => {
    const result = await grantMemberRole({ db: authState.db, user: authState.user, email, name, role, beneficiaryId, beneficiaryName });
    const next = syncAuxiliaryMember(auxiliaries, { email, name, active: true });
    persistLocalDraft(buildPlanningState({ auxiliaries: next }));
    setAuxiliaries(next);
    return result;
  };

  const changeMemberAccess = async ({ email, role, active }) => {
    const result = await setMemberAccess({ db: authState.db, user: authState.user, email, role, active, beneficiaryId, beneficiaryName });
    const next = syncAuxiliaryMember(auxiliaries, { email, active });
    persistLocalDraft(buildPlanningState({ auxiliaries: next }));
    setAuxiliaries(next);
    return result;
  };

  const removeAccessMember = async ({ email }) => {
    const result = await deleteMemberAccess({ db: authState.db, user: authState.user, email, beneficiaryId, beneficiaryName });
    const ids = auxiliaries.filter(aux => String(aux.email || "").trim().toLowerCase() === email.trim().toLowerCase()).map(aux => aux.id);
    const next = retireAuxiliaries(auxiliaries, ids);
    persistLocalDraft(buildPlanningState({ auxiliaries: next }));
    setAuxiliaries(next);
    return result;
  };

  const removeAuxiliary = id => {
    const aux = auxiliaries.find(item => item.id === id);
    if (!aux || !sessionRole.isAdmin) return;
    if (!window.confirm(`Retirer l'affectation de ${aux.name || aux.id} au planning de ${beneficiaryName || "ce bénéficiaire"} ?\n\nSa fiche disparaîtra des auxiliaires affectés. Le membre et ses droits restent inchangés dans Membres et rôles. Ses créneaux existants sont conservés et peuvent être réattribués manuellement.`)) return;
    const next = retireAuxiliaries(auxiliaries, [id]);
    persistLocalDraft(buildPlanningState({ auxiliaries: next }));
    setAuxiliaries(next);
  };

  const repairAccessMembers = async () => {
    return repairBeneficiaryMembers({ db: authState.db, user: authState.user, beneficiaryId });
  };

  const answerAccessRequest = async ({ request, status }) => {
    return resolveAccessRequest({ db: authState.db, user: authState.user, request, status, beneficiaryId, beneficiaryName });
  };

  const approveChangeRequest = async (request, workerId) => {
    if (!requireSafeCloudWrite()) return;
      const worker = activeAux.find(aux => aux.id === workerId);
      if (!worker) return alert("Choisissez l'auxiliaire qui reprend le créneau.");
    try {
      const key = overrideKey(request.year, request.month, request.day, request.shift);
      const nextOverrides = { ...overrides, [key]: setManualPrimaryWorker(overrides[key], worker.id) };
      const nextClearedMonths = clearedMonths;
      const nextSchedule = applyManualAssignments({ schedule: emptySchedule, assignments: nextOverrides, hourOverrides, year, month });
      const nextHours = calculatePerformedHours(nextSchedule, auxiliaries, { year, month, now: accountingNow });
      const nextState = { year, month, view, rotationDays, beneficiaryId, beneficiaryName, auxiliaries, overrides: nextOverrides, hourOverrides, clearedMonths: nextClearedMonths, dayOutings };
      const signature = stateSignature(nextState);
      const cloudResult = await saveStateWithOverwriteOption(nextState);
      setCloudResult(cloudResult);
      if (!cloudResult?.cloud) {
        alert(cloudResult?.reason === "overwrite-cancelled"
          ? "Validation annulée : la version cloud a été conservée."
          : cloudResult?.reason === "conflict"
          ? "Validation bloquée : une version cloud plus récente existe. Rechargez l'app avant de valider."
          : `Validation bloquée : ${cloudResult?.error || "cloud non sauvegardé."}`);
        return;
      }
      rememberCloudVersion(cloudResult);
      lastSavedSignatureRef.current = signature;
      setClearedMonths(nextClearedMonths);
      setOverrides(nextOverrides);
      await publishPersonalPlannings({ db: authState.db, user: authState.user, year, month, beneficiaryId, beneficiaryName, auxiliaries: activeAux, schedule: nextSchedule, hours: nextHours, dayOutings });
      await resolvePlanningChangeRequest({
        db: authState.db,
        user: authState.user,
        request,
        status: "approved",
        workerId: worker.id,
        workerName: worker.name,
      });
    } catch (error) {
      alert(`Validation impossible : ${error.message}`);
    }
  };

  const rejectChangeRequest = async request => {
    try {
      await resolvePlanningChangeRequest({ db: authState.db, user: authState.user, request, status: "rejected" });
    } catch (error) {
      alert(`Refus impossible : ${error.message}`);
    }
  };

  const applyRestoredPlanningState = next => {
    if (!next || !Array.isArray(next.auxiliaries)) throw new Error("Format de sauvegarde incomplet.");
    const identifiedNext = ensureBeneficiaryIdentity({
      ...next,
      beneficiaryName: String(next.beneficiaryName || beneficiaryName || "").trim(),
    });
    const nextYear = Number(next.year);
    const nextMonth = Number(next.month);
    const nextRotation = normalizeRotationMode(next.rotationDays);
    if (!Number.isInteger(nextYear) || !Number.isInteger(nextMonth) || nextMonth < 0 || nextMonth > 11) {
      throw new Error("Mois ou annee invalide.");
    }
    const restoredState = {
      year: nextYear,
      month: nextMonth,
      view: ["month", "week", "hours", "config"].includes(next.view) ? next.view : "month",
      rotationDays: nextRotation,
      beneficiaryId: identifiedNext.beneficiaryId,
      beneficiaryName: String(identifiedNext.beneficiaryName || "").trim(),
      auxiliaries: normalizeAuxiliaries({ auxiliaries: next.auxiliaries }),
      overrides: next.overrides && typeof next.overrides === "object" ? next.overrides : {},
      hourOverrides: normalizeHourOverrides(next.hourOverrides),
      clearedMonths: normalizeClearedMonths(next.clearedMonths),
      dayOutings: normalizeDayOutings(next.dayOutings),
    };
    setYear(restoredState.year);
    setMonth(restoredState.month);
    setView(restoredState.view);
    setRotationDays(restoredState.rotationDays);
    setBeneficiaryId(restoredState.beneficiaryId);
    setBeneficiaryName(restoredState.beneficiaryName);
    setAuxiliaries(restoredState.auxiliaries);
    setOverrides(restoredState.overrides);
    setHourOverrides(restoredState.hourOverrides);
    setClearedMonths(restoredState.clearedMonths);
    setDayOutings(restoredState.dayOutings);
    return restoredState;
  };

  const selectBeneficiary = async nextBeneficiaryId => {
    const cleanId = String(nextBeneficiaryId || "").trim();
    if (!cleanId || cleanId === beneficiaryId || beneficiarySwitching) return;
    setBeneficiarySwitching(true);
    try {
      const next = await loadBeneficiaryState({ db: authState.db, user: authState.user, beneficiaryId: cleanId });
      const restored = applyRestoredPlanningState(next);
      const cloudMeta = next?.__cloud || {};
      cloudWriteReadyRef.current = true;
      cloudBaseUpdatedAtRef.current = cloudMeta.updatedAt || restored.updatedAt || "";
      cloudBeneficiaryUpdatedAtRef.current = cloudMeta.beneficiaryUpdatedAt || cloudMeta.updatedAt || restored.updatedAt || "";
      setCloudConflict(null);
      beneficiaryGroupSignatureRef.current = "";
      lastSavedSignatureRef.current = "";
      setCloudStatus({ kind: "saving", text: `Dossier ${restored.beneficiaryName || "bénéficiaire"} chargé` });
    } catch (error) {
      alert(`Changement de bénéficiaire impossible : ${error.message}`);
    } finally {
      setBeneficiarySwitching(false);
    }
  };

  const createBeneficiary = () => {
    if (beneficiarySwitching) return;
    const name = window.prompt("Nom du nouveau bénéficiaire ?");
    const cleanName = String(name || "").trim();
    if (!cleanName) return;
    const now = new Date();
    const next = {
      ...defaultState(),
      year: now.getFullYear(),
      month: now.getMonth(),
      view: "config",
      beneficiaryId: createBeneficiaryId(cleanName),
      beneficiaryName: cleanName,
      auxiliaries: cloneDefaultAux(),
      overrides: {},
      hourOverrides: {},
      clearedMonths: {},
      dayOutings: {},
    };
    applyRestoredPlanningState(next);
    cloudBeneficiaryUpdatedAtRef.current = "";
    beneficiaryGroupSignatureRef.current = "";
    lastSavedSignatureRef.current = "";
    setCloudConflict(null);
    setCloudStatus({ kind: "saving", text: "Nouveau dossier créé" });
  };

  const shareBackup = async () => {
    const backup = {
      app: "Planning-AVD",
      version: 1,
      exportedAt: new Date().toISOString(),
      state: { year, month, view, rotationDays, beneficiaryId, beneficiaryName, auxiliaries, overrides, hourOverrides, clearedMonths, dayOutings },
    };
    const content = JSON.stringify(backup, null, 2);
    const fileName = `planning-avd-sauvegarde-${year}-${String(month + 1).padStart(2, "0")}.json`;
    const subject = `Sauvegarde Planning-AVD - ${MONTHS[month]} ${year}`;
    const fullBody = [
      "Bonjour,",
      "",
      "Voici la sauvegarde complete Planning-AVD.",
      "Conserver tout le bloc ci-dessous pour pouvoir la restaurer.",
      "",
      "----- DEBUT SAUVEGARDE PLANNING-AVD -----",
      content,
      "----- FIN SAUVEGARDE PLANNING-AVD -----",
    ].join("\n");
    await navigator.clipboard?.writeText(content).catch(() => {});
    if (fullBody.length > 14000) {
      const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(url);
      window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent("Bonjour,\n\nLa sauvegarde complete Planning-AVD a ete copiee dans le presse-papiers et telechargee en fichier JSON. Ajoutez le fichier au mail ou collez le contenu du presse-papiers.\n\nFichier : " + fileName)}`;
      return;
    }
    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(fullBody)}`;
  };

  const restoreBackup = () => {
    const input = window.prompt("Collez ici la sauvegarde Planning-AVD recue par email.");
    if (!input) return;
    try {
      const backup = JSON.parse(extractBackupJson(input));
      const next = backup?.state || backup;
      applyRestoredPlanningState(next);
      alert("Sauvegarde restauree. Elle sera aussi sauvegardee dans le cloud si vous etes connecte.");
    } catch (error) {
      alert(`Sauvegarde impossible a restaurer : ${error.message}`);
    }
  };

  const restoreCloudBackup = async () => {
    if (!authState.user || !sessionRole.isAdmin) return alert("Connexion administrateur necessaire.");
    if (!window.confirm("Restaurer la sauvegarde de secours du debut du mois ? La version actuelle sera gardee en secours si elle n'a pas deja ete archivee ce mois-ci.")) return;
    try {
      const backup = await loadRestoreBackup({ db: authState.db, user: authState.user });
      const restored = applyRestoredPlanningState(backup.value);
      cloudWriteReadyRef.current = true;
      cloudBaseUpdatedAtRef.current = backup.currentUpdatedAt || cloudBaseUpdatedAtRef.current;
      cloudBeneficiaryUpdatedAtRef.current = backup.currentBeneficiaryUpdatedAt || backup.currentUpdatedAt || cloudBeneficiaryUpdatedAtRef.current;
      setCloudStatus({ kind: "saving", text: "Secours restauré" });
      alert(`Sauvegarde de secours restauree : ${MONTHS[restored.month]} ${restored.year}. Elle va redevenir la sauvegarde cloud active.`);
    } catch (error) {
      alert(`Restauration secours impossible : ${error.message}`);
    }
  };

  const startLogin = async () => {
    if (loginPending) return;
    setLoginPending(true);
    try {
      await signInWithGoogle(authState.auth);
    } catch (error) {
      alert(`Connexion impossible : ${error.message}`);
    } finally {
      window.setTimeout(() => setLoginPending(false), 800);
    }
  };

  const employmentAlert = h(EmploymentAlert, { key: authState.user?.uid, authState });
  if (firstConnectionMode) return h(React.Fragment, null, employmentAlert, h(FirstConnectionPanel, { authState, onLogout: () => signOut(authState.auth) }));
  if (personalMode) {
    const allowed = personalAccess.filter(item => item.active !== false && !employmentMessage(item.employment));
    const selected = allowed.find(item => item.beneficiaryId === personalBeneficiaryId) || allowed[0];
    return h(React.Fragment, null, employmentAlert, h(PersonalView, { authState, sessionRole, year, month, setYear, setMonth, planning: selected && personalPlanning?.beneficiaryId === selected.beneficiaryId ? personalPlanning : null, access: allowed, selectedBeneficiaryId: selected?.beneficiaryId || "", onSelectBeneficiary: setPersonalBeneficiaryId, error: personalError, onLogout: () => signOut(authState.auth) }));
  }

  return h("main", { className: `app${view === "life" ? " life-view" : ""}${!authState.user ? " disconnected-app" : ""}` },
    h(TopBar, {
      authState,
      sessionRole,
      isAdmin: sessionRole.isAdmin,
      roleReady: sessionRole.ready,
      cloudStatus,
      view,
      setView,
      year,
      month,
      beneficiaryName,
      loginPending,
      setYear,
      setMonth,
      onLogin: startLogin,
      onLogout: () => signOut(authState.auth),
      onCleanView: openCleanView,
      onReport: openReport,
      onShareBackup: shareBackup,
      onRestoreBackup: restoreBackup,
      onRestoreCloudBackup: restoreCloudBackup,
      onPublish: publishPlanning,
    }),
    h("div", { className: "layout" },
      sessionRole.isAdmin && groupError ? h("p", { role: "alert", className: "field-error" }, groupError) : null,
      sessionRole.isAdmin ? h(ContractReminders, { auxiliaries }) : null,
      sessionRole.isAdmin ? h(CloudConflictNotice, { conflict: cloudConflict, onKeepCloud: keepCloudVersion, onKeepLocal: keepLocalVersion }) : null,
      sessionRole.isAdmin ? h(PlanningDeliveryPanel, { options: { db: authState.db, user: authState.user, year, month, beneficiaryId, auxiliaries: activeAux, schedule }, onShare: sharePlanningEmail }) : null,
      view === "life" ? h(TaskPanel, { authState, isAdmin: sessionRole.isAdmin, auxiliaries: activeAux, year, month, beneficiaryId }) : null,
      planningView ? h(PlanningFillPanel, { assignmentCount: manualOverrides.length, rotationDays, onApplyExample: applyRotationExample, onCopyPreviousMonth: copyPreviousMonthPlanning, onClearMonth: clearMonthPlanning }) : null,
      planningView ? h(AssignmentProgress, { auxiliaries: activeAux, assignedHours }) : null,
      planningView && sessionRole.isAdmin ? h(DayUnavailabilityPanel, { key: beneficiaryId, authState, beneficiaryId, year, month, isAdmin: true, auxiliaries: activeAux, schedule }) : null,
      planningView ? h(AdminChangeRequestsPanel, { requests: adminChangeRequests, error: adminChangeError, auxiliaries: activeAux, onApprove: approveChangeRequest, onReject: rejectChangeRequest }) : null,
      planningView ? h(RotationAudit, { checks: rotationChecks }, h(ManualOverridesPanel, { items: manualOverrides, onReset: (key, alreadyEmpty) => {
        const nextOverrides = { ...overrides };
        if (alreadyEmpty) delete nextOverrides[key];
        else nextOverrides[key] = emptyManualSlot();
        const nextHourOverrides = clearSlotHourOverrides(hourOverrides, key);
        persistLocalDraft(buildPlanningState({ overrides: nextOverrides, hourOverrides: nextHourOverrides }));
        setOverrides(nextOverrides);
        setHourOverrides(nextHourOverrides);
      } })) : null,
      view === "month" ? h(MonthView, { year, month, schedule, auxiliaries, overrides, hourOverrides, onEditSlot: setSlotEdit, onOpenMeal: setMealDate, onNextMonth: (nextYear, nextMonth, edit) => { setYear(nextYear); setMonth(nextMonth); setSlotEdit(edit); } }) : null,
      view === "week" ? h(WeekView, { year, month, schedule, auxiliaries, overrides, onEditSlot: setSlotEdit, onOpenMeal: setMealDate }) : null,
      view === "hours" ? h(HoursView, { auxiliaries: activeAux, hours }) : null,
      view === "config" ? h(GroupDashboard, { dashboard: groupDashboard, beneficiaryName, pendingExchangeCount: adminChangeRequests.filter(request => request.status === "pending").length }) : null,
      view === "config" ? h(AdminAccessPanel, { authState, isAdmin: sessionRole.isAdmin, globalAdmin: sessionRole.globalAdmin, beneficiaryId, beneficiaryName, onSaveMember: saveAccessMember, onSetMemberAccess: changeMemberAccess, onDeleteMember: removeAccessMember, onRepairMembers: repairAccessMembers, onResolveAccessRequest: answerAccessRequest }) : null,
      view === "config" ? h(ConfigView, { hours, period: MONTHS[month] + " " + year, authState, beneficiaryId, beneficiaryName, beneficiaryOptions, beneficiarySwitching, onSelectBeneficiary: selectBeneficiary, onCreateBeneficiary: createBeneficiary, setBeneficiaryName, auxiliaries, setAuxiliaries, onRemoveAuxiliary: removeAuxiliary, rotationDays, setRotationDays, onApplyRotationExample: applyRotationExample }) : null,
    ),
    h(SlotEditor, {
      onAttendance: (worker, shift, absent) => {
        if (!slotEdit || !sessionRole.isAdmin) return;
        const next = setNotPerformed({ assignments: overrides, year, month, day: slotEdit.day, shift, worker, absent });
        persistLocalDraft(buildPlanningState({ overrides: next }));
        setOverrides(next);
      },
      onApplyDayTemplate: slots => {
        if (!slotEdit || !sessionRole.isAdmin) return;
        if (!window.confirm(`Remplacer les quatre créneaux du ${slotEdit.day} ${MONTHS[month]} par cette journée du mois précédent avec les intervenants choisis ? Les heures et renforts seront repris, sans les absences.`)) return;
        const changes = applyPreviousDay({ year, month, day: slotEdit.day, slots, overrides, hourOverrides });
        const nextClearedMonths = withoutClearedMonth(clearedMonths, year, month);
        persistLocalDraft(buildPlanningState({ ...changes, clearedMonths: nextClearedMonths }));
        setOverrides(changes.overrides);
        setHourOverrides(changes.hourOverrides);
        setClearedMonths(nextClearedMonths);
        setSlotEdit(null);
      },
      edit: slotEdit,
      year,
      month,
      auxiliaries,
      schedule,
      overrides,
      hourOverrides,
      assignedHours,
      onChoose: (key, worker) => {
        const nextValue = setManualPrimaryWorker(overrides[key], worker);
        const nextOverrides = { ...overrides, [key]: nextValue };
        const nextHourOverrides = pruneSlotWorkerHourOverrides(hourOverrides, key, manualWorkerIds(nextValue));
        persistLocalDraft(buildPlanningState({ overrides: nextOverrides, hourOverrides: nextHourOverrides }));
        setOverrides(nextOverrides);
        setHourOverrides(nextHourOverrides);
      },
      onToggleDouble: (key, worker) => {
        const nextValue = toggleManualDoubleWorker(overrides[key], worker);
        if (!nextValue) return;
        const nextOverrides = { ...overrides, [key]: nextValue };
        const nextHourOverrides = pruneSlotWorkerHourOverrides(hourOverrides, key, manualWorkerIds(nextValue));
        persistLocalDraft(buildPlanningState({ overrides: nextOverrides, hourOverrides: nextHourOverrides }));
        setOverrides(nextOverrides);
        setHourOverrides(nextHourOverrides);
      },
      onClearReinforcements: key => {
        const nextValue = clearManualReinforcements(overrides[key]);
        const nextOverrides = { ...overrides, [key]: nextValue };
        const nextHourOverrides = pruneSlotWorkerHourOverrides(hourOverrides, key, manualWorkerIds(nextValue));
        persistLocalDraft(buildPlanningState({ overrides: nextOverrides, hourOverrides: nextHourOverrides }));
        setOverrides(nextOverrides);
        setHourOverrides(nextHourOverrides);
      },
      onRemovePrimary: key => {
        const workers = manualWorkerIds(overrides[key]);
        if (!workers.length) return;
        if (workers.length > 1 && !window.confirm(`Retirer ${auxName(auxiliaries, workers[0])} ? ${auxName(auxiliaries, workers[1])}, actuellement en renfort, deviendra titulaire. Les autres renforts seront conservés.`)) return;
        const nextValue = removeManualPrimaryWorker(overrides[key]);
        const nextOverrides = { ...overrides, [key]: nextValue };
        const nextHourOverrides = pruneSlotWorkerHourOverrides(hourOverrides, key, manualWorkerIds(nextValue));
        persistLocalDraft(buildPlanningState({ overrides: nextOverrides, hourOverrides: nextHourOverrides }));
        setOverrides(nextOverrides);
        setHourOverrides(nextHourOverrides);
      },
      onReset: (key, alreadyEmpty) => {
        const nextOverrides = { ...overrides };
        if (alreadyEmpty) delete nextOverrides[key];
        else nextOverrides[key] = emptyManualSlot();
        const nextHourOverrides = clearSlotHourOverrides(hourOverrides, key);
        persistLocalDraft(buildPlanningState({ overrides: nextOverrides, hourOverrides: nextHourOverrides }));
        setOverrides(nextOverrides);
        setHourOverrides(nextHourOverrides);
        setSlotEdit(null);
      },
      onSetHours: (key, hours, fallbackHours) => {
        const defaultHours = normalizeSlotHour(fallbackHours);
        const nextHourOverrides = { ...hourOverrides };
        if (defaultHours !== null && hours === defaultHours) delete nextHourOverrides[key];
        else nextHourOverrides[key] = hours;
        persistLocalDraft(buildPlanningState({ hourOverrides: nextHourOverrides }));
        setHourOverrides(nextHourOverrides);
      },
      onResetHours: key => {
        const nextHourOverrides = { ...hourOverrides };
        delete nextHourOverrides[key];
        persistLocalDraft(buildPlanningState({ hourOverrides: nextHourOverrides }));
        setHourOverrides(nextHourOverrides);
      },
      onClose: () => setSlotEdit(null),
    }),
    h(MealPlannerModal, { selectedDate: mealDate, onClose: () => setMealDate(null), dayOutings, onDayOutingsChange: updateDayOutings }),
  );
}
