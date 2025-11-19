// Enhanced sentiment analysis with weighted keywords and patterns
const sentimentLexicon = {
  // Strong negative (-3)
  strongNegative: [
    'hate', 'disgusting', 'horrible', 'terrible', 'awful', 'worst', 'catastrophic',
    'devastating', 'tragic', 'nightmare', 'horrific', 'atrocious', 'despicable',
    'abhorrent', 'vile', 'repulsive', 'sickening', 'appalling'
  ],
  // Moderate negative (-2)
  moderateNegative: [
    'bad', 'poor', 'sad', 'unhappy', 'disappointing', 'unfortunate', 'concerning',
    'worried', 'anxious', 'depressing', 'gloomy', 'bleak', 'dismal', 'miserable',
    'pathetic', 'useless', 'worthless', 'inferior'
  ],
  // Mild negative (-1)
  mildNegative: [
    'meh', 'boring', 'dull', 'okay', 'mediocre', 'annoying', 'frustrating',
    'confusing', 'disappointing', 'unclear', 'uncertain', 'doubt', 'skeptical'
  ],
  // Mild positive (+1)
  mildPositive: [
    'good', 'nice', 'fine', 'decent', 'okay', 'pleasant', 'enjoyable',
    'satisfactory', 'acceptable', 'reasonable', 'fair', 'solid', 'hopeful'
  ],
  // Moderate positive (+2)
  moderatePositive: [
    'great', 'wonderful', 'lovely', 'delightful', 'impressive', 'excellent',
    'fantastic', 'terrific', 'superb', 'beautiful', 'brilliant', 'outstanding',
    'remarkable', 'splendid', 'fabulous', 'marvelous'
  ],
  // Strong positive (+3)
  strongPositive: [
    'amazing', 'incredible', 'awesome', 'perfect', 'extraordinary', 'phenomenal',
    'spectacular', 'breathtaking', 'magnificent', 'stunning', 'exceptional',
    'astounding', 'mind-blowing', 'legendary', 'masterpiece'
  ],
  // Contextual negative topics
  negativeTopic: [
    'war', 'violence', 'attack', 'murder', 'death', 'dying', 'kill', 'dead',
    'disaster', 'crisis', 'pandemic', 'disease', 'cancer', 'crash', 'accident',
    'threat', 'danger', 'risk', 'fear', 'terror', 'bomb', 'shoot', 'stabbed',
    'abuse', 'assault', 'victim', 'suffer', 'pain', 'injury', 'collapse',
    'bankruptcy', 'recession', 'unemployment', 'poverty', 'homeless', 'starving'
  ],
  // Positive emotions and outcomes
  positiveEmotion: [
    'love', 'joy', 'happy', 'excited', 'blessed', 'grateful', 'thankful',
    'proud', 'celebrate', 'celebration', 'success', 'win', 'victory', 'triumph',
    'achievement', 'accomplished', 'breakthrough', 'miracle', 'inspire', 'hope',
    'peace', 'harmony', 'unity', 'healing', 'recovery', 'better', 'improved'
  ]
};

// Negation words that flip sentiment
const negations = ['not', 'no', 'never', 'neither', 'nobody', 'none', 'nothing', 'nowhere', "n't", 'dont', "don't", 'cannot', 'cant', "can't"];

// Intensifiers that boost sentiment
const intensifiers = {
  strong: ['very', 'extremely', 'incredibly', 'absolutely', 'completely', 'totally', 'utterly', 'so', 'really'],
  moderate: ['quite', 'rather', 'pretty', 'fairly', 'somewhat']
};

let sessionData = {
  scrollCount: 0,
  postsViewed: 0,
  negativeCount: 0,
  positiveCount: 0,
  sessionStart: Date.now(),
  lastScrollTime: Date.now(),
  warningsShown: {
    scrolling: false,
    negativity: false,
    doomScrolling: false
  }
};

// Enhanced sentiment analyzer with context awareness
function analyzeSentiment(text) {
  if (!text) return 0;
  
  text = text.toLowerCase();
  const words = text.split(/\s+/);
  let score = 0;
  let emotionScore = 0;
  
  // Check each word with context
  for (let i = 0; i < words.length; i++) {
    const word = words[i].replace(/[^\w]/g, ''); // Remove punctuation
    const prevWord = i > 0 ? words[i-1].replace(/[^\w]/g, '') : '';
    const nextWord = i < words.length - 1 ? words[i+1].replace(/[^\w]/g, '') : '';
    
    let wordScore = 0;
    let multiplier = 1;
    
    // Check sentiment categories
    if (sentimentLexicon.strongNegative.includes(word)) wordScore = -3;
    else if (sentimentLexicon.moderateNegative.includes(word)) wordScore = -2;
    else if (sentimentLexicon.mildNegative.includes(word)) wordScore = -1;
    else if (sentimentLexicon.mildPositive.includes(word)) wordScore = 1;
    else if (sentimentLexicon.moderatePositive.includes(word)) wordScore = 2;
    else if (sentimentLexicon.strongPositive.includes(word)) wordScore = 3;
    else if (sentimentLexicon.negativeTopic.includes(word)) wordScore = -2;
    else if (sentimentLexicon.positiveEmotion.includes(word)) wordScore = 2;
    
    // Check for negation (flip sentiment)
    if (negations.includes(prevWord) || negations.includes(nextWord)) {
      wordScore *= -0.5; // Flip and reduce strength
    }
    
    // Check for intensifiers
    if (intensifiers.strong.includes(prevWord)) {
      multiplier = 1.5;
    } else if (intensifiers.moderate.includes(prevWord)) {
      multiplier = 1.25;
    }
    
    score += wordScore * multiplier;
  }
  
  // Check for multiple exclamation marks or caps (strong emotion)
  const exclamations = (text.match(/!/g) || []).length;
  const capsRatio = (text.match(/[A-Z]/g) || []).length / text.length;
  
  if (exclamations > 2 || capsRatio > 0.3) {
    score *= 1.2; // Boost emotional intensity
  }
  
  // Normalize score based on text length
  const normalizedScore = score / Math.max(words.length / 10, 1);
  
  return normalizedScore;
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

// Track scrolling with blocking check
let scrollTimeout;
window.addEventListener('scroll', (e) => {
  // Block scroll if modal is active
  if (scrollBlocked) {
    e.preventDefault();
    e.stopPropagation();
    window.scrollTo(0, sessionData.lastScrollPosition || 0);
    return false;
  }
  
  sessionData.lastScrollPosition = window.scrollY;
  sessionData.scrollCount++;
  sessionData.lastScrollTime = Date.now();
  
  clearTimeout(scrollTimeout);
  scrollTimeout = setTimeout(() => {
    analyzeVisibleContent();
    checkHealth();
  }, 500);
}, { passive: false });

// Analyze visible content with improved classification
function analyzeVisibleContent() {
  const posts = getVisiblePosts();
  
  posts.forEach(post => {
    if (post.dataset.analyzed) return;
    post.dataset.analyzed = 'true';
    
    const text = post.innerText || post.textContent;
    const sentiment = analyzeSentiment(text);
    
    sessionData.postsViewed++;
    
    // More nuanced threshold: only count if sentiment is clear
    if (sentiment < -0.5) {
      sessionData.negativeCount++;
      // Visual indicator (optional)
      post.style.borderLeft = '3px solid rgba(231, 76, 60, 0.3)';
    } else if (sentiment > 0.5) {
      sessionData.positiveCount++;
      // Visual indicator (optional)
      post.style.borderLeft = '3px solid rgba(39, 174, 96, 0.3)';
    }
    
    // Store sentiment for debugging
    post.dataset.sentiment = sentiment.toFixed(2);
  });
  
  // Save data
  chrome.storage.local.set({ sessionData });
}

// Block scrolling functionality
let scrollBlocked = false;

function blockScrolling() {
  scrollBlocked = true;
  document.body.style.overflow = 'hidden';
  document.documentElement.style.overflow = 'hidden';
}

function unblockScrolling() {
  scrollBlocked = false;
  document.body.style.overflow = '';
  document.documentElement.style.overflow = '';
}

// Create modal overlay
function showWarningModal(type, title, message, stats) {
  // Remove existing modal if any
  const existing = document.getElementById('smhm-modal');
  if (existing) existing.remove();
  
  // Block scrolling
  blockScrolling();
  
  // Create modal
  const modal = document.createElement('div');
  modal.id = 'smhm-modal';
  modal.innerHTML = `
    <div class="smhm-overlay">
      <div class="smhm-modal-content">
        <div class="smhm-icon">${type === 'negativity' ? '!!!!' : type === 'scrolling' ? '⏰' : '🌀'}</div>
        <h2 class="smhm-title">${title}</h2>
        <p class="smhm-message">${message}</p>
        <div class="smhm-stats">
          <div class="smhm-stat-item">
            <span class="smhm-stat-label">Time spent:</span>
            <span class="smhm-stat-value">${stats.time} minutes</span>
          </div>
          <div class="smhm-stat-item">
            <span class="smhm-stat-label">Posts viewed:</span>
            <span class="smhm-stat-value">${stats.posts}</span>
          </div>
          <div class="smhm-stat-item">
            <span class="smhm-stat-label">Scroll count:</span>
            <span class="smhm-stat-value">${stats.scrolls}</span>
          </div>
          ${type === 'negativity' ? `
          <div class="smhm-stat-item smhm-negative">
            <span class="smhm-stat-label">Negative content:</span>
            <span class="smhm-stat-value">${stats.negativePercent}%</span>
          </div>
          ` : ''}
        </div>
        <div class="smhm-confirm-section">
          <p class="smhm-confirm-prompt">Type "I understand" to continue:</p>
          <input type="text" class="smhm-input" id="smhm-confirm-input" placeholder="I understand">
          <button class="smhm-button" id="smhm-confirm-btn" disabled>Continue Scrolling</button>
          <button class="smhm-button-secondary" id="smhm-break-btn">Take a Break</button>
        </div>
      </div>
    </div>
  `;
  
  // Add styles
  const style = document.createElement('style');
  style.textContent = `
    .smhm-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.85);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 999999;
      backdrop-filter: blur(5px);
    }
    .smhm-modal-content {
      background: white;
      border-radius: 16px;
      padding: 40px;
      max-width: 500px;
      width: 90%;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
      animation: smhm-slideIn 0.3s ease-out;
    }
    @keyframes smhm-slideIn {
      from {
        opacity: 0;
        transform: translateY(-20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
    .smhm-icon {
      font-size: 64px;
      text-align: center;
      margin-bottom: 20px;
    }
    .smhm-title {
      font-size: 28px;
      font-weight: bold;
      color: #333;
      text-align: center;
      margin: 0 0 15px 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .smhm-message {
      font-size: 16px;
      color: #666;
      text-align: center;
      margin: 0 0 25px 0;
      line-height: 1.5;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .smhm-stats {
      background: #f8f9fa;
      border-radius: 12px;
      padding: 20px;
      margin-bottom: 25px;
    }
    .smhm-stat-item {
      display: flex;
      justify-content: space-between;
      padding: 8px 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .smhm-stat-label {
      color: #666;
      font-size: 14px;
    }
    .smhm-stat-value {
      color: #333;
      font-weight: bold;
      font-size: 16px;
    }
    .smhm-negative .smhm-stat-value {
      color: #e74c3c;
    }
    .smhm-confirm-section {
      text-align: center;
    }
    .smhm-confirm-prompt {
      font-size: 14px;
      color: #666;
      margin: 0 0 10px 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .smhm-input {
      width: 100%;
      padding: 12px;
      border: 2px solid #ddd;
      border-radius: 8px;
      font-size: 16px;
      margin-bottom: 15px;
      box-sizing: border-box;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      transition: border-color 0.3s;
    }
    .smhm-input:focus {
      outline: none;
      border-color: #3498db;
    }
    .smhm-button {
      width: 100%;
      padding: 14px;
      background: #3498db;
      color: white;
      border: none;
      border-radius: 8px;
      font-size: 16px;
      font-weight: bold;
      cursor: pointer;
      margin-bottom: 10px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      transition: background 0.3s;
    }
    .smhm-button:hover:not(:disabled) {
      background: #2980b9;
    }
    .smhm-button:disabled {
      background: #bdc3c7;
      cursor: not-allowed;
    }
    .smhm-button-secondary {
      width: 100%;
      padding: 14px;
      background: transparent;
      color: #7f8c8d;
      border: 2px solid #bdc3c7;
      border-radius: 8px;
      font-size: 16px;
      font-weight: bold;
      cursor: pointer;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      transition: all 0.3s;
    }
    .smhm-button-secondary:hover {
      background: #ecf0f1;
      border-color: #95a5a6;
    }
  `;
  
  modal.appendChild(style);
  document.body.appendChild(modal);
  
  // Handle input validation
  const input = document.getElementById('smhm-confirm-input');
  const confirmBtn = document.getElementById('smhm-confirm-btn');
  
  input.addEventListener('input', (e) => {
    const value = e.target.value.toLowerCase().trim();
    confirmBtn.disabled = value !== 'i understand';
  });
  
  input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !confirmBtn.disabled) {
      confirmBtn.click();
    }
  });
  
  // Handle confirm
  confirmBtn.addEventListener('click', () => {
    modal.remove();
    unblockScrolling();
    sessionData.warningsShown[type] = true;
    chrome.storage.local.set({ sessionData });
  });
  
  // Handle take a break
  document.getElementById('smhm-break-btn').addEventListener('click', () => {
    modal.remove();
    unblockScrolling();
    // Close the tab or redirect to a calming page
    window.location.href = 'about:blank';
  });
  
  // Focus input
  setTimeout(() => input.focus(), 100);
}

// Check health metrics and show blocking modal if needed
function checkHealth() {
  const timeSpent = (Date.now() - sessionData.sessionStart) / 1000 / 60; // minutes
  const negativeRatio = sessionData.negativeCount / Math.max(sessionData.postsViewed, 1);
  const scrollRate = sessionData.scrollCount / Math.max(timeSpent, 1);
  
  const stats = {
    time: Math.round(timeSpent),
    posts: sessionData.postsViewed,
    scrolls: sessionData.scrollCount,
    negativePercent: Math.round(negativeRatio * 100)
  };
  
  // Check for doom scrolling (very high scroll rate)
  if (scrollRate > 20 && sessionData.scrollCount > 150 && !sessionData.warningsShown.doomScrolling) {
    showWarningModal(
      'doomScrolling',
      'Doom Scrolling Detected',
      'You\'re scrolling extremely fast without engaging. This behavior can increase anxiety and reduce well-being.',
      stats
    );
    return;
  }
  
  // Check for excessive scrolling
  if (timeSpent > 15 && sessionData.scrollCount > 200 && !sessionData.warningsShown.scrolling) {
    showWarningModal(
      'scrolling',
      'Excessive Scrolling Alert',
      'You\'ve been scrolling for over 15 minutes with 200+ scrolls. Consider taking a break to protect your mental health.',
      stats
    );
    return;
  }
  
  // Check for high negativity
  if (sessionData.postsViewed > 30 && negativeRatio > 0.5 && !sessionData.warningsShown.negativity) {
    showWarningModal(
      'negativity',
      'High Negativity Detected',
      'Over 50% of the content you\'ve viewed is negative. Continuous exposure to negative content can affect your mood and mental health.',
      stats
    );
    return;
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