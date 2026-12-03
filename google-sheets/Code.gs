const SHEET_NAME = "Submissions";
const SHARED_SECRET = "PASTE_A_LONG_RANDOM_SECRET_HERE";

function json(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function sheet() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let tab = book.getSheetByName(SHEET_NAME);
  if (!tab) {
    tab = book.insertSheet(SHEET_NAME);
    tab.appendRow(["ID", "Submitted At", "Year", "Theme", "Answered Months", "Average Rating", "Submission JSON"]);
    tab.setFrozenRows(1);
  }
  return tab;
}

function doPost(event) {
  try {
    const payload = JSON.parse((event.postData && event.postData.contents) || "{}");
    if (!SHARED_SECRET || SHARED_SECRET === "PASTE_A_LONG_RANDOM_SECRET_HERE" || payload.secret !== SHARED_SECRET) {
      return json({ ok: false, error: "Unauthorized request." });
    }
    const tab = sheet();
    if (payload.action === "append") {
      const item = payload.submission;
      if (!item || typeof item.id !== "string" || typeof item.year !== "string" || !item.answers || !item.annual) {
        return json({ ok: false, error: "Invalid submission." });
      }
      const months = Object.keys(item.answers);
      const answered = months.filter((month) => Object.values(item.answers[month] || {}).some((value) => Boolean(value)));
      const ratings = months.map((month) => Number(item.answers[month] && item.answers[month].rating)).filter((value) => value > 0 && value <= 10);
      const average = ratings.length ? (ratings.reduce((sum, value) => sum + value, 0) / ratings.length).toFixed(1) : "";
      tab.appendRow([item.id, item.createdAt, item.year, item.theme || "", answered.length, average, JSON.stringify(item)]);
      return json({ ok: true });
    }
    if (payload.action === "list") {
      const last = tab.getLastRow();
      if (last < 2) return json({ ok: true, submissions: [] });
      const rows = tab.getRange(2, 1, last - 1, 7).getValues();
      const submissions = rows.map((row) => {
        try { return JSON.parse(String(row[6])); } catch (error) { return null; }
      }).filter(Boolean).reverse();
      return json({ ok: true, submissions: submissions });
    }
    if (payload.action === "delete") {
      const id = String(payload.id || "");
      const last = tab.getLastRow();
      if (!id || last < 2) return json({ ok: false, error: "Submission not found." });
      const ids = tab.getRange(2, 1, last - 1, 1).getValues();
      for (let index = ids.length - 1; index >= 0; index--) {
        if (String(ids[index][0]) === id) {
          tab.deleteRow(index + 2);
          return json({ ok: true });
        }
      }
      return json({ ok: false, error: "Submission not found." });
    }
    return json({ ok: false, error: "Unknown action." });
  } catch (error) {
    return json({ ok: false, error: "The spreadsheet operation failed." });
  }
}
