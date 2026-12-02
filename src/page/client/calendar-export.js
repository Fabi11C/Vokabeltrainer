// Export als iCalendar-Datei (.ics): Hausaufgaben, Klassenarbeiten, Stundenplan
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const btn = $("icsDownload");
  if (!btn) return;
  const pad = (n) => String(n).padStart(2, "0");
  const ymdC = (d) => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
  const stamp = () =>
    new Date()
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const esc = (t) =>
    String(t || "")
      .replace(/\\/g, "\\\\")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,")
      .replace(/\r?\n/g, "\\n");
  // Zeilen über 75 Zeichen falten (RFC 5545)
  const fold = (line) => {
    const out = [];
    let rest = line;
    while (rest.length > 74) {
      out.push(rest.slice(0, 74));
      rest = " " + rest.slice(74);
    }
    out.push(rest);
    return out.join("\r\n");
  };
  const nextDay = (ymd) => {
    const d = new Date(ymd + "T12:00:00");
    d.setDate(d.getDate() + 1);
    return ymdC(d);
  };
  function allDay(uid, date, summary, description) {
    return [
      "BEGIN:VEVENT",
      "UID:" + uid + "@schulpilot",
      "DTSTAMP:" + stamp(),
      "DTSTART;VALUE=DATE:" + date.replace(/-/g, ""),
      "DTEND;VALUE=DATE:" + nextDay(date),
      "SUMMARY:" + esc(summary),
      description ? "DESCRIPTION:" + esc(description) : "",
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    ].filter(Boolean);
  }
  // Ende des Schuljahres: 31. Juli
  function schoolYearEnd() {
    const now = new Date();
    return new Date(now.getMonth() >= 7 ? now.getFullYear() + 1 : now.getFullYear(), 6, 31, 23, 59);
  }
  function lessons() {
    const rows = (typeof scheduleRows !== "undefined" ? scheduleRows : []).filter(
      (r) => typeof isHomeworkSubject !== "function" || isHomeworkSubject(r.subject),
    );
    const until = schoolYearEnd();
    const untilStr = ymdC(until) + "T235900";
    return rows.flatMap((r) => {
      const [from, to] = timeForPeriod(r.period).split("–");
      // nächstes Datum mit diesem Wochentag (r.day: 0 = Sonntag … 6 = Samstag)
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() + ((r.day - d.getDay() + 7) % 7));
      const t = (hm) => ymdC(d) + "T" + hm.replace(":", "") + "00";
      return [
        "BEGIN:VEVENT",
        "UID:lesson-" + r.day + "-" + r.period + "-" + ymdC(d) + "@schulpilot",
        "DTSTAMP:" + stamp(),
        "DTSTART:" + t(from),
        "DTEND:" + t(to),
        "RRULE:FREQ=WEEKLY;UNTIL=" + untilStr,
        "SUMMARY:" + esc(r.subject),
        r.room || r.teacher ? "LOCATION:" + esc([r.room, r.teacher].filter(Boolean).join(" · ")) : "",
        "END:VEVENT",
      ].filter(Boolean);
    });
  }
  function build({ withTasks, withExams, withSchedule }) {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//SchulPilot//DE",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "X-WR-CALNAME:SchulPilot",
    ];
    let count = 0;
    if (withTasks)
      (typeof tasks !== "undefined" ? tasks : [])
        .filter((t) => !t.done)
        .forEach((t) => {
          lines.push(...allDay("task-" + t.id, t.due, "HA " + t.subj + ": " + t.task, "Hausaufgabe aus SchulPilot"));
          count++;
        });
    if (withExams)
      (typeof sp2Exams !== "undefined" ? sp2Exams : [])
        .filter((x) => x.date)
        .forEach((x) => {
          lines.push(
            ...allDay(
              "exam-" + x.id,
              x.date,
              "Arbeit " + (x.subject ? x.subject + ": " : "") + (x.title || ""),
              x.notes || "",
            ),
          );
          count++;
        });
    if (withSchedule) {
      const l = lessons();
      lines.push(...l);
      count += l.filter((x) => x === "BEGIN:VEVENT").length;
    }
    lines.push("END:VCALENDAR");
    return { text: lines.map(fold).join("\r\n") + "\r\n", count };
  }
  btn.onclick = () => {
    const { text, count } = build({
      withTasks: $("icsTasks").checked,
      withExams: $("icsExams").checked,
      withSchedule: $("icsSchedule").checked,
    });
    if (!count) {
      alert("Keine Termine ausgewählt oder vorhanden.");
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }));
    a.download = "schulpilot-termine.ics";
    document.body.append(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 3000);
    if (window.spToast) window.spToast(count + " Termin" + (count === 1 ? "" : "e") + " exportiert.", "ok");
  };
  window.spBuildIcs = build;
})();
