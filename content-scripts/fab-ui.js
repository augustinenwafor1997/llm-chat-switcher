/**
 * Floating Action Button UI for LLM Chat Switcher
 * Adds a floating button on supported LLM pages for quick chat transfers
 *
 * Flow: Click button → Extract chat → Show dropdown with transfer options
 */

console.log('LLM Chat Switcher: FAB UI loaded');

// Cached extracted data
let extractedData = null;

// Platform detection
function getCurrentPlatform() {
  const hostname = window.location.hostname;
  if (hostname.includes('chatgpt.com') || hostname.includes('chat.openai.com')) {
    return 'chatgpt';
  } else if (hostname.includes('claude.ai')) {
    return 'claude';
  } else if (hostname.includes('gemini.google.com')) {
    return 'gemini';
  }
  return null;
}

// Platform URLs
const PLATFORM_URLS = {
  chatgpt: 'https://chatgpt.com',
  claude: 'https://claude.ai/new',
  gemini: 'https://gemini.google.com/app'
};

// Platform names
const PLATFORM_NAMES = {
  chatgpt: 'ChatGPT',
  claude: 'Claude',
  gemini: 'Gemini'
};

// SVG Icons
const ICONS = {
  extension: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="24" height="24">
    <path d="M7 16V4M7 4L3 8M7 4L11 8"/>
    <path d="M17 8V20M17 20L21 16M17 20L13 16"/>
  </svg>`,
  chatgpt: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 671.194 680.2487"><path d="M626.9464,278.4037a169.4492,169.4492,0,0,0-14.5642-139.187A171.3828,171.3828,0,0,0,427.7883,56.9841,169.45,169.45,0,0,0,299.9746.0034,171.3985,171.3985,0,0,0,136.4751,118.6719,169.5077,169.5077,0,0,0,23.1574,200.8775,171.41,171.41,0,0,0,44.2385,401.845,169.4564,169.4564,0,0,0,58.8021,541.0325a171.4,171.4,0,0,0,184.5945,82.2318A169.4474,169.4474,0,0,0,371.21,680.2454,171.4,171.4,0,0,0,534.7642,561.51a169.504,169.504,0,0,0,113.3175-82.2063,171.4116,171.4116,0,0,0-21.1353-200.9ZM371.2647,635.7758a127.1077,127.1077,0,0,1-81.6027-29.5024c1.0323-.5629,2.8435-1.556,4.0237-2.2788L429.13,525.7575a22.0226,22.0226,0,0,0,11.1306-19.27V315.5368l57.25,33.0567a2.0332,2.0332,0,0,1,1.1122,1.568V508.2972A127.64,127.64,0,0,1,371.2647,635.7758ZM97.3705,518.7985a127.0536,127.0536,0,0,1-15.2074-85.4256c1.0057.6037,2.7624,1.6768,4.0231,2.4012L221.63,514.01a22.04,22.04,0,0,0,22.2492,0L409.243,418.5281v66.1134a2.0529,2.0529,0,0,1-.818,1.7568l-136.92,79.0534a127.6145,127.6145,0,0,1-174.134-46.6532ZM61.7391,223.1114a127.0146,127.0146,0,0,1,66.3545-55.8944c0,1.1667-.067,3.2329-.067,4.6665V328.3561a22.0038,22.0038,0,0,0,11.1173,19.2578l165.3629,95.4695-57.2481,33.055a2.0549,2.0549,0,0,1-1.9319.1752l-136.933-79.1215A127.6139,127.6139,0,0,1,61.7391,223.1114ZM532.0959,332.5668,366.7308,237.0854l57.25-33.0431a2.0455,2.0455,0,0,1,1.93-.1735l136.934,79.0535a127.5047,127.5047,0,0,1-19.7,230.055V351.8247a21.9961,21.9961,0,0,0-11.0489-19.2579Zm56.9793-85.7589c-1.0051-.6174-2.7618-1.6769-4.0219-2.4L449.6072,166.1712a22.07,22.07,0,0,0-22.2475,0L261.9963,261.6543V195.5409a2.0529,2.0529,0,0,1,.818-1.7567l136.9205-78.988a127.4923,127.4923,0,0,1,189.34,132.0117ZM230.8716,364.6456,173.6082,331.589a2.0321,2.0321,0,0,1-1.1122-1.57V171.8835A127.4926,127.4926,0,0,1,381.5636,73.9884c-1.0322.5633-2.83,1.5558-4.0236,2.28L242.0957,154.5044a22.0025,22.0025,0,0,0-11.1306,19.2566Zm31.0975-67.0521L335.62,255.0559l73.6488,42.51v85.0481L335.62,425.1266l-73.6506-42.5122Z"/></svg>`,
  claude: `<svg height="24" style="flex:none;line-height:1" viewBox="0 0 24 24" width="24" xmlns="http://www.w3.org/2000/svg"><title>Claude</title><path d="M4.709 15.955l4.72-2.647.08-.23-.08-.128H9.2l-.79-.048-2.698-.073-2.339-.097-2.266-.122-.571-.121L0 11.784l.055-.352.48-.321.686.06 1.52.103 2.278.158 1.652.097 2.449.255h.389l.055-.157-.134-.098-.103-.097-2.358-1.596-2.552-1.688-1.336-.972-.724-.491-.364-.462-.158-1.008.656-.722.881.06.225.061.893.686 1.908 1.476 2.491 1.833.365.304.145-.103.019-.073-.164-.274-1.355-2.446-1.446-2.49-.644-1.032-.17-.619a2.97 2.97 0 01-.104-.729L6.283.134 6.696 0l.996.134.42.364.62 1.414 1.002 2.229 1.555 3.03.456.898.243.832.091.255h.158V9.01l.128-1.706.237-2.095.23-2.695.08-.76.376-.91.747-.492.584.28.48.685-.067.444-.286 1.851-.559 2.903-.364 1.942h.212l.243-.242.985-1.306 1.652-2.064.73-.82.85-.904.547-.431h1.033l.76 1.129-.34 1.166-1.064 1.347-.881 1.142-1.264 1.7-.79 1.36.073.11.188-.02 2.856-.606 1.543-.28 1.841-.315.833.388.091.395-.328.807-1.969.486-2.309.462-3.439.813-.042.03.049.061 1.549.146.662.036h1.622l3.02.225.79.522.474.638-.079.485-1.215.62-1.64-.389-3.829-.91-1.312-.329h-.182v.11l1.093 1.068 2.006 1.81 2.509 2.33.127.578-.322.455-.34-.049-2.205-1.657-.851-.747-1.926-1.62h-.128v.17l.444.649 2.345 3.521.122 1.08-.17.353-.608.213-.668-.122-1.374-1.925-1.415-2.167-1.143-1.943-.14.08-.674 7.254-.316.37-.729.28-.607-.461-.322-.747.322-1.476.389-1.924.315-1.53.286-1.9.17-.632-.012-.042-.14.018-1.434 1.967-2.18 2.945-1.726 1.845-.414.164-.717-.37.067-.662.401-.589 2.388-3.036 1.44-1.882.93-1.086-.006-.158h-.055L4.132 18.56l-1.13.146-.487-.456.061-.746.231-.243 1.908-1.312-.006.006z" fill="#D97757" fill-rule="nonzero"></path></svg>`,
  gemini: `<svg height="24" style="flex:none;line-height:1" viewBox="0 0 24 24" width="24" xmlns="http://www.w3.org/2000/svg"><title>Gemini</title><path d="M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" fill="#3186FF"></path><path d="M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" fill="url(#lobe-icons-gemini-fill-0)"></path><path d="M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" fill="url(#lobe-icons-gemini-fill-1)"></path><path d="M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" fill="url(#lobe-icons-gemini-fill-2)"></path><defs><linearGradient gradientUnits="userSpaceOnUse" id="lobe-icons-gemini-fill-0" x1="7" x2="11" y1="15.5" y2="12"><stop stop-color="#08B962"></stop><stop offset="1" stop-color="#08B962" stop-opacity="0"></stop></linearGradient><linearGradient gradientUnits="userSpaceOnUse" id="lobe-icons-gemini-fill-1" x1="8" x2="11.5" y1="5.5" y2="11"><stop stop-color="#F94543"></stop><stop offset="1" stop-color="#F94543" stop-opacity="0"></stop></linearGradient><linearGradient gradientUnits="userSpaceOnUse" id="lobe-icons-gemini-fill-2" x1="3.5" x2="17.5" y1="13.5" y2="12"><stop stop-color="#FABC12"></stop><stop offset=".46" stop-color="#FABC12" stop-opacity="0"></stop></linearGradient></defs></svg>`

};

// Inject CSS styles
function injectStyles() {
  if (document.getElementById('llm-fab-styles')) return;

  const style = document.createElement('style');
  style.id = 'llm-fab-styles';
  style.textContent = `
    #llm-fab-container {
      position: fixed;
      top: 70px;
      right: 20px;
      z-index: 999998;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }

    #llm-fab-btn {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: linear-gradient(135deg, #1a1a2e, #16213e);
      border: 1px solid #0f3460;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #4da6ff;
      transition: all 0.2s ease;
    }

    #llm-fab-btn:hover {
      transform: scale(1.05);
      box-shadow: 0 6px 16px rgba(0,0,0,0.4);
    }

    #llm-fab-btn.loading {
      pointer-events: none;
    }

    #llm-fab-dropdown {
      position: absolute;
      top: 52px;
      right: 0;
      min-width: 100px;
      // background: linear-gradient(135deg, #1a1a2e, #16213e);
      background: rgba(255, 255, 255, 0.15); /* translucent layer */
      backdrop-filter: blur(20px) saturate(180%);
      -webkit-backdrop-filter: blur(20px) saturate(180%);
      border: 1px solid rgba(255, 255, 255, 0.3);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
      border-radius: 5px;
      //border: 1px solid #0f3460;
      //border-radius: 10px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.4);
      opacity: 0;
      transform: translateY(-10px);
      pointer-events: none;
      transition: all 0.2s ease;
    }

    #llm-fab-dropdown.open {
      opacity: 1;
      transform: translateY(0);
      pointer-events: auto;
    }

    .llm-fab-header {
      padding: 10px 12px;
      font-size: 11px;
      font-weight: 600;
      color: #8892a0;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-bottom: 1px solid #0f3460;
    }

    .llm-fab-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px;
      cursor: pointer;
      color: #e8e8e8;
      font-size: 14px;
      border: none;
      background: none;
      width: 100%;
      text-align: left;
      transition: background 0.15s;
    }

    .llm-fab-item:hover {
      background: rgba(77,166,255,0.1);
    }

    .llm-fab-item.chatgpt { color: #000000; }
    .llm-fab-item.claude { color: #d97706; }
    .llm-fab-item.gemini { color: #4285f4; }

    .llm-fab-status {
      padding: 14px;
      text-align: center;
      color: #8892a0;
      font-size: 13px;
    }

    .llm-fab-status.error {
      color: #ef4444;
    }

    .llm-fab-status.empty {
      color: #a0a0a0;
      font-style: italic;
    }

    .llm-fab-spinner {
      display: inline-block;
      width: 18px;
      height: 18px;
      border: 2px solid rgba(255,255,255,0.2);
      border-top-color: #4da6ff;
      border-radius: 50%;
      animation: llm-fab-spin 0.8s linear infinite;
    }

    @keyframes llm-fab-spin {
      to { transform: rotate(360deg); }
    }
  `;
  document.head.appendChild(style);
}

// Build transfer prompt
function buildTransferPrompt(data) {
  const convoBlock = data.messages.map(m => {
    const role = m.role === 'user' ? 'User' : 'Assistant';
    return `${role}: ${m.content}`;
  }).join('\n\n');

  const instruction = `You are receiving a transferred conversation from another model. Do NOT answer or continue the conversation now. Instead, reply only with a short acknowledgement that you have received the conversation and are ready to proceed, for example: "I understand and I'm ready to proceed."`;

  return `${instruction}\n\nTransferred conversation:\n\n${convoBlock}\n\nWhen you acknowledge, wait for the user's next instruction.`;
}

// Transfer to target platform (called when dropdown item is clicked)
async function transferTo(targetPlatform, dropdown) {
  const sourcePlatform = getCurrentPlatform();
  console.log(`FAB: Transferring from ${sourcePlatform} to ${targetPlatform}`);
  console.log('FAB: extractedData:', extractedData);

  if (!extractedData) {
    console.error('FAB: No extracted data!');
    Logger.error('fab-ui.js', 'No extracted data', { action: 'transferTo', sourcePlatform, targetPlatform });
    dropdown.innerHTML = `<div class="llm-fab-status error">No data extracted</div>`;
    return;
  }

  try {
    // Build prompt
    const prompt = buildTransferPrompt(extractedData);
    console.log('FAB: Built prompt, length:', prompt.length);

    // Log transfer initiation
    Logger.transfer('TRANSFER_INITIATED', {
      sourcePlatform,
      targetPlatform,
      messageCount: extractedData?.messages?.length || 0,
      promptLength: prompt.length
    });

    console.log('FAB: Sending PREPARE_CHAT_SWITCH to background...');
    // Use PREPARE_CHAT_SWITCH message type (same as popup.js)
    const response = await chrome.runtime.sendMessage({
      type: 'PREPARE_CHAT_SWITCH',
      platform: targetPlatform,
      prompt: prompt,
      data: extractedData
    });

    console.log('FAB: Background response:', response);

    if (!response || !response.success) {
      throw new Error('Failed to prepare chat switch');
    }

    console.log('FAB: Opening target URL:', PLATFORM_URLS[targetPlatform]);
    // Open target
    window.open(PLATFORM_URLS[targetPlatform], '_blank');

    // Close dropdown
    dropdown.classList.remove('open');

  } catch (error) {
    console.error('FAB: Transfer error:', error);
    Logger.error('fab-ui.js', error, { action: 'transferTo', sourcePlatform, targetPlatform });
    dropdown.innerHTML = `<div class="llm-fab-status error">Error: ${error.message}</div>`;
  }
}

// Show platform options in dropdown
function showPlatformOptions(dropdown) {
  const currentPlatform = getCurrentPlatform();
  const msgCount = extractedData?.messages?.length || 0;

  // dropdown.innerHTML = `<div class="llm-fab-header">Transfer ${msgCount} messages to</div>`;
  dropdown.innerHTML = '';
  ['chatgpt', 'claude', 'gemini'].forEach(platform => {
    if (platform === currentPlatform) return;

    const btn = document.createElement('button');
    btn.className = `llm-fab-item ${platform}`;
    btn.innerHTML = `${ICONS[platform]} ${PLATFORM_NAMES[platform]}`;
    btn.onclick = (e) => {
      e.stopPropagation();
      transferTo(platform, dropdown);
    };
    dropdown.appendChild(btn);
  });

  dropdown.classList.add('open');
}

// Extract messages based on current platform
function extractMessages() {
  const platform = getCurrentPlatform();
  console.log('FAB extractMessages called for platform:', platform);

  let messages = [];

  // Call the appropriate extraction function (defined in chatgpt.js, claude.js, gemini.js)
  try {
    if (platform === 'chatgpt') {
      console.log('Calling extractChatGPTMessages, exists:', typeof extractChatGPTMessages);
      messages = extractChatGPTMessages();
    } else if (platform === 'claude') {
      console.log('Calling extractClaudeMessages, exists:', typeof extractClaudeMessages);
      messages = extractClaudeMessages();
    } else if (platform === 'gemini') {
      console.log('Calling extractGeminiMessages, exists:', typeof extractGeminiMessages);
      messages = extractGeminiMessages();
    }
  } catch (e) {
    console.error('Extraction function error:', e);
    throw e;
  }

  console.log('Extracted messages:', messages?.length);

  if (!messages || messages.length === 0) {
    throw new Error('No messages found');
  }

  // Structure the data (structureChatData is defined in common.js)
  return structureChatData(messages);
}

// Handle main button click - extract and show dropdown
async function handleButtonClick(btn, dropdown) {
  // Show loading state on button
  btn.innerHTML = `<span class="llm-fab-spinner"></span>`;
  btn.classList.add('loading');

  try {
    // Extract chat directly (functions are in the same context)
    const data = extractMessages();

    console.log(`Extracted ${data.messages.length} messages`);

    // Cache the extracted data
    extractedData = data;

    // Restore button icon
    btn.innerHTML = ICONS.extension;
    btn.classList.remove('loading');

    // Show dropdown with platform options
    if(dropdown.classList.contains('open')) {
      dropdown.classList.remove('open');
      return;
    }else{
      showPlatformOptions(dropdown);
    }

  } catch (error) {
    console.log('Extraction result:', error.message);

    // Clear cached data on extraction failure
    extractedData = null;

    // Restore button icon
    btn.innerHTML = ICONS.extension;
    btn.classList.remove('loading');

    // For empty chat, just don't open dropdown at all - nothing to transfer
    if (error.message === 'No messages found') {
      console.log('FAB: No conversation to transfer, dropdown stays closed');
      dropdown.classList.remove('open');
      return;
    }

    // Log and show actual errors only
    Logger.error('fab-ui.js', error, { action: 'extractMessages', platform: getCurrentPlatform() });
    dropdown.innerHTML = `<div class="llm-fab-status error">${error.message}</div>`;
    dropdown.classList.add('open');

    // Hide error after 3 seconds
    setTimeout(() => {
      dropdown.classList.remove('open');
    }, 3000);
  }
}

// Create FAB
function createFAB() {
  const currentPlatform = getCurrentPlatform();
  if (!currentPlatform) return;
  if (document.getElementById('llm-fab-container')) return;

  injectStyles();

  // Container
  const container = document.createElement('div');
  container.id = 'llm-fab-container';

  // Main button
  const btn = document.createElement('button');
  btn.id = 'llm-fab-btn';
  btn.innerHTML = ICONS.extension;
  btn.title = 'Extract and transfer conversation';

  // Dropdown
  const dropdown = document.createElement('div');
  dropdown.id = 'llm-fab-dropdown';

  container.appendChild(btn);
  container.appendChild(dropdown);
  document.body.appendChild(container);

  // Main button click - extract then show dropdown
  btn.onclick = (e) => {
    e.stopPropagation();
    handleButtonClick(btn, dropdown);
  };

  // Close dropdown on outside click
  document.addEventListener('click', (e) => {
    if (!container.contains(e.target)) {
      dropdown.classList.remove('open');
    }
  });

  console.log(`FAB created for ${currentPlatform}`);
}

// Initialize
function init() {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createFAB);
  } else {
    createFAB();
  }
  // Retry for SPAs
  setTimeout(createFAB, 1500);
}

init();
