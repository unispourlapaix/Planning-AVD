import React from "react";
import { employmentMessage } from "./contract-dates.js";

export function EmploymentAlert({ authState }) {
  const email = authState.user?.email?.trim().toLowerCase();
  const [items, setItems] = React.useState([]);
  React.useEffect(() => {
    if (!email || !authState.db) return;
    return authState.db.collection("planning-avd-shares").doc(email).collection("beneficiaries")
      .onSnapshot(snapshot => setItems(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }))),
        () => setItems([]));
  }, [email, authState.db]);
  return items.filter(item => !item.deleted && item.email === email && employmentMessage(item.employment))
    .map(item => React.createElement("aside", { key: item.id, role: "alert", className: "panel availability-warning-label" },
      React.createElement("strong", null, item.beneficiaryName || "Votre affectation"), " · ", employmentMessage(item.employment)));
}
