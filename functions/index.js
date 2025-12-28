exports.attendanceAutoNotify = functions.firestore
  .document("students/{studentId}")
  .onUpdate(async (change, context) => {
    const after = change.after.data();
    const before = change.before.data();

    if (!after || !before) return null;

    // 1. Loop Prevention: Agar sirf lastNotified update hua hai, toh ruk jao
    if (after.lastNotified !== before.lastNotified) {
        return null; 
    }

    // 🇮🇳 India Time
    const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
    const month = now.toLocaleString("en-US", { month: "long" });
    const dayKey = `${month}_day_${now.getDate()}`;

    const status = after.attendance?.[month]?.[dayKey];
    const beforeStatus = before.attendance?.[month]?.[dayKey];

    // 2. Status check: Sirf tab bhejna jab status change ho (e.g. Empty se P ya A ho)
    if (!status || status === beforeStatus) return null;

    // Duplicate check for the same day
    if (after.lastNotified === `${month}_${dayKey}`) return null;

    // ... baaki fetch tokens aur notification wala logic bilkul sahi hai ...

    // Last mein update karte waqt try-catch lagayein
    try {
        await change.after.ref.update({
            lastNotified: `${month}_${dayKey}`
        });
        console.log("Notification status updated in DB");
    } catch (err) {
        console.error("DB Update Error:", err);
    }

    return null;
});