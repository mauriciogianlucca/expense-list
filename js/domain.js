/* ============================================================
   domain.js  -  the rules of the app
   ------------------------------------------------------------
   This file holds every decision about what is valid and what
   the numbers mean. It never touches the screen and it never
   touches storage, so it can be read, tested and explained on
   its own.

   Money is kept as whole cents (an integer), never as a decimal
   number. 0.1 + 0.2 in JavaScript is 0.30000000000000004, so a
   list of decimal amounts drifts away from the real total. 1 + 2
   cents is always 3 cents.
   ============================================================ */

const ExpenseDomain = (function () {

  // Every rejection the domain can return, with the sentence the
  // user should see. Keeping them in one place means the message
  // and the code can never disagree.
  const MESSAGES = {
    NAME_REQUIRED:    "Enter a name for the expense.",
    NAME_TOO_LONG:    "Keep the name under 60 characters.",
    AMOUNT_REQUIRED:  "Enter an amount.",
    AMOUNT_INVALID:   "Enter a positive number with at most two decimals, like 12.50.",
    AMOUNT_ZERO:      "The amount must be greater than zero.",
    AMOUNT_TOO_LARGE: "That amount is too large."
  };

  const MAX_NAME_LENGTH = 60;
  const MAX_CENTS = 99999999; // $999,999.99

  /**
   * Turn what the user typed into whole cents.
   * Returns { ok: true, cents } or { ok: false, code, message }.
   * It never throws. An invalid amount is a return value, not an
   * exception, so the caller handles both outcomes the same way.
   */
  function parseAmount(raw) {
    const text = String(raw == null ? "" : raw).trim();

    if (text === "") {
      return fail("AMOUNT_REQUIRED");
    }

    // Digits, optionally followed by a dot and one or two digits.
    // This rejects negatives, letters, "1.234" and "1.2.3" at once.
    if (!/^\d+(\.\d{1,2})?$/.test(text)) {
      return fail("AMOUNT_INVALID");
    }

    const parts = text.split(".");
    const whole = Number(parts[0]);
    const fraction = Number(((parts[1] || "") + "00").slice(0, 2));
    const cents = whole * 100 + fraction;

    if (cents <= 0) {
      return fail("AMOUNT_ZERO");
    }
    if (cents > MAX_CENTS) {
      return fail("AMOUNT_TOO_LARGE");
    }

    return { ok: true, cents: cents };
  }

  /**
   * Clean up a name: trim the ends and collapse runs of spaces.
   */
  function cleanName(raw) {
    return String(raw == null ? "" : raw).trim().replace(/\s+/g, " ");
  }

  /**
   * Build a new expense record from raw form input.
   * Returns { ok: true, expense } or { ok: false, code, message }.
   */
  function createExpense(nameRaw, amountRaw, existingExpenses) {
    const name = cleanName(nameRaw);

    if (name === "") {
      return fail("NAME_REQUIRED");
    }
    if (name.length > MAX_NAME_LENGTH) {
      return fail("NAME_TOO_LONG");
    }

    const amount = parseAmount(amountRaw);
    if (!amount.ok) {
      return amount;
    }

    return {
      ok: true,
      expense: {
        id: nextId(existingExpenses || []),
        name: name,
        amountCents: amount.cents,
        createdAt: new Date().toISOString()
      }
    };
  }

  /**
   * The next free id: one above the highest id currently in use.
   * Ids stay unique even after items in the middle are deleted.
   */
  function nextId(expenses) {
    let highest = 0;
    for (let i = 0; i < expenses.length; i++) {
      const value = Number(expenses[i].id);
      if (Number.isFinite(value) && value > highest) {
        highest = value;
      }
    }
    return highest + 1;
  }

  /**
   * Add up every amount. Integers in, integer out, no drift.
   */
  function totalCents(expenses) {
    let total = 0;
    for (let i = 0; i < expenses.length; i++) {
      const value = Number(expenses[i].amountCents);
      if (Number.isFinite(value)) {
        total += value;
      }
    }
    return total;
  }

  /**
   * Return a new list without the given id.
   * The original list is left untouched, so the caller always
   * knows which version of the data it is holding.
   */
  function removeById(expenses, id) {
    return expenses.filter(function (expense) {
      return String(expense.id) !== String(id);
    });
  }

  /**
   * Turn whole cents back into something a person reads.
   * 450 becomes "$4.50", 120000 becomes "$1,200.00".
   */
  function formatMoney(cents) {
    const value = Number.isFinite(Number(cents)) ? Number(cents) : 0;
    const sign = value < 0 ? "-" : "";
    const absolute = Math.abs(value);
    const dollars = Math.floor(absolute / 100).toLocaleString("en-US");
    const remainder = String(absolute % 100).padStart(2, "0");
    return sign + "$" + dollars + "." + remainder;
  }

  function fail(code) {
    return { ok: false, code: code, message: MESSAGES[code] };
  }

  // Only these names are visible outside the file. Everything
  // else above stays private to it.
  return {
    parseAmount: parseAmount,
    createExpense: createExpense,
    totalCents: totalCents,
    removeById: removeById,
    formatMoney: formatMoney,
    MESSAGES: MESSAGES
  };

})();
