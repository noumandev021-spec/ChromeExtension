// oauth.js
// Handles OAuth2 authentication for Gmail API using chrome.identity API

const CLIENT_ID = '912096240420-1o4jqbufplso9jrp7i92g2kgs6aauvns.apps.googleusercontent.com'; // Your client ID
const SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.modify'
];
const REDIRECT_URI = chrome.identity.getRedirectURL('oauth2');

// Get a valid access token, triggering OAuth flow if needed
function getAuthToken(interactive = false) {
  return new Promise((resolve, reject) => {
    console.log(`Getting auth token (interactive: ${interactive})`);
    chrome.identity.getAuthToken({ interactive }, (token) => {
      if (chrome.runtime.lastError) {
        console.error('OAuth error:', chrome.runtime.lastError);
        reject(new Error(chrome.runtime.lastError.message || 'OAuth failed'));
      } else if (!token) {
        console.error('No token received');
        reject(new Error('No token received'));
      } else {
        console.log('Token received successfully');
        resolve(token);
      }
    });
  });
}

// Remove cached token (for logout or token reset)
function removeAuthToken() {
  return new Promise((resolve) => {
    console.log('Removing cached auth token');
    chrome.identity.getAuthToken({ interactive: false }, (token) => {
      if (token) {
        chrome.identity.removeCachedAuthToken({ token }, () => {
          console.log('Token removed from cache');
          resolve();
        });
      } else {
        console.log('No token to remove');
        resolve();
      }
    });
  });
}

// Export functions for use in background.js and popup.js
// (In Manifest V3, importScripts is used in background.js, so these are global)
// Note: In service workers, we don't use window object
// Functions are available globally when imported via importScripts
// For popup context, make functions available on window if it exists
if (typeof window !== 'undefined') {
window.getAuthToken = getAuthToken;
window.removeAuthToken = removeAuthToken;
}
