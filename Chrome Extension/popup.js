// popup.js - Beautiful UI with full email functionality
console.log('=== POPUP SCRIPT STARTED ===');

// const OPENAI_API_KEY = '';

document.addEventListener('DOMContentLoaded', function() {
  console.log('=== DOM LOADED ===');
  
  const loadEmailsBtn = document.getElementById('load-emails-btn');
  const testBtn = document.getElementById('test-btn');
  const status = document.getElementById('status');
  const emailCount = document.getElementById('email-count');
  const emailsList = document.getElementById('emails-list');
  
  if (!loadEmailsBtn || !testBtn || !status || !emailsList) {
    console.error('=== REQUIRED ELEMENTS NOT FOUND ===');
    return;
  }
  
  console.log('=== ELEMENTS FOUND ===');
  
  // Initialize status
  updateStatus('Gmail API Connected', 'success');
  
  // Test button functionality
  testBtn.addEventListener('click', async function() {
    console.log('=== TEST BUTTON CLICKED ===');
    updateStatus('Testing Gmail API connection...', 'loading');
    
    try {
      // First try to clear any existing token
      if (typeof removeAuthToken === 'function') {
        await removeAuthToken();
      }
      
      // Test Gmail API access with new token
      const token = await getAuthToken(true); // Force interactive auth
      const response = await fetch('https://www.googleapis.com/gmail/v1/users/me/profile', {
        headers: { Authorization: 'Bearer ' + token }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('=== GMAIL API TEST SUCCESS ===', data);
      updateStatus(`Connected to ${data.emailAddress}`, 'success');
    } catch (error) {
      console.error('=== GMAIL API TEST ERROR ===', error);
      updateStatus('Connection failed. Please re-authenticate.', 'error');
    }
  });
  
  // Load emails button
  loadEmailsBtn.addEventListener('click', function() {
    console.log('=== LOAD EMAILS BUTTON CLICKED ===');
    loadEmails();
  });
  
  // Update status with different styles
  function updateStatus(message, type = 'success') {
    status.textContent = message;
    status.className = `status-${type}`;
    
    if (type === 'success') {
      status.innerHTML = `<span style="color: #27ae60;">✓ ${message}</span>`;
    } else if (type === 'error') {
      status.innerHTML = `<span style="color: #e74c3c;">✗ ${message}</span>`;
    } else if (type === 'loading') {
      status.innerHTML = `<span style="color: #f39c12;">⏳ ${message}</span>`;
    }
  }
  
  // Load unread emails
  async function loadEmails() {
    try {
      updateStatus('Loading unread emails...', 'loading');
      emailsList.innerHTML = '<div class="loading">Fetching emails...</div>';
      
      const token = await getAuthToken(true); // Force interactive auth if needed
      const messages = await fetchUnreadMessages(token);
      
      if (messages.length === 0) {
        emailsList.innerHTML = '<div class="no-emails">No unread emails found!</div>';
        updateStatus('No unread emails found', 'success');
        emailCount.style.display = 'none';
        return;
      }
      
      console.log(`=== FOUND ${messages.length} UNREAD EMAILS ===`);
      updateStatus(`Found ${messages.length} unread emails`, 'success');
      
      // Show email count
      emailCount.textContent = `${messages.length} unread emails`;
      emailCount.style.display = 'inline-block';
      
      // Clear loading message
      emailsList.innerHTML = '';
      
      // Create email cards
      for (const email of messages) {
        const card = await createEmailCard(email);
        emailsList.appendChild(card);
      }
      
    } catch (error) {
      console.error('=== LOAD EMAILS ERROR ===', error);
      updateStatus('Failed to load emails: ' + error.message, 'error');
      emailsList.innerHTML = '<div class="no-emails">Failed to load emails</div>';
      emailCount.style.display = 'none';
    }
  }
  
  // Create email card with AI reply
  async function createEmailCard(email) {
    console.log('=== CREATING EMAIL CARD ===', email.id);
    
    const card = document.createElement('div');
    card.className = 'email-card';
    
    // Email header
    const from = document.createElement('div');
    from.className = 'email-from';
    from.textContent = email.from;
    
    const subject = document.createElement('div');
    subject.className = 'email-subject';
    subject.textContent = email.subject || '(No Subject)';
    
    const body = document.createElement('div');
    body.className = 'email-body';
    body.textContent = email.body || email.snippet || '';
    
    // Reply section
    const replySection = document.createElement('div');
    replySection.className = 'reply-section';
    
    const replyTextarea = document.createElement('textarea');
    replyTextarea.className = 'reply-textarea';
    replyTextarea.placeholder = '🤖 Generating AI reply...';
    
    const sendBtn = document.createElement('button');
    sendBtn.className = 'send-btn';
    sendBtn.textContent = '📤 Send Reply';
    sendBtn.disabled = true;
    
    // Generate AI reply
    try {
      console.log('=== GENERATING AI REPLY ===');
      const aiReply = await generateAIReply(email);
      replyTextarea.value = aiReply;
      replyTextarea.placeholder = '✏️ Edit your reply here...';
      sendBtn.disabled = false;
    } catch (error) {
      console.error('=== AI REPLY GENERATION FAILED ===', error);
      replyTextarea.value = '[Failed to generate AI reply]';
      replyTextarea.placeholder = '❌ AI reply generation failed';
      sendBtn.disabled = true;
    }
    
    // Send reply handler
    sendBtn.addEventListener('click', async function() {
      try {
        sendBtn.disabled = true;
        sendBtn.textContent = '📤 Sending...';
        
        const replyText = replyTextarea.value.trim();
        if (!replyText) throw new Error('Reply cannot be empty');
        
        const token = await getAuthToken(false);
        await sendReply(token, email.threadId, email.from, email.subject, replyText);
        await markMessageAsRead(token, email.id);
        
        // Remove card with animation
        card.style.transform = 'translateX(-100%)';
        card.style.opacity = '0';
        setTimeout(() => card.remove(), 300);
        
        // Update email count
        const remainingEmails = emailsList.children.length - 1;
        if (remainingEmails === 0) {
          emailsList.innerHTML = '<div class="no-emails">All emails processed!</div>';
          emailCount.style.display = 'none';
        } else {
          emailCount.textContent = `${remainingEmails} unread emails`;
        }
        
        updateStatus('Reply sent successfully!', 'success');
        
      } catch (error) {
        console.error('=== SEND REPLY ERROR ===', error);
        updateStatus('Failed to send reply: ' + error.message, 'error');
        sendBtn.disabled = false;
        sendBtn.textContent = '📤 Send Reply';
      }
    });
    
    // Assemble card
    replySection.appendChild(replyTextarea);
    replySection.appendChild(sendBtn);
    
    card.appendChild(from);
    card.appendChild(subject);
    card.appendChild(body);
    card.appendChild(replySection);
    
    return card;
  }
  
  console.log('=== EVENT LISTENERS ADDED ===');
});

// Generate AI reply using OpenAI API
async function generateAIReply(email) {
  console.log('=== GENERATING AI REPLY FOR EMAIL ===', email.id);
  
  const prompt = `You are an email assistant. Write a concise, professional reply to the following email:

From: ${email.from}
Subject: ${email.subject}

${email.body || email.snippet}

Reply:`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + OPENAI_API_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'gpt-4',
      messages: [
        { role: 'system', content: 'You are a helpful email assistant. Write concise, professional replies.' },
        { role: 'user', content: prompt }
      ],
      max_tokens: 200,
      temperature: 0.7
    })
  });
  
  if (!response.ok) {
    throw new Error('OpenAI API error: ' + response.status);
  }
  
  const data = await response.json();
  return data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content
    ? data.choices[0].message.content.trim()
    : '[No reply generated]';
}

console.log('=== POPUP SCRIPT LOADED ===');
