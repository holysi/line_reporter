/**
 * Central configuration. Secrets and resource IDs live in Script Properties,
 * never in source control.
 */
const APP_CONFIG = Object.freeze({
  SESSION_TTL_SECONDS: 300,
  EVENT_TTL_SECONDS: 21600,
  TICKET_SHEET_NAME: '報修工單',
  HISTORY_SHEET_NAME: '歷史紀錄',
  TIMEZONE: 'Asia/Taipei',
  START_COMMANDS: ['報修', '開始報修', '我要報修'],
  CANCEL_COMMANDS: ['取消', '取消報修'],
  LINE_REPLY_URL: 'https://api.line.me/v2/bot/message/reply',
  LINE_CONTENT_URL: 'https://api-data.line.me/v2/bot/message/'
});

const REQUIRED_SCRIPT_PROPERTIES = Object.freeze([
  'LINE_CHANNEL_ACCESS_TOKEN',
  'SPREADSHEET_ID',
  'DRIVE_FOLDER_ID',
  'WEBHOOK_TOKEN'
]);

function getScriptConfig_() {
  return PropertiesService.getScriptProperties().getProperties();
}

function validateProjectConfig() {
  const properties = getScriptConfig_();
  const missing = REQUIRED_SCRIPT_PROPERTIES.filter(function (key) {
    return !properties[key] || String(properties[key]).trim() === '';
  });

  if (missing.length) {
    throw new Error('缺少 Script Properties：' + missing.join(', '));
  }

  return {
    ok: true,
    configured: REQUIRED_SCRIPT_PROPERTIES.slice()
  };
}

function requireProperty_(key) {
  const value = PropertiesService.getScriptProperties().getProperty(key);
  if (!value) {
    throw new Error('缺少 Script Property：' + key);
  }
  return value;
}
