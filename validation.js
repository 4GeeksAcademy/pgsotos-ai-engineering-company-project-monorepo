// Patient enquiry form: behaviour and validation for application.html.
// Domain values, rules and messages come from BRIEFING.md
// ("Patient enquiry form fields", "Specific validations" and "Expected error messages").
(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Messages (exact text from BRIEFING.md "Expected error messages")
  // ---------------------------------------------------------------------------
  var MESSAGES = {
    first_name: 'First name must contain only letters and be at least 2 characters',
    last_name: 'Last name must contain only letters and be at least 2 characters',
    date_of_birth: 'Enter a valid date of birth. Patient must be between 0 and 120 years old',
    email: 'Enter a valid email address (example: name@provider.com)',
    phone: 'Phone must include a country code (example: +1 305 555 0191)',
    preferred_language: 'Select your preferred language',
    preferred_clinic: 'Select the clinic you would like to visit',
    preferred_date: 'Select a date at least 1 business day from today and no more than 60 days ahead',
    preferred_time: 'Select your preferred time of day',
    service_type: 'Select the type of care you are looking for',
    new_patient: 'Please indicate whether this is your first visit to HealthCore',
    has_insurance: 'Please indicate whether you have health insurance',
    service_type_paediatric:
      'Paediatric Care is available for patients under 18. Please check the date of birth or select a different service.',
    insurance_provider: 'Please enter your insurance provider name',
    insurance_member_id: 'Member ID must be between 6 and 20 alphanumeric characters',
    // Not in BRIEFING.md's message list; written to match its format and example.
    patient_id: 'Patient ID must be HC- followed by 6 letters or numbers (example: HC-A3F291)',
    health_concern_max: 'Please keep your description to 500 characters or fewer',
    contact_consent: 'You must consent to being contacted before submitting this form',
  };

  // BRIEFING.md: "Please describe your health concern in at least 20 characters (X characters remaining)"
  function healthConcernMessage(remaining) {
    return (
      'Please describe your health concern in at least 20 characters (' +
      remaining + (remaining === 1 ? ' character' : ' characters') + ' remaining)'
    );
  }

  // ---------------------------------------------------------------------------
  // Rules: pure functions rule(value, ctx). They return '' when the value is valid, otherwise
  // the message. ctx = { now: Date (tests only), values: { fieldName: value } } gives access to
  // the other fields for the cross-field rules.
  // ---------------------------------------------------------------------------
  var MAX_AGE = 120;

  function trim(value) {
    return String(value == null ? '' : value).trim();
  }

  // Letters only (any script, accents included: á é í ó ú ñ ü), 2 to 50 characters.
  // NFC first, so an "e" followed by a combining accent counts as one letter.
  function nameRule(message) {
    return function (value) {
      var v = trim(value).normalize('NFC');
      var length = Array.from(v).length;
      return length >= 2 && length <= 50 && /^\p{L}+$/u.test(v) ? '' : message;
    };
  }

  // "YYYY-MM-DD" as produced by <input type="date">. Never goes through new Date(string),
  // which would read it as UTC and shift the day.
  function parseISODate(value) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!m) return null;
    var y = Number(m[1]);
    var mo = Number(m[2]);
    var d = Number(m[3]);
    var check = new Date(Date.UTC(y, mo - 1, d));
    if (y < 1 || check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
      return null;
    }
    return { y: y, m: mo, d: d };
  }

  function localToday(now) {
    var n = now || new Date();
    return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() };
  }

  function isAfter(a, b) {
    return a.y !== b.y ? a.y > b.y : a.m !== b.m ? a.m > b.m : a.d > b.d;
  }

  // Completed years on `today`. A 29 February birthday counts from 1 March in common years.
  function ageOn(dob, today) {
    var age = today.y - dob.y;
    if (today.m < dob.m || (today.m === dob.m && today.d < dob.d)) age -= 1;
    return age;
  }

  // Not in the future and between 0 and 120 years old (120 itself is valid).
  function dateOfBirthRule(value, ctx) {
    var dob = parseISODate(trim(value));
    var today = localToday(ctx && ctx.now);
    if (!dob || isAfter(dob, today)) return MESSAGES.date_of_birth;
    var age = ageOn(dob, today);
    return age >= 0 && age <= MAX_AGE ? '' : MESSAGES.date_of_birth;
  }

  // Oldest date of birth that still passes dateOfBirthRule on `today` (120 years old at most).
  // It is the day after the one that would make the patient 121, so the picker never offers
  // less than the rule accepts (leap days included).
  function earliestBirthDate(today) {
    var n = dayNumber({ y: today.y - MAX_AGE - 2, m: today.m, d: Math.min(today.d, 28) });
    while (ageOn(fromDayNumber(n), today) > MAX_AGE) n += 1;
    return fromDayNumber(n);
  }

  // local@domain with at least one dot in the domain and a TLD of 2+ letters.
  var EMAIL_LOCAL = /^[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+)*$/;
  var EMAIL_LABEL = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;

  function emailRule(value) {
    var v = trim(value);
    var at = v.indexOf('@');
    if (v.length > 254 || at < 1 || at !== v.lastIndexOf('@')) return MESSAGES.email;
    var local = v.slice(0, at);
    var labels = v.slice(at + 1).split('.');
    var ok =
      local.length <= 64 &&
      EMAIL_LOCAL.test(local) &&
      labels.length >= 2 &&
      labels.every(function (l) { return EMAIL_LABEL.test(l); }) &&
      /^[A-Za-z]{2,}$/.test(labels[labels.length - 1]);
    return ok ? '' : MESSAGES.email;
  }

  // "+" and a country code (it cannot start with 0), then the number. Spaces, hyphens and
  // parentheses are accepted as separators; 8 to 15 digits in total (E.164 allows up to 15).
  function phoneRule(value) {
    var v = trim(value);
    if (!/^\+[1-9][\d ()-]*$/.test(v)) return MESSAGES.phone;
    var digits = v.replace(/\D/g, '').length;
    return digits >= 8 && digits <= 15 ? '' : MESSAGES.phone;
  }

  // Select or radio group: something other than the empty option must be chosen.
  function requiredRule(message) {
    return function (value) {
      return trim(value) !== '' ? '' : message;
    };
  }

  // Calendar days as UTC day numbers, so daylight saving never shifts a date.
  var MS_PER_DAY = 86400000;
  var MAX_DAYS_AHEAD = 60;

  function dayNumber(p) {
    return Math.floor(Date.UTC(p.y, p.m - 1, p.d) / MS_PER_DAY);
  }

  function fromDayNumber(n) {
    var d = new Date(n * MS_PER_DAY);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
  }

  function isWeekend(n) {
    var day = new Date(n * MS_PER_DAY).getUTCDay();
    return day === 0 || day === 6;
  }

  // First business day (Monday to Friday) after today. Public holidays are not considered.
  function earliestPreferredDay(today) {
    var n = dayNumber(today) + 1;
    while (isWeekend(n)) n += 1;
    return n;
  }

  // At least 1 business day from today and no more than 60 days ahead.
  function preferredDateRule(value, ctx) {
    var date = parseISODate(trim(value));
    var today = localToday(ctx && ctx.now);
    if (!date) return MESSAGES.preferred_date;
    var n = dayNumber(date);
    var ok = n >= earliestPreferredDay(today) && n <= dayNumber(today) + MAX_DAYS_AHEAD;
    return ok ? '' : MESSAGES.preferred_date;
  }

  // Paediatric Care needs a date of birth that makes the patient under 18. Without a usable
  // date of birth there is nothing to compare yet (the date of birth shows its own error).
  var ADULT_AGE = 18;

  function serviceTypeRule(value, ctx) {
    if (trim(value) === '') return MESSAGES.service_type;
    if (value === 'Paediatric Care') {
      var dob = parseISODate(trim((ctx && ctx.values && ctx.values.date_of_birth) || ''));
      var today = localToday(ctx && ctx.now);
      if (dob && !isAfter(dob, today) && ageOn(dob, today) >= ADULT_AGE) {
        return MESSAGES.service_type_paediatric;
      }
    }
    return '';
  }

  // A rule that only applies while another field has a given value (conditional fields).
  function onlyWhen(field, expected, rule) {
    return function (value, ctx) {
      return ctx && ctx.values && ctx.values[field] === expected ? rule(value, ctx) : '';
    };
  }

  function insuranceProviderRule(value) {
    var v = trim(value);
    return v.length >= 1 && v.length <= 100 ? '' : MESSAGES.insurance_provider;
  }

  function memberIdRule(value) {
    return /^[A-Za-z0-9]{6,20}$/.test(trim(value)) ? '' : MESSAGES.insurance_member_id;
  }

  // Optional: empty is fine; when present it is "HC-" and 6 letters or numbers.
  function patientIdRule(value) {
    var v = trim(value);
    return v === '' || /^HC-[A-Za-z0-9]{6}$/i.test(v) ? '' : MESSAGES.patient_id;
  }

  // 20 to 500 characters once surrounding spaces are removed. The message counts what is missing.
  var CONCERN_MIN = 20;
  var CONCERN_MAX = 500;

  function healthConcernRule(value) {
    var length = trim(value).length;
    if (length < CONCERN_MIN) return healthConcernMessage(CONCERN_MIN - length);
    return length > CONCERN_MAX ? MESSAGES.health_concern_max : '';
  }

  // Checkbox: validateField passes the value when it is checked and '' when it is not.
  function consentRule(value) {
    return trim(value) !== '' ? '' : MESSAGES.contact_consent;
  }

  // Evening (5pm-8pm) against clinic hours from BRIEFING.md ("Locations"), 24h closing hour.
  // A warning, not an error: the enquiry can still be sent and the front desk confirms.
  var EVENING = 'Evening (5pm–8pm)';
  var EVENING_END = 20;
  var CLINIC_HOURS = {
    'HealthCore Austin Central': { weekday: 20, saturday: 15 },
    'HealthCore Austin North': { weekday: 19, saturday: null },
    'HealthCore San Antonio': { weekday: 18, saturday: 13 },
    'HealthCore Miami': { weekday: 20, saturday: 16 },
    'HealthCore Orlando': { weekday: 18, saturday: null },
    'HealthCore Atlanta': { weekday: 19, saturday: null },
  };

  function hourLabel(hour) {
    return (hour > 12 ? hour - 12 : hour) + (hour >= 12 ? 'pm' : 'am');
  }

  function eveningWarning(values) {
    if (!values || values.preferred_time !== EVENING) return '';
    var hours = CLINIC_HOURS[values.preferred_clinic];
    if (!hours) return '';
    // Weekday unless the chosen date is a Saturday or Sunday.
    var date = parseISODate(trim(values.preferred_date || ''));
    var day = date ? new Date(Date.UTC(date.y, date.m - 1, date.d)).getUTCDay() : 1;
    var close = day === 0 ? null : day === 6 ? hours.saturday : hours.weekday;
    if (close !== null && close >= EVENING_END) return '';
    var when = day === 0 ? 'Sundays' : day === 6 ? 'Saturdays' : 'weekdays';
    var status = close === null ? 'is closed on ' + when : 'closes at ' + hourLabel(close) + ' on ' + when;
    return (
      values.preferred_clinic + ' ' + status + ', so an evening appointment (5pm–8pm) may not be available. ' +
      'You can still send your enquiry: our front desk will confirm availability.'
    );
  }

  function isoOf(p) {
    var pad = function (n) { return String(n).padStart(2, '0'); };
    return String(p.y).padStart(4, '0') + '-' + pad(p.m) + '-' + pad(p.d);
  }

  var RULES = {
    first_name: nameRule(MESSAGES.first_name),
    last_name: nameRule(MESSAGES.last_name),
    date_of_birth: dateOfBirthRule,
    email: emailRule,
    phone: phoneRule,
    preferred_language: requiredRule(MESSAGES.preferred_language),
    preferred_clinic: requiredRule(MESSAGES.preferred_clinic),
    preferred_date: preferredDateRule,
    preferred_time: requiredRule(MESSAGES.preferred_time),
    service_type: serviceTypeRule,
    new_patient: requiredRule(MESSAGES.new_patient),
    has_insurance: requiredRule(MESSAGES.has_insurance),
    insurance_provider: onlyWhen('has_insurance', 'Yes', insuranceProviderRule),
    insurance_member_id: onlyWhen('has_insurance', 'Yes', memberIdRule),
    patient_id: onlyWhen('new_patient', 'No', patientIdRule),
    health_concern: healthConcernRule,
    contact_consent: consentRule,
  };

  // Lets the rules be unit-tested in Node without a browser.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      RULES: RULES,
      MESSAGES: MESSAGES,
      ageOn: ageOn,
      parseISODate: parseISODate,
      earliestPreferredDay: earliestPreferredDay,
      earliestBirthDate: earliestBirthDate,
      eveningWarning: eveningWarning,
      healthConcernMessage: healthConcernMessage,
      dayNumber: dayNumber,
      fromDayNumber: fromDayNumber,
    };
  }
  if (typeof document === 'undefined') return;

  // ---------------------------------------------------------------------------
  // Form wiring
  // ---------------------------------------------------------------------------
  var form = document.getElementById('enquiry-form');
  if (!form) return;

  // A field is one control, or every radio of a group (form.elements[name] is a RadioNodeList).
  function controlsOf(name) {
    var found = form.elements[name];
    if (!found) return [];
    return typeof found.length === 'number' && !found.tagName ? Array.prototype.slice.call(found) : [found];
  }

  // Space-separated attribute values (aria-describedby) edited without touching other tokens.
  function addToken(el, attr, token) {
    var tokens = (el.getAttribute(attr) || '').split(/\s+/).filter(Boolean);
    if (tokens.indexOf(token) === -1) tokens.push(token);
    el.setAttribute(attr, tokens.join(' '));
  }

  function removeToken(el, attr, token) {
    var tokens = (el.getAttribute(attr) || '').split(/\s+/).filter(function (t) { return t && t !== token; });
    if (tokens.length) el.setAttribute(attr, tokens.join(' '));
    else el.removeAttribute(attr);
  }

  // Field state. Error: aria-invalid, the message in its role="alert" slot (announced when it
  // appears) and aria-describedby pointing at it. Success: data-valid. An empty slot is hidden by CSS.
  function showError(name, message) {
    var slot = document.getElementById(name + '-error');
    controlsOf(name).forEach(function (control) {
      delete control.dataset.valid;
      control.setAttribute('aria-invalid', 'true');
      if (slot) addToken(control, 'aria-describedby', slot.id);
    });
    if (slot) slot.textContent = message;
  }

  function clearState(name) {
    var slot = document.getElementById(name + '-error');
    controlsOf(name).forEach(function (control) {
      control.removeAttribute('aria-invalid');
      delete control.dataset.valid;
      if (slot) removeToken(control, 'aria-describedby', slot.id);
    });
    if (slot) slot.textContent = '';
  }

  function showValid(name) {
    clearState(name);
    var controls = controlsOf(name);
    // Radio groups only clear their error: a green radio button would mean nothing.
    if (controls.length === 1) controls[0].dataset.valid = 'true';
  }

  // What a rule sees for a control: the value, or for a checkbox its value only while checked.
  function valueOf(name) {
    var control = form.elements[name];
    if (control.type === 'checkbox') return control.checked ? control.value : '';
    return control.value;
  }

  // Current value of every named control, for the cross-field rules.
  function currentValues() {
    var values = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (el.name) values[el.name] = valueOf(el.name);
    });
    return values;
  }

  // Returns true when the field is valid; paints the field either way.
  function validateField(name) {
    var rule = RULES[name];
    if (!rule) return true;
    // A conditional field that is not in use (hidden wrapper) is neither validated nor painted,
    // so it cannot show up already green when it appears.
    var first = controlsOf(name)[0];
    if (first && first.closest('[hidden]')) {
      clearState(name);
      return true;
    }
    var message = rule(valueOf(name), { values: currentValues() });
    if (message) showError(name, message);
    else showValid(name);
    return !message;
  }

  // ---- Whole-form check (submit) --------------------------------------------------------
  var summary = document.getElementById('form-summary');

  // Names of the validated fields in page order (a radio group counts once).
  function fieldNames() {
    var seen = {};
    var names = [];
    Array.prototype.forEach.call(form.elements, function (el) {
      if (el.name && RULES[el.name] && !seen[el.name]) {
        seen[el.name] = true;
        names.push(el.name);
      }
    });
    return names;
  }

  // Visible name of a field: its label, or the legend of its radio group, without the "*".
  function labelOf(name) {
    var control = controlsOf(name)[0];
    var label =
      control.type === 'radio'
        ? control.closest('fieldset').querySelector(':scope > legend')
        : document.querySelector('label[for="' + control.id + '"]');
    return label ? label.textContent.replace(/\s*\*\s*$/, '').replace(/\s+/g, ' ').trim() : name;
  }

  function focusField(name) {
    var control = controlsOf(name)[0];
    control.focus({ preventScroll: true });
    control.scrollIntoView({ block: 'center' });
  }

  function clearSummary() {
    if (summary) summary.textContent = '';
  }

  // Success message (text lives in application.html, taken from BRIEFING.md).
  var success = document.getElementById('form-success');

  function hideSuccess() {
    if (success) success.hidden = true;
  }

  function showSuccess() {
    if (!success) return;
    success.hidden = false;
    success.focus({ preventScroll: true });
    success.scrollIntoView({ block: 'center' });
  }

  // One announcement for the whole submit: how many fields need attention, each a link to its field.
  function showSummary(names) {
    if (!summary) return;
    var list = document.createElement('ul');
    list.className = 'mt-2 list-disc space-y-1 pl-5';
    names.forEach(function (name) {
      var link = document.createElement('a');
      link.href = '#' + controlsOf(name)[0].id;
      link.className = 'font-medium underline';
      link.textContent = labelOf(name);
      link.addEventListener('click', function (event) {
        event.preventDefault();
        focusField(name);
      });
      var item = document.createElement('li');
      item.appendChild(link);
      list.appendChild(item);
    });
    var heading = document.createElement('p');
    heading.className = 'font-semibold';
    heading.textContent =
      names.length === 1
        ? 'Please fix 1 field before sending your enquiry:'
        : 'Please fix ' + names.length + ' fields before sending your enquiry:';
    summary.textContent = '';
    summary.appendChild(heading);
    summary.appendChild(list);
  }

  // Validates every field. Returns the names that failed, in page order.
  function validateAll() {
    return fieldNames().filter(function (name) {
      touched[name] = true;
      return !validateField(name);
    });
  }

  // Validate when the person leaves a field, then keep it up to date while they edit it.
  // A radio group counts as left when focus moves outside its fieldset.
  // Choosing from a select or a radio group is a finished action, so it validates at once.
  // Fields whose rule reads another field are re-checked when that field changes.
  var touched = {};
  // True while a valid submit empties the form and moves focus to the confirmation: the field
  // that loses focus must not be validated against the now empty form.
  var submitting = false;
  var DEPENDENTS = { date_of_birth: ['service_type'] };

  function revalidateDependents(name) {
    (DEPENDENTS[name] || []).forEach(function (dependent) {
      if (touched[dependent]) validateField(dependent);
    });
  }

  Object.keys(RULES).forEach(function (name) {
    var controls = controlsOf(name);
    var isGroup = controls[0].type === 'radio';
    var immediate = isGroup || controls[0].tagName === 'SELECT' || controls[0].type === 'checkbox';
    var onLeave = function () {
      if (submitting) return;
      touched[name] = true;
      validateField(name);
      revalidateDependents(name);
    };
    var onChange = function () {
      clearSummary();
      if (immediate) touched[name] = true;
      if (touched[name]) validateField(name);
      revalidateDependents(name);
    };
    if (isGroup) {
      var group = controls[0].closest('fieldset');
      group.addEventListener('focusout', function (event) {
        if (!group.contains(event.relatedTarget)) onLeave();
      });
      group.addEventListener('change', onChange);
    } else {
      controls[0].addEventListener('blur', onLeave);
      controls[0].addEventListener('input', onChange);
      controls[0].addEventListener('change', onChange);
    }
  });

  // Live character counter under the health concern: what was typed out of the 500 allowed.
  var concern = form.elements.health_concern;
  var counter = document.getElementById('health_concern-counter');

  function updateConcernCounter() {
    if (!counter) return;
    var typed = concern.value.length;
    counter.textContent =
      typed + ' / ' + CONCERN_MAX + ' characters' + (trim(concern.value).length < CONCERN_MIN ? ' (minimum ' + CONCERN_MIN + ')' : '');
  }
  concern.addEventListener('input', updateConcernCounter);

  // The date pickers only offer dates that can pass their rule.
  (function limitDatePickers() {
    var today = localToday();
    var dob = form.elements.date_of_birth;
    dob.max = isoOf(today);
    dob.min = isoOf(earliestBirthDate(today));
    var preferred = form.elements.preferred_date;
    preferred.min = isoOf(fromDayNumber(earliestPreferredDay(today)));
    preferred.max = isoOf(fromDayNumber(dayNumber(today) + MAX_DAYS_AHEAD));
  })();

  // ---------------------------------------------------------------------------
  // Conditional fields
  //   new_patient = No     -> show the optional Patient ID (patient_id).
  //   has_insurance = Yes  -> show insurance_provider and insurance_member_id, both required.
  // While a field is hidden it is cleared and not required.
  // ---------------------------------------------------------------------------
  var CONDITIONALS = [
    {
      trigger: 'new_patient',
      value: 'No',
      targets: [{ wrapperId: 'patient-id-field', input: 'patient_id', required: false }],
    },
    {
      trigger: 'has_insurance',
      value: 'Yes',
      targets: [
        { wrapperId: 'insurance-provider-field', input: 'insurance_provider', required: true },
        { wrapperId: 'insurance-member-id-field', input: 'insurance_member_id', required: true },
      ],
    },
  ];

  function checkedValue(name) {
    var checked = form.querySelector('input[name="' + name + '"]:checked');
    return checked ? checked.value : null;
  }

  function setTargetVisible(target, visible) {
    var wrapper = document.getElementById(target.wrapperId);
    var input = form.elements[target.input];
    if (!wrapper || !input) return;

    wrapper.hidden = !visible;
    input.required = visible && target.required;
    // Showing or hiding starts the field from scratch: empty, untouched, no state.
    if (!visible) input.value = '';
    delete touched[target.input];
    clearState(target.input);

    var marks = wrapper.querySelectorAll('[data-required-mark]');
    for (var i = 0; i < marks.length; i++) marks[i].hidden = !input.required;
  }

  function syncConditionalFields() {
    CONDITIONALS.forEach(function (rule) {
      var visible = checkedValue(rule.trigger) === rule.value;
      rule.targets.forEach(function (target) {
        setTargetVisible(target, visible);
      });
    });
  }

  // Evening + a clinic that closes before 8pm: a non-blocking notice under the time field.
  function refreshEveningWarning() {
    var slot = document.getElementById('preferred_time-warning');
    if (slot) slot.textContent = eveningWarning(currentValues());
  }

  var WARNING_FIELDS = ['preferred_time', 'preferred_clinic', 'preferred_date'];

  form.addEventListener('change', function (event) {
    var name = event.target && event.target.name;
    if (CONDITIONALS.some(function (rule) { return rule.trigger === name; })) {
      syncConditionalFields();
    }
    if (WARNING_FIELDS.indexOf(name) !== -1) refreshEveningWarning();
  });
  form.addEventListener('input', function (event) {
    if (event.target && event.target.name === 'preferred_date') refreshEveningWarning();
  });

  // The enquiry is never sent anywhere (simulated submission), so the native submit is always
  // cancelled: personal data never ends up in the URL. With errors: show them, list them and
  // move focus to the first one. Without errors the simulated submission goes through.
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    hideSuccess();
    var invalid = validateAll();
    if (invalid.length) {
      showSummary(invalid);
      focusField(invalid[0]);
      return;
    }
    clearSummary();
    // Simulated submission: nothing is sent. The form is emptied so no personal data stays
    // on screen, then the confirmation is shown.
    submitting = true;
    form.reset();
    showSuccess();
    touched = {};
    submitting = false;
  });

  // Starting a new enquiry (typing or choosing anything) removes the previous confirmation.
  ['input', 'change'].forEach(function (type) {
    form.addEventListener(type, hideSuccess);
  });

  // reset fires before the controls are restored, so sync afterwards.
  form.addEventListener('reset', function () {
    touched = {};
    clearSummary();
    hideSuccess();
    Array.prototype.forEach.call(form.elements, function (el) {
      if (el.name) clearState(el.name);
    });
    setTimeout(function () {
      syncConditionalFields();
      refreshEveningWarning();
      updateConcernCounter();
    }, 0);
  });

  // Browsers may restore radio state on reload or back/forward navigation.
  window.addEventListener('pageshow', function () {
    syncConditionalFields();
    refreshEveningWarning();
    updateConcernCounter();
  });
  syncConditionalFields();
  refreshEveningWarning();
  updateConcernCounter();
})();
