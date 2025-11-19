// Handle notifications from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'notify') {
    // Check if we recently sent this notification to avoid spam
    chrome.storage.local.get(['lastNotification'], (result) => {
      const now = Date.now();
      const lastNotif = result.lastNotification || 0;
      
      // Only send notification if last one was more than 5 minutes ago
      if (now - lastNotif > 300000) {
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'icon48.png',
          title: request.title,
          message: request.message,
          priority: 2
        });
        
        chrome.storage.local.set({ lastNotification: now });
      }
    });
  }
});

// Reset session data daily
chrome.alarms.create('dailyReset', { periodInMinutes: 1440 });

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'dailyReset') {
    chrome.storage.local.remove('sessionData');
  }
});