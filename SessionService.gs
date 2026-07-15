function initSession(userId) {
  const now = new Date().toISOString();
  const session = {
    user_id: userId,
    status: 'REPORTING',
    texts: [],
    image_urls: [],
    created_at: now,
    updated_at: now
  };
  putSession_(userId, session);
  return session;
}

function getSession(userId) {
  const value = CacheService.getScriptCache().get(sessionKey_(userId));
  if (!value) return null;
  try {
    return normalizeSession_(JSON.parse(value), userId);
  } catch (error) {
    CacheService.getScriptCache().remove(sessionKey_(userId));
    console.error('Invalid session removed for ' + userId);
    return null;
  }
}

function appendSessionText(userId, text) {
  return updateSession_(userId, function (session) {
    session.texts.push(String(text));
  });
}

function appendSessionImage(userId, imageUrl) {
  return updateSession_(userId, function (session) {
    session.image_urls.push(String(imageUrl));
  });
}

function clearSession(userId) {
  CacheService.getScriptCache().remove(sessionKey_(userId));
}

function updateSession_(userId, updater) {
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    const session = getSession(userId);
    if (!session) throw new Error('報修 Session 不存在或已逾時');
    updater(session);
    session.updated_at = new Date().toISOString();
    putSession_(userId, session);
    return session;
  } finally {
    lock.releaseLock();
  }
}

function putSession_(userId, session) {
  const serialized = JSON.stringify(normalizeSession_(session, userId));
  if (serialized.length > 90000) {
    throw new Error('報修內容過大，請先確認送出後再建立新工單');
  }
  CacheService.getScriptCache().put(sessionKey_(userId), serialized, APP_CONFIG.SESSION_TTL_SECONDS);
}

function normalizeSession_(session, userId) {
  session = session || {};
  return {
    user_id: String(session.user_id || userId),
    status: 'REPORTING',
    texts: Array.isArray(session.texts) ? session.texts : [],
    image_urls: Array.isArray(session.image_urls) ? session.image_urls : [],
    created_at: session.created_at || new Date().toISOString(),
    updated_at: session.updated_at || new Date().toISOString()
  };
}

function sessionKey_(userId) {
  return 'session:' + userId;
}
