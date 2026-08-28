/**
 * Content script for extracting chat messages from Claude
 */

console.log('LLM Chat Switcher: Claude content script loaded');

/**
 * Determines the role of a message element using multiple detection strategies
 * @param {Element} element - The message element
 * @returns {string} 'user' or 'assistant'
 */
function detectClaudeRole(element) {
  // Strategy 1: Check for data attributes
  const dataRole = element.getAttribute('data-role');
  if (dataRole === 'user' || dataRole === 'human') return 'user';
  if (dataRole === 'assistant' || dataRole === 'claude') return 'assistant';

  // Strategy 2: Check class names
  const classes = element.className || '';
  if (classes.toLowerCase().includes('user')) return 'user';
  if (classes.toLowerCase().includes('human')) return 'user';
  if (classes.toLowerCase().includes('assistant')) return 'assistant';
  if (classes.toLowerCase().includes('claude')) return 'assistant';

  // Strategy 3: Check text alignment and positioning
  const computedStyle = window.getComputedStyle(element);
  const marginLeft = computedStyle.marginLeft;
  const marginRight = computedStyle.marginRight;
  const textAlign = computedStyle.textAlign;

  // User messages typically on right or with right alignment
  if (textAlign === 'right') return 'user';

  // Check parent for positioning
  const parent = element.parentElement;
  if (parent) {
    const parentStyle = window.getComputedStyle(parent);
    if (parentStyle.justifyContent === 'flex-end') return 'user';
    if (parentStyle.justifyContent === 'flex-start') return 'assistant';
  }

  // Strategy 4: Check for avatar indicators
  const hasUserAvatar = element.querySelector('[alt*="user" i], [alt*="you" i], [class*="user-avatar" i]');
  const hasClaudeAvatar = element.querySelector('[alt*="claude" i], [alt*="assistant" i], [class*="claude-avatar" i]');

  if (hasUserAvatar) return 'user';
  if (hasClaudeAvatar) return 'assistant';

  // Strategy 5: Check DOM position - Claude typically shows messages in order
  // User messages often have specific background colors
  const bgColor = computedStyle.backgroundColor;
  const hasBgColor = bgColor && bgColor !== 'rgba(0, 0, 0, 0)' && bgColor !== 'transparent';

  // Claude user messages often have a background, assistant messages typically don't
  if (hasBgColor) {
    // Check if it's a light background (typical for user messages)
    return 'user';
  }

  // Default to assistant
  return 'assistant';
}

/**
 * Extracts all chat messages from the current Claude conversation
 * @returns {Array} Array of message objects
 */
function extractClaudeMessages() {
  const messages = [];
  const seenContent = new Set();
  const processedElements = new Set(); // Track processed elements to avoid duplicates

  console.log('Starting Claude message extraction...');

  // URL-based detection: Check if we're on a conversation page
  const isConversationPage = window.location.pathname.includes('/chat/') && window.location.pathname.match(/\/chat\/[a-f0-9-]+/i);

  if (!isConversationPage) {
    console.log('Not on a conversation page - returning empty');
    return messages;
  }

  console.log('On conversation page, extracting messages...');

  // Method 1: Find user and assistant messages by testid
  let messageElements = document.querySelectorAll('[data-testid="user-message"]');
  const assistantMessages = document.querySelectorAll('[class*="font-claude-response"]');
  console.log(`Method 1: Found ${messageElements.length} user messages and ${assistantMessages.length} assistant messages`);

  if (messageElements.length > 0 || assistantMessages.length > 0) {
    // Combine and sort by DOM order
    const allMessages = [...messageElements, ...assistantMessages].sort((a, b) => {
      return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });

    allMessages.forEach((element, index) => {
      // Skip if this element is nested inside another already-processed element
      let isNested = false;
      for (const processed of processedElements) {
        if (processed.contains(element) && processed !== element) {
          isNested = true;
          break;
        }
      }

      if (isNested) {
        console.log(`Skipping nested element (part of already processed message)`);
        return;
      }

      // Determine role
      const isUser = element.getAttribute('data-testid') === 'user-message';
      const role = isUser ? 'user' : 'assistant';

      const content = cleanText(extractTextWithLineBreaks(element));

      if (content && content.length > 0 && !seenContent.has(content)) {
        seenContent.add(content);
        messages.push({ role, content, timestamp: null });
        processedElements.add(element);
        console.log(`Message ${index + 1}: ${role} (${content.length} chars)`);
      }
    });
  }

  // Method 2: Fallback - Look for message containers by common patterns
  if (messages.length === 0) {
    console.log('Method 1 found nothing, trying generic message containers...');
    
    const potentialContainers = document.querySelectorAll(
      'div[class*="message"], div[role="article"], div[class*="turn"], div[class*="response"]'
    );
    console.log(`Found ${potentialContainers.length} potential message containers`);

    potentialContainers.forEach((element, index) => {
      // Skip if this element is nested inside another already-processed element
      let isNested = false;
      for (const processed of processedElements) {
        if (processed.contains(element) && processed !== element) {
          isNested = true;
          break;
        }
      }

      if (isNested) {
        return;
      }

      // Skip if already processed
      if (element.getAttribute('data-testid') === 'user-message' || element.classList.contains('font-claude-response')) {
        return;
      }

      const role = detectClaudeRole(element);
      const content = cleanText(extractTextWithLineBreaks(element));

      if (content && content.length > 0 && !seenContent.has(content)) {
        seenContent.add(content);
        messages.push({ role, content, timestamp: null });
        processedElements.add(element);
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
      const messages = extractClaudeMessages();
      const structuredData = structureChatData(messages);

      sendResponse({
        success: true,
        data: structuredData
      });
    } catch (error) {
      console.error('Error extracting Claude messages:', error);
      sendResponse({
        success: false,
        error: error.message
      });
    }
  }

  return true; // Keep the message channel open for async response
});
