/**
 * exportBoardReportPDF
 *
 * Exports a multi-tab Google Sheet as a single combined PDF and saves it to
 * a specified Google Drive folder. Designed for monthly nonprofit board
 * report packages where presentation tabs (SOFP, SOA, SCF, B2A) need to be
 * exported cleanly without RAW data tabs or other internal sheets.
 *
 * What it does:
 *   1. Temporarily hides all non-report tabs
 *   2. Reorders report tabs to match the desired print sequence
 *   3. Fetches the spreadsheet as a PDF via the Sheets export API
 *   4. Names the file using the reporting period from an Admin tab cell
 *   5. Saves the PDF to a designated Google Drive folder
 *   6. Logs the result (URL, filename, timestamp) back to the Admin tab
 *   7. Restores original tab order and visibility
 *
 * Setup required:
 *   1. Update TARGET_SHEETS to match your report tab names (in print order)
 *   2. Update PRINT_AREAS to match the data range on each tab
 *   3. Update the Drive folder ID in DriveApp.getFolderById(...)
 *   4. Update the Admin sheet cell reference for the period-end date
 *
 * Install: Extensions > Apps Script > paste this file > Save
 * Run: Click the Run button or assign to a menu item / button in the sheet
 */
function exportBoardReportPDF() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ssId = ss.getId();

  // --- CONFIGURE THESE FOR YOUR SHEET ---
  const targetSheets = ['SOFP', 'SOA', 'SCF', 'B2A'];   // tabs to include, in order
  const printAreas = {
    'SOFP': 'A1:E41',
    'SOA':  'A1:G51',
    'SCF':  'A1:B20',
    'B2A':  'A1:G40'
  };
  // Google Drive folder ID where PDF will be saved
  // Find it in the folder's URL: drive.google.com/drive/folders/THIS_PART
  const driveFolderId = 'YOUR_DRIVE_FOLDER_ID';

  // Admin tab cell containing the period-end date (used to name the PDF)
  const periodEndCell = 'C33';
  // ---------------------------------------

  const allSheets = ss.getSheets();
  const hiddenSheets = [];
  const originalOrder = allSheets.map(sheet => sheet.getName());

  try {
    // Hide non-report tabs temporarily
    allSheets.forEach(sheet => {
      const name = sheet.getName();
      if (!targetSheets.includes(name)) {
        if (!sheet.isSheetHidden()) {
          sheet.hideSheet();
          hiddenSheets.push(sheet);
        }
      }
    });

    // Reorder report tabs
    targetSheets.forEach((name, i) => {
      ss.setActiveSheet(ss.getSheetByName(name));
      ss.moveActiveSheet(i + 1);
    });

    // Set print areas
    targetSheets.forEach(name => {
      const sheet = ss.getSheetByName(name);
      sheet.setActiveSelection(sheet.getRange(printAreas[name]));
    });

    // Build export URL
    const url = `https://docs.google.com/spreadsheets/d/${ssId}/export?` +
      'exportFormat=pdf' +
      '&format=pdf' +
      '&size=letter' +
      '&portrait=true' +
      '&sheetnames=false' +
      '&printtitle=false' +
      '&pagenumbers=false' +
      '&gridlines=false' +
      '&fzr=false';

    SpreadsheetApp.flush();
    Utilities.sleep(2000);

    const token = ScriptApp.getOAuthToken();
    const response = UrlFetchApp.fetch(url, {
      headers: { 'Authorization': 'Bearer ' + token },
      muteHttpExceptions: true
    });

    const responseCode = response.getResponseCode();
    if (responseCode !== 200) {
      throw new Error(`Export failed with response code ${responseCode}: ${response.getContentText().substring(0, 500)}`);
    }

    // Name the file using period-end date from Admin tab
    const periodEnd = ss.getSheetByName('Admin').getRange(periodEndCell).getValue();
    const periodDate = new Date(periodEnd);
    const fileName = `Board Report - ${Utilities.formatDate(periodDate, ss.getSpreadsheetTimeZone(), 'MMMM yyyy')}.pdf`;

    // Save to Drive
    const blob = response.getBlob().setName(fileName);
    const folder = DriveApp.getFolderById(driveFolderId);
    const file = folder.createFile(blob);

    // Log result to Admin sheet
    const adminSheet = ss.getSheetByName('Admin');
    adminSheet.getRange('C35').setValue(`PDF created: ${fileName}`);
    adminSheet.getRange('C36').setValue(file.getUrl());
    adminSheet.getRange('C37').setValue(new Date());

    console.log(`PDF created: ${fileName} - ${file.getUrl()}`);

  } catch(e) {
    const adminSheet = ss.getSheetByName('Admin');
    adminSheet.getRange('C35').setValue(`Error: ${e.message}`);
    adminSheet.getRange('C37').setValue(new Date());
    console.log(`Error: ${e.message}`);

  } finally {
    // Restore original tab order and visibility
    targetSheets.forEach(name => {
      ss.getSheetByName(name).getRange('A1').activate();
    });
    originalOrder.forEach((name, i) => {
      ss.setActiveSheet(ss.getSheetByName(name));
      ss.moveActiveSheet(i + 1);
    });
    hiddenSheets.forEach(sheet => sheet.showSheet());
  }
}
