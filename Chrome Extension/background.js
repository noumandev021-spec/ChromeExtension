// background.js - Minimal working version
console.log('=== BACKGROUND SCRIPT LOADING ===');

// Import required modules with error handling
try {
importScripts('oauth.js', 'gmail.js');
  console.log('=== SCRIPTS IMPORTED SUCCESSFULLY ===');
} catch (error) {
  console.error('=== SCRIPT IMPORT ERROR ===', error);
}
 
// Configuration
const POLL_INTERVAL = 30000; // 30 seconds
let pollIntervalId = null;

// Initialize extension
chrome.runtime.onInstalled.addListener(() => {
  console.log('=== EXTENSION INSTALLED/UPDATED ===');
  updateBadge('!', '#FF0000');
});

// Check authentication status
async function checkAuthStatus() {
  try {
    console.log('=== CHECKING AUTH STATUS ===');
    if (typeof getAuthToken !== 'function') {
      console.error('=== getAuthToken function not available ===');
      updateBadge('!', '#FF0000');
      return;
    }
    
    const token = await getAuthToken(false);
    if (!token) {
      console.log('=== USER NOT AUTHENTICATED ===');
      updateBadge('!', '#FF0000');
    } else {
      console.log('=== USER AUTHENTICATED ===');
      updateBadge('✓', '#34A853');
    }
  } catch (error) {
    console.error('=== AUTH CHECK FAILED ===', error.message || error);
    updateBadge('!', '#FF0000');
  }
}

  // Update badge
function updateBadge(text = '', color = '#D93025') {
  try {
  chrome.action.setBadgeText({ text });
  if (text) {
    chrome.action.setBadgeBackgroundColor({ color });
  }
  } catch (error) {
    console.error('=== BADGE UPDATE ERROR ===', error);
  }
}

// Message handling
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('=== MESSAGE RECEIVED ===', request.type);
  
  switch (request.type) {
    case 'test':
      console.log('=== TEST MESSAGE RECEIVED ===');
      sendResponse({ status: 'Background script is working!' });
      break;
      
    case 'checkAuth':
      if (typeof getAuthToken === 'function') {
      getAuthToken(request.interactive)
        .then(token => sendResponse({ authenticated: !!token }))
        .catch(error => sendResponse({ error: error.message }));
      } else {
        sendResponse({ error: 'getAuthToken not available' });
      }
      return true;
  }
});

// Start initial check
console.log('=== STARTING INITIAL CHECK ===');
checkAuthStatus();