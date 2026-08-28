const fs = require('fs');
const vm = require('vm');
const { JSDOM } = require('jsdom');
const path = require('path');

(async () => {
  // Create a simple DOM environment mimicking ChatGPT
  const dom = new JSDOM(`<!doctype html><html><body><main></main></body></html>`, { url: 'https://chatgpt.com/' });
  const sandbox = {
    window: dom.window,
    document: dom.window.document,
    navigator: dom.window.navigator,
    console: console,
    setTimeout: setTimeout,
    clearTimeout: clearTimeout,
  };

  // Minimal chrome stub used by scripts
  sandbox.chrome = {
    runtime: { onMessage: { addListener: () => {} } },
    storage: { local: { set: () => {}, get: () => {} } },
    tabs: { query: () => [] },
    scripting: {},
    action: { onClicked: { addListener: () => {} } }
  };

  vm.createContext(sandbox);

  // Load utils/common.js into sandbox
  const commonPath = path.resolve(__dirname, '..', 'utils', 'common.js');
  const chatgptPath = path.resolve(__dirname, '..', 'content-scripts', 'chatgpt.js');

  try {
    const commonSrc = fs.readFileSync(commonPath, 'utf8');
    vm.runInContext(commonSrc, sandbox, { filename: commonPath });
  } catch (err) {
    console.error('Failed to load common.js:', err);
    process.exit(2);
  }

  try {
    const chatSrc = fs.readFileSync(chatgptPath, 'utf8');
    vm.runInContext(chatSrc, sandbox, { filename: chatgptPath });
  } catch (err) {
    console.error('Failed to load chatgpt.js:', err);
    process.exit(3);
  }

  // Build sample message DOM nodes similar to ChatGPT
  const main = sandbox.document.querySelector('main');

  const userMsg = sandbox.document.createElement('div');
  userMsg.setAttribute('data-message-author-role', 'user');
  const userContent = sandbox.document.createElement('div');
  userContent.className = 'markdown';
  userContent.textContent = 'How long would it take to prep for the Linux certification exam?';
  userMsg.appendChild(userContent);

  const assistantMsg = sandbox.document.createElement('div');
  assistantMsg.setAttribute('data-message-author-role', 'assistant');
  const asContent = sandbox.document.createElement('div');
  asContent.className = 'markdown';
  asContent.textContent = 'About 4-12 weeks depending on prior experience.';
  assistantMsg.appendChild(asContent);

  main.appendChild(userMsg);
  main.appendChild(assistantMsg);

  // Call the extractor from the sandbox
  try {
    const messages = sandbox.extractChatGPTMessages();
    console.log('Extractor returned messages:', messages);

    if (!Array.isArray(messages) || messages.length < 2) {
      console.error('Test failed: expected at least 2 messages');
      process.exit(4);
    }

    if (messages[0].role !== 'user' || !messages[0].content.includes('Linux')) {
      console.error('Test failed: first message mismatch');
      process.exit(5);
    }

    if (messages[1].role !== 'assistant' || !messages[1].content.includes('4-12')) {
      console.error('Test failed: assistant message mismatch');
      process.exit(6);
    }

    console.log('Test passed: basic ChatGPT extraction works.');
    process.exit(0);
  } catch (err) {
    console.error('Error running extractor:', err);
    process.exit(7);
  }
})();
