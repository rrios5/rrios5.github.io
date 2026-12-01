/*
Program name: Patient Registration Protocol Scripts
Author: Rogelio Rios
Date created: 09/27/2026
Date last edited: 12/01/2026
Version: 4.0
Description: Shows the web client's day, date, and time in the banner. For HW3 it also checks every field of the
registration form as the patient types or leaves it, and again when they click VALIDATE.
HW4 adds (sections 6-10 at the bottom):
  6. Fetch API: the state list and health-condition checkboxes are read from data/*.json, and the ZIP code
     fills in city and state from the free Zippopotam.us API
  7. Cookies: the first name is remembered for 48 hours ("Welcome back" / "Not you?")
  8. Local storage: every non-secure field is saved when the patient leaves it and restored next visit
  9. Remember Me / Not me handlers
 10. Time-based event: inactivity warning with a countdown and a Continue button
AI assistance: Parts of this homework were built with help from Claude (Anthropic's AI assistant),
used for code suggestions, debugging, layout/styling changes, and proof reading the documentation.
*/

function showClientDateTime() {
    // new Date() reads the visitor's own clock and time zone
    const now = new Date();

    const date = now.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
    });
    const time = now.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit", // HW4: seconds so you can watch the clock change
    });

    const el = document.getElementById("client-datetime");
    el.textContent = date + " | " + time;
    el.dateTime = now.toISOString();
}

showClientDateTime();
// Refresh every second so the minute rolls over on time
setInterval(showClientDateTime, 1000);

/* ---------- 1. Helper functions (used by every check) ---------- */

// Each field has an empty <span id="fieldId_error"> under it, so the message goes there
function showError(fieldId, message) {
    document.getElementById(fieldId + "_error").textContent = message;
    document.getElementById(fieldId).classList.add("invalid");
}

function clearError(fieldId) {
    document.getElementById(fieldId + "_error").textContent = "";
    document.getElementById(fieldId).classList.remove("invalid");
}

// Returns the value of the checked radio button in a group, or "" if none is checked
function getRadioValue(groupName) {
    const checked = document.querySelector('input[name="' + groupName + '"]:checked');
    if (checked) {
        return checked.value;
    }
    return "";
}

/* ---------- 3. Field checks ---------- */
// Every check returns true if the field is good and false if it isn't, so validateForm() can count them.

// Your Information

// First and last name use the same rules, so they share this function
function checkName(fieldId, label) {
    const value = document.getElementById(fieldId).value.trim();

    if (value === "") {
        showError(fieldId, label + " is required.");
        return false;
    }
    if (value.length > 30) {
        showError(fieldId, label + " must be 30 characters or less.");
        return false;
    }
    if (!/^[A-Za-z'-]+$/.test(value)) {
        showError(fieldId, "Letters, apostrophes and dashes only.");
        return false;
    }
    clearError(fieldId);
    return true;
}

function checkFirstName() {
    return checkName("firstname", "First name");
}

function checkMiddleInit() {
    const field = document.getElementById("middleinit");
    field.value = field.value.trim().toUpperCase();

    // optional, so blank is fine
    if (field.value === "") {
        clearError("middleinit");
        return true;
    }
    if (!/^[A-Z]$/.test(field.value)) {
        showError("middleinit", "One letter only, no numbers.");
        return false;
    }
    clearError("middleinit");
    return true;
}

function checkLastName() {
    return checkName("lastname", "Last name");
}

// Runs on every keystroke so the patient only types numbers and the slashes show up on their own
function formatDOB() {
    const field = document.getElementById("dob");
    const digits = field.value.replace(/\D/g, "").slice(0, 8);

    if (digits.length > 4) {
        field.value = digits.slice(0, 2) + "/" + digits.slice(2, 4) + "/" + digits.slice(4);
    } else if (digits.length > 2) {
        field.value = digits.slice(0, 2) + "/" + digits.slice(2);
    } else {
        field.value = digits;
    }
}

function checkDOB() {
    const value = document.getElementById("dob").value;

    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
        showError("dob", "Use MM/DD/YYYY.");
        return false;
    }

    const parts = value.split("/");
    const month = Number(parts[0]);
    const day = Number(parts[1]);
    const year = Number(parts[2]);

    if (month < 1 || month > 12) {
        showError("dob", "Month must be 01 to 12.");
        return false;
    }

    // JavaScript rolls bad dates over (02/30 turns into 03/02), so if the month or day
    // changed after building the date, the date the patient typed doesn't exist
    const dob = new Date(year, month - 1, day);
    if (dob.getMonth() !== month - 1 || dob.getDate() !== day) {
        showError("dob", "That date does not exist.");
        return false;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (dob > today) {
        showError("dob", "Date of birth cannot be in the future.");
        return false;
    }

    const oldest = new Date(today.getFullYear() - 120, today.getMonth(), today.getDate());
    if (dob < oldest) {
        showError("dob", "Date of birth cannot be more than 120 years ago.");
        return false;
    }

    clearError("dob");
    return true;
}

// Adds the dashes as they type (XXX-XX-XXXX). The field is type="password" so it still shows dots.
function formatSSN() {
    const field = document.getElementById("ssn_plain");
    const digits = field.value.replace(/\D/g, "").slice(0, 9);

    if (digits.length > 5) {
        field.value = digits.slice(0, 3) + "-" + digits.slice(3, 5) + "-" + digits.slice(5);
    } else if (digits.length > 3) {
        field.value = digits.slice(0, 3) + "-" + digits.slice(3);
    } else {
        field.value = digits;
    }
}

function checkSSN() {
    const value = document.getElementById("ssn_plain").value.replace(/-/g, "");

    if (value === "") {
        showError("ssn_plain", "SSN is required.");
        return false;
    }
    if (!/^\d{9}$/.test(value)) {
        showError("ssn_plain", "SSN must be 9 numbers.");
        return false;
    }
    clearError("ssn_plain");
    return true;
}

function checkLanguage() {
    const value = document.getElementById("preferred_language").value.trim();

    // optional
    if (value === "") {
        clearError("preferred_language");
        return true;
    }
    if (value.length > 20 || !/^[A-Za-z ]+$/.test(value)) {
        showError("preferred_language", "Letters only, 20 characters max.");
        return false;
    }
    clearError("preferred_language");
    return true;
}

// Used for sex and has_insurance. The fieldset id matches the group name.
function checkRequiredRadio(groupName) {
    if (getRadioValue(groupName) === "") {
        showError(groupName, "Please choose one.");
        return false;
    }
    clearError(groupName);
    return true;
}

// Address and Contact

// Address line 1 and 2 have the same rules, except line 2 can be left blank
function checkAddress(fieldId, required) {
    const value = document.getElementById(fieldId).value.trim();

    if (value === "") {
        if (required) {
            showError(fieldId, "Address is required.");
            return false;
        }
        clearError(fieldId);
        return true;
    }
    if (value.length < 2 || value.length > 30) {
        showError(fieldId, "Address must be 2 to 30 characters.");
        return false;
    }
    if (!/^[A-Za-z0-9 .,#-]+$/.test(value)) {
        showError(fieldId, "Please remove special characters.");
        return false;
    }
    clearError(fieldId);
    return true;
}

function checkAddr1() {
    return checkAddress("addr1", true);
}

function checkAddr2() {
    return checkAddress("addr2", false);
}

function checkCity() {
    const value = document.getElementById("city").value.trim();

    if (value === "") {
        showError("city", "City is required.");
        return false;
    }
    if (value.length < 2 || value.length > 30) {
        showError("city", "City must be 2 to 30 characters.");
        return false;
    }
    if (!/^[A-Za-z .'-]+$/.test(value)) {
        showError("city", "Letters only.");
        return false;
    }
    clearError("city");
    return true;
}

function checkState() {
    // the blank "-- Select state --" option has value ""
    if (document.getElementById("state").value === "") {
        showError("state", "Please pick a state.");
        return false;
    }
    clearError("state");
    return true;
}

function checkZip() {
    const value = document.getElementById("zip").value.trim();

    if (value === "") {
        showError("zip", "ZIP code is required.");
        return false;
    }
    if (!/^\d{5}$/.test(value)) {
        showError("zip", "ZIP code must be 5 numbers.");
        return false;
    }
    clearError("zip");
    return true;
}

function checkEmail() {
    const field = document.getElementById("email");
    const value = field.value.trim().toLowerCase();
    // only write it back if it changed, otherwise the cursor jumps to the end while typing
    if (field.value !== value) {
        field.value = value;
    }

    if (value === "") {
        showError("email", "Email is required.");
        return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(value)) {
        showError("email", "Email must look like name@domain.com.");
        return false;
    }
    clearError("email");
    return true;
}

function checkPhone() {
    const field = document.getElementById("phone1");
    const digits = field.value.replace(/\D/g, "");
    const contactPref = getRadioValue("contact_pref");

    if (digits === "") {
        // phone is optional, unless they want us to call or text them
        if (contactPref === "P" || contactPref === "T") {
            showError("phone1", "We need a phone number to call or text you.");
            return false;
        }
        clearError("phone1");
        return true;
    }
    if (digits.length !== 10) {
        showError("phone1", "Phone must be 10 digits.");
        return false;
    }
    // US area codes and exchanges can't start with 0 or 1
    if (digits[0] === "0" || digits[0] === "1" || digits[3] === "0" || digits[3] === "1") {
        showError("phone1", "That is not a valid US number.");
        return false;
    }

    field.value = "(" + digits.slice(0, 3) + ") " + digits.slice(3, 6) + "-" + digits.slice(6);
    clearError("phone1");
    return true;
}

// Insurance

function checkInsuranceProvider() {
    const hasInsurance = getRadioValue("has_insurance");
    const provider = document.getElementById("insurance_provider").value;

    if (hasInsurance === "Y" && provider === "") {
        showError("insurance_provider", "Please pick your insurance provider.");
        return false;
    }
    clearError("insurance_provider");
    return true;
}

function checkMemberId() {
    const field = document.getElementById("member_id");
    const value = field.value.trim().toUpperCase();
    if (field.value !== value) {
        field.value = value;
    }

    // optional
    if (value === "") {
        clearError("member_id");
        return true;
    }
    if (value.length > 20 || !/^[A-Z0-9-]+$/.test(value)) {
        showError("member_id", "Letters, numbers and dashes only, as shown on your card.");
        return false;
    }
    clearError("member_id");
    return true;
}

// If they don't have insurance there's nothing to fill in, so the two insurance fields get cleared and turned off
function toggleInsurance() {
    const provider = document.getElementById("insurance_provider");
    const memberId = document.getElementById("member_id");

    if (getRadioValue("has_insurance") === "N") {
        provider.value = "";
        memberId.value = "";
        provider.disabled = true;
        memberId.disabled = true;
        clearError("insurance_provider");
        clearError("member_id");
    } else {
        provider.disabled = false;
        memberId.disabled = false;
    }
}

// Health History

function checkHealthHistory() {
    // HW4: the boxes come from data/conditions.json, so hx_none might not exist if the fetch failed
    const noneBox = document.getElementById("hx_none");
    const noneChecked = noneBox ? noneBox.checked : false;
    const conditionChecked = document.querySelectorAll('#hx input[type="checkbox"]:checked:not(#hx_none)').length > 0;

    // zero boxes is fine since it's "check all that apply"
    if (noneChecked && conditionChecked) {
        showError("hx", "You checked None of the above along with a condition. Please pick one or the other.");
        return false;
    }
    clearError("hx");
    return true;
}

function checkSymptoms() {
    const value = document.getElementById("symptoms").value;

    // optional
    if (value === "") {
        clearError("symptoms");
        return true;
    }
    if (value.includes("<") || value.includes(">")) {
        showError("symptoms", "Please do not use < or >.");
        return false;
    }
    if (value.length > 500) {
        showError("symptoms", "Please keep it under 500 characters.");
        return false;
    }
    clearError("symptoms");
    return true;
}

function updateSymptomsCount() {
    const left = 500 - document.getElementById("symptoms").value.length;
    document.getElementById("symptoms_count").textContent = left + " characters left";
}

// Copies the slider value into the <output> so the patient sees the number as they slide (was inline in HW1)
function updateHealthScale() {
    document.getElementById("health_scale_output").value = document.getElementById("health_scale").value;
}

function checkHealthScale() {
    const value = Number(document.getElementById("health_scale").value);

    if (value < 1 || value > 10) {
        showError("health_scale", "Please pick a number from 1 to 10.");
        return false;
    }
    clearError("health_scale");
    return true;
}

// Patient Portal Account

function checkUserId() {
    const field = document.getElementById("userid");
    const value = field.value.trim();

    if (value === "") {
        showError("userid", "User ID is required.");
        return false;
    }
    if (/^[0-9]/.test(value)) {
        showError("userid", "User ID cannot start with a number.");
        return false;
    }
    if (value.length < 5 || value.length > 20) {
        showError("userid", "User ID must be 5 to 20 characters.");
        return false;
    }
    if (!/^[A-Za-z0-9_-]+$/.test(value)) {
        showError("userid", "No spaces or special characters. Dash and underscore are ok.");
        return false;
    }
    clearError("userid");
    return true;
}

// Builds a list of everything the password is still missing, so the list shrinks as they type
function checkPassword() {
    const password = document.getElementById("password_plain").value;
    const userId = document.getElementById("userid").value.trim();
    const missing = [];

    if (password.length < 8) {
        missing.push("at least 8 characters");
    }
    if (!/[A-Z]/.test(password)) {
        missing.push("1 uppercase letter");
    }
    if (!/[a-z]/.test(password)) {
        missing.push("1 lowercase letter");
    }
    if (!/[0-9]/.test(password)) {
        missing.push("1 number");
    }
    if (userId !== "" && password.toLowerCase() === userId.toLowerCase()) {
        missing.push("cannot match your User ID");
    }

    if (missing.length > 0) {
        showError("password_plain", "Password needs: " + missing.join(", "));
        return false;
    }
    clearError("password_plain");
    return true;
}

function checkPasswordConfirm() {
    const password = document.getElementById("password_plain").value;
    const confirm = document.getElementById("password_confirm").value;

    if (confirm === "") {
        showError("password_confirm", "Please re-enter your password.");
        return false;
    }
    if (confirm !== password) {
        showError("password_confirm", "Passwords do not match.");
        return false;
    }
    clearError("password_confirm");
    return true;
}

// Privacy Acknowledgment

function checkHipaa() {
    if (!document.getElementById("hipaa_ack").checked) {
        showError("hipaa_ack", "Please acknowledge the privacy notice.");
        return false;
    }
    clearError("hipaa_ack");
    return true;
}

/* ---------- 2. VALIDATE button (main logic) ---------- */
// Doesn't stop at the first error. Every bad field gets flagged in one pass so the patient
// isn't fixing things one at a time.
function validateForm() {
    let errorCount = 0;
    const submitBtn = document.getElementById("submit_btn");
    const msg = document.getElementById("validate_msg");
    submitBtn.hidden = true;

    // Your Information
    if (!checkFirstName()) errorCount++;
    if (!checkMiddleInit()) errorCount++;
    if (!checkLastName()) errorCount++;
    if (!checkDOB()) errorCount++;
    if (!checkSSN()) errorCount++;
    if (!checkLanguage()) errorCount++;
    if (!checkRequiredRadio("sex")) errorCount++;

    // Address and Contact
    if (!checkAddr1()) errorCount++;
    if (!checkAddr2()) errorCount++;
    if (!checkCity()) errorCount++;
    if (!checkState()) errorCount++;
    if (!checkZip()) errorCount++;
    if (!checkEmail()) errorCount++;
    if (!checkPhone()) errorCount++;

    // Insurance
    if (!checkRequiredRadio("has_insurance")) errorCount++;
    if (!checkInsuranceProvider()) errorCount++;
    if (!checkMemberId()) errorCount++;

    // Health History
    if (!checkHealthHistory()) errorCount++;
    if (!checkSymptoms()) errorCount++;
    if (!checkHealthScale()) errorCount++;

    // Patient Portal Account
    if (!checkUserId()) errorCount++;
    if (!checkPassword()) errorCount++;
    if (!checkPasswordConfirm()) errorCount++;

    // Privacy Acknowledgment
    if (!checkHipaa()) errorCount++;

    if (errorCount === 0) {
        msg.textContent = "Everything looks good. You can submit now.";
        msg.className = "msg-good";
        submitBtn.hidden = false;
    } else {
        msg.textContent = "Please fix the " + errorCount + " field(s) marked in red.";
        msg.className = "msg-bad";

        // jump to the first problem. For a radio/checkbox group the red outline is on the
        // fieldset, so focus the first input inside it instead.
        const firstBad = document.querySelector(".invalid");
        if (firstBad.tagName === "FIELDSET") {
            firstBad.querySelector("input").focus();
        } else {
            firstBad.focus();
        }
    }

    return errorCount;
}

/* ---------- REVIEW button ---------- */
// Shows everything that was entered in a table. The last column runs the same checks as VALIDATE,
// which is mostly there for debugging.
function reviewForm() {
    // SSN and passwords are never shown, only whether something was typed
    function hidden(fieldId) {
        return document.getElementById(fieldId).value === "" ? "" : "●●●●●●";
    }

    const conditions = [];
    document.querySelectorAll('#hx input[type="checkbox"]:checked').forEach(function (box) {
        conditions.push(box.parentElement.textContent.trim());
    });

    const rows = [
        ["First Name", document.getElementById("firstname").value, checkFirstName()],
        ["Middle Initial", document.getElementById("middleinit").value, checkMiddleInit()],
        ["Last Name", document.getElementById("lastname").value, checkLastName()],
        ["Date of Birth", document.getElementById("dob").value, checkDOB()],
        ["SSN", hidden("ssn_plain"), checkSSN()],
        ["Preferred Language", document.getElementById("preferred_language").value, checkLanguage()],
        ["Sex", getRadioValue("sex"), checkRequiredRadio("sex")],
        ["Address Line 1", document.getElementById("addr1").value, checkAddr1()],
        ["Address Line 2", document.getElementById("addr2").value, checkAddr2()],
        ["City", document.getElementById("city").value, checkCity()],
        ["State", document.getElementById("state").value, checkState()],
        ["ZIP Code", document.getElementById("zip").value, checkZip()],
        ["Email", document.getElementById("email").value, checkEmail()],
        ["Mobile Phone", document.getElementById("phone1").value, checkPhone()],
        ["Contact Method", getRadioValue("contact_pref"), true],
        ["Has Insurance", getRadioValue("has_insurance"), checkRequiredRadio("has_insurance")],
        ["Insurance Provider", document.getElementById("insurance_provider").value, checkInsuranceProvider()],
        ["Member ID", document.getElementById("member_id").value, checkMemberId()],
        ["Health History", conditions.join(", "), checkHealthHistory()],
        ["Flu Vaccine", getRadioValue("flu_vaccinated"), true],
        ["Tobacco Use", getRadioValue("tobacco_use"), true],
        ["Symptoms", document.getElementById("symptoms").value, checkSymptoms()],
        ["Health Scale", document.getElementById("health_scale").value, checkHealthScale()],
        ["User ID", document.getElementById("userid").value, checkUserId()],
        ["Password", hidden("password_plain"), checkPassword()],
        ["Confirm Password", hidden("password_confirm"), checkPasswordConfirm()],
        ["HIPAA Acknowledged", document.getElementById("hipaa_ack").checked ? "Yes" : "No", checkHipaa()],
    ];

    // built with textContent instead of innerHTML so whatever the patient typed can't turn into HTML
    const table = document.createElement("table");
    const header = table.insertRow();
    ["Field", "Value", "OK?"].forEach(function (text) {
        const th = document.createElement("th");
        th.textContent = text;
        header.appendChild(th);
    });

    rows.forEach(function (row) {
        const tr = table.insertRow();
        tr.insertCell().textContent = row[0];
        tr.insertCell().textContent = row[1];
        const ok = tr.insertCell();
        ok.textContent = row[2] ? "✔" : "✘ fix";
        ok.className = row[2] ? "msg-good" : "msg-bad";
    });

    const output = document.getElementById("review_output");
    output.textContent = "";
    output.appendChild(table);
}

/* ---------- 4. When each check runs (on the fly) ---------- */
// thankyou.html loads this same file but has no form, so only hook things up if the form is on the page
const form = document.getElementById("registration-form");

// While typing, only re-check a field that's already red, so the error goes away as soon as it's
// fixed but the patient isn't yelled at halfway through typing. Leaving the field runs the full check.
function checkOnTheFly(fieldId, checkFn) {
    const field = document.getElementById(fieldId);
    field.addEventListener("input", function () {
        if (field.classList.contains("invalid")) {
            checkFn();
        }
    });
    field.addEventListener("blur", checkFn);
}

if (form) {
    checkOnTheFly("firstname", checkFirstName);
    checkOnTheFly("middleinit", checkMiddleInit);
    checkOnTheFly("lastname", checkLastName);
    checkOnTheFly("preferred_language", checkLanguage);
    checkOnTheFly("addr1", checkAddr1);
    checkOnTheFly("addr2", checkAddr2);
    checkOnTheFly("city", checkCity);
    checkOnTheFly("email", checkEmail);
    checkOnTheFly("member_id", checkMemberId);
    checkOnTheFly("userid", checkUserId);
    checkOnTheFly("dob", checkDOB);
    checkOnTheFly("ssn_plain", checkSSN);
    checkOnTheFly("zip", checkZip);
    checkOnTheFly("phone1", checkPhone);

    // these fields get reformatted as they type
    document.getElementById("dob").addEventListener("input", formatDOB);
    document.getElementById("ssn_plain").addEventListener("input", formatSSN);
    document.getElementById("zip").addEventListener("input", function () {
        this.value = this.value.replace(/\D/g, "");
        // HW4: once all 5 numbers are in, look up the city and state (maxlength=5, so no need to wait)
        if (this.value.length === 5) {
            lookupZip();
        } else {
            document.getElementById("zip_lookup").textContent = "";
            lastZipLookedUp = "";
        }
    });
    document.getElementById("phone1").addEventListener("input", function () {
        this.value = this.value.replace(/\D/g, "").slice(0, 10);
    });

    // dropdowns
    document.getElementById("state").addEventListener("change", checkState);
    document.getElementById("insurance_provider").addEventListener("change", checkInsuranceProvider);

    // radio groups
    document.querySelectorAll('input[name="sex"]').forEach(function (radio) {
        radio.addEventListener("change", function () {
            checkRequiredRadio("sex");
        });
    });
    document.querySelectorAll('input[name="has_insurance"]').forEach(function (radio) {
        radio.addEventListener("change", function () {
            toggleInsurance();
            checkRequiredRadio("has_insurance");
            checkInsuranceProvider();
        });
    });
    // picking Phone call or Text makes the phone number required
    document.querySelectorAll('input[name="contact_pref"]').forEach(function (radio) {
        radio.addEventListener("change", checkPhone);
    });

    // health history checkboxes
    // HW4: the boxes are added later by buildConditionBoxes(), so listen on the fieldset instead.
    // A checkbox's change event bubbles up to it no matter when the box was created.
    document.getElementById("hx").addEventListener("change", checkHealthHistory);

    document.getElementById("symptoms").addEventListener("input", function () {
        checkSymptoms();
        updateSymptomsCount();
    });

    document.getElementById("health_scale").addEventListener("input", function () {
        updateHealthScale();
        checkHealthScale();
    });

    // password gets checked on every keystroke so the "missing" list shrinks as they type
    document.getElementById("password_plain").addEventListener("input", function () {
        checkPassword();
        if (document.getElementById("password_confirm").value !== "") {
            checkPasswordConfirm();
        }
    });
    document.getElementById("password_confirm").addEventListener("input", checkPasswordConfirm);
    // the password can't equal the User ID, so changing the User ID re-checks the password too
    document.getElementById("userid").addEventListener("input", function () {
        if (document.getElementById("password_plain").value !== "") {
            checkPassword();
        }
    });

    document.getElementById("hipaa_ack").addEventListener("change", checkHipaa);

    /* ---------- 5. Buttons ---------- */
    document.getElementById("validate_btn").addEventListener("click", validateForm);
    document.getElementById("review_btn").addEventListener("click", reviewForm);

    // If anything changes after a good VALIDATE, hide Submit again so they have to re-validate
    form.addEventListener("input", function () {
        document.getElementById("submit_btn").hidden = true;
    });
    form.addEventListener("change", function () {
        document.getElementById("submit_btn").hidden = true;
    });

    // Run the checks one last time, then go to the thank-you page. Done in JavaScript instead of letting
    // the form submit, because a GET form would put the SSN and password in the URL.
    form.addEventListener("submit", function (event) {
        event.preventDefault();
        if (validateForm() === 0) {
            window.location.href = "thankyou.html";
        }
    });

    // The reset event fires before the fields are actually cleared, so wait a tick before cleaning up
    form.addEventListener("reset", function () {
        setTimeout(function () {
            document.querySelectorAll(".error").forEach(function (span) {
                span.textContent = "";
            });
            document.querySelectorAll(".invalid").forEach(function (el) {
                el.classList.remove("invalid");
            });
            document.getElementById("health_scale_output").value = 5;
            document.getElementById("insurance_provider").disabled = false;
            document.getElementById("member_id").disabled = false;
            updateSymptomsCount();
            document.getElementById("submit_btn").hidden = true;
            document.getElementById("validate_msg").textContent = "";
            document.getElementById("review_output").textContent = "";
            document.getElementById("zip_lookup").textContent = "";
            lastZipLookedUp = "";
            lastAutoCity = "";
            // HW4: put the remembered first name back (if there is one) so a returning user isn't asked again
            prefillFirstName();
        }, 0);
    });
}

/* =====================================================================
   HW4 ADDITIONS
   ===================================================================== */

/* ---------- 6. Fetch API: read lists from other files ---------- */

// Reads a JSON file and returns its contents. If anything goes wrong (file missing, bad JSON, opened
// from file:// instead of a web server) it returns null instead of crashing, and the caller shows a message.
async function loadList(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error("HTTP " + response.status + " for " + url);
        }
        return await response.json();
    } catch (error) {
        console.error("Could not load " + url + ":", error);
        return null;
    }
}

// data/states.json is a list of { code, name }. The code is what gets saved, the name is what the patient sees.
function buildStateOptions(states) {
    const select = document.getElementById("state");
    states.forEach(function (state) {
        const option = document.createElement("option");
        option.value = state.code;
        option.textContent = state.name;
        select.appendChild(option);
    });
}

// data/conditions.json is a list of { id, label }. Builds the same markup HW3 had typed out by hand:
// <label><input type="checkbox" id="hx_asthma" name="hx_asthma" value="1"> Asthma</label>
function buildConditionBoxes(conditions) {
    const list = document.querySelector("#hx .checkbox-list");
    conditions.forEach(function (condition) {
        const label = document.createElement("label");
        const box = document.createElement("input");
        box.type = "checkbox";
        box.id = condition.id;
        box.name = condition.id;
        box.value = "1";
        label.appendChild(box);
        label.append(" " + condition.label);
        list.appendChild(label);
    });
}

// ZIP lookup: Zippopotam.us is a free public API (no key) that turns a ZIP code into its city and state.
// Example: https://api.zippopotam.us/us/77004 -> { places: [{ "place name": "Houston", "state abbreviation": "TX" }] }
// It's only a helper. If the lookup fails (unknown ZIP, Puerto Rico ZIPs, no internet) the patient just types
// the city and state themselves, so a failed lookup never shows a red error or blocks VALIDATE.
const ZIP_API = "https://api.zippopotam.us/us/";
let lastZipLookedUp = ""; // so the same ZIP isn't looked up twice in a row
let lastAutoCity = "";    // the city we filled in, so we can replace our own guess but never what they typed

async function lookupZip() {
    const zip = document.getElementById("zip").value.trim();
    const city = document.getElementById("city");
    const state = document.getElementById("state");
    const note = document.getElementById("zip_lookup");

    if (!/^\d{5}$/.test(zip) || zip === lastZipLookedUp) {
        return;
    }
    lastZipLookedUp = zip;
    note.textContent = "Looking up your ZIP…";

    try {
        // give up after 5 seconds so a slow connection doesn't leave "Looking up..." on screen forever
        const response = await fetch(ZIP_API + zip, { signal: AbortSignal.timeout(5000) });
        if (!response.ok) {
            throw new Error("HTTP " + response.status + " for ZIP " + zip);
        }
        const data = await response.json();
        const place = data.places[0];
        const cityName = place["place name"];
        const stateCode = place["state abbreviation"];

        // the patient may have changed the ZIP while we were waiting; if so, this answer is old news
        if (document.getElementById("zip").value.trim() !== zip) {
            return;
        }

        // City: only fill it if it's empty or still holds our last guess
        if (city.value.trim() === "" || city.value === lastAutoCity) {
            city.value = cityName;
            lastAutoCity = cityName;
            checkCity();
            // setting .value in code doesn't fire "change", so save it ourselves (only if Remember Me is on)
            if (rememberMeOn()) {
                saveField(city);
            }
        }

        // State: only pick it if they haven't picked one; if they picked a different one, just point it out
        const hasOption = state.querySelector('option[value="' + stateCode + '"]') !== null;
        if (state.value === "" && hasOption) {
            state.value = stateCode;
            checkState();
            if (rememberMeOn()) {
                saveField(state);
            }
        } else if (state.value !== "" && state.value !== stateCode) {
            note.textContent = "ZIP " + zip + " is in " + stateCode + ". Please double-check your state.";
            return;
        }

        note.textContent = "📍 " + cityName + ", " + stateCode + ": filled in from your ZIP code.";
    } catch (error) {
        console.warn("ZIP lookup failed:", error);
        note.textContent = "We couldn't look up this ZIP. Please enter your city and state.";
    }
}

/* ---------- 7. Cookies: remember the first name ---------- */

const COOKIE_NAME = "firstname";
const COOKIE_HOURS = 48; // no more than 48 hours, for security

function setCookie(name, value, hours) {
    const expires = new Date(Date.now() + hours * 60 * 60 * 1000);
    document.cookie = name + "=" + encodeURIComponent(value) +
        "; expires=" + expires.toUTCString() + "; path=/; SameSite=Lax";
}

// document.cookie is one string like "a=1; firstname=Jake". Find our name and return its value, or "".
function getCookie(name) {
    const parts = document.cookie.split("; ");
    for (let i = 0; i < parts.length; i++) {
        const [key, ...rest] = parts[i].split("=");
        if (key === name) {
            return decodeURIComponent(rest.join("="));
        }
    }
    return "";
}

// A cookie is deleted by giving it an expiry date in the past
function deleteCookie(name) {
    document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax";
}

// Same rule as checkName(), but quiet: it doesn't put an error message on the page
function firstNameIsValid() {
    const value = document.getElementById("firstname").value.trim();
    return /^[A-Za-z'-]{1,30}$/.test(value);
}

function saveNameCookie() {
    if (firstNameIsValid()) {
        setCookie(COOKIE_NAME, document.getElementById("firstname").value.trim(), COOKIE_HOURS);
    }
}

// Greeting in the banner, on both index.html and thankyou.html
function showWelcome() {
    const msg = document.getElementById("welcome_msg");
    if (!msg) {
        return;
    }
    const name = getCookie(COOKIE_NAME);
    if (name) {
        msg.textContent = (form ? "Welcome back, " : "Thank you, ") + name + "!";
    } else {
        msg.textContent = form ? "Welcome, New User!" : "Thank you!";
    }
}

function prefillFirstName() {
    const name = getCookie(COOKIE_NAME);
    if (name) {
        document.getElementById("firstname").value = name;
    }
}

/* ---------- 8. Local storage: save every non-secure field ---------- */

// Every key starts with this so clearSavedData() only removes this form's data
const STORAGE_PREFIX = "cougaraid_";
// Secure fields are never written to local storage. The first name lives in the cookie instead.
const NEVER_SAVE = ["firstname", "ssn_plain", "password_plain", "password_confirm"];

function rememberMeOn() {
    return document.getElementById("remember_me").checked;
}

// Saves one field. Radio buttons save the picked value under the group name; checkboxes save "1" or "".
// Fields with no name (Remember Me, Not me, buttons) are skipped.
function saveField(el) {
    if (!el.name || NEVER_SAVE.includes(el.name)) {
        return;
    }
    try {
        if (el.type === "radio") {
            if (el.checked) {
                localStorage.setItem(STORAGE_PREFIX + el.name, el.value);
            }
        } else if (el.type === "checkbox") {
            localStorage.setItem(STORAGE_PREFIX + el.name, el.checked ? "1" : "");
        } else {
            localStorage.setItem(STORAGE_PREFIX + el.name, el.value);
        }
    } catch (error) {
        // private browsing or storage turned off: the form still works, it just won't remember
        console.warn("Local storage unavailable:", error);
    }
}

function saveAllFields() {
    Array.from(form.elements).forEach(saveField);
}

// Puts the saved values back into the form, then runs the same updates as if the patient had typed them
function restoreSavedData() {
    Array.from(form.elements).forEach(function (el) {
        if (!el.name || NEVER_SAVE.includes(el.name)) {
            return;
        }
        let saved = null;
        try {
            saved = localStorage.getItem(STORAGE_PREFIX + el.name);
        } catch (error) {
            return;
        }
        if (saved === null) {
            return;
        }
        if (el.type === "radio") {
            el.checked = el.value === saved;
        } else if (el.type === "checkbox") {
            el.checked = saved === "1";
        } else {
            el.value = saved;
        }
    });
    toggleInsurance();
    updateHealthScale();
    updateSymptomsCount();
}

function clearSavedData() {
    try {
        // collect the keys first, because removing while looping shifts the indexes
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) {
            if (localStorage.key(i).startsWith(STORAGE_PREFIX)) {
                keys.push(localStorage.key(i));
            }
        }
        keys.forEach(function (key) {
            localStorage.removeItem(key);
        });
    } catch (error) {
        console.warn("Local storage unavailable:", error);
    }
}

/* ---------- 9. Returning user, Not me, Remember Me ---------- */

function setUpReturningUser() {
    const name = getCookie(COOKIE_NAME);
    if (name) {
        // Been here before: fill in the name, offer "Not Jake?", and bring back their answers
        prefillFirstName();
        document.getElementById("not_me_name").textContent = name;
        document.getElementById("not_me_box").hidden = false;
        restoreSavedData();
    } else {
        // New visitor, or the cookie expired: don't leave someone else's old answers lying around
        clearSavedData();
    }
}

// "Not Jake? Click HERE to start as a NEW USER."
function startAsNewUser() {
    deleteCookie(COOKIE_NAME);
    clearSavedData();
    form.reset(); // same as clicking Clear Form
    document.getElementById("not_me_box").hidden = true;
    showWelcome();
    document.getElementById("firstname").focus();
}

if (form) {
    // Leaving a field saves it (focusout is blur that bubbles, so one listener covers the whole form).
    // change covers radio buttons, checkboxes, dropdowns and the slider.
    function onLeaveField(event) {
        if (!rememberMeOn()) {
            return;
        }
        saveField(event.target);
        if (event.target.id === "firstname") {
            saveNameCookie();
        }
        // answering No clears the insurance fields in code, which doesn't fire their own events
        if (event.target.name === "has_insurance") {
            saveField(document.getElementById("insurance_provider"));
            saveField(document.getElementById("member_id"));
        }
    }
    form.addEventListener("focusout", onLeaveField);
    form.addEventListener("change", onLeaveField);

    document.getElementById("not_me").addEventListener("change", function () {
        if (this.checked) {
            startAsNewUser();
        }
    });

    // Unchecked: forget everything now. Checked again: save the name cookie and everything on the form.
    document.getElementById("remember_me").addEventListener("change", function () {
        if (this.checked) {
            saveNameCookie();
            saveAllFields();
        } else {
            deleteCookie(COOKIE_NAME);
            clearSavedData();
        }
    });

    // Clear Form wipes the saved answers too (the click happens just before the form's reset event)
    document.getElementById("clear_btn").addEventListener("click", clearSavedData);
}

/* ---------- 10. Time-based event: inactivity timeout ---------- */

const IDLE_MS = 5 * 60 * 1000; // 5 minutes with no activity before the warning
const WARN_SECONDS = 60;       // how long the warning counts down before the form starts over

let idleTimer = null;
let countdownTimer = null;

function startIdleTimer() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(showTimeoutWarning, IDLE_MS);
}

function showTimeoutWarning() {
    let secondsLeft = WARN_SECONDS;
    const seconds = document.getElementById("timeout_seconds");
    seconds.textContent = secondsLeft;
    document.getElementById("timeout_modal").hidden = false;
    document.getElementById("timeout_continue").focus();

    countdownTimer = setInterval(function () {
        secondsLeft--;
        seconds.textContent = secondsLeft;
        if (secondsLeft <= 0) {
            sessionExpired();
        }
    }, 1000);
}

// Continue button: hide the warning and start the 5 minutes over
function keepSessionAlive() {
    clearInterval(countdownTimer);
    document.getElementById("timeout_modal").hidden = true;
    startIdleTimer();
}

// Time ran out: clear what's on the screen (SSN and passwords included) so the next person can't see it.
// The cookie and saved answers stay, so if Remember Me was on, reopening the page brings the answers back.
function sessionExpired() {
    clearInterval(countdownTimer);
    document.getElementById("timeout_modal").hidden = true;
    form.reset();
    setTimeout(function () {
        document.getElementById("validate_msg").textContent =
            "The form was cleared after " + (IDLE_MS / 60000) + " minutes without activity. " +
            "Reload the page to bring back your saved answers.";
    }, 0);
    startIdleTimer();
}

/* ---------- Start-up ---------- */

async function init() {
    showWelcome();
    if (!form) {
        return; // thankyou.html only needs the greeting and the clock
    }

    // Load both lists at the same time, then build them into the page
    const [states, conditions] = await Promise.all([
        loadList("data/states.json"),
        loadList("data/conditions.json"),
    ]);
    if (states) {
        buildStateOptions(states);
    } else {
        showError("state", "Sorry, the state list couldn't be loaded. Please refresh the page.");
    }
    if (conditions) {
        buildConditionBoxes(conditions);
    } else {
        showError("hx", "Sorry, the health conditions couldn't be loaded. Please refresh the page.");
    }

    // Restoring has to wait for the fetch, because the state options and checkboxes didn't exist before
    setUpReturningUser();

    // Any activity restarts the 5 minutes, unless the warning is already up (then they must click Continue)
    ["input", "click", "keydown", "scroll"].forEach(function (type) {
        document.addEventListener(type, function () {
            if (document.getElementById("timeout_modal").hidden) {
                startIdleTimer();
            }
        }, { passive: true });
    });
    document.getElementById("timeout_continue").addEventListener("click", keepSessionAlive);
    startIdleTimer();
}

init();
