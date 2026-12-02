// Konto-Sicherheit: Passwort vergessen (mit Rücksetz-Code), Passwort ändern
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const h = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const field = (id, label, type, extra = {}) => {
    const wrap = h("div", "wide");
    const l = h("label", null, label);
    l.htmlFor = id;
    const i = h("input");
    i.id = id;
    i.type = type;
    i.required = true;
    Object.assign(i, extra);
    wrap.append(l, i);
    return wrap;
  };
  const toast = (m, t) => (window.spToast ? window.spToast(m, t) : alert(m));

  /* ---------- Anmeldeseite: Passwort vergessen ---------- */
  const authForm = $("authForm");
  if (authForm && !$("resetForm")) {
    const link = h("button", "link-btn", "Passwort vergessen?");
    link.type = "button";
    link.id = "forgotLink";
    const form = h("form", "reset-form");
    form.id = "resetForm";
    form.hidden = true;
    const intro = h(
      "p",
      "sum",
      "Bitte den Admin von SchulPilot um einen Rücksetz-Code. Mit dem Code legst du hier ein neues Passwort fest. Der Code gilt 24 Stunden.",
    );
    const back = h("button", "btn ghost", "Zurück zur Anmeldung");
    back.type = "button";
    const submit = h("button", "btn", "Neues Passwort speichern");
    submit.type = "submit";
    const msg = h("p", "err");
    msg.setAttribute("role", "alert");
    form.append(
      h("h2", null, "Passwort zurücksetzen"),
      intro,
      field("resetName", "Benutzername", "text", { autocomplete: "username", maxLength: 30 }),
      field("resetCode", "Rücksetz-Code", "text", {
        placeholder: "ABCD-EFGH",
        autocomplete: "one-time-code",
        maxLength: 12,
      }),
      field("resetPw", "Neues Passwort (mindestens 8 Zeichen)", "password", {
        autocomplete: "new-password",
        minLength: 8,
      }),
      submit,
      back,
      msg,
    );
    authForm.after(link, form);
    const show = (reset) => {
      authForm.hidden = reset;
      link.hidden = reset;
      form.hidden = !reset;
      $("err").textContent = "";
      msg.textContent = "";
      if (reset) {
        $("resetName").value = $("un").value;
        ($("resetName").value ? $("resetCode") : $("resetName")).focus();
      } else $("un").focus();
    };
    link.onclick = () => show(true);
    back.onclick = () => show(false);
    form.onsubmit = async (e) => {
      e.preventDefault();
      msg.textContent = "";
      submit.disabled = true;
      try {
        await api("password-reset", "POST", {
          name: $("resetName").value.trim(),
          code: $("resetCode").value,
          pw: $("resetPw").value,
        });
        msg.textContent = "Passwort geändert – du wirst angemeldet …";
        setTimeout(() => location.reload(), 600);
      } catch (err) {
        msg.textContent = err.message;
        submit.disabled = false;
      }
    };
  }

  /* ---------- Einstellungen: Passwort ändern ---------- */
  const konto = [...document.querySelectorAll("#vE .card")].find((c) =>
    /^Konto$/.test(c.querySelector("h2")?.textContent || ""),
  );
  if (konto && !$("pwChangeForm")) {
    const box = h("form", "pw-change");
    box.id = "pwChangeForm";
    const submit = h("button", "btn ghost", "Passwort ändern");
    submit.type = "submit";
    const msg = h("p", "sum");
    msg.setAttribute("role", "status");
    box.append(
      h("h3", null, "Passwort ändern"),
      field("pwOld", "Aktuelles Passwort", "password", { autocomplete: "current-password" }),
      field("pwNew", "Neues Passwort (mindestens 8 Zeichen)", "password", {
        autocomplete: "new-password",
        minLength: 8,
      }),
      field("pwNew2", "Neues Passwort wiederholen", "password", { autocomplete: "new-password", minLength: 8 }),
      submit,
      msg,
    );
    const out = $("out");
    (out ? out.parentNode : konto).insertBefore(box, out ? out.nextSibling : null);
    box.onsubmit = async (e) => {
      e.preventDefault();
      msg.textContent = "";
      if ($("pwNew").value !== $("pwNew2").value) {
        msg.textContent = "Die neuen Passwörter stimmen nicht überein.";
        return;
      }
      submit.disabled = true;
      try {
        await api("account/password", "POST", { old: $("pwOld").value, pw: $("pwNew").value });
        box.reset();
        msg.textContent = "Passwort geändert. Andere Geräte wurden abgemeldet.";
        toast("Passwort geändert.", "ok");
      } catch (err) {
        msg.textContent = err.message;
      } finally {
        submit.disabled = false;
      }
    };
  }
})();
