// AppointEase: one DFA transition table drives the website and string simulator.
const DFA = {
  alphabet: ["B", "I", "K", "R", "U", "X", "F"],
  start: "q0",
  accepting: ["q3", "q5", "q6"],
  states: {
    q0: { B: "q1" },                 // initial -> slot selected
    q1: { I: "q2" },                 // slot selected -> details entered
    q2: { K: "q3" },                 // details entered -> confirmed
    q3: { R: "q4", X: "q5", F: "q6" }, // confirmed -> reschedule/cancel/complete
    q4: { U: "q3" },                 // new slot updated -> confirmed again
    q5: {},
    q6: {}
  },
  dead: "qd"
};

const stateNames = {
  q0: ["Initial", "Waiting for a new appointment."],
  q1: ["Slot selected", "A date and time slot have been selected."],
  q2: ["Details entered", "Customer details are ready for confirmation."],
  q3: ["Confirmed", "Appointment is confirmed and active."],
  q4: ["Rescheduling", "Waiting for the updated date and time."],
  q5: ["Cancelled", "Appointment has been cancelled."],
  q6: ["Completed", "Appointment has been completed."],
  qd: ["Invalid operation", "This operation is not allowed from the current state."]
};

function transition(state, symbol) {
  if (state === DFA.dead) return DFA.dead;
  return DFA.states[state]?.[symbol] || DFA.dead;
}

function runDFA(input) {
  let state = DFA.start;
  const trace = [];
  for (const symbol of input.toUpperCase()) {
    if (!DFA.alphabet.includes(symbol)) {
      return { accepted: false, finalState: DFA.dead, trace, error: `Unknown input symbol: ${symbol}` };
    }
    const next = transition(state, symbol);
    trace.push({ symbol, from: state, to: next });
    state = next;
  }
  return { accepted: DFA.accepting.includes(state), finalState: state, trace };
}

const $ = id => document.getElementById(id);
const STORAGE_KEY = "appointease-dfa-appointments-v1";
let appointments = loadAppointments();

function loadAppointments() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
  catch { return []; }
}
function saveAppointments() { localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments)); }
function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}
function setDateMinimum() {
  const today = new Date();
  const local = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  $("date").min = local;
  $("newDate").min = local;
}
function showDFA(result) {
  const name = stateNames[result.finalState] || stateNames.qd;
  $("state").textContent = `${result.finalState} — ${name[0]}`;
  $("stateInfo").textContent = name[1];
  $("traceCount").textContent = `${result.trace.length} transition${result.trace.length === 1 ? "" : "s"}`;
  $("trace").innerHTML = result.trace.length ? result.trace.map(t =>
    `<div class="trace-line"><span class="symbol">${t.symbol}</span><span>${t.from} → ${t.to}</span><small>${t.to === "qd" ? "REJECT" : "transition"}</small></div>`
  ).join("") : '<p class="muted">No input symbols were processed.</p>';
}
function render() {
  $("total").textContent = appointments.length;
  $("confirmed").textContent = appointments.filter(a => a.status === "Confirmed").length;
  $("cancelled").textContent = appointments.filter(a => a.status === "Cancelled").length;
  $("recordCount").textContent = `${appointments.length} record${appointments.length === 1 ? "" : "s"}`;
  if (!appointments.length) {
    $("appointments").innerHTML = '<div class="empty"><strong>No appointments yet</strong><p>Create your first appointment using the form above.</p></div>';
    return;
  }
  $("appointments").innerHTML = appointments.slice().reverse().map(a => {
    const statusClass = a.status.toLowerCase();
    const actions = a.status === "Confirmed"
      ? `<button class="small" data-action="reschedule" data-id="${a.id}">Reschedule</button><button class="small danger" data-action="cancel" data-id="${a.id}">Cancel</button><button class="small" data-action="complete" data-id="${a.id}">Complete</button>`
      : "";
    return `<article class="appointment">
      <div><div class="person">${escapeHTML(a.name)}</div><div class="sub">${escapeHTML(a.phone)}</div><span class="status ${statusClass}">${a.status}</span></div>
      <div><div class="service">${escapeHTML(a.service)}</div><div class="sub">${escapeHTML(a.date)} · ${escapeHTML(a.time)}</div></div>
      <div class="actions">${actions}</div>
    </article>`;
  }).join("");
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch]));
}
function processSequence(sequence, successMessage) {
  const result = runDFA(sequence);
  showDFA(result);
  if (!result.accepted) {
    showToast(`DFA rejected sequence ${sequence}.`);
    return false;
  }
  showToast(successMessage);
  return true;
}

$("bookingForm").addEventListener("submit", event => {
  event.preventDefault();
  const date = $("date").value;
  const time = $("time").value;
  if (date < $("date").min) return showToast("Please choose today or a future date.");
  if (appointments.some(a => a.status === "Confirmed" && a.date === date && a.time === time))
    return showToast("That time slot is already booked. Choose another slot.");

  // B = book/select slot, I = details entered, K = confirm.
  if (!processSequence("BIK", "DFA accepted: appointment confirmed.")) return;
  const appointment = {
    id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random())),
    name: $("name").value.trim(), phone: $("phone").value.trim(),
    service: $("service").value, date, time, status: "Confirmed"
  };
  appointments.push(appointment);
  saveAppointments(); render(); $("bookingForm").reset();
});

$("appointments").addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const appointment = appointments.find(a => a.id === button.dataset.id);
  if (!appointment || appointment.status !== "Confirmed") return;
  const action = button.dataset.action;

  if (action === "cancel") {
    // X: confirmed -> cancelled.
    if (!processSequence("BIKX", "DFA accepted: appointment cancelled.")) return;
    appointment.status = "Cancelled";
    saveAppointments(); render();
  } else if (action === "complete") {
    // F: confirmed -> completed.
    if (!processSequence("BIKF", "DFA accepted: appointment completed.")) return;
    appointment.status = "Completed";
    saveAppointments(); render();
  } else if (action === "reschedule") {
    $("rescheduleId").value = appointment.id;
    $("newDate").value = appointment.date;
    $("newTime").value = appointment.time;
    $("rescheduleDialog").showModal();
  }
});

$("rescheduleForm").addEventListener("submit", event => {
  event.preventDefault();
  const id = $("rescheduleId").value;
  const appointment = appointments.find(a => a.id === id);
  if (!appointment || appointment.status !== "Confirmed") return;
  const date = $("newDate").value;
  const time = $("newTime").value;
  if (!date || date < $("newDate").min) return showToast("Choose today or a future date.");
  if (appointments.some(a => a.id !== id && a.status === "Confirmed" && a.date === date && a.time === time))
    return showToast("That time slot is already booked.");
  // R: enter rescheduling state; U: save new slot and return to confirmed.
  if (!processSequence("BIKR U".replace(" ", ""), "DFA accepted: appointment rescheduled.")) return;
  appointment.date = date; appointment.time = time;
  saveAppointments(); render(); $("rescheduleDialog").close();
});
$("closeDialog").addEventListener("click", () => $("rescheduleDialog").close());

$("testButton").addEventListener("click", () => {
  const input = $("testString").value.trim().toUpperCase();
  if (!input) { $("testResult").className = "result reject"; $("testResult").textContent = "Please enter an input string."; return; }
  const result = runDFA(input);
  showDFA(result);
  const box = $("testResult");
  box.className = `result ${result.accepted ? "accept" : "reject"}`;
  box.textContent = result.accepted
    ? `ACCEPTED — input "${input}" ends in accepting state ${result.finalState}.`
    : `REJECTED — input "${input}" ends in ${result.finalState}${result.error ? ` (${result.error})` : ", which is not an accepting state"}.`;
});
document.querySelectorAll("[data-seq]").forEach(button => button.addEventListener("click", () => {
  $("testString").value = button.dataset.seq;
  $("testButton").click();
}));
setDateMinimum();
render();
showDFA({ finalState: "q0", trace: [] });
