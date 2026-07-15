/** Run once after Script Properties have been configured. */
function setupProject() {
  validateProjectConfig();
  const spreadsheetId = requireProperty_('SPREADSHEET_ID');
  const ticketSheet = getOrCreateSheet_(spreadsheetId, APP_CONFIG.TICKET_SHEET_NAME, ticketHeaders_());
  const historySheet = getOrCreateSheet_(spreadsheetId, APP_CONFIG.HISTORY_SHEET_NAME, historyHeaders_());

  ticketSheet.getRange('B:B').setNumberFormat('yyyy-mm-dd hh:mm:ss');
  historySheet.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm:ss');
  ticketSheet.autoResizeColumns(1, ticketHeaders_().length);
  historySheet.autoResizeColumns(1, historyHeaders_().length);

  // Validate that the configured Drive folder exists and is accessible.
  DriveApp.getFolderById(requireProperty_('DRIVE_FOLDER_ID')).getName();
  return { ok: true, sheets: [ticketSheet.getName(), historySheet.getName()] };
}
