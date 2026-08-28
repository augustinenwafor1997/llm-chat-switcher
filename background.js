/**
 * Background service worker for LLM Chat Switcher extension
 */

console.log('LLM Chat Switcher: Background service worker loaded');

// Store pending conversation data temporarily
let pendingConversation = null;
let targetTabId = null;

// Listen for messages from content scripts and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background received message:', request);

  // Handle chat switch request from popup
  if (request.type === 'PREPARE_CHAT_SWITCH') {
    console.log('Preparing chat switch to:', request.platform);
    pendingConversation = {
      platform: request.platform,
      prompt: request.prompt,
      data: request.data,
      timestamp: Date.now()
    };
    sendResponse({ success: true });
    return true;
  }

  // Handle request for pending conversation from content script
  if (request.type === 'GET_PENDING_CONVERSATION') {
    console.log('Content script requesting pending conversation');
    if (pendingConversation) {
      console.log('Sending pending conversation to tab:', sender.tab?.id);
      sendResponse({ conversation: pendingConversation });
      // Clear after sending
      pendingConversation = null;
    } else {
      console.log('No pending conversation available');
      sendResponse({ conversation: null });
    }
    return true;
  }

  return true; // Keep message channel open
});

// Listen for new tabs being created
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  // When a tab finishes loading, check if we have pending data for it
  if (changeInfo.status === 'complete' && pendingConversation) {
    const url = tab.url || '';
    const isTargetPlatform =
      (pendingConversation.platform === 'chatgpt' && (url.includes('chatgpt.com') || url.includes('chat.openai.com'))) ||
      (pendingConversation.platform === 'claude' && url.includes('claude.ai')) ||
      (pendingConversation.platform === 'gemini' && url.includes('gemini.google.com'));

    if (isTargetPlatform) {
      console.log('Target platform tab loaded, storing pending conversation in storage');

      // Store conversation in local storage so content scripts can access it
      // Content scripts listen for changes to pendingConversation
      chrome.storage.local.set({
        pendingConversation: pendingConversation
      }, () => {
        console.log('Pending conversation stored in chrome.storage.local');
        // Clear from memory after storing
        pendingConversation = null;
      });
    }
  }
});

// Optional: Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('LLM Chat Switcher installed');

    // Set default settings if needed
    chrome.storage.local.set({
      autoFormat: true,
      includeTimestamps: true
    });
  } else if (details.reason === 'update') {
    console.log('LLM Chat Switcher updated to version', chrome.runtime.getManifest().version);
  }
});

// Optional: Handle extension icon click (if not using popup)
chrome.action.onClicked.addListener((tab) => {
  console.log('Extension icon clicked for tab:', tab.id);
});
