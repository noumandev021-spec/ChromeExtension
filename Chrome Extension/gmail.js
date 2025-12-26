// gmail.js
// Handles Gmail API interactions: fetch unread, send reply, mark as read

// Fetch unread messages from Gmail inbox
async function fetchUnreadMessages(token) {
  console.log('Fetching unread messages...');
  try {
  // List unread messages in INBOX
  const listUrl = 'https://www.googleapis.com/gmail/v1/users/me/messages?q=is:unread+in:inbox&maxResults=10';
    console.log('Fetching message list from:', listUrl);
    
  const listRes = await fetch(listUrl, {
    headers: { Authorization: 'Bearer ' + token }
  });
    
    if (!listRes.ok) {
      const errorText = await listRes.text();
      console.error('Gmail API list error:', listRes.status, errorText);
      throw new Error(`Failed to list messages: ${listRes.status} ${errorText}`);
    }
    
  const listData = await listRes.json();
    console.log('Message list response:', listData);
    
    if (!listData.messages || listData.messages.length === 0) {
      console.log('No unread messages found');
      return [];
    }

    console.log(`Found ${listData.messages.length} unread messages`);

  // Fetch details for each message
    const details = await Promise.all(listData.messages.map(async (msg, index) => {
      console.log(`Fetching details for message ${index + 1}/${listData.messages.length}: ${msg.id}`);
    const msgUrl = `https://www.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=full`;
    const msgRes = await fetch(msgUrl, {
      headers: { Authorization: 'Bearer ' + token }
    });
      if (!msgRes.ok) {
        const errorText = await msgRes.text();
        console.error(`Failed to fetch message ${msg.id}:`, msgRes.status, errorText);
        return null;
      }
    const msgData = await msgRes.json();

    // Parse headers
    const headers = {};
    (msgData.payload.headers || []).forEach(h => {
      headers[h.name.toLowerCase()] = h.value;
    });

    // Get body snippet (prefer plain text)
    let body = '';
    function getBody(payload) {
      if (payload.parts) {
        for (const part of payload.parts) {
          if (part.mimeType === 'text/plain' && part.body && part.body.data) {
            return atob(part.body.data.replace(/-/g, '+').replace(/_/g, '/'));
          }
        }
        // Fallback: first part
        return getBody(payload.parts[0]);
      } else if (payload.body && payload.body.data) {
        return atob(payload.body.data.replace(/-/g, '+').replace(/_/g, '/'));
      }
      return '';
    }
    body = getBody(msgData.payload) || msgData.snippet || '';

    return {
      id: msgData.id,
      threadId: msgData.threadId,
      from: headers['from'] || '',
      to: headers['to'] || '',
      subject: headers['subject'] || '',
      date: headers['date'] || '',
      body: body,
      snippet: msgData.snippet || ''
    };
  }));

  // Filter out failed fetches
    const validMessages = details.filter(Boolean);
    console.log(`Successfully fetched ${validMessages.length} message details`);
    return validMessages;
  } catch (error) {
    console.error('Error in fetchUnreadMessages:', error.message || error);
    throw error;
  }
}

// Mark a message as read
async function markMessageAsRead(token, messageId) {
  console.log(`Marking message ${messageId} as read`);
  const url = `https://www.googleapis.com/gmail/v1/users/me/messages/${messageId}/modify`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ removeLabelIds: ['UNREAD'] })
  });
  if (!res.ok) {
    const errorText = await res.text();
    console.error('Failed to mark as read:', res.status, errorText);
    throw new Error(`Failed to mark as read: ${res.status} ${errorText}`);
  }
  console.log(`Message ${messageId} marked as read successfully`);
}

// Send a reply to a message thread
async function sendReply(token, threadId, to, subject, body) {
  console.log(`Sending reply to thread ${threadId}`);
  // Construct RFC 5322 email
  const message =
    `To: ${to}\r\n` +
    `Subject: Re: ${subject}\r\n` +
    `In-Reply-To: ${threadId}\r\n` +
    `References: ${threadId}\r\n` +
    `Content-Type: text/plain; charset="UTF-8"\r\n\r\n` +
    body;

  const encodedMessage = btoa(unescape(encodeURIComponent(message)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  const url = 'https://www.googleapis.com/gmail/v1/users/me/messages/send';
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      raw: encodedMessage,
      threadId: threadId
    })
  });
  if (!res.ok) {
    const errorText = await res.text();
    console.error('Failed to send reply:', res.status, errorText);
    throw new Error(`Failed to send reply: ${res.status} ${errorText}`);
  }
  console.log(`Reply sent successfully to thread ${threadId}`);
}

// Export functions for use in background.js and popup.js
// For popup context, make functions available on window if it exists
if (typeof window !== 'undefined') {
window.fetchUnreadMessages = fetchUnreadMessages;
window.markMessageAsRead = markMessageAsRead;
window.sendReply = sendReply;
}
