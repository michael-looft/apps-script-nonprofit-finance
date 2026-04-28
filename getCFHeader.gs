/**
 * getCFHeader
 *
 * Generates a formatted accounting period header from a raw date/range value
 * stored in a Google Sheet cell. Handles four input formats commonly exported
 * by QuickBooks Online:
 *
 *   "3/1/2026"              → For the Month Ended March 31, 2026
 *   "Mar 2026"              → For the Month Ended March 31, 2026
 *   "Jan 1 - Mar 31 2026"  → For the Three Months Ended March 31, 2026
 *   "January-March, 2026"  → For the Three Months Ended March 31, 2026
 *
 * Usage in a cell:
 *   =getCFHeader("RAW - CF", "A3", "auto")
 *   =getCFHeader("RAW - CF", "A3", "date")
 *   =getCFHeader("RAW - CF", "A3", "short")
 *
 * Parameters:
 *   sheetName  - Name of the sheet containing the raw date value
 *   cellRef    - Cell address (e.g. "A3") containing the date/range string
 *   dateFormat - One of: "auto" (default), "date", "short"
 *                "date"  = cell contains a Date object or "3/1/2026" string
 *                "short" = cell contains "Mar 2026" style
 *                "auto"  = tries range formats ("Jan-Mar, 2026" or "Jan 1 - Mar 31 2026")
 *
 * Install: Extensions > Apps Script > paste this file > Save
 */
function getCFHeader(sheetName, cellRef, dateFormat) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  const raw = sheet.getRange(cellRef).getValue();

  const words = ["One","Two","Three","Four","Five","Six",
                 "Seven","Eight","Nine","Ten","Eleven","Twelve"];

  let endMonth, monthCount, year;

  // Handle "3/1/2026" style or actual Date object
  if (dateFormat === "date") {
    const d = new Date(raw);
    year = d.getFullYear();
    endMonth = d.getMonth();
    monthCount = 1;

  // Handle "Mar 2026" style
  } else if (dateFormat === "short") {
    const parts = raw.toString().trim().split(" ");
    year = parseInt(parts[1]);
    endMonth = new Date(`${parts[0]} 1, ${year}`).getMonth();
    monthCount = 1;

  // Handle "Jan 1 - Mar 31 2026 (YTD)" style
  } else if (raw.toString().includes(" - ")) {
    const match = raw.toString().match(/(\w+)\s+\d+\s+-\s+(\w+)\s+\d+\s+(\d{4})/);
    if (match) {
      year = parseInt(match[3]);
      const startMonth = new Date(`${match[1]} 1, ${year}`).getMonth();
      endMonth = new Date(`${match[2]} 1, ${year}`).getMonth();
      monthCount = (endMonth - startMonth) + 1;
    }

  // Handle "January-March, 2026" style
  } else {
    const parts = raw.toString().trim().split(", ");
    year = parseInt(parts[1]);
    const monthRange = parts[0];
    if (monthRange.includes("-")) {
      const months = monthRange.split("-");
      const startMonth = new Date(`${months[0]} 1, ${year}`).getMonth();
      endMonth = new Date(`${months[1]} 1, ${year}`).getMonth();
      monthCount = (endMonth - startMonth) + 1;
    } else {
      endMonth = new Date(`${monthRange} 1, ${year}`).getMonth();
      monthCount = 1;
    }
  }

  const lastDay = new Date(year, endMonth + 1, 0).getDate();
  const endDate = new Date(year, endMonth, lastDay)
    .toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  return monthCount === 1
    ? `For the Month Ended ${endDate}`
    : `For the ${words[monthCount - 1]} Months Ended ${endDate}`;
}
