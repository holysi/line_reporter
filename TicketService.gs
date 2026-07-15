function createTicketInSheet(sessionData, sheetId) {
  const session = normalizeSession_(sessionData, sessionData.user_id);
  const ticket = {
    id: createTicketId_(),
    createdAt: new Date(),
    userId: session.user_id,
    description: session.texts.join('\n'),
    imageUrls: session.image_urls.join('\n'),
    status: '待處理'
  };

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getOrCreateSheet_(sheetId, APP_CONFIG.TICKET_SHEET_NAME, ticketHeaders_());
    sheet.appendRow([
      ticket.id,
      ticket.createdAt,
      ticket.userId,
      ticket.description,
      ticket.imageUrls,
      ticket.status,
      '',
      ''
    ]);
  } finally {
    lock.releaseLock();
  }
  return ticket;
}

function logHistory_(userId, eventType, content, eventId) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getOrCreateSheet_(requireProperty_('SPREADSHEET_ID'), APP_CONFIG.HISTORY_SHEET_NAME, historyHeaders_());
    sheet.appendRow([new Date(), userId || '', eventType, content || '', eventId || '']);
  } finally {
    lock.releaseLock();
  }
}

function getOrCreateSheet_(spreadsheetId, sheetName, headers) {
  const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  let sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) sheet = spreadsheet.insertSheet(sheetName);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ticketHeaders_() {
  return ['工單編號', '建立時間', 'LINE 來源 ID', '報修描述', '圖片連結', '處理狀態', '處理人員', '處理備註'];
}

function historyHeaders_() {
  return ['時間', 'LINE 來源 ID', '事件類型', '內容', 'Webhook Event ID'];
}

function createTicketId_() {
  const date = Utilities.formatDate(new Date(), APP_CONFIG.TIMEZONE, 'yyyyMMdd-HHmmss');
  return 'R-' + date + '-' + Utilities.getUuid().slice(0, 6).toUpperCase();
}
