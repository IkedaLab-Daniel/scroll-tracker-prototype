// Simple sentiment analysis using keyword matching
const negativeWords = [
  'hate', 'terrible', 'awful', 'worst', 'horrible', 'disgusting', 'angry',
  'furious', 'depressed', 'sad', 'miserable', 'tragic', 'disaster', 'crisis',
  'death', 'dying', 'kill', 'war', 'violence', 'attack', 'threat', 'fear',
  'anxiety', 'panic', 'doom', 'fail', 'failed', 'failure', 'collapse'
];

const positiveWords = [
  'love', 'great', 'amazing', 'wonderful', 'excellent', 'happy', 'joy',
  'excited', 'beautiful', 'best', 'perfect', 'awesome', 'fantastic',
  'success', 'win', 'celebrate', 'grateful', 'blessed', 'hope', 'peace'
];

let sessionData = {
  scrollCount: 0,
  postsViewed: 0,
  negativeCount: 0,
  positiveCount: 0,
  sessionStart: Date.now(),
  lastScrollTime: Date.now()
};

// Simple sentiment analyzer
function analyzeSentiment(text) {
  if (!text) return 0;
  
  text = text.toLowerCase();
  let score = 0;
  
  negativeWords.forEach(word => {
    if (text.includes(word)) score -= 1;
  });
  
  positiveWords.forEach(word => {
    if (text.includes(word)) score += 1;
  });
  
  return score;
}

// Detect posts based on common selectors
function getVisiblePosts() {
  const selectors = [
    'article', // Twitter/X
    '[role="article"]', // Twitter/X, Facebook
    'div[data-testid="tweet"]', // Twitter/X
    '.Post', // Reddit
    'div._aagw' // Instagram
  ];
  
  const posts = [];
  selectors.forEach(selector => {
    document.querySelectorAll(selector).forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top >= 0 && rect.bottom <= window.innerHeight) {
        posts.push(el);
      }
    });
  });
  
  return posts;
}

// Track scrolling
let scrollTimeout;
window.addEventListener('scroll', () => {
  sessionData.scrollCount++;
  sessionData.lastScrollTime = Date.now();
  
  clearTimeout(scrollTimeout);
  scrollTimeout = setTimeout(() => {
    analyzeVisibleContent();
    checkHealth();
  }, 500);
});

// Analyze visible content
function analyzeVisibleContent() {
  const posts = getVisiblePosts();
  
  posts.forEach(post => {
    if (post.dataset.analyzed) return;
    post.dataset.analyzed = 'true';
    
    const text = post.innerText || post.textContent;
    const sentiment = analyzeSentiment(text);
    
    sessionData.postsViewed++;
    
    if (sentiment < 0) {
      sessionData.negativeCount++;
    } else if (sentiment > 0) {
      sessionData.positiveCount++;
    }
  });
  
  // Save data
  chrome.storage.local.set({ sessionData });
}

// Check health metrics and notify
function checkHealth() {
  const timeSpent = (Date.now() - sessionData.sessionStart) / 1000 / 60; // minutes
  const negativeRatio = sessionData.negativeCount / Math.max(sessionData.postsViewed, 1);
  
  // Too much scrolling (more than 100 scrolls in 10 minutes)
  if (timeSpent > 10 && sessionData.scrollCount > 100) {
    notifyUser('⏰ Take a Break', 'You\'ve been scrolling for a while. Time for a break?');
  }
  
  // Too much negativity (more than 40% negative posts)
  if (sessionData.postsViewed > 20 && negativeRatio > 0.4) {
    notifyUser('😔 Negativity Alert', `${Math.round(negativeRatio * 100)}% of content viewed is negative. Consider switching to something uplifting.`);
  }
  
  // Doom scrolling pattern (lots of scrolls in short time)
  const recentScrollRate = sessionData.scrollCount / Math.max(timeSpent, 1);
  if (recentScrollRate > 15) {
    notifyUser('🌀 Doom Scrolling Detected', 'You\'re scrolling very fast. This might be doom scrolling.');
  }
}

function notifyUser(title, message) {
  chrome.runtime.sendMessage({
    type: 'notify',
    title: title,
    message: message
  });
}

// Initialize
chrome.storage.local.get(['sessionData'], (result) => {
  if (result.sessionData) {
    // Check if session is recent (within last hour)
    if (Date.now() - result.sessionData.sessionStart < 3600000) {
      sessionData = result.sessionData;
    }
  }
});

console.log('Social Media Health Monitor active');