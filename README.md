# Apps Script — Nonprofit Finance Automation

Google Apps Script functions for automating financial reporting workflows in nonprofit organizations. Built to replace manual monthly processes for board report preparation.

## Scripts

### `getCFHeader.gs` — Dynamic Financial Report Header

Generates a properly formatted accounting period header from a raw date or date-range value stored in a Google Sheet cell. Handles the inconsistent date formats that QuickBooks Online produces in CSV exports.

**Input formats handled:**
```
"3/1/2026"              → For the Month Ended March 31, 2026
"Mar 2026"              → For the Month Ended March 31, 2026
"Jan 1 - Mar 31 2026"  → For the Three Months Ended March 31, 2026
"January-March, 2026"  → For the Three Months Ended March 31, 2026
```

**Usage in a sheet cell:**
```
=getCFHeader("RAW - CF", "A3", "auto")
```

**Why this exists:** When QBO CSV exports are imported into a Google Sheet as raw data, the date/period label in the header cell takes one of several formats depending on which report type was exported and how the date range was selected. Rather than manually updating report headers each month, this function reads the raw cell and produces the correct GAAP-style header automatically.

---

### `exportBoardReportPDF.gs` — Board Report PDF Generator

Exports a multi-tab Google Sheet as a single combined PDF board report package and saves it to Google Drive. Handles tab reordering, temporary hiding of internal/RAW data tabs, print area configuration, and automated file naming by reporting period.

**What it does:**
1. Temporarily hides all non-report tabs (RAW data, Admin, working sheets)
2. Reorders report tabs to the correct print sequence
3. Exports the visible tabs as a combined PDF via the Sheets export API
4. Names the file automatically using the period-end date from the Admin tab
5. Saves the PDF to a designated Google Drive folder
6. Logs the result (filename, URL, timestamp) back to the Admin tab
7. Restores original tab order and visibility

**Why this exists:** The standard Google Sheets "Download as PDF" option requires manual tab selection and produces inconsistent output. This function ensures the board report package is always exported in the correct order, with consistent formatting, and saved to the right location — making the monthly close process a single button click.

## Setup

1. In your Google Sheet, go to **Extensions > Apps Script**
2. Create a new script file for each function (or paste both into one file)
3. For `exportBoardReportPDF`, update the configuration section at the top:
   - `targetSheets` — your report tab names in print order
   - `printAreas` — the data range to print on each tab
   - `driveFolderId` — the Google Drive folder ID where PDFs should be saved
   - `periodEndCell` — the Admin tab cell containing the period-end date

## Architecture Context

These scripts are part of a larger financial reporting architecture where:

- QuickBooks Online exports CSV reports on a schedule to a Gmail inbox
- A Cowork agent retrieves the CSVs and imports them into a Google Sheet
- RAW data tabs serve as the source of truth
- Presentation tabs (SOFP, SOA, SCF, B2A) pull from RAW tabs via formulas
- `exportBoardReportPDF` packages the presentation tabs into a board-ready PDF

This pattern separates data (QBO/RAW tabs) from presentation (formatted report tabs), making monthly refresh a data-paste operation rather than a rebuild.

See the companion repository [cowork-agents](https://github.com/michael-looft/cowork-agents) for the `qbo-board-report-import` agent that automates the upstream CSV retrieval and import step.

## Context

Built at [Poughkeepsie Children's Cabinet](https://www.pkchildren.org) to automate monthly board financial reporting. The architecture is adapted from a model used by HPAC (Hudson Prairie Action Coalition) and their outsourced accounting firm, rebuilt as a self-service Google Sheets system.
