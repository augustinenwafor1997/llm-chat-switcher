/**
 * Common utilities for structuring chat data into JSON format
 */

/**
 * Structures chat messages into a standardized JSON format
 * @param {Array} messages - Array of message objects with role and content
 * @returns {Object} Structured chat data
 */
function structureChatData(messages) {
  const chatData = {
    source: getCurrentLLMSource(),
    timestamp: new Date().toISOString(),
    url: window.location.href,
    messages: messages.map((msg, index) => ({
      id: index + 1,
      role: msg.role, // 'user' or 'assistant'
      content: msg.content,
      timestamp: msg.timestamp || null
    })),
    totalMessages: messages.length
  };

  return chatData;
}

/**
 * Platform detection map - matches hostnames to platform names
 * Stored on `window.__LLM_CHAT_SWITCHER_PLATFORM_MAP` to avoid redeclaration
 */
if (typeof window !== 'undefined') {
  window.__LLM_CHAT_SWITCHER_PLATFORM_MAP = window.__LLM_CHAT_SWITCHER_PLATFORM_MAP || {
    'openai.com': 'ChatGPT',
    'chatgpt.com': 'ChatGPT',
    'claude.ai': 'Claude',
    'google.com': 'Gemini',
    'perplexity.ai': 'Perplexity',
    'bard.google.com': 'Bard',
    'copilot.microsoft.com': 'Microsoft Copilot',
    'bing.com': 'Microsoft Copilot',
    'poe.com': 'Poe',
    'huggingface.co': 'HuggingChat'
  };
}

// Use the window-stored map to avoid throwing if this file is injected twice
var PLATFORM_MAP = (typeof window !== 'undefined' && window.__LLM_CHAT_SWITCHER_PLATFORM_MAP) || {
  'openai.com': 'ChatGPT',
  'chatgpt.com': 'ChatGPT',
  'claude.ai': 'Claude',
  'google.com': 'Gemini',
  'perplexity.ai': 'Perplexity',
  'bard.google.com': 'Bard',
  'copilot.microsoft.com': 'Microsoft Copilot',
  'bing.com': 'Microsoft Copilot',
  'poe.com': 'Poe',
  'huggingface.co': 'HuggingChat'
};

/**
 * Determines which LLM platform is currently active
 * @returns {string} The platform name
 */
function getCurrentLLMSource() {
  const hostname = window.location.hostname;

  // Check each platform in the map
  for (const [domain, platformName] of Object.entries(PLATFORM_MAP)) {
    if (hostname.includes(domain)) {
      return platformName;
    }
  }

  return 'Unknown';
}

/**
 * Copies text to clipboard
 * @param {string} text - Text to copy
 * @returns {Promise<boolean>} Success status
 */
async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    console.error('Failed to copy to clipboard:', err);
    return false;
  }
}

/**
 * Extracts text from an element while preserving paragraph structure
 * Converts block-level elements (p, div, li, etc.) into separate lines
 * @param {Element} element - The DOM element to extract text from
 * @returns {string} Text with preserved line breaks
 */
function extractTextWithLineBreaks(element) {
  if (!element) return '';

  // Clone the element to avoid modifying the original
  const clone = element.cloneNode(true);

  // Convert block-level elements to newlines
  const blockElements = clone.querySelectorAll('p, div, br, li, h1, h2, h3, h4, h5, h6, pre, blockquote');

  blockElements.forEach(el => {
    if (el.tagName === 'BR') {
      el.replaceWith('\n');
    } else {
      // Add a newline after each block element
      const textNode = document.createTextNode('\n');
      el.appendChild(textNode);
    }
  });

  return clone.innerText || clone.textContent || '';
}

/**
 * Cleans up text content by removing extra whitespace while preserving newlines
 * @param {string} text - Text to clean
 * @returns {string} Cleaned text
 */
function cleanText(text) {
  return text
    .replace(/[ \t]+/g, ' ') // Replace multiple spaces/tabs with single space (but NOT newlines)
    .replace(/\n{3,}/g, '\n\n') // Replace 3+ consecutive newlines with just 2
    .trim();
}

/**
 * Sends a message to the extension popup or background script
 * @param {Object} data - Data to send
 */
function sendMessageToExtension(data) {
  chrome.runtime.sendMessage(data, (response) => {
    if (chrome.runtime.lastError) {
      console.error('Error sending message:', chrome.runtime.lastError);
    }
  });
}

// Export for node/jsdom testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    structureChatData,
    getCurrentLLMSource,
    copyToClipboard,
    cleanText,
    sendMessageToExtension
  };
}
