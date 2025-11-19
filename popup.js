// Load and display stats
function updateStats() {
  chrome.storage.local.get(['sessionData'], (result) => {
    if (result.sessionData) {
      const data = result.sessionData;
      const timeSpent = Math.round((Date.now() - data.sessionStart) / 1000 / 60);
      
      document.getElementById('timeSpent').textContent = timeSpent + 'm';
      document.getElementById('postsViewed').textContent = data.postsViewed;
      document.getElementById('scrollCount').textContent = data.scrollCount;
      document.getElementById('negativeCount').textContent = data.negativeCount;
      document.getElementById('positiveCount').textContent = data.positiveCount;
      
      // Generate health tip
      const negativeRatio = data.negativeCount / Math.max(data.postsViewed, 1);
      let tip = '💡 Keep scrolling mindfully!';
      
      if (negativeRatio > 0.5) {
        tip = '😔 You\'re viewing a lot of negative content. Consider taking a break or finding something uplifting.';
      } else if (timeSpent > 30) {
        tip = '⏰ You\'ve been scrolling for a while. Maybe stretch or grab some water?';
      } else if (data.scrollCount > 200) {
        tip = '🌀 That\'s a lot of scrolling! Your brain might need a rest.';
      } else if (data.positiveCount > data.negativeCount) {
        tip = '😊 Great job! You\'re consuming mostly positive content.';
      }
      
      document.getElementById('healthTip').textContent = tip;
    }
  });
}

// Reset button
document.getElementById('resetBtn').addEventListener('click', () => {
  chrome.storage.local.remove('sessionData', () => {
    updateStats();
    alert('Stats reset successfully!');
  });
});

// Update stats on load and every 2 seconds
updateStats();
setInterval(updateStats, 2000);