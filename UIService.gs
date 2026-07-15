function getConfirmQuickReply(prefix) {
  return {
    type: 'text',
    text: prefix + '\n\n尚可繼續傳送描述或照片。內容會在 5 分鐘未操作後逾時。',
    quickReply: {
      items: [
        {
          type: 'action',
          action: { type: 'postback', label: '確認送出', data: 'action=confirm_report', displayText: '確認送出報修' }
        },
        {
          type: 'action',
          action: { type: 'postback', label: '取消', data: 'action=cancel_report', displayText: '取消報修' }
        }
      ]
    }
  };
}

function getSuccessFlexMessage(ticket) {
  return {
    type: 'flex',
    altText: '報修已成功送出，工單編號：' + ticket.id,
    contents: {
      type: 'bubble',
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          { type: 'text', text: '報修已送出', weight: 'bold', size: 'xl', color: '#166534' },
          { type: 'text', text: '工單編號', size: 'sm', color: '#6B7280', margin: 'lg' },
          { type: 'text', text: ticket.id, weight: 'bold', wrap: true },
          { type: 'text', text: '目前狀態：待處理', size: 'sm', color: '#374151', margin: 'md' }
        ]
      }
    }
  };
}

function getWelcomeTextMessage_() {
  return { type: 'text', text: '您好！這裡是水電報修系統。請輸入「報修」開始建立工單。' };
}

function getStartReportMessage_() {
  return {
    type: 'text',
    text: '已開始報修。請傳送：\n1. 故障位置\n2. 問題描述\n3. 現場照片（可多張）\n\n完成後按「確認送出」。5 分鐘未操作將自動取消。'
  };
}

function getIdleHelpMessage_() {
  return { type: 'text', text: '若要建立水電報修工單，請先輸入「報修」。' };
}

function getUnsupportedMessage_() {
  return { type: 'text', text: '目前可接收文字與圖片。請輸入「報修」開始。' };
}

function getErrorTextMessage_() {
  return { type: 'text', text: '處理時發生錯誤，請稍後再試；若持續發生，請聯絡管理人員。' };
}

function truncateText_(text, maxLength) {
  return text.length > maxLength ? text.slice(0, maxLength - 1) + '…' : text;
}
