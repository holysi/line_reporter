function replyMessage(replyToken, messages) {
  if (!replyToken) throw new Error('缺少 LINE replyToken');
  if (!Array.isArray(messages) || !messages.length || messages.length > 5) {
    throw new Error('LINE 回覆訊息必須為 1 至 5 則');
  }

  const response = UrlFetchApp.fetch(APP_CONFIG.LINE_REPLY_URL, {
    method: 'post',
    contentType: 'application/json',
    headers: {
      Authorization: 'Bearer ' + requireProperty_('LINE_CHANNEL_ACCESS_TOKEN')
    },
    payload: JSON.stringify({ replyToken: replyToken, messages: messages }),
    muteHttpExceptions: true
  });

  const status = response.getResponseCode();
  if (status < 200 || status >= 300) {
    throw new Error('LINE Reply API 失敗 (' + status + '): ' + response.getContentText());
  }
  return true;
}
