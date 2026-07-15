/** LINE Messaging API webhook entry point. */
function doPost(e) {
  validateWebhookToken_(e);
  validateProjectConfig();

  const body = parseWebhookBody_(e);
  const events = Array.isArray(body.events) ? body.events : [];

  events.forEach(function (event) {
    processWebhookEventSafely_(event);
  });

  return jsonResponse_({ ok: true, processed: events.length });
}

function doGet() {
  return jsonResponse_({
    ok: true,
    service: 'LINE 水電報修系統',
    timestamp: new Date().toISOString()
  });
}

function processWebhookEventSafely_(event) {
  const eventId = getWebhookEventId_(event);
  if (!claimWebhookEvent_(eventId)) {
    console.log('Skip duplicate event: ' + eventId);
    return;
  }

  try {
    routeWebhookEvent_(event);
    completeWebhookEvent_(eventId);
  } catch (error) {
    releaseWebhookEvent_(eventId);
    console.error('Event failed (' + eventId + '): ' + formatError_(error));
    if (event.replyToken) {
      try {
        replyMessage(event.replyToken, [getErrorTextMessage_()]);
      } catch (replyError) {
        console.error('Error reply failed: ' + formatError_(replyError));
      }
    }
    // Let the web app fail so LINE can redeliver the webhook. Events already
    // completed in this batch remain protected by their idempotency markers.
    throw error;
  }
}

function routeWebhookEvent_(event) {
  const sourceId = getSourceId_(event.source);

  if (event.type === 'message') {
    handleMessageEvent_(event, sourceId);
    return;
  }

  if (event.type === 'postback') {
    handlePostbackEvent_(event, sourceId);
    return;
  }

  if (event.type === 'follow') {
    replyMessage(event.replyToken, [getWelcomeTextMessage_()]);
    return;
  }

  logHistory_(sourceId, event.type || 'unknown', JSON.stringify(event), getWebhookEventId_(event));
}

function handleMessageEvent_(event, sourceId) {
  const message = event.message || {};

  if (message.type === 'text') {
    handleTextMessage_(event, sourceId, String(message.text || '').trim());
    return;
  }

  if (message.type === 'image') {
    handleImageMessage_(event, sourceId);
    return;
  }

  logHistory_(sourceId, 'message:' + (message.type || 'unknown'), JSON.stringify(message), getWebhookEventId_(event));
  replyMessage(event.replyToken, [getUnsupportedMessage_()]);
}

function handleTextMessage_(event, sourceId, text) {
  if (APP_CONFIG.START_COMMANDS.indexOf(text) !== -1) {
    initSession(sourceId);
    replyMessage(event.replyToken, [getStartReportMessage_()]);
    return;
  }

  if (APP_CONFIG.CANCEL_COMMANDS.indexOf(text) !== -1) {
    clearSession(sourceId);
    replyMessage(event.replyToken, [{ type: 'text', text: '已取消本次報修。需要時請輸入「報修」重新開始。' }]);
    return;
  }

  if (!getSession(sourceId)) {
    logHistory_(sourceId, 'message:text', text, getWebhookEventId_(event));
    replyMessage(event.replyToken, [getIdleHelpMessage_()]);
    return;
  }

  appendSessionText(sourceId, text);
  replyMessage(event.replyToken, [getConfirmQuickReply('已記錄描述：' + truncateText_(text, 80))]);
}

function handleImageMessage_(event, sourceId) {
  if (!getSession(sourceId)) {
    logHistory_(sourceId, 'message:image', 'messageId=' + event.message.id, getWebhookEventId_(event));
    replyMessage(event.replyToken, [getIdleHelpMessage_()]);
    return;
  }

  const token = requireProperty_('LINE_CHANNEL_ACCESS_TOKEN');
  const blob = downloadLineImage(event.message.id, token);
  const fileName = buildImageFileName_(sourceId, event.message.id, blob);
  const image = saveImageToDrive(blob, fileName);
  appendSessionImage(sourceId, image.url);
  replyMessage(event.replyToken, [getConfirmQuickReply('照片已收到。可繼續補充，或按「確認送出」。')]);
}

function handlePostbackEvent_(event, sourceId) {
  const data = parsePostbackData_(event.postback && event.postback.data);

  if (data.action === 'cancel_report') {
    clearSession(sourceId);
    replyMessage(event.replyToken, [{ type: 'text', text: '已取消本次報修。' }]);
    return;
  }

  if (data.action !== 'confirm_report') {
    logHistory_(sourceId, 'postback', JSON.stringify(data), getWebhookEventId_(event));
    replyMessage(event.replyToken, [getIdleHelpMessage_()]);
    return;
  }

  const session = getSession(sourceId);
  if (!session) {
    replyMessage(event.replyToken, [{ type: 'text', text: '報修內容已逾時或已送出，請輸入「報修」重新開始。' }]);
    return;
  }

  if (!session.texts.length && !session.image_urls.length) {
    replyMessage(event.replyToken, [{ type: 'text', text: '請先傳送故障描述或照片，再確認送出。' }]);
    return;
  }

  const ticket = createTicketInSheet(session, requireProperty_('SPREADSHEET_ID'));
  clearSession(sourceId);
  replyMessage(event.replyToken, [getSuccessFlexMessage(ticket)]);
}

function parseWebhookBody_(e) {
  if (!e || !e.postData || !e.postData.contents) {
    throw new Error('Webhook 沒有 POST JSON 內容');
  }
  try {
    return JSON.parse(e.postData.contents);
  } catch (error) {
    throw new Error('Webhook JSON 格式錯誤');
  }
}

function validateWebhookToken_(e) {
  const expected = requireProperty_('WEBHOOK_TOKEN');
  const actual = e && e.parameter ? e.parameter.token : '';
  if (!actual || !constantTimeEquals_(String(actual), String(expected))) {
    throw new Error('Webhook token 驗證失敗');
  }
}

function getSourceId_(source) {
  source = source || {};
  const id = source.userId || source.groupId || source.roomId;
  if (!id) throw new Error('事件缺少來源 ID');
  return id;
}

function getWebhookEventId_(event) {
  return event.webhookEventId || [getSourceId_(event.source), event.timestamp || '', event.type || '', event.message && event.message.id || ''].join(':');
}

function claimWebhookEvent_(eventId) {
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    const cache = CacheService.getScriptCache();
    const key = 'event:' + eventId;
    if (cache.get(key)) return false;
    cache.put(key, 'processing', APP_CONFIG.EVENT_TTL_SECONDS);
    return true;
  } finally {
    lock.releaseLock();
  }
}

function completeWebhookEvent_(eventId) {
  CacheService.getScriptCache().put('event:' + eventId, 'completed', APP_CONFIG.EVENT_TTL_SECONDS);
}

function releaseWebhookEvent_(eventId) {
  CacheService.getScriptCache().remove('event:' + eventId);
}

function parsePostbackData_(raw) {
  return String(raw || '').split('&').reduce(function (result, pair) {
    const parts = pair.split('=');
    if (parts[0]) result[decodeURIComponent(parts[0])] = decodeURIComponent(parts.slice(1).join('=') || '');
    return result;
  }, {});
}

function constantTimeEquals_(left, right) {
  let mismatch = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i += 1) {
    mismatch |= (left.charCodeAt(i % Math.max(left.length, 1)) || 0) ^ (right.charCodeAt(i % Math.max(right.length, 1)) || 0);
  }
  return mismatch === 0;
}

function jsonResponse_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

function formatError_(error) {
  return error && error.stack ? error.stack : String(error);
}
