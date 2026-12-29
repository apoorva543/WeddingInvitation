const SHEET_CONFIG = {
  rsvp: {
    name: "RSVP",
    headers: [
      "Submitted At",
      "Guest Name",
      "Attendance",
      "Events Attending",
      "Dance Floor Song",
      "Wedding Vibe",
      "First To Cry",
      "Marriage Advice"
    ]
  },
  wish: {
    name: "Wishes",
    headers: ["Submitted At", "Name", "Wish", "Lantern Color"]
  }
};

function doPost(e) {
  const lock = LockService.getScriptLock();
  let requestId = text_(e && e.parameter && e.parameter.requestId, 100);

  try {
    lock.waitLock(10000);
    const rawPayload = (e && e.parameter && e.parameter.payload)
      || (e && e.postData && e.postData.contents)
      || "{}";
    const body = JSON.parse(rawPayload);
    requestId = text_(body.requestId || requestId, 100);

    if (body.type === "rsvp") {
      appendRecord_(SHEET_CONFIG.rsvp, [
        text_(body.submittedAt, 64),
        text_(body.guestName, 120),
        text_(body.attendance, 20),
        text_(Array.isArray(body.eventsAttending) ? body.eventsAttending.join(", ") : "", 250),
        text_(body.danceSong, 300),
        text_(body.weddingVibe, 100),
        text_(body.firstToCry, 100),
        text_(body.marriageAdvice, 1000)
      ]);
    } else if (body.type === "wish") {
      appendRecord_(SHEET_CONFIG.wish, [
        text_(body.submittedAt, 64),
        text_(body.name, 28),
        text_(body.message, 220),
        text_(body.color, 30)
      ]);
    } else {
      throw new Error("Unsupported submission type.");
    }

    SpreadsheetApp.flush();
    return htmlOutput_({
      type: "spreadsheet-submit",
      requestId: requestId,
      ok: true
    });
  } catch (error) {
    console.error(error);
    return htmlOutput_({
      type: "spreadsheet-submit",
      requestId: requestId,
      ok: false
    });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function doGet(e) {
  const requestId = text_(e && e.parameter && e.parameter.requestId, 100);

  try {
    if (!e || !e.parameter || e.parameter.action !== "listWishes") {
      throw new Error("Unsupported request.");
    }

    return htmlOutput_({
      type: "spreadsheet-wishes",
      requestId: requestId,
      ok: true,
      wishes: readWishes_()
    });
  } catch (error) {
    console.error(error);
    return htmlOutput_({
      type: "spreadsheet-wishes",
      requestId: requestId,
      ok: false,
      wishes: []
    });
  }
}

function appendRecord_(config, values) {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) {
    throw new Error("No active spreadsheet. Bind this script to the destination Google Sheet.");
  }

  const sheet = spreadsheet.getSheetByName(config.name) || spreadsheet.insertSheet(config.name);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, config.headers.length).setValues([config.headers]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, config.headers.length).setFontWeight("bold");
  } else {
    const existingHeaders = sheet.getRange(1, 1, 1, config.headers.length).getDisplayValues()[0];
    if (config.headers.some((header, index) => existingHeaders[index] !== header)) {
      throw new Error(`The "${config.name}" tab has unexpected column headers.`);
    }
  }

  sheet.appendRow(values);
}

function readWishes_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) {
    throw new Error("No active spreadsheet. Bind this script to the destination Google Sheet.");
  }

  const sheet = spreadsheet.getSheetByName(SHEET_CONFIG.wish.name);
  if (!sheet || sheet.getLastRow() < 2) return [];

  return sheet
    .getRange(2, 1, sheet.getLastRow() - 1, SHEET_CONFIG.wish.headers.length)
    .getDisplayValues()
    .map((row, index) => ({
      id: `sheet-wish-${index + 2}`,
      name: row[1],
      message: row[2],
      color: row[3]
    }))
    .filter((wish) => wish.name && wish.message);
}

function text_(value, maxLength) {
  const text = String(value == null ? "" : value).slice(0, maxLength);
  return /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
}

function htmlOutput_(value) {
  const message = JSON.stringify(value).replace(/</g, "\\u003c");

  return HtmlService
    .createHtmlOutput(`<script>window.top.postMessage(${message}, "*");</script>`)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
