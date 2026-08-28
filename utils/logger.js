/**
 * Centralized logging system for LLM Chat Switcher
 * Logs errors and transfer events to chrome.storage.local
 */

const Logger = {
  MAX_ERRORS: 100,
  MAX_TRANSFERS: 50,

  // Log an error
  async error(source, message, context = {}) {
    try {
      const result = await chrome.storage.local.get('errorLog');
      const errorLog = result.errorLog || [];

      errorLog.push({
        id: Date.now() + '-' + Math.random().toString(36).substr(2, 9),
        timestamp: new Date().toISOString(),
        source,
        message: message instanceof Error ? message.message : String(message),
        stack: message instanceof Error ? message.stack : null,
        context,
        url: typeof window !== 'undefined' ? window.location.href : 'background'
      });

      // Keep only recent errors
      if (errorLog.length > this.MAX_ERRORS) {
        errorLog.splice(0, errorLog.length - this.MAX_ERRORS);
      }

      await chrome.storage.local.set({ errorLog });
      console.error(`[Logger:${source}]`, message, context);
    } catch (e) {
      console.error('Logger failed:', e);
    }
  },

  // Log a transfer event
  async transfer(action, data = {}) {
    try {
      const result = await chrome.storage.local.get('transferLog');
      const transferLog = result.transferLog || [];

      transferLog.push({
        id: Date.now() + '-' + Math.random().toString(36).substr(2, 9),
        timestamp: new Date().toISOString(),
        action,
        ...data,
        url: typeof window !== 'undefined' ? window.location.href : 'background'
      });

      // Keep only recent transfers
      if (transferLog.length > this.MAX_TRANSFERS) {
        transferLog.splice(0, transferLog.length - this.MAX_TRANSFERS);
      }

      await chrome.storage.local.set({ transferLog });
      console.log(`[Transfer:${action}]`, data);
    } catch (e) {
      console.error('Logger failed:', e);
    }
  },

  // Get all error logs
  async getErrors() {
    const result = await chrome.storage.local.get('errorLog');
    return result.errorLog || [];
  },

  // Get all transfer logs
  async getTransfers() {
    const result = await chrome.storage.local.get('transferLog');
    return result.transferLog || [];
  },

  // Get all logs combined
  async getAll() {
    const result = await chrome.storage.local.get(['errorLog', 'transferLog']);
    return {
      errors: result.errorLog || [],
      transfers: result.transferLog || []
    };
  },

  // Clear all logs
  async clear() {
    await chrome.storage.local.set({ errorLog: [], transferLog: [] });
    console.log('[Logger] Logs cleared');
  },

  // Print logs to console (for debugging)
  async print() {
    const logs = await this.getAll();
    console.group('=== LLM Chat Switcher Logs ===');
    console.group('Errors (' + logs.errors.length + ')');
    logs.errors.forEach(e => console.log(e.timestamp, e.source, e.message, e.context));
    console.groupEnd();
    console.group('Transfers (' + logs.transfers.length + ')');
    logs.transfers.forEach(t => console.log(t.timestamp, t.action, t));
    console.groupEnd();
    console.groupEnd();
    return logs;
  }
};

// Make available globally in content script context
if (typeof window !== 'undefined') {
  window.Logger = Logger;
}

// Also expose a simple way to view logs from the page console
// Users can run: viewLogs() in the console
function viewLogs() {
  chrome.storage.local.get(['errorLog', 'transferLog'], (result) => {
    console.group('=== LLM Chat Switcher Logs ===');
    console.group('Errors (' + (result.errorLog?.length || 0) + ')');
    (result.errorLog || []).forEach(e => console.log(e.timestamp, e.source, e.message, e.context));
    console.groupEnd();
    console.group('Transfers (' + (result.transferLog?.length || 0) + ')');
    (result.transferLog || []).forEach(t => console.log(t.timestamp, t.action, t));
    console.groupEnd();
    console.groupEnd();
  });
}

function clearLogs() {
  chrome.storage.local.set({ errorLog: [], transferLog: [] }, () => {
    console.log('[Logger] Logs cleared');
  });
}

// Expose to window for console access
if (typeof window !== 'undefined') {
  window.viewLogs = viewLogs;
  window.clearLogs = clearLogs;

  // Test function to simulate errors
  window.simulateErrors = function() {
    console.log('Simulating errors...');

    // Simulate extraction error
    Logger.error('fab-ui.js', 'No messages found', {
      action: 'extractMessages',
      sourcePlatform: 'chatgpt'
    });

    // Simulate transfer failure
    Logger.error('fab-ui.js', new Error('Failed to prepare chat switch'), {
      action: 'transferTo',
      sourcePlatform: 'claude',
      targetPlatform: 'gemini'
    });

    // Simulate injection error
    Logger.error('chat-injector.js', 'Input element not found', {
      action: 'injectIntoChatGPT',
      targetPlatform: 'chatgpt',
      sourcePlatform: 'Gemini'
    });

    // Simulate failed transfer log
    Logger.transfer('INJECTION_FAILED', {
      targetPlatform: 'claude',
      sourcePlatform: 'ChatGPT',
      reason: 'retries exhausted'
    });

    console.log('Done! Run viewLogs() to see the simulated errors.');
  };
}
