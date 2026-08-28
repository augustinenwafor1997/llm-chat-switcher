/**
 * Chat Injector - Injects pending conversation into LLM input fields
 * This script runs on all supported LLM platforms and checks for pending conversations
 */

console.log('LLM Chat Switcher: Chat injector loaded');

/**
 * Loading indicator for showing transfer progress
 */
function showLoadingIndicator() {
  // Remove any existing indicator
  hideLoadingIndicator();

  const indicator = document.createElement('div');
  indicator.id = 'llm-switcher-loading';
  indicator.innerHTML = `
    <div class="llm-switcher-spinner"></div>
    <span>Transferring chat...</span>
  `;

  // Inject styles
  const style = document.createElement('style');
  style.id = 'llm-switcher-loading-style';
  style.textContent = `
    #llm-switcher-loading {
      position: fixed;
      top: 60px;
      right: 20px;
      z-index: 999999;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 18px;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      border: 1px solid #0f3460;
      border-radius: 8px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      color: #e8e8e8;
      animation: llm-slide-in 0.3s ease-out;
    }

    @keyframes llm-slide-in {
      from {
        opacity: 0;
        transform: translateX(20px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }

    @keyframes llm-slide-out {
      from {
        opacity: 1;
        transform: translateX(0);
      }
      to {
        opacity: 0;
        transform: translateX(20px);
      }
    }

    .llm-switcher-spinner {
      width: 18px;
      height: 18px;
      border: 2px solid rgba(255, 255, 255, 0.2);
      border-top-color: #4da6ff;
      border-radius: 50%;
      animation: llm-spin 0.8s linear infinite;
    }

    @keyframes llm-spin {
      to {
        transform: rotate(360deg);
      }
    }
  `;

  document.head.appendChild(style);
  document.body.appendChild(indicator);

  console.log('Loading indicator shown');
}

function hideLoadingIndicator() {
  const indicator = document.getElementById('llm-switcher-loading');
  const style = document.getElementById('llm-switcher-loading-style');

  if (indicator) {
    indicator.style.animation = 'llm-slide-out 0.3s ease-out forwards';
    setTimeout(() => {
      indicator.remove();
      if (style) style.remove();
    }, 300);
    console.log('Loading indicator hidden');
  }
}

// Wait for React hydration to complete (ChatGPT specific)
async function waitForReactHydration() {
  console.log('Waiting for React hydration to complete...');

  return new Promise((resolve) => {
    // Wait for initial page load
    if (document.readyState !== 'complete') {
      window.addEventListener('load', () => {
        console.log('Page loaded, proceeding with injection...');
        setTimeout(resolve, 500);
      });
    } else {
      console.log('Page already loaded, checking for input elements...');

      // Check if React has finished hydrating by looking for input elements
      let attempts = 0;
      const maxAttempts = 30; // 3 seconds max

      const checkHydrated = setInterval(() => {
        attempts++;

        // Look for ChatGPT's input elements - prioritize ProseMirror
        const inputSelectors = [
          'div.ProseMirror[contenteditable="true"]',
          '#prompt-textarea[contenteditable="true"]',
          'div[id="prompt-textarea"]',
          'textarea#prompt-textarea',
          'form div[contenteditable="true"]',
          '[data-testid="composer-input"]'
        ];

        let foundInput = null;
        for (const selector of inputSelectors) {
          const el = document.querySelector(selector);
          if (el) {
            foundInput = el;
            break;
          }
        }

        // If any input element exists, React is ready
        if (foundInput) {
          console.log(`React hydrated after ${attempts * 100}ms`);
          clearInterval(checkHydrated);
          // Small extra delay to ensure React is fully ready
          setTimeout(resolve, 100);
        } else if (attempts >= maxAttempts) {
          console.log('Max hydration wait reached, proceeding anyway');
          clearInterval(checkHydrated);
          resolve();
        }
      }, 100);
    }
  });
}

// Wait for Claude's TipTap editor to be ready (Claude specific)
async function waitForClaudeEditor() {
  console.log('Waiting for Claude TipTap editor to be ready...');

  return new Promise((resolve) => {
    // Wait for initial page load if not complete
    if (document.readyState !== 'complete') {
      window.addEventListener('load', () => {
        console.log('Page loaded, checking for Claude editor...');
        setTimeout(resolve, 500);
      });
    } else {
      console.log('Page already loaded, checking for Claude editor...');

      // Check if Claude's TipTap editor is ready
      let attempts = 0;
      const maxAttempts = 15; // 1.5 seconds max

      const checkEditor = setInterval(() => {
        attempts++;

        // Look for Claude's visible TipTap editor
        const visibleEditor = document.querySelector('div[data-testid="chat-input"]') ||
                             document.querySelector('div.tiptap.ProseMirror[contenteditable="true"]');

        if (visibleEditor) {
          const rect = visibleEditor.getBoundingClientRect();
          const style = window.getComputedStyle(visibleEditor);
          const isVisible = style.display !== 'none' &&
                           style.visibility !== 'hidden' &&
                           style.opacity !== '0' &&
                           rect.width > 100 &&
                           rect.height > 20;

          if (isVisible) {
            console.log(`Claude editor ready after ${attempts * 100}ms`);
            clearInterval(checkEditor);
            resolve();
            return;
          }
        }

        if (attempts >= maxAttempts) {
          console.log('Max Claude editor wait reached, proceeding anyway');
          clearInterval(checkEditor);
          resolve();
        }
      }, 100); // Check every 100ms
    }
  });
}

// Listen for messages from background worker
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Chat injector received message:', request);

  if (request.type === 'INJECT_CONVERSATION') {
    console.log('Received INJECT_CONVERSATION message');
    Logger.transfer('INJECTION_RECEIVED', {
      targetPlatform: request.conversation?.platform,
      sourcePlatform: request.conversation?.data?.source || 'unknown'
    });
    handleInjection(request.conversation);
    sendResponse({ success: true });
  }

  return true;
});

// Also listen for storage changes (backup method for chat transfers)
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.pendingConversation) {
    console.log('Chat injector detected pendingConversation storage change');
    const pending = changes.pendingConversation.newValue;
    if (pending) {
      handleInjection(pending);
    }
  }
});

// Handle the actual injection
async function handleInjection(conversation) {
  console.log('=== LLM Chat Switcher: Starting injection ===');
  console.log('Current URL:', window.location.href);
  console.log('Document ready state:', document.readyState);

  // Show loading indicator immediately
  showLoadingIndicator();

  try {
    if (!conversation) {
      console.log('No conversation data provided');
      hideLoadingIndicator();
      return;
    }

    const { platform, prompt, data, timestamp } = conversation;
    console.log('Conversation details:', { platform, promptLength: prompt?.length, timestamp });

    // Check if this conversation is too old (> 5 minutes)
    const age = Date.now() - timestamp;
    console.log('Conversation age:', age, 'ms');
    if (age > 5 * 60 * 1000) {
      console.log('Conversation expired');
      hideLoadingIndicator();
      return;
    }

    // Determine current platform
    const currentPlatform = getCurrentPlatformFromUrl();
    console.log('Current platform detected:', currentPlatform);
    console.log('Expected platform:', platform);

    // Only inject if we're on the correct platform
    if (currentPlatform !== platform) {
      console.log(`Wrong platform. Expected ${platform}, got ${currentPlatform}`);
      hideLoadingIndicator();
      return;
    }

    console.log(`✓ Platform match! Proceeding with injection for ${platform}`);

    // Wait for platform-specific initialization
    if (platform === 'chatgpt') {
      await waitForReactHydration();
    } else if (platform === 'claude') {
      await waitForClaudeEditor();
    }

    let finalPrompt = prompt;

    // Defensive: if prompt is missing or not preprocessed, build from data
    if ((!finalPrompt || finalPrompt.trim().length === 0) && data) {
      try {
        finalPrompt = buildTransferPromptFromData(data);
        console.log('Built prompt from data, new length:', finalPrompt.length);
      } catch (e) {
        console.warn('Could not build prompt from data:', e);
      }
    }

    console.log('Final prompt length:', finalPrompt.length, 'characters');

    // Inject the conversation based on platform with retries
    const success = await injectWithRetry(platform, finalPrompt, 5);

    if (success) {
      console.log('Conversation injected successfully');
      Logger.transfer('INJECTION_SUCCESS', {
        targetPlatform: platform,
        sourcePlatform: data?.source || 'unknown'
      });
      // showNotification('Conversation transferred and auto-submitted!');
      // Hide loading indicator after 5 seconds (same as notification delay)
      setTimeout(() => hideLoadingIndicator(), 3000);
    } else {
      console.error('Failed to inject conversation after retries');
      Logger.transfer('INJECTION_FAILED', {
        targetPlatform: platform,
        sourcePlatform: data?.source || 'unknown',
        reason: 'retries exhausted'
      });
      // showNotification('Could not paste conversation. Please paste manually.', true);
      hideLoadingIndicator();
    }

  } catch (error) {
    console.error('Error in chat injector:', error);
    Logger.error('chat-injector.js', error, {
      action: 'handleInjection',
      targetPlatform: conversation?.platform,
      sourcePlatform: conversation?.data?.source || 'unknown'
    });
    hideLoadingIndicator();
  }
}

// Also check on page load as fallback (ask background worker for pending data)
async function checkForPendingOnLoad() {
  console.log('=== LLM Chat Switcher: Checking for pending conversation on load ===');
  console.log('Current URL:', window.location.href);

  try {
    // Ask background worker if there's a pending conversation for this tab
    const response = await chrome.runtime.sendMessage({
      type: 'GET_PENDING_CONVERSATION'
    });

    console.log('Background worker response:', response);

    if (response && response.conversation) {
      console.log('Found pending conversation via GET_PENDING_CONVERSATION');
      await handleInjection(response.conversation);
    } else {
      console.log('No pending conversation found');
    }
  } catch (error) {
    console.error('Error checking for pending conversation:', error);
  }
}

// Try multiple event listeners to ensure we catch the page load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', checkForPendingOnLoad);
} else {
  // DOM already loaded, run immediately
  checkForPendingOnLoad();
}

// Also listen to window load as backup
window.addEventListener('load', () => {
  console.log('Window load event fired');
});

/**
 * Get current platform from URL
 */
function getCurrentPlatformFromUrl() {
  const hostname = window.location.hostname;

  if (hostname.includes('chatgpt.com') || hostname.includes('openai.com')) {
    return 'chatgpt';
  } else if (hostname.includes('claude.ai')) {
    return 'claude';
  } else if (hostname.includes('google.com')) {
    return 'gemini';
  }

  return null;
}

// Minimal preprocessing helpers to ensure transferred content preserves code/tables
function detectCodeLanguage(text) {
  if (!text) return '';
  if (/\bdef\s+\w+\(|\bimport\s+\w+/.test(text)) return 'python';
  if (/\bfunction\s+\w+\(|\bconsole\.log\b|\bconst\s+\w+|\blet\s+\w+|\bvar\s+\w+/.test(text)) return 'javascript';
  if (/^\s*<\/?[a-zA-Z]+/.test(text)) return 'html';
  if (/^\s*SELECT\s+.+\s+FROM\s+/i.test(text)) return 'sql';
  return '';
}

function isCodeBlock(text) {
  if (!text) return false;
  if (/```/.test(text)) return true;
  const lines = text.split('\n');
  if (lines.length <= 1) return false;
  const indicators = [/\{\s*\}/, /;\s*$/, /=>/, /console\.log\(/, /^\s*def\s+\w+/, /^\s*function\s+/];
  let matches = 0; for (const r of indicators) if (r.test(text)) matches++;
  const indented = lines.filter(l => /^\s{2,}/.test(l)).length;
  return matches >= 1 || indented >= Math.max(1, Math.floor(lines.length / 4));
}

function isMarkdownTable(text) {
  if (!text) return false;
  const lines = text.trim().split('\n').map(l=>l.trim());
  if (lines.length < 2) return false;
  return /\|/.test(lines[0]) && /:-?-?:?/.test(lines[1]) || lines.slice(0,3).every(l=>/,/.test(l));
}

function parseMarkdownTable(text) {
  const lines = text.trim().split('\n').map(l=>l.trim()).filter(Boolean);
  if (lines.length < 2) return [];
  const header = lines[0].replace(/^\||\|$/g,'').split('|').map(h=>h.trim());
  const rows = [];
  for (let i=1;i<lines.length;i++){
    const line = lines[i];
    if (/^\s*[-:|\s]+$/.test(line)) continue;
    const cols = line.replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
    if (cols.length === header.length) {
      const obj = {};
      for (let j=0;j<header.length;j++) obj[header[j]||`col${j+1}`]=cols[j]||'';
      rows.push(obj);
    }
  }
  return rows;
}

function preprocessMessage(content) {
  if (!content) return '';
  if (/```/.test(content)) return content;
  if (isCodeBlock(content)) {
    const lang = detectCodeLanguage(content) || '';
    return '```' + lang + '\n' + content + '\n```';
  }
  if (isMarkdownTable(content)) {
    const parsed = parseMarkdownTable(content);
    if (parsed.length) return content + '\n\n```json\n' + JSON.stringify(parsed, null, 2) + '\n```';
    return content;
  }
  return content;
}

function buildTransferPromptFromData(data) {
  if (!data || !Array.isArray(data.messages)) return '';
  const convoBlock = data.messages.map(m => {
    const role = m.role === 'user' ? 'User' : 'Assistant';
    return `${role}: ${preprocessMessage(m.content)}`;
  }).join('\n\n');

  const instruction = 'You are receiving a transferred conversation from another model. Do NOT answer or continue the conversation now. Instead, reply only with a short acknowledgement that you have received the conversation and are ready to proceed.';

  return `${instruction}\n\nTransferred conversation:\n\n${convoBlock}\n\nWhen you acknowledge, wait for the user's next instruction.`;
}

/**
 * Inject with retry logic
 */
async function injectWithRetry(platform, prompt, maxRetries = 5) {
  for (let i = 0; i < maxRetries; i++) {
    console.log(`Injection attempt ${i + 1}/${maxRetries}`);

    const success = await injectConversation(platform, prompt);

    if (success) {
      return true;
    }

    // Wait before retry (exponential backoff)
    await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
  }

  return false;
}

/**
 * Inject conversation into the appropriate platform
 */
async function injectConversation(platform, prompt) {
  switch (platform) {
    case 'chatgpt':
      return injectIntoChatGPT(prompt);
    case 'claude':
      return injectIntoClaude(prompt);
    case 'gemini':
      return injectIntoGemini(prompt);
    default:
      console.error('Unknown platform:', platform);
      return false;
  }
}

/**
 * Submit ChatGPT message by clicking the submit button
 * Waits for the button to be enabled before clicking
 */
async function submitChatGPT() {
  console.log('=== Attempting to submit ChatGPT message ===');

  // Method 1: Find and click the send button using multiple methods
  // IMPORTANT: Be specific to avoid clicking attachment/other buttons
  const buttonSelectors = [
    'button[data-testid="send-button"]',
    'button[data-testid="composer-send-button"]',
    'button[aria-label="Send prompt"]',
    'button[aria-label="Send message"]',
  ];

  // Wait for button to be enabled (max 3 seconds)
  const maxWait = 3000;
  const checkInterval = 100;
  let elapsed = 0;

  while (elapsed < maxWait) {
    for (const selector of buttonSelectors) {
      try {
        const buttons = document.querySelectorAll(selector);
        for (const btn of buttons) {
          const ariaLabel = (btn.getAttribute('aria-label') || '').toLowerCase();

          // Skip disabled buttons
          if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') {
            continue;
          }

          // Check visibility
          const rect = btn.getBoundingClientRect();
          const style = window.getComputedStyle(btn);
          const isVisible = rect.width > 0 && rect.height > 0 &&
                           style.display !== 'none' &&
                           style.visibility !== 'hidden';

          // Only match buttons that explicitly have "send" in their aria-label
          // Avoid matching attachment buttons or other buttons with SVG icons
          if (isVisible && ariaLabel.includes('send')) {
            console.log(`Found send button with selector: ${selector}`);
            console.log('Button details:', {
              ariaLabel,
              disabled: btn.disabled,
              className: btn.className.substring(0, 50)
            });

            // Try multiple click methods
            // Method A: Direct click
            btn.click();
            console.log('Method A: Direct click');

            // Method B: Dispatch mouse events to simulate real click
            await new Promise(r => setTimeout(r, 50));
            const clickEvent = new MouseEvent('click', {
              view: window,
              bubbles: true,
              cancelable: true,
              buttons: 1
            });
            btn.dispatchEvent(clickEvent);
            console.log('Method B: MouseEvent click');

            // Method C: Focus and trigger via pointer events
            await new Promise(r => setTimeout(r, 50));
            btn.focus();
            const pointerDown = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'mouse' });
            const pointerUp = new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerType: 'mouse' });
            btn.dispatchEvent(pointerDown);
            btn.dispatchEvent(pointerUp);
            console.log('Method C: PointerEvent');

            console.log('✓ Send button clicked (all methods attempted)!');
            return true;
          }
        }
      } catch (e) {
        console.log('Button selector error:', e.message);
      }
    }

    await new Promise(resolve => setTimeout(resolve, checkInterval));
    elapsed += checkInterval;
  }

  console.log('Could not find send button, trying keyboard Enter...');

  // Method 2: Fallback to keyboard Enter on the input
  const inputEl = document.querySelector('div.ProseMirror[contenteditable="true"]') ||
                  document.querySelector('#prompt-textarea') ||
                  document.querySelector('textarea');

  if (inputEl) {
    inputEl.focus();

    // Try Enter key with all event types
    const keyEventConfig = {
      key: 'Enter',
      code: 'Enter',
      keyCode: 13,
      which: 13,
      bubbles: true,
      cancelable: true,
      composed: true
    };

    inputEl.dispatchEvent(new KeyboardEvent('keydown', keyEventConfig));
    inputEl.dispatchEvent(new KeyboardEvent('keypress', keyEventConfig));
    inputEl.dispatchEvent(new KeyboardEvent('keyup', keyEventConfig));
    console.log('✓ Dispatched Enter key events');

    // Also try submitting the form directly
    const form = inputEl.closest('form');
    if (form) {
      try {
        // Create and dispatch submit event
        const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
        form.dispatchEvent(submitEvent);
        console.log('✓ Form submit event dispatched');
      } catch (e) {
        console.log('Form submit failed:', e.message);
      }
    }

    return true;
  }

  console.error('ChatGPT: Could not submit message');
  return false;
}

/**
 * Inject into ChatGPT - Updated selectors for 2025/2026
 */
async function injectIntoChatGPT(prompt) {
  try {
    console.log('Attempting ChatGPT injection...');

    // Wait for contenteditable element to appear (max 5 seconds)
    let allContentEditable = document.querySelectorAll('[contenteditable="true"]');
    let waitAttempts = 0;
    const maxWaitAttempts = 50; // 5 seconds

    while (allContentEditable.length === 0 && waitAttempts < maxWaitAttempts) {
      console.log(`Waiting for contenteditable... attempt ${waitAttempts + 1}`);
      await new Promise(r => setTimeout(r, 100));
      allContentEditable = document.querySelectorAll('[contenteditable="true"]');
      waitAttempts++;
    }

    console.log(`DEBUG: Found ${allContentEditable.length} contenteditable elements total (after ${waitAttempts * 100}ms)`);
    allContentEditable.forEach((ce, i) => {
      const rect = ce.getBoundingClientRect();
      console.log(`ContentEditable ${i}:`, {
        tagName: ce.tagName,
        id: ce.id,
        className: (ce.className || '').substring(0, 80),
        width: rect.width,
        height: rect.height,
        visible: rect.width > 0 && rect.height > 0
      });
    });

    // ChatGPT uses a contenteditable div - find ALL of them and pick the right one
    let proseMirrorEditor = null;

    // Look for visible contenteditable divs that look like input fields
    for (const ce of allContentEditable) {
      const rect = ce.getBoundingClientRect();
      const style = window.getComputedStyle(ce);
      const isVisible = rect.width > 50 && rect.height > 20 &&
                       style.display !== 'none' &&
                       style.visibility !== 'hidden';

      // Check if it's in a form or has ProseMirror-like structure
      const isInForm = ce.closest('form') !== null;
      const hasProseMirrorClass = (ce.className || '').includes('ProseMirror');
      const hasPromptId = ce.id === 'prompt-textarea' || (ce.id || '').includes('prompt');

      if (isVisible && (isInForm || hasProseMirrorClass || hasPromptId)) {
        proseMirrorEditor = ce;
        console.log(`Selected contenteditable:`, {
          id: ce.id,
          className: (ce.className || '').substring(0, 50),
          isInForm,
          hasProseMirrorClass,
          hasPromptId
        });
        break;
      }
    }

    // Fallback: just use the first visible contenteditable
    if (!proseMirrorEditor) {
      for (const ce of allContentEditable) {
        const rect = ce.getBoundingClientRect();
        if (rect.width > 50 && rect.height > 20) {
          proseMirrorEditor = ce;
          console.log('Using first visible contenteditable as fallback');
          break;
        }
      }
    }

    // Also try to find any textarea (backup for React state)
    const textareaSelectors = [
      'textarea#prompt-textarea',
      'textarea[name="prompt-textarea"]',
      'textarea[placeholder*="Message"]',
      'textarea[placeholder*="message"]',
      'form textarea'
    ];

    let textarea = null;
    for (const selector of textareaSelectors) {
      const el = document.querySelector(selector);
      if (el) {
        textarea = el;
        console.log(`Found textarea with selector: ${selector}`);
        break;
      }
    }

    if (!proseMirrorEditor && !textarea) {
      console.error('ChatGPT: Could not find any input element');
      return false;
    }

    console.log('Found ChatGPT inputs:');
    console.log('ProseMirror editor:', proseMirrorEditor ? 'YES' : 'NO');
    console.log('Textarea:', textarea ? 'YES' : 'NO');

    console.log('Setting input value...');

    // Function to inject into contenteditable editor
    const setValueProseMirror = (editor) => {
      editor.focus();

      // Clear existing content
      editor.innerHTML = '';

      // Build paragraph structure for ProseMirror
      const lines = prompt.split('\n');
      lines.forEach((line) => {
        const p = document.createElement('p');
        if (line.trim().length === 0) {
          p.innerHTML = '<br>';
        } else {
          p.textContent = line;
        }
        editor.appendChild(p);
      });

      // Place caret at end
      try {
        const range = document.createRange();
        range.selectNodeContents(editor);
        range.collapse(false);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      } catch (e) {
        console.log('Could not set caret position:', e.message);
      }

      // Dispatch multiple input events to trigger React/ProseMirror updates
      editor.dispatchEvent(new InputEvent('input', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertText',
        data: prompt
      }));
      editor.dispatchEvent(new Event('change', { bubbles: true }));

      // Also dispatch beforeinput which some editors listen to
      try {
        editor.dispatchEvent(new InputEvent('beforeinput', {
          bubbles: true,
          cancelable: true,
          inputType: 'insertText',
          data: prompt
        }));
      } catch (e) {}

      console.log('ProseMirror content set, length:', editor.textContent.length);
    };

    // Function to inject into textarea
    const setValueTextarea = (ta) => {
      ta.focus();

      // Use native setter to update the actual value
      try {
        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
          window.HTMLTextAreaElement.prototype,
          'value'
        ).set;

        if (nativeInputValueSetter) {
          nativeInputValueSetter.call(ta, prompt);
        } else {
          ta.value = prompt;
        }
      } catch (e) {
        ta.value = prompt;
      }

      // Trigger React's change detection
      ta.dispatchEvent(new InputEvent('input', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertText'
      }));
      ta.dispatchEvent(new Event('change', { bubbles: true }));

      console.log('Textarea value set, length:', ta.value.length);
    };

    // IMPORTANT: Inject into ProseMirror FIRST (the visible editor)
    // This is what the user sees
    if (proseMirrorEditor) {
      setValueProseMirror(proseMirrorEditor);
    }

    // Then set textarea for React state sync (if it exists)
    if (textarea) {
      setValueTextarea(textarea);
    }

    console.log('Initial injection complete');

    // Quick re-check to ensure text stays injected, then auto-submit
    let checkCount = 0;
    const maxChecks = 10;
    let submitted = false;
    const expectedLength = prompt.trim().length;

    const recheckInterval = setInterval(() => {
      checkCount++;

      // Check content from either source
      let currentLength = 0;
      if (proseMirrorEditor) {
        currentLength = Math.max(currentLength, (proseMirrorEditor.textContent || '').trim().length);
      }
      if (textarea) {
        currentLength = Math.max(currentLength, (textarea.value || '').trim().length);
      }

      // Any content >= 1 char is enough to submit (ChatGPT enables send with 1 char)
      const hasContent = currentLength >= 1;

      if (!hasContent && checkCount <= 3) {
        console.log(`[Check ${checkCount}/${maxChecks}] Re-injecting (current: ${currentLength}, expected: ${expectedLength})...`);
        if (proseMirrorEditor) setValueProseMirror(proseMirrorEditor);
        if (textarea) setValueTextarea(textarea);
      } else if (hasContent && !submitted) {
        console.log(`[Check ${checkCount}/${maxChecks}] Text present (${currentLength} chars)`);

        // Submit immediately once content is confirmed (no need to wait for multiple checks)
        console.log('Content confirmed, attempting auto-submit...');
        submitted = true;
        clearInterval(recheckInterval);
        setTimeout(() => submitChatGPT(), 150);
      }

      if (checkCount >= maxChecks) {
        clearInterval(recheckInterval);
        console.log('ChatGPT: Stopped re-checking');
        // Try to submit anyway if we have some content
        if (!submitted && currentLength > 0) {
          submitted = true;
          submitChatGPT();
        }
      }
    }, 100);

    console.log('ChatGPT: Injected conversation successfully');

    return true;

  } catch (error) {
    console.error('ChatGPT injection error:', error);
    return false;
  }
}

/**
 * Submit Claude message by clicking the submit button
 * Waits for the button to be enabled before clicking
 */
async function submitClaude() {
  console.log('=== Attempting to find and click Claude submit button ===');

  // Wait for submit button to exist and be enabled (max 5 seconds)
  const maxWaitTime = 5000;
  const checkInterval = 200;
  let elapsed = 0;

  while (elapsed < maxWaitTime) {
    // Try specific Claude selectors first
    const specificSelectors = [
      'button[aria-label="Send message"]',
      'button.Button_claude__c_hZy',
      'button[data-testid="send-button"]'
    ];

    for (const selector of specificSelectors) {
      const btn = document.querySelector(selector);

      if (btn) {
        const style = window.getComputedStyle(btn);
        const rect = btn.getBoundingClientRect();
        const isVisible = style.display !== 'none' &&
                         style.visibility !== 'hidden' &&
                         rect.width > 0 &&
                         rect.height > 0;

        const isEnabled = !btn.disabled && !btn.hasAttribute('disabled');

        // Check if button is visible and enabled
        if (isVisible && isEnabled) {
          console.log(`✓ Found enabled submit button with selector: ${selector}`);
          console.log('Button details:', {
            tagName: btn.tagName,
            className: btn.className,
            ariaLabel: btn.getAttribute('aria-label'),
            disabled: btn.disabled,
            hasDisabledAttr: btn.hasAttribute('disabled'),
            outerHTML: btn.outerHTML.substring(0, 200)
          });

          btn.click();
          console.log('✓ Submit button clicked!');
          return true;
        }
      }
    }

    // Wait before next check
    await new Promise(resolve => setTimeout(resolve, checkInterval));
    elapsed += checkInterval;
  }

  console.error('Claude: Could not find enabled submit button after waiting');

  // Debug: log all buttons on page
  const allButtons = document.querySelectorAll('button');
  console.log(`Total buttons on page: ${allButtons.length}`);

  allButtons.forEach((btn, i) => {
    const ariaLabel = btn.getAttribute('aria-label');
    if (ariaLabel && (ariaLabel.toLowerCase().includes('send') || ariaLabel.toLowerCase().includes('submit'))) {
      const rect = btn.getBoundingClientRect();
      console.log(`Button ${i} with send/submit label:`, {
        ariaLabel: ariaLabel,
        disabled: btn.disabled,
        visible: rect.width > 0 && rect.height > 0,
        className: btn.className
      });
    }
  });

  return false;
}

/**
 * Inject into Claude - Updated for 2025
 */
async function injectIntoClaude(prompt) {
  try {
    console.log('Attempting Claude injection...');

    // Claude uses BOTH a hidden textarea (SSR) AND a visible contenteditable div (TipTap editor)
    // We need to find and inject into BOTH for proper display

    // Find the hidden textarea (SSR fallback)
    const hiddenTextarea = document.querySelector('textarea[data-testid="chat-input-ssr"]');

    // Find the visible TipTap editor (what user sees)
    const visibleEditorSelectors = [
      'div[data-testid="chat-input"]',
      'div.tiptap.ProseMirror[contenteditable="true"]',
      'div[contenteditable="true"][role="textbox"]'
    ];

    let visibleEditor = null;
    for (const selector of visibleEditorSelectors) {
      const elements = document.querySelectorAll(selector);
      for (const el of elements) {
        const style = window.getComputedStyle(el);
        const isVisible = style.display !== 'none' &&
                         style.visibility !== 'hidden' &&
                         style.opacity !== '0';
        const rect = el.getBoundingClientRect();

        // Make sure it's actually visible and has reasonable dimensions
        if (isVisible && rect.width > 100 && rect.height > 20) {
          visibleEditor = el;
          console.log(`Found visible editor with selector: ${selector}`);
          break;
        }
      }
      if (visibleEditor) break;
    }

    if (!hiddenTextarea && !visibleEditor) {
      console.error('Claude: Could not find any input elements');

      // Debug logging
      const allTextareas = document.querySelectorAll('textarea');
      console.log(`Found ${allTextareas.length} textareas total`);
      allTextareas.forEach((ta, i) => {
        console.log(`Textarea ${i}:`, {
          id: ta.id,
          testId: ta.getAttribute('data-testid'),
          placeholder: ta.placeholder,
          className: ta.className
        });
      });

      const allContentEditable = document.querySelectorAll('[contenteditable="true"]');
      console.log(`Found ${allContentEditable.length} contenteditable elements`);
      allContentEditable.forEach((ce, i) => {
        const style = window.getComputedStyle(ce);
        const rect = ce.getBoundingClientRect();
        console.log(`ContentEditable ${i}:`, {
          tagName: ce.tagName,
          testId: ce.getAttribute('data-testid'),
          visible: style.display !== 'none',
          width: rect.width,
          height: rect.height
        });
      });

      return false;
    }

    console.log('Found Claude inputs:');
    console.log('Hidden textarea:', hiddenTextarea ? 'YES' : 'NO');
    console.log('Visible editor:', visibleEditor ? 'YES' : 'NO');

    console.log('Setting input value...');

    // Function to inject - Simulate a real paste event (Ctrl+V)
    const setValue = () => {
      if (!visibleEditor) {
        console.log('No visible editor found, cannot inject');
        return;
      }

      // Focus the editor first
      visibleEditor.focus();

      // Create a DataTransfer object to simulate clipboard data
      const dataTransfer = new DataTransfer();
      dataTransfer.setData('text/plain', prompt);

      // Convert newlines to proper HTML structure for text/html
      const htmlContent = prompt.split('\n').map(line =>
        line.trim() ? `<p>${line}</p>` : '<p><br></p>'
      ).join('');
      dataTransfer.setData('text/html', htmlContent);

      // Create and dispatch a paste event with the clipboard data
      const pasteEvent = new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: dataTransfer
      });

      console.log('Dispatching paste event...');

      // Dispatch the paste event on the visible editor
      const pasteHandled = visibleEditor.dispatchEvent(pasteEvent);

      console.log('Paste event returned:', pasteHandled);

      // Wait a bit to see if the paste event actually inserted content
      setTimeout(() => {
        const currentContent = visibleEditor.textContent.trim();
        console.log('Content after paste event:', currentContent.length, 'chars');

        // If paste event didn't insert content, use fallback
        if (currentContent.length < prompt.trim().length * 0.5) {
          console.log('Paste event did not insert content, using fallback');

          // Clear and manually insert
          visibleEditor.innerHTML = '';

          const lines = prompt.split('\n');
          lines.forEach((line) => {
            const p = document.createElement('p');

            if (line.trim().length === 0) {
              p.innerHTML = '<br class="ProseMirror-trailingBreak">';
            } else {
              p.textContent = line;
            }

            visibleEditor.appendChild(p);
          });

          // Trigger input events after manual insertion
          visibleEditor.dispatchEvent(new Event('input', { bubbles: true }));
          visibleEditor.dispatchEvent(new Event('change', { bubbles: true }));
        }

        // Always set hidden textarea for SSR fallback
        if (hiddenTextarea) {
          const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
            window.HTMLTextAreaElement.prototype,
            'value'
          ).set;

          if (nativeInputValueSetter) {
            nativeInputValueSetter.call(hiddenTextarea, prompt);
          } else {
            hiddenTextarea.value = prompt;
          }

          hiddenTextarea.dispatchEvent(new Event('input', { bubbles: true }));
          hiddenTextarea.dispatchEvent(new Event('change', { bubbles: true }));

          console.log('Hidden textarea set:', hiddenTextarea.value.length, 'chars');
        }

        console.log('Injection complete');
      }, 100); // Wait 100ms for paste to process
    };

    // Inject immediately
    console.log('Injecting text into editor...');
    setValue();
    console.log('Initial setValue() called');
    if (hiddenTextarea) console.log('Hidden textarea value:', hiddenTextarea.value.substring(0, 100));
    if (visibleEditor) console.log('Visible editor content:', visibleEditor.textContent.substring(0, 100));

    // Quick re-check to ensure text stays injected, then auto-submit
    let checkCount = 0;
    const maxChecks = 6;
    let submitted = false;

    const recheckInterval = setInterval(() => {
      checkCount++;
      const visibleContent = visibleEditor ? visibleEditor.textContent.trim() : '';
      const expectedContent = prompt.trim();

      // Check if content is present (allowing for whitespace differences from paragraph structure)
      const hasContent = visibleContent.length > 0 && visibleContent.length >= expectedContent.length * 0.9;

      if (!hasContent) {
        console.log(`[Check ${checkCount}/${maxChecks}] Re-injecting (visible: ${visibleContent.length}, expected: ${expectedContent.length})...`);
        setValue();
      } else {
        console.log(`[Check ${checkCount}/${maxChecks}] Text stable (${visibleContent.length} chars)`);

        // Auto-submit immediately after first stable check
        if (!submitted && checkCount >= 1) {
          console.log('Text stable, auto-submitting...');
          submitted = true;
          submitClaude();
        }
      }

      if (checkCount >= maxChecks) {
        clearInterval(recheckInterval);
        console.log('Claude: Stopped re-checking');
      }
    }, 200); // Check every 200ms for faster submit

    console.log('Claude: Injected conversation successfully');

    return true;

  } catch (error) {
    console.error('Claude injection error:', error);
    return false;
  }
}

/**
 * Submit Gemini message by clicking the submit button
 * Waits for the button to be enabled before clicking
 */
async function submitGemini() {
  console.log('=== Attempting to find and click Gemini submit button ===');

  // Wait for submit button to exist and be enabled (max 5 seconds)
  const maxWaitTime = 5000;
  const checkInterval = 200;
  let elapsed = 0;

  while (elapsed < maxWaitTime) {
    // Try specific Gemini selectors first
    const specificSelectors = [
      'button.send-button',
      'button[aria-label="Send message"]',
      '.send-button-container button'
    ];

    for (const selector of specificSelectors) {
      const btn = document.querySelector(selector);

      if (btn) {
        const style = window.getComputedStyle(btn);
        const rect = btn.getBoundingClientRect();
        const isVisible = style.display !== 'none' &&
                         style.visibility !== 'hidden' &&
                         rect.width > 0 &&
                         rect.height > 0;

        const isEnabled = btn.getAttribute('aria-disabled') !== 'true' && !btn.disabled;

        // Check if button is visible and enabled
        if (isVisible && isEnabled) {
          console.log(`✓ Found enabled submit button with selector: ${selector}`);
          console.log('Button details:', {
            tagName: btn.tagName,
            className: btn.className,
            ariaLabel: btn.getAttribute('aria-label'),
            ariaDisabled: btn.getAttribute('aria-disabled'),
            disabled: btn.disabled,
            outerHTML: btn.outerHTML.substring(0, 200)
          });

          btn.click();
          console.log('✓ Submit button clicked!');
          return true;
        }
      }
    }

    // Wait before next check
    await new Promise(resolve => setTimeout(resolve, checkInterval));
    elapsed += checkInterval;
  }

  console.error('Gemini: Could not find enabled submit button after waiting');

  // Debug: log all buttons on page
  const allButtons = document.querySelectorAll('button');
  console.log(`Total buttons on page: ${allButtons.length}`);

  allButtons.forEach((btn, i) => {
    const ariaLabel = btn.getAttribute('aria-label');
    const dataTooltip = btn.getAttribute('data-tooltip');

    if ((ariaLabel && (ariaLabel.toLowerCase().includes('send') || ariaLabel.toLowerCase().includes('submit'))) ||
        (dataTooltip && (dataTooltip.toLowerCase().includes('send') || dataTooltip.toLowerCase().includes('submit')))) {
      const rect = btn.getBoundingClientRect();
      const hasSVG = btn.querySelector('svg') !== null;
      const style = window.getComputedStyle(btn);

      console.log(`Button ${i} with send/submit label:`, {
        ariaLabel: ariaLabel,
        dataTooltip: dataTooltip,
        disabled: btn.disabled,
        hasSize: rect.width > 0 && rect.height > 0,
        displayVisible: style.display !== 'none' && style.visibility !== 'hidden',
        hasSVG: hasSVG,
        className: btn.className,
        outerHTML: btn.outerHTML.substring(0, 300)
      });
    }
  });

  return false;
}

/**
 * Inject into Gemini - Updated for 2025
 */
function injectIntoGemini(prompt) {
  try {
    console.log('Attempting Gemini injection...');

    // Try to find the input
    const selectors = [
      'rich-textarea',
      '[contenteditable="true"]',
      'textarea[placeholder*="Enter"]',
      'textarea',
      '[role="textbox"]',
      '.ql-editor'
    ];

    let input = null;

    for (const selector of selectors) {
      input = document.querySelector(selector);
      if (input) {
        console.log(`Found input with selector: ${selector}`);
        break;
      }
    }

    if (!input) {
      console.error('Gemini: Could not find input field');
      return false;
    }

    console.log('Setting input content...');

    if (input.tagName === 'TEXTAREA') {
      input.value = prompt;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (input.tagName === 'RICH-TEXTAREA') {
      // Rich textarea - try to access internal input
      const internalTextarea = input.querySelector('textarea');
      if (internalTextarea) {
        internalTextarea.value = prompt;
        internalTextarea.dispatchEvent(new Event('input', { bubbles: true }));
      } else {
        input.textContent = prompt;
      }
    } else {
      // contenteditable
      input.textContent = prompt;
      input.innerHTML = prompt.replace(/\n/g, '<br>');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    input.focus();
    input.click();

    console.log('Gemini: Injected conversation successfully');

    // Auto-submit after a short delay to ensure content is set
    setTimeout(() => {
      console.log('Gemini: Attempting auto-submit...');
      submitGemini();
    }, 1000);

    return true;

  } catch (error) {
    console.error('Gemini injection error:', error);
    return false;
  }
}

/**
 * Show notification to user
 */
function showNotification(message, isError = false) {
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: ${isError ? 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'};
    color: white;
    padding: 16px 24px;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    z-index: 10000;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 14px;
    font-weight: 500;
    max-width: 300px;
    animation: slideIn 0.3s ease-out;
  `;

  notification.textContent = message;
  document.body.appendChild(notification);

  // Add animation
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideIn {
      from {
        transform: translateX(400px);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }
  `;
  document.head.appendChild(style);

  // Remove after 5 seconds
  setTimeout(() => {
    notification.style.animation = 'slideIn 0.3s ease-out reverse';
    setTimeout(() => {
      notification.remove();
      style.remove();
    }, 300);
  }, 5000);
}
