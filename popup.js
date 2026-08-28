/**
 * Popup script for LLM Chat Switcher extension
 */

let extractedData = null;
let currentPlatform = null;

// DOM elements
const extractBtn = document.getElementById('extractBtn');
const copyBtn = document.getElementById('copyBtn');
const statusIndicator = document.getElementById('statusIndicator');
const statusText = document.getElementById('statusText');
const infoSection = document.getElementById('info');
const infoSource = document.getElementById('infoSource');
const infoMessages = document.getElementById('infoMessages');
const infoTimestamp = document.getElementById('infoTimestamp');
const previewSection = document.getElementById('preview');
const previewContent = document.getElementById('previewContent');
const togglePreview = document.getElementById('togglePreview');

// Switcher elements
const switcherSection = document.getElementById('switcher');
const targetPlatformSelect = document.getElementById('targetPlatform');
const switchBtn = document.getElementById('switchBtn');

// Set status
function setStatus(text, type = 'ready') {
  statusText.textContent = text;

  // Update indicator color
  switch (type) {
    case 'ready':
      statusIndicator.style.background = '#28a745';
      break;
    case 'working':
      statusIndicator.style.background = '#ffc107';
      break;
    case 'success':
      statusIndicator.style.background = '#28a745';
      break;
    case 'error':
      statusIndicator.style.background = '#dc3545';
      break;
  }
}

// Inject content script if not already loaded
async function ensureContentScript(tabId, url) {
  const scriptFile = PlatformConfig.getContentScript(url);

  if (!scriptFile) {
    console.warn('No content script found for URL:', url);
    return;
  }

  try {
    // Try to inject the content script
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      files: ['utils/common.js', scriptFile]
    });
  } catch (error) {
    // Script might already be injected, which is fine
    console.log('Content script injection attempt:', error.message);
  }
}

// Extract chat from current tab
async function extractChat() {
  try {
    setStatus('Extracting chat...', 'working');
    extractBtn.disabled = true;

    // Get active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab) {
      throw new Error('No active tab found');
    }

    // Check if we're on a supported site using PlatformConfig
    const url = tab.url;
    const isSupported = PlatformConfig.isSupported(url);

    if (!isSupported) {
      throw new Error(PlatformConfig.getUnsupportedMessage());
    }

    // Ensure content script is loaded
    await ensureContentScript(tab.id, url);

    // Wait a moment for script to initialize
    await new Promise(resolve => setTimeout(resolve, 100));

    // Send message to content script
    const response = await chrome.tabs.sendMessage(tab.id, { action: 'extractChat' });

    if (response && response.success) {
      extractedData = response.data;
      displayExtractedData(extractedData);
      setStatus('Chat extracted successfully!', 'success');
      copyBtn.disabled = false;
    } else {
      throw new Error(response?.error || 'Failed to extract chat');
    }
  } catch (error) {
    console.error('Error extracting chat:', error);

    // Better error messages
    let errorMessage = error.message;
    if (errorMessage.includes('Receiving end does not exist')) {
      errorMessage = 'Could not connect. Please refresh the page and try again.';
    }

    setStatus(`Error: ${errorMessage}`, 'error');
    extractedData = null;
    copyBtn.disabled = true;
    infoSection.style.display = 'none';
    previewSection.style.display = 'none';
  } finally {
    extractBtn.disabled = false;
  }
}

// Display extracted data
function displayExtractedData(data) {
  // Show info section
  infoSection.style.display = 'block';
  infoSource.textContent = data.source || 'Unknown';
  infoMessages.textContent = data.totalMessages || 0;

  const timestamp = new Date(data.timestamp);
  infoTimestamp.textContent = timestamp.toLocaleString();

  // Show preview
  previewSection.style.display = 'block';
  previewContent.textContent = JSON.stringify(data, null, 2);

  // Show switcher section
  switcherSection.style.display = 'block';

  // Store current platform and update selector
  currentPlatform = data.source.toLowerCase();
  updatePlatformSelector();
}

// Copy JSON to clipboard
async function copyToClipboard() {
  try {
    if (!extractedData) {
      throw new Error('No data to copy');
    }

    const jsonString = JSON.stringify(extractedData, null, 2);
    await navigator.clipboard.writeText(jsonString);

    // Update button to show success
    const originalText = copyBtn.innerHTML;
    copyBtn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
        <path d="M10.97 4.97a.75.75 0 0 1 1.07 1.05l-3.99 4.99a.75.75 0 0 1-1.08.02L4.324 8.384a.75.75 0 1 1 1.06-1.06l2.094 2.093 3.473-4.425a.267.267 0 0 1 .02-.022z"/>
      </svg>
      Copied!
    `;

    setTimeout(() => {
      copyBtn.innerHTML = originalText;
    }, 2000);

    setStatus('JSON copied to clipboard!', 'success');
  } catch (error) {
    console.error('Error copying to clipboard:', error);
    setStatus('Failed to copy to clipboard', 'error');
  }
}

// Toggle preview visibility
function togglePreviewVisibility() {
  if (previewContent.style.display === 'none') {
    previewContent.style.display = 'block';
  } else {
    previewContent.style.display = 'none';
  }
}

// Update platform selector - disable current platform
function updatePlatformSelector() {
  const options = targetPlatformSelect.querySelectorAll('option');

  options.forEach(option => {
    if (option.value === '') return; // Skip placeholder

    // Disable the current platform
    if (option.value === currentPlatform) {
      option.disabled = true;
      option.textContent = option.textContent.split(' (')[0] + ' (Current)';
    } else {
      option.disabled = false;
      // Remove any "(Current)" text from other options
      option.textContent = option.textContent.split(' (')[0];
    }
  });

  // Reset selection
  targetPlatformSelect.value = '';
  switchBtn.disabled = true;
}

// Platform URLs mapping
const PLATFORM_URLS = {
  chatgpt: 'https://chatgpt.com',
  claude: 'https://claude.ai/new',
  gemini: 'https://gemini.google.com/app'
};

// Format conversation as prompt text
function formatConversationAsPrompt(data) {
  let prompt = `Continue the following conversation:\n\n`;

  data.messages.forEach((msg) => {
    const role = msg.role === 'user' ? 'User' : 'Assistant';
    prompt += `${role}: ${msg.content}\n\n`;
  });

  prompt += `---\n\nPlease continue this conversation naturally.`;

  return prompt;
}

// Build a transfer prompt that tells the target LLM to only acknowledge receipt
function buildTransferPrompt(data) {
  // Basic conversation block
  // preprocess message content to preserve code/tables
  function detectCodeLanguage(text) {
    const t = text;
    if (/\bdef\s+\w+\(|\bimport\s+\w+/.test(t)) return 'python';
    if (/\bfunction\s+\w+\(|\bconsole\.log\b|\bconst\s+\w+|\blet\s+\w+|\bvar\s+\w+/.test(t)) return 'javascript';
    if (/^\s*<\/?[a-zA-Z]+/.test(t)) return 'html';
    if (/^\s*SELECT\s+.+\s+FROM\s+/i.test(t)) return 'sql';
    return '';
  }

  function isCode(text) {
    if (!text) return false;
    const lines = text.split('\n');
    if (lines.length <= 1) return false;
    const codeIndicators = [/\{\s*\}/, /;\s*$/, /=>/, /console\.log\(/, /^\s*\w+\s*=/, /^\s*def\s+\w+/, /^\s*function\s+/];
    let matches = 0;
    for (const r of codeIndicators) if (r.test(text)) matches++;
    const indented = lines.filter(l => /^\s{2,}/.test(l)).length;
    return matches >= 1 || indented >= Math.max(1, Math.floor(lines.length / 4));
  }

  function isMarkdownTable(text) {
    if (!text) return false;
    const lines = text.trim().split('\n').map(l => l.trim());
    if (lines.length < 2) return false;
    // header with | and separator line with -
    return /\|/.test(lines[0]) && /:-?-?:?/.test(lines[1]) || lines.slice(0,3).every(l=>/,/.test(l));
  }

  function parseMarkdownTable(text) {
    const lines = text.trim().split('\n').map(l => l.trim()).filter(l=>l.length);
    if (lines.length < 2) return [];
    const header = lines[0].replace(/^\||\|$/g, '').split('|').map(h=>h.trim());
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

  function preprocessMessageContent(content) {
    if (!content) return '';
    // Preserve existing fenced blocks
    if (/```/.test(content)) return content;

    if (isCode(content)) {
      const lang = detectCodeLanguage(content) || '';
      return '```' + lang + '\n' + content + '\n```';
    }

    if (isMarkdownTable(content)) {
      const parsed = parseMarkdownTable(content);
      if (parsed.length) {
        return content + '\n\n```json\n' + JSON.stringify(parsed, null, 2) + '\n```';
      }
      // fallback: return original
      return content;
    }

    return content;
  }

  const convoBlock = data.messages.map((m) => {
    const role = m.role === 'user' ? 'User' : 'Assistant';
    const processed = preprocessMessageContent(m.content);
    return `${role}: ${processed}`;
  }).join('\n\n');

  // Instruction to the receiving model: only acknowledge receipt and readiness
  const instruction = `You are receiving a transferred conversation from another model. Do NOT answer or continue the conversation now. Instead, reply only with a short acknowledgement that you have received the conversation and are ready to proceed, for example: \"I understand and I'm ready to proceed.\"`;

  return `${instruction}\n\nTransferred conversation:\n\n${convoBlock}\n\nWhen you acknowledge, wait for the user's next instruction.`;
}

// Handle platform selection change
function onPlatformSelect() {
  const selectedPlatform = targetPlatformSelect.value;

  // Enable switch button only if a valid platform is selected
  if (selectedPlatform && selectedPlatform !== currentPlatform) {
    switchBtn.disabled = false;
  } else {
    switchBtn.disabled = true;
  }
}

// Switch chat to selected platform
async function switchChat() {
  try {
    const targetPlatform = targetPlatformSelect.value;

    if (!targetPlatform || !extractedData) {
      throw new Error('Please select a platform');
    }

    setStatus('Opening new tab...', 'working');

    // Get the URL for the target platform
    const platformUrl = PLATFORM_URLS[targetPlatform];

    if (!platformUrl) {
      throw new Error('Invalid platform selected');
    }

    // Format the conversation as a transfer prompt that asks the target LLM to acknowledge only
    const conversationPrompt = buildTransferPrompt(extractedData);

    console.log('Sending PREPARE_CHAT_SWITCH message to background worker...');
    console.log('Platform:', targetPlatform);
    console.log('Prompt length:', conversationPrompt.length);

    // Send message to background worker to store the conversation
    const response = await chrome.runtime.sendMessage({
      type: 'PREPARE_CHAT_SWITCH',
      platform: targetPlatform,
      prompt: conversationPrompt,
      data: extractedData
    });

    console.log('Background worker response:', response);

    if (!response || !response.success) {
      alert('ERROR: Failed to prepare chat switch');
      return;
    }

    console.log('✓ Background worker confirmed data stored');

    // Open new tab with the target platform
    console.log('Opening tab with URL:', platformUrl);
    await chrome.tabs.create({
      url: platformUrl,
      active: true
    });

    setStatus(`Opened ${targetPlatform} in new tab!`, 'success');

    // Don't close popup for debugging
    // setTimeout(() => {
    //   window.close();
    // }, 1500);

  } catch (error) {
    console.error('Error switching chat:', error);
    setStatus(`Error: ${error.message}`, 'error');
  }
}

// Event listeners
extractBtn.addEventListener('click', extractChat);
copyBtn.addEventListener('click', copyToClipboard);
togglePreview.addEventListener('click', togglePreviewVisibility);
targetPlatformSelect.addEventListener('change', onPlatformSelect);
switchBtn.addEventListener('click', switchChat);

// Initialize
setStatus('Ready', 'ready');
