/**
 * Content script for extracting chat messages from Google Gemini
 */

console.log('LLM Chat Switcher: Gemini content script loaded');

/**
 * Determines the role of a message element using multiple detection strategies
 * @param {Element} element - The message element
 * @returns {string} 'user' or 'assistant'
 */
function detectGeminiRole(element) {
  // Strategy 1: Check for data attributes
  const testId = element.getAttribute('data-test-id');
  if (testId) {
    if (testId.includes('user') || testId.includes('query')) return 'user';
    if (testId.includes('model') || testId.includes('response')) return 'assistant';
  }

  // Strategy 2: Check class names
  const classes = element.className || '';
  if (classes.includes('user-query') || classes.includes('user-message')) return 'user';
  if (classes.includes('model-response') || classes.includes('model-message')) return 'assistant';

  // Strategy 3: Check for Gemini-specific patterns
  // Gemini often uses specific container classes
  if (element.closest('[class*="user"]') || element.closest('[data-role="user"]')) return 'user';
  if (element.closest('[class*="model"]') || element.closest('[data-role="model"]')) return 'assistant';

  // Strategy 4: Check text alignment and positioning
  const computedStyle = window.getComputedStyle(element);
  const textAlign = computedStyle.textAlign;
  const justifyContent = computedStyle.justifyContent;

  // User messages typically right-aligned in Gemini
  if (textAlign === 'right' || justifyContent === 'flex-end') return 'user';
  if (textAlign === 'left' || justifyContent === 'flex-start') return 'assistant';

  // Strategy 5: Check parent container
  const parent = element.parentElement;
  if (parent) {
    const parentClasses = parent.className || '';
    if (parentClasses.includes('user')) return 'user';
    if (parentClasses.includes('model') || parentClasses.includes('assistant')) return 'assistant';

    // Check parent alignment
    const parentStyle = window.getComputedStyle(parent);
    if (parentStyle.justifyContent === 'flex-end') return 'user';
    if (parentStyle.justifyContent === 'flex-start') return 'assistant';
  }

  // Strategy 6: Check for avatar/icon indicators
  const hasUserIcon = element.querySelector('[alt*="user" i], [aria-label*="user" i]');
  const hasModelIcon = element.querySelector('[alt*="gemini" i], [alt*="model" i], [aria-label*="gemini" i]');

  if (hasUserIcon) return 'user';
  if (hasModelIcon) return 'assistant';

  // Strategy 7: Check background color
  const bgColor = computedStyle.backgroundColor;
  // Gemini often uses different backgrounds for user vs model
  if (bgColor && bgColor !== 'rgba(0, 0, 0, 0)' && bgColor !== 'transparent') {
    // User messages often have a colored background
    return 'user';
  }

  // Default to assistant
  return 'assistant';
}

/**
 * Removes "Show thinking" sections from extracted content
 * @param {string} content - The content to clean
 * @returns {string} Content without show thinking sections
 */
function removeShowThinking(content) {
  if (!content) return content;
  
  // Remove "Show thinking" / "Hide thinking" header and everything after it until a natural break
  let cleaned = content.replace(/(?:Show thinking|Hide thinking)[\s\S]*$/i, '').trim();
  
  return cleaned;
}

/**
 * Extracts all chat messages from the current Gemini conversation
 * @returns {Array} Array of message objects
 */
function extractGeminiMessages() {
  const messages = [];
  const seenContent = new Set();

  console.log('Starting Gemini message extraction...');

  // URL-based detection: Check if we're on a conversation page
  const pathParts = window.location.pathname.split('/').filter(p => p);
  const isConversationPage = pathParts.length >= 2 && pathParts[0] === 'app' && pathParts[1] && pathParts[1].length > 0;

  if (!isConversationPage) {
    console.log('Not on a conversation page - returning empty');
    return messages;
  }

  console.log('On conversation page, extracting messages...');

  // Method 1: Find conversation-turn elements
  const turns = document.querySelectorAll('conversation-turn');
  console.log(`Method 1: Found ${turns.length} conversation turns`);

  if (turns.length > 0) {
    turns.forEach((turn, index) => {
      // Determine role
      const isUser = turn.querySelector('[class*="query"]') ||
                     turn.querySelector('user-query') ||
                     turn.classList.contains('user-turn');
      const role = isUser ? 'user' : 'assistant';

      // Find the content element
      let contentElement = turn;
      if (role === 'assistant') {
        const responseEl = turn.querySelector('model-response message-content') ||
                          turn.querySelector('message-content') ||
                          turn.querySelector('[class*="response-content"]');
        if (responseEl) contentElement = responseEl;
      } else {
        const queryEl = turn.querySelector('[class*="query-content"]') ||
                       turn.querySelector('user-query') ||
                       turn.querySelector('[class*="query-text"]');
        if (queryEl) contentElement = queryEl;
      }

      let content = cleanText(extractTextWithLineBreaks(contentElement));
      
      // Remove "show thinking" sections for assistant messages only
      if (role === 'assistant') {
        content = removeShowThinking(content);
      }

      if (content && content.length > 0 && !seenContent.has(content)) {
        seenContent.add(content);
        messages.push({ role, content, timestamp: null });
        console.log(`Turn ${index + 1}: ${role} (${content.length} chars)`);
      }
    });
  }

  // Method 2: Fallback - look for query-content and response-content directly
  if (messages.length === 0) {
    console.log('Method 1 found nothing, trying direct query/response selectors...');

    const queryElements = document.querySelectorAll('[class*="query-content"], [class*="query-text"], user-query');
    const responseElements = document.querySelectorAll('[class*="response-content"], [class*="model-response"], model-response message-content');

    console.log(`Found ${queryElements.length} queries, ${responseElements.length} responses`);

    // Combine and sort by DOM order
    const allElements = [];
    queryElements.forEach(el => allElements.push({ el, role: 'user' }));
    responseElements.forEach(el => allElements.push({ el, role: 'assistant' }));

    allElements.sort((a, b) => {
      return a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });

    allElements.forEach(({ el, role }) => {
      let content = cleanText(extractTextWithLineBreaks(el));
      
      // Remove "show thinking" sections for assistant messages only
      if (role === 'assistant') {
        content = removeShowThinking(content);
      }
      
      if (content && content.length > 0 && !seenContent.has(content)) {
        seenContent.add(content);
        messages.push({ role, content, timestamp: null });
      }
    });
  }

  // Method 3: Last resort fallback
  if (messages.length === 0) {
    console.log('Method 2 found nothing, trying message-content elements...');

    const messageContents = document.querySelectorAll('message-content');
    console.log(`Found ${messageContents.length} message-content elements`);

    messageContents.forEach((el, index) => {
      const role = detectGeminiRole(el);
      let content = cleanText(extractTextWithLineBreaks(el));

      // Remove "show thinking" sections for assistant messages only
      if (role === 'assistant') {
        content = removeShowThinking(content);
      }

      if (content && content.length > 0 && !seenContent.has(content)) {
        seenContent.add(content);
        messages.push({ role, content, timestamp: null });
      }
    });
  }

  // Method 4: Generic fallback - look for any message-like containers
  if (messages.length === 0) {
    console.log('Method 3 found nothing, trying generic message containers...');
    
    const potentialContainers = document.querySelectorAll(
      'div[role="article"], div[class*="message"], div[class*="turn"], div[class*="query"], div[class*="response"]'
    );
    console.log(`Found ${potentialContainers.length} potential message containers`);

    potentialContainers.forEach((element, index) => {
      // Skip if already processed
      if (element.querySelector('conversation-turn') || element.querySelector('message-content')) {
        return;
      }

      const role = detectGeminiRole(element);
      let content = cleanText(extractTextWithLineBreaks(element));

      // Remove "show thinking" sections for assistant messages only
      if (role === 'assistant') {
        content = removeShowThinking(content);
      }

      if (content && content.length > 0 && !seenContent.has(content)) {
        seenContent.add(content);
        messages.push({ role, content, timestamp: null });
        console.log(`Container ${index + 1}: ${role} (${content.length} chars)`);
      }
    });
  }

  console.log(`Total messages extracted: ${messages.length}`);
  return messages;
}

/**
 * Handles message extraction request from popup
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extractChat') {
    try {
      const messages = extractGeminiMessages();
      const structuredData = structureChatData(messages);

      sendResponse({
        success: true,
        data: structuredData
      });
    } catch (error) {
      console.error('Error extracting Gemini messages:', error);
      sendResponse({
        success: false,
        error: error.message
      });
    }
  }

  return true; // Keep the message channel open for async response
});

/**
 * Attempt to find the chat input on Gemini pages and paste text, then send.
 * This tries multiple selector strategies to be resilient to UI changes.
 */
function findChatInput() {
  // Common editable inputs
  const selectors = [
    'textarea',
    'input[role="textbox"]',
    'div[contenteditable="true"]',
    'div[role="textbox"][contenteditable="true"]'
  ];

  for (const s of selectors) {
    const el = document.querySelector(s);
    if (el) return el;
  }

  // Try some Gemini-specific attempts
  const candidate = document.querySelector('[data-testid*="composer"], [aria-label*="New chat"], [aria-label*="Message"]');
  if (candidate) return candidate;

  return null;
}

function setInputValue(el, text) {
  if (!el) return false;
  console.debug('gemini: setInputValue called, element:', el && el.tagName, 'text length:', text && text.length);

  if (el.tagName.toLowerCase() === 'textarea' || el.tagName.toLowerCase() === 'input') {
    el.focus();
    el.value = text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    try { el.selectionStart = el.selectionEnd = el.value.length; } catch (e) {}
    return true;
  }

  if (el.getAttribute && el.getAttribute('contenteditable') === 'true') {
    // For rich editors, set innerText and dispatch input
    el.focus();
    // Try to mimic paste: set innerText and fire paste/input events
    try {
      el.innerText = text;
    } catch (e) {
      el.textContent = text;
    }

    // Dispatch events that frameworks listen to
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    try {
      const pasteEvent = new Event('paste', { bubbles: true });
      el.dispatchEvent(pasteEvent);
    } catch (e) {}

    // Some apps react to key events; give them a small nudge
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
    el.dispatchEvent(new KeyboardEvent('keyup', { key: 'a', bubbles: true }));

    // Try execCommand as a fallback for some editors
    try {
      document.execCommand && document.execCommand('insertText', false, text);
    } catch (e) {}

    return true;
  }

  // fallback: try setting textContent
  try {
    el.textContent = text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    console.debug('gemini: setInputValue used fallback textContent');
    return true;
  } catch (e) {
    return false;
  }
}


function triggerSend(el) {
  console.debug('gemini: triggerSend called for element', el && el.tagName);

  // Helper to dispatch keyboard event sequence
  function dispatchKeySequence(key, opts = {}) {
    try {
      el.dispatchEvent(new KeyboardEvent('keydown', Object.assign({ key, code: key, bubbles: true }, opts)));
      el.dispatchEvent(new KeyboardEvent('keypress', Object.assign({ key, code: key, bubbles: true }, opts)));
      el.dispatchEvent(new KeyboardEvent('keyup', Object.assign({ key, code: key, bubbles: true }, opts)));
      return true;
    } catch (e) {
      return false;
    }
  }

  // 1) Enter
  if (dispatchKeySequence('Enter')) console.debug('gemini: dispatched Enter sequence');

  // 2) Ctrl+Enter
  if (dispatchKeySequence('Enter', { ctrlKey: true })) console.debug('gemini: dispatched Ctrl+Enter sequence');

  // 3) try execCommand 'insertLineBreak' then Enter
  try { document.execCommand && document.execCommand('insertLineBreak'); } catch (e) {}

  // 4) click candidate send buttons by label/testid
  const sendSelectors = [
    'button[aria-label*="Send"]',
    'button[aria-label*="send"]',
    'button[data-testid*="send"]',
    'button[type="submit"]'
  ];

  for (const s of sendSelectors) {
    const nodes = Array.from(document.querySelectorAll(s));
    for (const btn of nodes) {
      try {
        const label = (btn.getAttribute('aria-label') || btn.innerText || '').trim().toLowerCase();
        if (label && (label.includes('send') || label.includes('submit') || label === 'send' || label.includes('message'))) {
          console.debug('gemini: clicking send button with label', label);
          btn.click();
          return true;
        }
      } catch (e) {}
    }
  }

  // 5) click visible buttons with 'send' text
  const allButtons = Array.from(document.querySelectorAll('button, [role="button"]'));
  for (const b of allButtons) {
    try {
      const txt = (b.innerText || b.getAttribute('aria-label') || '').trim().toLowerCase();
      if (txt && (txt.includes('send') || txt.includes('submit') || txt.includes('message') || txt === '↵')) {
        console.debug('gemini: clicking generic button with text', txt);
        b.click();
        return true;
      }
    } catch (e) {}
  }

  // 6) try to submit nearest form
  try {
    const form = el.closest('form');
    if (form && typeof form.submit === 'function') {
      console.debug('gemini: submitting form');
      form.submit();
      return true;
    }
  } catch (e) {}

  console.debug('gemini: triggerSend exhausted all attempts');
  return false;
}

/**
 * Find a send button near the input element by searching up the DOM tree
 * and looking for buttons or elements that look like send controls.
 */
function findSendButtonNear(el) {
  if (!el) return null;

  let node = el;
  for (let depth = 0; depth < 6 && node; depth++) {
    // search this subtree for candidate buttons
    const candidates = Array.from(node.querySelectorAll('button, [role="button"], svg'));
    for (const c of candidates) {
      try {
        const txt = (c.innerText || c.getAttribute && (c.getAttribute('aria-label') || '') || '').trim().toLowerCase();
        if (txt && (txt.includes('send') || txt.includes('submit') || txt.includes('message') || txt.includes('reply'))) return c;
        // sometimes the button is an icon with title or aria-label on parent
        const title = (c.getAttribute && (c.getAttribute('title') || '')) || '';
        if (title && (title.toLowerCase().includes('send') || title.toLowerCase().includes('submit'))) return c;
      } catch (e) {}
    }

    // also look for clickable spans or divs with role button
    const extras = Array.from(node.querySelectorAll('div[role="button"], span[role="button"]'));
    for (const ex of extras) {
      try {
        const t = (ex.innerText || ex.getAttribute && (ex.getAttribute('aria-label') || '') || '').trim().toLowerCase();
        if (t && (t.includes('send') || t.includes('submit') || t.includes('message'))) return ex;
      } catch (e) {}
    }

    node = node.parentElement;
  }

  return null;
}

/**
 * Attempt to send the input using local send button first, then fall back
 * to global strategies. Retry a few times if needed.
 */
function attemptSendWithRetries(inputEl, maxAttempts = 6) {
  return new Promise((resolve) => {
    let attempts = 0;

    const tryOnce = () => {
      attempts += 1;
      console.debug('gemini: attemptSendWithRetries try', attempts);

      // 1) try button near input
      const near = findSendButtonNear(inputEl);
      if (near) {
        try {
          console.debug('gemini: clicking near send button', near);
          near.click();
          return resolve(true);
        } catch (e) {
          console.debug('gemini: click near button failed', e);
        }
      }

      // 2) try triggerSend (global strategies)
      try {
        const sent = triggerSend(inputEl);
        if (sent) return resolve(true);
      } catch (e) {
        console.debug('gemini: triggerSend threw', e);
      }

      // 3) if still not sent, try focusing and sending keyboard events again
      try {
        inputEl.focus && inputEl.focus();
        dispatchSyntheticEnter(inputEl);
      } catch (e) {}

      if (attempts >= maxAttempts) {
        console.debug('gemini: attemptSendWithRetries exhausted');
        return resolve(false);
      }

      // Exponential backoff for retries
      const delay = 200 * Math.pow(2, attempts - 1);
      setTimeout(tryOnce, delay);
    };

    // helper to dispatch Enter key sequences directly on input
    function dispatchSyntheticEnter(el) {
      try {
        el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }));
        el.dispatchEvent(new KeyboardEvent('keypress', { key: 'Enter', code: 'Enter', bubbles: true }));
        el.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', bubbles: true }));
      } catch (e) {}
    }

    // start first attempt
    setTimeout(tryOnce, 50);
  });
}

function clearPendingConversation() {
  try {
    chrome.storage.local.remove('pendingConversation');
  } catch (e) {
    // ignore
  }
}

function tryInjectPendingConversation() {
  try {
    chrome.storage.local.get(['pendingConversation'], (res) => {
      const pending = res && res.pendingConversation;
      console.debug('gemini: storage.get pendingConversation ->', !!pending);
      if (!pending) return;

      // If platform exists, ensure it matches Gemini (allow 'gemini' or 'google' etc.)
      const platform = (pending.platform || '').toLowerCase();
      if (platform && !platform.includes('gemini') && platform !== 'gemini') {
        console.debug('gemini: pendingConversation platform mismatch:', platform);
        return; // not for this page
      }

      // Only accept recent pending items (within 2 minutes)
      const now = Date.now();
      if (pending.timestamp && now - pending.timestamp > 1000 * 60 * 2) {
        console.debug('gemini: pendingConversation expired');
        clearPendingConversation();
        return;
      }

      const prompt = pending.prompt || (pending.data && JSON.stringify(pending.data, null, 2)) || '';
      if (!prompt) {
        console.debug('gemini: no prompt in pendingConversation');
        clearPendingConversation();
        return;
      }

      console.debug('gemini: prompt length', prompt.length);

      const input = findChatInput();

      console.debug('gemini: findChatInput ->', !!input, input);

      if (!input) {
        // If input not found yet, wait a bit and retry
        setTimeout(tryInjectPendingConversation, 500);
        return;
      }

      const ok = setInputValue(input, prompt);
      console.debug('gemini: setInputValue ok ->', ok);

      // Give the page a moment to process input, then attempt robust send with retries
      setTimeout(() => {
        attemptSendWithRetries(input, 6).then((sent) => {
          console.debug('gemini: attemptSendWithRetries result ->', sent);
          // Clear pending to avoid duplicate sends (either success or exhausted)
          clearPendingConversation();
        });
      }, 300);
    });
  } catch (e) {
    console.error('Error injecting pending conversation:', e);
  }
}

// Run on load
tryInjectPendingConversation();

// Also listen for storage changes (in case popup sets it after tab opens)
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.pendingConversation) {
    setTimeout(tryInjectPendingConversation, 100);
  }
});
