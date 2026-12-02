// Unit tests for the rules in validation.js (no dependencies).
// Run: node --test tests/validation.rules.test.cjs
const assert = require('node:assert/strict');
const test = require('node:test');
const { RULES, MESSAGES, ageOn, earliestBirthDate } = require('../validation.js');
const TODAY = new Date(2026, 11, 1); // 2026-12-01 local
const ctxOf = (a) => (a instanceof Date ? { now: a } : a);
const ok = (rule, v, ...a) => assert.equal(RULES[rule](v, ...a.map(ctxOf)), '', `${rule}(${JSON.stringify(v)}) should pass`);
const bad = (rule, v, ...a) => assert.equal(RULES[rule](v, ...a.map(ctxOf)), MESSAGES[rule], `${rule}(${JSON.stringify(v)}) should fail with the briefing message`);

test('messages are exactly the briefing text', () => {
  assert.equal(MESSAGES.first_name, 'First name must contain only letters and be at least 2 characters');
  assert.equal(MESSAGES.last_name, 'Last name must contain only letters and be at least 2 characters');
  assert.equal(MESSAGES.date_of_birth, 'Enter a valid date of birth. Patient must be between 0 and 120 years old');
  assert.equal(MESSAGES.email, 'Enter a valid email address (example: name@provider.com)');
  assert.equal(MESSAGES.phone, 'Phone must include a country code (example: +1 305 555 0191)');
});

test('names', () => {
  for (const r of ['first_name', 'last_name']) {
    for (const v of ['Ana', 'Jo', 'José', 'Núñez', 'Müller', 'Ángel', 'Íñigo', 'Ñandú', '  Ana  ', 'José', 'a'.repeat(50)]) ok(r, v);
    for (const v of ['', ' ', 'A', 'Ana1', 'A2', "O'Brien", 'Anne-Marie', 'Mary Jane', 'Ana!', '😀😀', '12', 'a'.repeat(51), 'Ana_']) bad(r, v);
  }
});

test('date of birth (today = 2026-12-01)', () => {
  for (const v of ['2026-12-01', '2026-11-30', '2000-02-29', '1990-05-17', '1906-12-01', '1906-11-30', '1905-12-02']) ok('date_of_birth', v, TODAY);
  for (const v of ['', 'abc', '2026-12-02', '2027-01-01', '2999-01-01', '1905-12-01', '1900-01-01', '2026-02-30', '2025-13-01', '0000-01-01', '01/02/2000', '2000-2-3']) bad('date_of_birth', v, TODAY);
  assert.equal(ageOn({ y: 1906, m: 12, d: 1 }, { y: 2026, m: 12, d: 1 }), 120);
  assert.equal(ageOn({ y: 2000, m: 2, d: 29 }, { y: 2001, m: 2, d: 28 }), 0);
  assert.equal(ageOn({ y: 2000, m: 2, d: 29 }, { y: 2001, m: 3, d: 1 }), 1);
});

test('email', () => {
  for (const v of ['name@provider.com', 'user+tag@sub.example.co.uk', 'a.b@c.io', ' name@provider.com ', 'x_y-z@my-site.org']) ok('email', v);
  for (const v of ['', 'a@b', 'a@b.c', 'a b@c.com', '@c.com', 'a@.com', 'a..b@c.com', '.a@c.com', 'a.@c.com', 'a@c..com', 'a@@c.com', 'a@c.com.', 'a@-c.com', 'a@c-.com', 'plain', 'a@c.123', 'a@b.com' + 'x'.repeat(260)]) bad('email', v);
});

test('phone', () => {
  for (const v of ['+1 305 555 0191', '+34 612 345 678', '+44 20 7946 0100', '+1 (305) 555-0191', '+1-305-555-0191', '+13055550191', '+52 55 1234 5678']) ok('phone', v);
  for (const v of ['', '1 305 555 0191', '305 555 0191', '+0 305 555 0191', '+1234567', '+1 305 555 0191 ext 5', '+1 305 555 01912345678', '++1 305 555 0191', '+1 305a555 0191', '+', '+ 1 305 555 0191', '+1 305.555.0191']) bad('phone', v);
});

// ---- cross-field and required rules ----
const { earliestPreferredDay, dayNumber, fromDayNumber } = require('../validation.js');
const iso = (n) => { const p = fromDayNumber(n); return `${p.y}-${String(p.m).padStart(2,'0')}-${String(p.d).padStart(2,'0')}`; };
const at = (y, m, d) => new Date(y, m - 1, d);
const date = (v, now) => RULES.preferred_date(v, { now });
const MSG_DATE = MESSAGES.preferred_date;

test('messages for the date and required fields are the briefing text', () => {
  assert.equal(MESSAGES.preferred_language, 'Select your preferred language');
  assert.equal(MESSAGES.preferred_clinic, 'Select the clinic you would like to visit');
  assert.equal(MESSAGES.preferred_date, 'Select a date at least 1 business day from today and no more than 60 days ahead');
  assert.equal(MESSAGES.preferred_time, 'Select your preferred time of day');
  assert.equal(MESSAGES.service_type, 'Select the type of care you are looking for');
  assert.equal(MESSAGES.new_patient, 'Please indicate whether this is your first visit to HealthCore');
  assert.equal(MESSAGES.has_insurance, 'Please indicate whether you have health insurance');
});

test('required selects and radios: empty fails, any option passes', () => {
  for (const r of ['preferred_language', 'preferred_clinic', 'preferred_time', 'service_type', 'new_patient', 'has_insurance']) {
    assert.equal(RULES[r](''), MESSAGES[r]);
    assert.equal(RULES[r]('   '), MESSAGES[r]);
    assert.equal(RULES[r](null), MESSAGES[r]);
    assert.equal(RULES[r]('Yes'), '');
  }
});

test('preferred date: Tuesday 2026-12-01', () => {
  const t = at(2026, 12, 1);
  assert.equal(iso(earliestPreferredDay({ y: 2026, m: 12, d: 1 })), '2026-12-02');
  for (const v of ['2026-12-02', '2026-12-05', '2026-12-06', '2027-01-30']) assert.equal(date(v, t), '', v);
  for (const v of ['', 'abc', '2026-12-01', '2026-11-30', '2020-01-01', '2027-01-31', '2027-03-01', '2026-02-30', '01/12/2026']) assert.equal(date(v, t), MSG_DATE, v);
});

test('preferred date: weekends move the earliest day to Monday', () => {
  // Friday 2026-12-04: Sat and Sun are not business days after today
  const fri = at(2026, 12, 4);
  assert.equal(date('2026-12-05', fri), MSG_DATE);
  assert.equal(date('2026-12-06', fri), MSG_DATE);
  assert.equal(date('2026-12-07', fri), '');
  // Saturday 2026-12-05 and Sunday 2026-12-06: Monday is the first valid day
  for (const today of [at(2026, 12, 5), at(2026, 12, 6)]) {
    assert.equal(date('2026-12-06', today), MSG_DATE);
    assert.equal(date('2026-12-07', today), '');
  }
  // Monday 2026-11-30: Tuesday is the first valid day
  assert.equal(date('2026-11-30', at(2026, 11, 30)), MSG_DATE);
  assert.equal(date('2026-12-01', at(2026, 11, 30)), '');
});

test('preferred date: 60-day limit across months, years and leap years', () => {
  // 2026-12-30 + 60 days = 2027-02-28
  assert.equal(date('2027-02-28', at(2026, 12, 30)), '');
  assert.equal(date('2027-03-01', at(2026, 12, 30)), MSG_DATE);
  // leap year: 2028-01-01 (Saturday) + 60 days = 2028-03-01 (2028-02-29 exists)
  assert.equal(date('2028-02-29', at(2028, 1, 1)), '');
  assert.equal(date('2028-03-01', at(2028, 1, 1)), '');
  assert.equal(date('2028-03-02', at(2028, 1, 1)), MSG_DATE);
  // the limit is a calendar-day count, daylight saving cannot move it
  assert.equal(dayNumber({ y: 2027, m: 3, d: 1 }) - dayNumber({ y: 2026, m: 12, d: 30 }), 61);
});

// ---- cross-field and required rules ----
const { eveningWarning } = require('../validation.js');
const ctx = (values, now = TODAY) => ({ values, now });

test('messages for the cross-field rules are the briefing text', () => {
  assert.equal(MESSAGES.service_type_paediatric, 'Paediatric Care is available for patients under 18. Please check the date of birth or select a different service.');
  assert.equal(MESSAGES.insurance_provider, 'Please enter your insurance provider name');
  assert.equal(MESSAGES.insurance_member_id, 'Member ID must be between 6 and 20 alphanumeric characters');
});

test('Paediatric Care needs a date of birth under 18 (today = 2026-12-01)', () => {
  const svc = (v, dob) => RULES.service_type(v, ctx({ date_of_birth: dob }));
  assert.equal(svc('Paediatric Care', '2010-01-01'), '');                                // 16 => allowed
  assert.equal(svc('Paediatric Care', '2020-06-15'), '');                                // 6
  assert.equal(svc('Paediatric Care', '2026-12-01'), '');                                // newborn today
  assert.equal(svc('Paediatric Care', '2008-12-02'), '');                                // turns 18 tomorrow => 17
  assert.equal(svc('Paediatric Care', '2008-12-01'), MESSAGES.service_type_paediatric);  // turns 18 today
  assert.equal(svc('Paediatric Care', '1980-03-03'), MESSAGES.service_type_paediatric);
  assert.equal(svc('Paediatric Care', ''), '');            // nothing to compare yet
  assert.equal(svc('Paediatric Care', 'garbage'), '');
  assert.equal(svc('Paediatric Care', '2999-01-01'), ''); // future dob has its own error
  assert.equal(svc('Primary Care', '1980-03-03'), '');    // other services are unaffected
  assert.equal(svc('Mental Health', '1980-03-03'), '');
  assert.equal(svc('', '1980-03-03'), MESSAGES.service_type);
  assert.equal(RULES.service_type('Paediatric Care', undefined), '');
});

test('insurance fields are required only when has_insurance = Yes', () => {
  const yes = { has_insurance: 'Yes' }, no = { has_insurance: 'No' }, none = { has_insurance: '' };
  for (const c of [no, none]) { assert.equal(RULES.insurance_provider('', ctx(c)), ''); assert.equal(RULES.insurance_member_id('', ctx(c)), ''); }
  assert.equal(RULES.insurance_provider('', ctx(yes)), MESSAGES.insurance_provider);
  assert.equal(RULES.insurance_provider('   ', ctx(yes)), MESSAGES.insurance_provider);
  assert.equal(RULES.insurance_provider('Aetna', ctx(yes)), '');
  assert.equal(RULES.insurance_provider('x'.repeat(100), ctx(yes)), '');
  assert.equal(RULES.insurance_provider('x'.repeat(101), ctx(yes)), MESSAGES.insurance_provider);
  for (const v of ['AB1234', 'ab123456', 'A'.repeat(20), '  AB123456  ']) assert.equal(RULES.insurance_member_id(v, ctx(yes)), '', v);
  for (const v of ['', 'AB123', 'A'.repeat(21), 'AB-12345', 'AB 12345', 'AB12345!', 'ÁB12345']) assert.equal(RULES.insurance_member_id(v, ctx(yes)), MESSAGES.insurance_member_id, v);
});

test('patient_id: optional, HC- + 6 alphanumeric, only when new_patient = No', () => {
  const no = ctx({ new_patient: 'No' }), yes = ctx({ new_patient: 'Yes' });
  for (const v of ['', '  ', 'HC-A3F291', 'HC-123456', 'hc-a3f291', ' HC-A3F291 ']) assert.equal(RULES.patient_id(v, no), '', v);
  for (const v of ['HC-A3F29', 'HC-A3F2910', 'HC A3F291', 'HCA3F291', 'XX-A3F291', 'HC-A3F29!', 'HC-ÁÁÁÁÁÁ']) assert.equal(RULES.patient_id(v, no), MESSAGES.patient_id, v);
  assert.equal(RULES.patient_id('garbage', yes), ''); // hidden when new_patient != No
});

test('evening warning against clinic hours', () => {
  const w = (clinic, time = 'Evening (5pm–8pm)', date = '') => eveningWarning({ preferred_clinic: clinic, preferred_time: time, preferred_date: date });
  // weekday (no date): San Antonio 6pm and Austin North 7pm are the briefing examples
  assert.match(w('HealthCore San Antonio'), /^HealthCore San Antonio closes at 6pm on weekdays, so an evening appointment \(5pm–8pm\) may not be available\./);
  assert.match(w('HealthCore Austin North'), /closes at 7pm on weekdays/);
  assert.match(w('HealthCore Orlando'), /closes at 6pm on weekdays/);
  assert.match(w('HealthCore Atlanta'), /closes at 7pm on weekdays/);
  assert.equal(w('HealthCore Austin Central'), ''); // open until 8pm
  assert.equal(w('HealthCore Miami'), '');
  // other time slots never warn
  for (const t of ['Morning (7am–12pm)', 'Afternoon (12pm–5pm)', '']) assert.equal(w('HealthCore San Antonio', t), '');
  assert.equal(w(''), ''); assert.equal(w('Nope'), '');
  // weekday dates behave like no date; Saturday and Sunday use their own hours
  assert.equal(w('HealthCore Miami', undefined, '2026-12-02'), '');           // Wed
  assert.match(w('HealthCore Miami', undefined, '2026-12-05'), /closes at 4pm on Saturdays/); // Sat
  assert.match(w('HealthCore Austin Central', undefined, '2026-12-05'), /closes at 3pm on Saturdays/);
  assert.match(w('HealthCore Orlando', undefined, '2026-12-05'), /is closed on Saturdays/);
  assert.match(w('HealthCore Miami', undefined, '2026-12-06'), /is closed on Sundays/);    // Sun
  assert.equal(eveningWarning(undefined), '');
});

// ---- cross-field and required rules ----
const { healthConcernMessage } = require('../validation.js');
const concern = (v) => RULES.health_concern(v, {});

test('health concern: 20 to 500 characters, message counts what is missing', () => {
  const expected = (x) => `Please describe your health concern in at least 20 characters (${x} characters remaining)`;
  assert.equal(concern(''), expected(20));
  assert.equal(concern('hola'), expected(16));
  assert.equal(concern('a'.repeat(19)), expected(1).replace('1 characters', '1 character'));
  assert.equal(healthConcernMessage(1), 'Please describe your health concern in at least 20 characters (1 character remaining)');
  assert.equal(healthConcernMessage(2), 'Please describe your health concern in at least 20 characters (2 characters remaining)');
  assert.equal(concern('a'.repeat(20)), '');
  assert.equal(concern('a'.repeat(500)), '');
  assert.equal(concern('a'.repeat(501)), MESSAGES.health_concern_max);
  // surrounding spaces do not count
  assert.equal(concern('   ' + 'a'.repeat(10) + '   '), expected(10));
  assert.equal(concern(' '.repeat(40)), expected(20));
  assert.equal(concern('  ' + 'a'.repeat(20) + '  '), '');
  assert.equal(concern('a'.repeat(9) + ' ' + 'b'.repeat(10)), ''); // inner spaces count: 20
  assert.equal(concern(null), expected(20));
});

test('consent must be checked', () => {
  assert.equal(MESSAGES.contact_consent, 'You must consent to being contacted before submitting this form');
  assert.equal(RULES.contact_consent('', {}), MESSAGES.contact_consent);
  assert.equal(RULES.contact_consent('on', {}), '');
});

// ---- Review fix: the date of birth picker offers exactly what the rule accepts ----
test('earliestBirthDate is the oldest date of birth the rule accepts', () => {
  const isoOf = (p) => `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
  const before = (p) => fromDayNumber(dayNumber(p) - 1);
  const todays = [
    { y: 2026, m: 12, d: 2 }, { y: 2026, m: 12, d: 1 }, { y: 2026, m: 1, d: 1 }, { y: 2026, m: 12, d: 31 },
    { y: 2028, m: 2, d: 29 }, { y: 2028, m: 3, d: 1 }, { y: 2027, m: 2, d: 28 }, { y: 2024, m: 2, d: 29 },
    { y: 2030, m: 6, d: 15 },
  ];
  for (const today of todays) {
    const now = new Date(today.y, today.m - 1, today.d);
    const min = earliestBirthDate(today);
    assert.equal(RULES.date_of_birth(isoOf(min), { now }), '', `${isoOf(min)} must pass on ${isoOf(today)}`);
    assert.equal(RULES.date_of_birth(isoOf(before(min)), { now }), MESSAGES.date_of_birth, `${isoOf(before(min))} must fail on ${isoOf(today)}`);
  }
  // the case from the review: someone who turned 120 yesterday can still pick their date
  assert.deepEqual(earliestBirthDate({ y: 2026, m: 12, d: 2 }), { y: 1905, m: 12, d: 3 });
});
