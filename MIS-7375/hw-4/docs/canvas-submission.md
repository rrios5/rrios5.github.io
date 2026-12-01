# Homework 4 Submission

Rogelio Rios
MIS 7375

## Part 1

**URL:** <https://rrios5.github.io/MIS-7375/hw-4/index.html>

**Theme:** The CougarAid Medical Center new patient registration form from Homeworks 1–3, now with Fetch API, an iFrame, a sticky header and fixed footer, cookies, local storage, and time-based events.

## Part 2

### Synopsis

The page is still an online sign-up form for new patients, with all the HW3 checks and the VALIDATE / REVIEW buttons. For HW4 I added:

- **Fetch API:** the State dropdown and Health History checkboxes are read from `data/states.json` and `data/conditions.json` with `fetch()` inside `try/catch`. A free outside API (Zippopotam.us) also fills in City and State once you type a 5-digit ZIP.
- **iFrame:** a "Find Us" section below the form shows a live, clickable Google Map of the clinic.
- **Content protection:** the header is `position: sticky` and the footer is `position: fixed`, so both stay on screen while you scroll.
- **Cookie:** the first name is saved for 48 hours. A returning visitor sees "Welcome back, Jake!" with First Name filled in, plus "Not Jake? Click HERE to start as a NEW USER," which deletes the cookie and saved data and clears the form. New visitors see "Welcome, New User!"
- **Remember Me:** checked by default. Unchecking it deletes the cookie and saved data; checking it again saves everything.
- **Local storage:** every non-secure field is saved when you leave it and restored on your next visit. The SSN and passwords are never saved.
- **Time-based events:** the header clock ticks every second, and after 5 minutes of inactivity a pop-up counts down 60 seconds with a Continue button before the form starts over.

I also gave the form a cleaner look: a centered card, larger rounded inputs, and a shorter header.

### What I am happy with

- **Saving and restoring works for every kind of field:** text, radio buttons, checkboxes, dropdowns, and the slider.
- **Secure data never goes into storage**, and old data is wiped when the 48-hour cookie expires.
- **The page waits for the fetched lists before restoring**, so a saved state like "TX" isn't lost.
- **The ZIP lookup only helps.** If it fails, the form still works.

### What I didn't get working yet

- **There is still no server or database;** Submit just goes to the thank-you page.
- **Fetch needs a web server**, so the page doesn't fully work when opened straight from my computer.
- **Local storage isn't encrypted**, which is why I only save non-secure fields.
- **After the timeout clears the form, reloading brings the saved answers back.** I'd like an option to wipe them too.
- **The ZIP lookup doesn't recognize Puerto Rico ZIP codes.**
