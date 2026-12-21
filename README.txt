APPOINTEASE — ONLINE APPOINTMENT BOOKING AND CANCELLATION USING DFA

CONTENTS
- index.html       Website structure
- style.css        Website design
- app.js           Application logic and DFA transition table
- Appointment_DFA.jff  JFLAP DFA file

REQUIREMENTS
1. Visual Studio Code
2. A modern web browser (Chrome, Edge, Firefox)
3. JFLAP (for the automata demonstration)

RUN THE WEBSITE
1. Extract the ZIP file.
2. Open the extracted appointEase_DFA_project folder in VS Code.
3. Open index.html.
4. If you have the VS Code Live Server extension:
   - Right-click index.html
   - Select "Open with Live Server"
5. Otherwise, double-click index.html to open it in a browser.
   The website does not require a backend or internet connection for its core functions.
   (Google Fonts are optional; a local fallback font is used.)

PROJECT OPERATION SYMBOLS
B = Book/select an appointment slot
I = Enter customer details
K = Confirm appointment
R = Request rescheduling
U = Update the selected slot
X = Cancel appointment
F = Mark appointment as completed

DFA STATES
q0 = Initial state
q1 = Slot selected
q2 = Details entered
q3 = Appointment confirmed (accepting)
q4 = Rescheduling in progress
q5 = Appointment cancelled (accepting)
q6 = Appointment completed (accepting)
qd = Dead/reject state (implicit in the transition table; see note below)

DFA TRANSITIONS
q0 --B--> q1
q1 --I--> q2
q2 --K--> q3
q3 --R--> q4
q4 --U--> q3
q3 --X--> q5
q3 --F--> q6

All unspecified transitions go to the dead state qd. The dead state loops to itself for every alphabet symbol.
Accepting states: q3, q5, q6.
Alphabet: {B, I, K, R, U, X, F}

EXAMPLE STRINGS
BIK     ACCEPT — appointment confirmed
BIKRUK  ACCEPT — appointment rescheduled and reconfirmed
BIKX    ACCEPT — appointment cancelled
BIKF    ACCEPT — appointment completed
BK      REJECT — invalid order (details were not entered)
BI      REJECT — booking is not yet confirmed
BIKR    REJECT — rescheduling has not been completed

JFLAP INSTRUCTIONS
1. Open JFLAP.
2. Choose File > Open and select Appointment_DFA.jff.
3. The transition diagram should appear.
4. Choose Input > Fast Run (or the equivalent menu in your JFLAP version).
5. Enter one of the example strings above.
6. Show both accepted and rejected examples during the presentation.

IMPORTANT MODEL NOTE
This is an academic DFA model of an appointment workflow. It validates the order of
operations. The website also checks practical form fields and prevents two active
appointments from taking the same date/time slot. Those practical checks are ordinary
application rules in addition to the DFA.
