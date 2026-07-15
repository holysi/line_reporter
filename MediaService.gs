function downloadLineImage(messageId, lineAccessToken) {
  const response = UrlFetchApp.fetch(APP_CONFIG.LINE_CONTENT_URL + encodeURIComponent(messageId) + '/content', {
    method: 'get',
    headers: { Authorization: 'Bearer ' + lineAccessToken },
    muteHttpExceptions: true
  });
  const status = response.getResponseCode();
  if (status < 200 || status >= 300) {
    throw new Error('LINE 圖片下載失敗 (' + status + '): ' + response.getContentText());
  }
  return response.getBlob();
}

function saveImageToDrive(blob, fileName) {
  const folderId = requireProperty_('DRIVE_FOLDER_ID');
  const folder = DriveApp.getFolderById(folderId);
  const file = folder.createFile(blob.setName(fileName));
  let sharing = 'private';

  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    sharing = 'anyone_with_link';
  } catch (error) {
    // Some Google Workspace domains prohibit public link sharing. The file is
    // still saved and its owner can open it from the Sheet.
    console.warn('Drive sharing policy kept file private: ' + formatError_(error));
  }

  return { id: file.getId(), url: file.getUrl(), sharing: sharing };
}

function buildImageFileName_(sourceId, messageId, blob) {
  const stamp = Utilities.formatDate(new Date(), APP_CONFIG.TIMEZONE, 'yyyyMMdd_HHmmss');
  const extension = extensionForMimeType_(blob.getContentType());
  const safeSource = String(sourceId).replace(/[^a-zA-Z0-9_-]/g, '').slice(-16);
  return stamp + '_' + safeSource + '_' + messageId + extension;
}

function extensionForMimeType_(mimeType) {
  const extensions = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/gif': '.gif',
    'image/webp': '.webp'
  };
  return extensions[mimeType] || '.bin';
}
