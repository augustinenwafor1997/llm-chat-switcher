/**
 * Content script for extracting chat messages from ChatGPT
 */

// Only log in development mode - use window object to prevent redeclaration
if (typeof window.LLM_CHATGPT_IS_DEV === 'undefined') {
  window.LLM_CHATGPT_IS_DEV = false;
}
const IS_DEV = window.LLM_CHATGPT_IS_DEV;
const debugLog = IS_DEV ? console.log : () => {};

debugLog('LLM Chat Switcher: ChatGPT content script loaded');

/**
 * Determines the role of a message element using multiple detection strategies
 * @param {Element} element - The message element
 * @returns {string} 'user' or 'assistant'
 */
function detectRole(element) {
  // Strategy 1: Check data-message-author-role attribute (on self or child)
  const authorRoleAttr = element.getAttribute('data-message-author-role');
  if (authorRoleAttr === 'user' || authorRoleAttr === 'assistant') {
    return authorRoleAttr;
  }

  const authorRole = element.querySelector('[data-message-author-role]');
  if (authorRole) {
    const role = authorRole.getAttribute('data-message-author-role');
    if (role === 'user' || role === 'assistant') {
      return role;
    }
  }

  // Strategy 2: Check data-testid attribute
  const testId = element.getAttribute('data-testid');
  if (testId) {
    if (testId.includes('user')) return 'user';
    if (testId.includes('assistant')) return 'assistant';
  }

  // Strategy 3: Check for specific ChatGPT class patterns
  const classes = element.className || '';
  if (classes.includes('user')) return 'user';
  if (classes.includes('assistant')) return 'assistant';

  // Strategy 4: Check text alignment (right = user, left/center = assistant)
  const computedStyle = window.getComputedStyle(element);
  const textAlign = computedStyle.textAlign;
  const justifyContent = computedStyle.justifyContent;

  if (textAlign === 'right' || justifyContent === 'flex-end') {
    return 'user';
  }

  // Strategy 5: Check parent structure for avatar indicators
  const hasUserAvatar = element.querySelector('img[alt*="user" i], img[alt*="you" i]');
  const hasAssistantAvatar = element.querySelector('img[alt*="assistant" i], img[alt*="chatgpt" i], img[alt*="gpt" i]');

  if (hasUserAvatar) return 'user';
  if (hasAssistantAvatar) return 'assistant';

  // Strategy 6: Check element position/order (ChatGPT typically alternates)
  // Look for positioning classes
  if (element.closest('[class*="justify-end"]') || element.closest('[class*="ml-auto"]')) {
    return 'user';
  }

  // Strategy 7: Check for agent-turn or user-turn in parent
  const parentTestId = element.parentElement?.getAttribute('data-testid') || '';
  if (parentTestId.includes('user')) return 'user';
  if (parentTestId.includes('assistant')) return 'assistant';

  // Default to assistant if can't determine (ChatGPT usually starts with assistant)
  return 'assistant';
}

/**
 * Extracts all chat messages from the current ChatGPT conversation
 * @returns {Array} Array of message objects
 */
function extractChatGPTMessages() {
  const messages = [];
  const seenContent = new Set();

  debugLog('Starting ChatGPT message extraction...');

  // URL-based detection: Check if we're on a conversation page
  const isConversationPage = window.location.pathname.includes('/c/') || window.location.pathname.match(/\/[a-f0-9-]{36}/i);

  if (!isConversationPage) {
    debugLog('Not on a conversation page - returning empty');
    return messages;
  }

  debugLog('On conversation page, extracting messages...');

  // Method 1: Find all message elements with role attribute (primary method)
  let messageElements = document.querySelectorAll('[data-message-author-role]');
  debugLog(`Method 1 (data-message-author-role): Found ${messageElements.length} messages`);

  if (messageElements.length > 0) {
    messageElements.forEach((element, index) => {
      const role = element.getAttribute('data-message-author-role');

      // Try multiple selectors for content container
      let content = '';
      const contentSelectors = [
        '.whitespace-pre-wrap',
        '.markdown',
        '[class*="prose"]',
        '[role="article"]'
      ];

      for (const selector of contentSelectors) {
        const container = element.querySelector(selector);
        if (container) {
          content = cleanText(extractTextWithLineBreaks(container));
          if (content.length > 0) break;
        }
      }

      // Fallback: extract from entire element if no specific container found
      if (!content) {
        content = cleanText(extractTextWithLineBreaks(element));
      }

      if (content && content.length > 0 && !seenContent.has(content)) {
        seenContent.add(content);
        messages.push({
          role: role === 'user' ? 'user' : 'assistant',
          content: content,
          timestamp: null
        });
        debugLog(`Message ${index + 1}: ${role} (${content.length} chars)`);
      }
    });
  }

  // Method 2: Fallback - use conversation-turn testid
  if (messages.length === 0) {
    debugLog('Method 1 found nothing, trying conversation-turn...');
    messageElements = document.querySelectorAll('[data-testid^="conversation-turn-"]');
    debugLog(`Found ${messageElements.length} conversation turns`);

    messageElements.forEach((element, index) => {
      const role = detectRole(element);
      
      let content = '';
      const contentSelectors = [
        '.whitespace-pre-wrap',
        '.markdown',
        '[class*="prose"]',
        '[role="article"]'
      ];

      for (const selector of contentSelectors) {
        const container = element.querySelector(selector);
        if (container) {
          content = cleanText(extractTextWithLineBreaks(container));
          if (content.length > 0) break;
        }
      }

      if (!content) {
        content = cleanText(extractTextWithLineBreaks(element));
      }

      if (content && content.length > 0 && !seenContent.has(content)) {
        seenContent.add(content);
        messages.push({ role, content, timestamp: null });
        debugLog(`Turn ${index + 1}: ${role} (${content.length} chars)`);
      }
    });
  }

  // Method 3: Fallback - search by common message container patterns
  if (messages.length === 0) {
    debugLog('Method 2 found nothing, trying generic message containers...');
    
    // Look for message containers by structure
    const potentialContainers = document.querySelectorAll(
      'div[class*="message"], div[class*="turn"], div[role="article"], div[class*="conversation"]'
    );
    
    debugLog(`Found ${potentialContainers.length} potential message containers`);

    potentialContainers.forEach((element, index) => {
      // Skip if already processed
      if (element.hasAttribute('data-message-author-role') || element.getAttribute('data-testid')?.includes('conversation-turn')) {
        return;
      }

      const role = detectRole(element);
      const content = cleanText(extractTextWithLineBreaks(element));

      if (content && content.length > 0 && !seenContent.has(content)) {
        seenContent.add(content);
        messages.push({ role, content, timestamp: null });
        debugLog(`Container ${index + 1}: ${role} (${content.length} chars)`);
      }
    });
  }

  debugLog(`Total messages extracted: ${messages.length}`);
  return messages;
}

// Helper for tests / node environment: export functions if running under CommonJS
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    extractChatGPTMessages,
    detectRole
  };
}

/**
 * Handles message extraction request from popup
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extractChat') {
    try {
      const messages = extractChatGPTMessages();
      const structuredData = structureChatData(messages);

      sendResponse({
        success: true,
        data: structuredData
      });
    } catch (error) {
      console.error('Error extracting ChatGPT messages:', error);
      sendResponse({
        success: false,
        error: error.message
      });
    }
  }

  return true; // Keep the message channel open for async response
});

// --- Auto-inject pendingConversation for ChatGPT (paste + auto-submit) ---

function findChatInput() {
  // Try common composer selectors used by ChatGPT UIs
  const selectors = [
    'textarea',
    'textarea[aria-label]',
    'div[contenteditable="true"][role="textbox"]',
    'div[role="textbox"][contenteditable="true"]'
  ];

  for (const s of selectors) {
    const el = document.querySelector(s);
    if (el) return el;
  }

  // Try newer ChatGPT class patterns
  const candidate = document.querySelector('[data-id="root"] textarea, .prompt-textarea, .chat-input');
  if (candidate) return candidate;

  return null;
}

// Wait until either the page 'load' event fires, a ChatGPT-like sidebar appears,
// or the final editor (ProseMirror/#prompt-textarea) is present.
function waitForSidebarOrEditorOrLoad(timeout = 3000) {
  return new Promise((resolve, reject) => {
    try {
      if (document.readyState === 'complete') { resolve(); return; }

      const sidebarSelectors = [
        'nav[aria-label*="Sidebar"]',
        'aside',
        '[data-testid="sidebar"]',
        '.sidebar',
        '#sidebar'
      ];

      const editorSelectors = ['#prompt-textarea', '.ProseMirror', 'form.group/composer textarea', 'textarea[name="prompt-textarea"]'];

      let settled = false;

      const checkForSidebar = () => {
        try {
          for (const s of sidebarSelectors) {
            if (document.querySelector(s)) return true;
          }
        } catch (e) {}
        return false;
      };

      const checkForEditor = () => {
        try {
          for (const s of editorSelectors) {
            if (document.querySelector(s)) return true;
          }
        } catch (e) {}
        return false;
      };

      if (checkForEditor() || checkForSidebar()) { resolve(); return; }

      const onLoad = () => {
        if (settled) return;
        settled = true;
        window.removeEventListener('load', onLoad);
        clearInterval(poll);
        resolve();
      };

      window.addEventListener('load', onLoad);

      const poll = setInterval(() => {
        if (settled) return;
        if (checkForEditor() || checkForSidebar()) {
          settled = true;
          window.removeEventListener('load', onLoad);
          clearInterval(poll);
          resolve();
        }
      }, 300);

      setTimeout(() => {
        if (settled) return;
        settled = true;
        window.removeEventListener('load', onLoad);
        clearInterval(poll);
        reject(new Error('waitForSidebarOrEditorOrLoad: timeout'));
      }, timeout);
    } catch (e) { reject(e); }
  });
}

function setInputValue(el, text) {
  if (!el) return false;
  debugLog('chatgpt: setInputValue', el && el.tagName, text && text.length);

  try {
    if (el.tagName.toLowerCase() === 'textarea' || el.tagName.toLowerCase() === 'input') {
      el.focus();
      // Use the native setter when possible to avoid React controlled-component warnings
      try {
        const desc = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value');
        if (desc && desc.set) {
          desc.set.call(el, text);
        } else {
          el.value = text;
        }
      } catch (e) {
        el.value = text;
      }

      // Dispatch input events that React listens to
      const ev = new Event('input', { bubbles: true, cancelable: true });
      el.dispatchEvent(ev);
      el.dispatchEvent(new Event('change', { bubbles: true }));
      try { el.selectionStart = el.selectionEnd = (el.value || '').length; } catch (e) {}
      return true;
    }

    if (el.getAttribute && el.getAttribute('contenteditable') === 'true') {
      el.focus();

      // Special handling for ProseMirror-based editors (ChatGPT new UI)
      const isProseMirror = (el.classList && el.classList.contains('ProseMirror')) || el.id === 'prompt-textarea' || (el.querySelector && el.querySelector('.ProseMirror'));
      if (isProseMirror) {
        try {
          // Build simple paragraph HTML preserving newlines
          const paragraphs = text.split(/\n{2,}/g).map(p => p.replace(/</g, '&lt;').replace(/>/g, '&gt;'));
          const html = paragraphs.map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
          // Set innerHTML to the paragraphs
          el.innerHTML = html || '<p><br></p>';

          // Place caret at end
          const range = document.createRange();
          range.selectNodeContents(el);
          range.collapse(false);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);

          // Dispatch events ProseMirror listens for
          el.dispatchEvent(new InputEvent('input', { bubbles: true, cancelable: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
          try { el.dispatchEvent(new ClipboardEvent('paste', { bubbles: true })); } catch (e) {}
          try { document.execCommand && document.execCommand('insertText', false, text); } catch (e) {}
          return true;
        } catch (e) {
          console.warn('chatgpt: proseMirror set failed', e);
        }
      }

      // Fallback generic contenteditable setter
      try { el.textContent = text; } catch (e) { el.innerText = text; }
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      try { el.dispatchEvent(new Event('paste', { bubbles: true })); } catch (e) {}
      try { document.execCommand && document.execCommand('insertText', false, text); } catch (e) {}
      // small key nudges
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
      el.dispatchEvent(new KeyboardEvent('keyup', { key: 'a', bubbles: true }));
      return true;
    }

    el.textContent = text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  } catch (e) {
    console.error('chatgpt: setInputValue error', e);
    return false;
  }
}

function triggerSend(el) {
  debugLog('chatgpt: triggerSend called');

  function dispatchKey(k, opts = {}) {
    try {
      el.dispatchEvent(new KeyboardEvent('keydown', Object.assign({ key: k, code: k, bubbles: true }, opts)));
      el.dispatchEvent(new KeyboardEvent('keypress', Object.assign({ key: k, code: k, bubbles: true }, opts)));
      el.dispatchEvent(new KeyboardEvent('keyup', Object.assign({ key: k, code: k, bubbles: true }, opts)));
      return true;
    } catch (e) { return false; }
  }

  // Try Enter and Ctrl+Enter sequences
  dispatchKey('Enter');
  dispatchKey('Enter', { ctrlKey: true });

  // Click send-like buttons
  const sendCandidates = Array.from(document.querySelectorAll('button, [role="button"]'));
  for (const b of sendCandidates) {
    try {
      const label = (b.getAttribute('aria-label') || b.innerText || '').toLowerCase();
      if (label.includes('send') || label.includes('submit') || label.includes('send message') || label === '↵') {
        b.click();
        return true;
      }
    } catch (e) {}
  }

  // Try form submit
  try {
    const form = el.closest('form');
    if (form && typeof form.submit === 'function') { form.submit(); return true; }
  } catch (e) {}

  return false;
}

function findSendButtonNear(el) {
  if (!el) return null;
  let node = el;
  for (let i = 0; i < 6 && node; i++) {
    const btns = Array.from(node.querySelectorAll('button, [role="button"]'));
    for (const b of btns) {
      try {
        const txt = (b.innerText || b.getAttribute('aria-label') || '').toLowerCase();
        if (txt.includes('send') || txt.includes('submit') || txt.includes('message')) return b;
      } catch (e) {}
    }
    node = node.parentElement;
  }
  return null;
}

function attemptSendWithRetries(inputEl, attempts = 5) {
  return new Promise((resolve) => {
    let n = 0;
    const tryOne = () => {
      n += 1;
      // try local button
      const near = findSendButtonNear(inputEl);
      if (near) {
        try { near.click(); resolve(true); return; } catch (e) {}
      }
      // try triggerSend
      try { if (triggerSend(inputEl)) { resolve(true); return; } } catch (e) {}
      if (n >= attempts) { resolve(false); return; }
      const delay = 120 * Math.pow(2, n - 1);
      setTimeout(tryOne, delay);
    };
    setTimeout(tryOne, 50);
  });
}

function clearPendingConversation() {
  try { chrome.storage.local.remove('pendingConversation'); } catch (e) {}
}

function tryInjectPendingConversation() {
  try {
    chrome.storage.local.get(['pendingConversation'], (res) => {
      const pending = res && res.pendingConversation;
      debugLog('chatgpt: pendingConversation?', !!pending);
      if (!pending) return;

      const platform = (pending.platform || '').toLowerCase();
      if (platform && platform !== 'chatgpt' && !platform.includes('chatgpt')) return;

      const now = Date.now();
      if (pending.timestamp && now - pending.timestamp > 1000 * 60 * 5) { clearPendingConversation(); return; }

      const prompt = pending.prompt || (pending.data && JSON.stringify(pending.data, null, 2)) || '';
      if (!prompt) { clearPendingConversation(); return; }

      // Wait for final editor or sidebar/load to reduce chance React overwrites the input
      waitForSidebarOrEditorOrLoad(3000).then(() => {
        performInjectionSequence(prompt);
      }).catch((err) => {
        debugLog('chatgpt: editor/sidebar wait timed out, proceeding with injection', err && err.message);
        performInjectionSequence(prompt);
      });
    });
  } catch (e) { console.error('chatgpt: inject error', e); }
}

// Perform injection, with re-apply retries if the input is overwritten by the app
function performInjectionSequence(prompt) {
  const input = findChatInput();
  console.debug('chatgpt: performInjectionSequence findChatInput ->', !!input, input);
  if (!input) {
    // retry later if input not present
    setTimeout(() => performInjectionSequence(prompt), 500);
    return;
  }

  // Try to set and ensure the value persists; if overwritten, reapply
  const maxReapply = 5;
  let attempt = 0;
  let observer = null;

  const dumpDebugSnapshot = (reason) => {
    try {
      const outer = (input && input.outerHTML) ? input.outerHTML.substring(0, 2000) : '<no-input-html>';
      console.debug('chatgpt: debug snapshot:', { reason, outerHTML_sample: outer });
      try {
        chrome && chrome.storage && chrome.storage.local && chrome.storage.local.set({ llm_debug_last_composer: { outerHTML: outer, reason, url: location.href, timestamp: Date.now() } });
      } catch (e) {}
    } catch (e) { console.error('chatgpt: dumpDebugSnapshot error', e); }
  };

  const stopObserver = () => {
    try { if (observer) { observer.disconnect(); observer = null; } } catch (e) {}
  };

  const reapply = () => {
    attempt += 1;
    const ok = setInputValue(input, prompt);
    console.debug('chatgpt: reapply attempt', attempt, 'setInputValue ok ->', ok);

    // After setting, wait a short period to see if value remains
    setTimeout(() => {
      const currentVal = (input.value || input.innerText || input.textContent || '').trim();
      const match = currentVal === prompt.trim();
      debugLog('chatgpt: currentVal length', currentVal.length, 'matches?', match);
      if (match) {
        // proceed to send
        stopObserver();
        attemptSendWithRetries(input, 4).then((sent) => {
          debugLog('chatgpt: attemptSendWithRetries ->', sent);
          if (sent) {
            clearPendingConversation();
          } else {
            // keep pending so user can retry manually
            dumpDebugSnapshot('send_failed');
          }
        });
      } else if (attempt < maxReapply) {
        // linear backoff instead of exponential - faster recovery
        const delay = 100 * attempt;
        setTimeout(reapply, delay);
      } else {
        console.warn('chatgpt: failed to persist prompt after retries');
        dumpDebugSnapshot('persist_failed');
        // leave pendingConversation so user can try again or we can reattempt later
      }
    }, 100);
  };

  // Watch for React/SPA mutations around the input; if React re-renders and clears the input, reapply
  try {
    const rootObserveTarget = input.closest('form') || input;
    observer = new MutationObserver((mutations) => {
      try {
        // If input content differs from our prompt, and we haven't exhausted attempts, reapply
        const current = (input.value || input.innerText || input.textContent || '').trim();
        if (current !== prompt.trim() && attempt < maxReapply) {
          debugLog('chatgpt: MutationObserver detected change, reapplying (attempt)', attempt + 1);
          setTimeout(reapply, 30);
        }
      } catch (e) { console.error('chatgpt: observer callback error', e); }
    });
    observer.observe(rootObserveTarget, { childList: true, subtree: false, characterData: false });
  } catch (e) { console.error('chatgpt: observer setup failed', e); }

  // Kick off first apply
  reapply();
}

// Run on load and listen for storage changes
tryInjectPendingConversation();
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.pendingConversation) setTimeout(tryInjectPendingConversation, 100);
});
