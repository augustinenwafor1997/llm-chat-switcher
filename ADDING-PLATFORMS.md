# Adding New LLM Platforms

This guide explains how to add support for new LLM platforms to the extension.

## Overview

The extension now uses a centralized configuration system. To add a new platform, you only need to:
1. Add the platform to the config files
2. Create a content script for that platform
3. Rebuild the manifest

## Quick Start

### Step 1: Add Platform to Config

Open [config-loader.js](config-loader.js) and add your platform to the `LLM_PLATFORMS` object:

```javascript
const LLM_PLATFORMS = {
  // ... existing platforms ...

  // New platform
  yourplatform: {
    name: 'Your Platform Name',
    domains: ['yourplatform.com', 'www.yourplatform.com'],
    contentScript: 'content-scripts/yourplatform.js',
    enabled: true  // Set to false until you're ready to test
  }
};
```

Also add the same entry to [config.js](config.js) (for the build script):

```javascript
const LLM_PLATFORMS = {
  // ... existing platforms ...

  yourplatform: {
    name: 'Your Platform Name',
    urls: [
      'https://yourplatform.com/*',
      'https://www.yourplatform.com/*'
    ],
    contentScript: 'content-scripts/yourplatform.js',
    enabled: true
  }
};
```

### Step 2: Add to Platform Map

Open [utils/common.js](utils/common.js) and add the domain to `PLATFORM_MAP`:

```javascript
const PLATFORM_MAP = {
  // ... existing platforms ...
  'yourplatform.com': 'Your Platform Name'
};
```

### Step 3: Create Content Script

Create a new file `content-scripts/yourplatform.js`:

```javascript
/**
 * Content script for extracting chat messages from Your Platform
 */

console.log('LLM Chat Switcher: Your Platform content script loaded');

/**
 * Extracts all chat messages from the current conversation
 * @returns {Array} Array of message objects
 */
function extractYourPlatformMessages() {
  const messages = [];

  // TODO: Implement extraction logic for your platform
  // Inspect the platform's DOM structure and extract messages

  // Example structure:
  // Look for message containers
  const messageElements = document.querySelectorAll('.message-container');

  messageElements.forEach((element) => {
    // Determine if it's a user or assistant message
    const isUser = element.classList.contains('user-message');
    const role = isUser ? 'user' : 'assistant';

    // Extract content
    const contentElement = element.querySelector('.message-text');
    if (contentElement) {
      const content = cleanText(contentElement.innerText || contentElement.textContent);

      if (content) {
        messages.push({
          role: role,
          content: content,
          timestamp: null
        });
      }
    }
  });

  return messages;
}

/**
 * Handles message extraction request from popup
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extractChat') {
    try {
      const messages = extractYourPlatformMessages();
      const structuredData = structureChatData(messages);

      sendResponse({
        success: true,
        data: structuredData
      });
    } catch (error) {
      console.error('Error extracting messages:', error);
      sendResponse({
        success: false,
        error: error.message
      });
    }
  }

  return true; // Keep the message channel open for async response
});
```

### Step 4: Rebuild Manifest

Run the build script to regenerate `manifest.json`:

```bash
node build-manifest.js
```

This will automatically update the manifest with your new platform.

### Step 5: Test

1. Reload the extension in your browser
2. Navigate to the new platform's website
3. Have a conversation
4. Click the extension icon
5. Click "Extract Chat"
6. Verify the messages are extracted correctly

## Detailed Guide

### Understanding the DOM Structure

Before creating the content script, you need to understand how the platform structures its chat messages:

1. **Open the platform's chat interface**
2. **Open DevTools (F12)**
3. **Inspect the chat messages**
4. **Identify:**
   - Container elements for messages
   - How to distinguish user vs assistant messages
   - Where the message text content is located
   - Any special classes or attributes

### Writing the Extraction Function

The extraction function should:

1. **Find all message elements** using `querySelectorAll()`
2. **Loop through each message**
3. **Determine the role** (user or assistant)
4. **Extract the content** using `innerText` or `textContent`
5. **Clean the text** using the `cleanText()` utility
6. **Return an array** of message objects

Example patterns:

#### Pattern 1: Class-based detection

```javascript
const userMessages = document.querySelectorAll('.user-message');
userMessages.forEach((msg) => {
  messages.push({
    role: 'user',
    content: cleanText(msg.innerText),
    timestamp: null
  });
});
```

#### Pattern 2: Attribute-based detection

```javascript
const allMessages = document.querySelectorAll('[data-message-role]');
allMessages.forEach((msg) => {
  const role = msg.getAttribute('data-message-role');
  messages.push({
    role: role,
    content: cleanText(msg.innerText),
    timestamp: null
  });
});
```

#### Pattern 3: Structure-based detection

```javascript
const conversation = document.querySelector('.conversation-container');
const messageGroups = conversation.querySelectorAll('.message-group');

messageGroups.forEach((group) => {
  const isUser = group.querySelector('.user-avatar') !== null;
  const role = isUser ? 'user' : 'assistant';
  const content = group.querySelector('.text-content').innerText;

  messages.push({
    role: role,
    content: cleanText(content),
    timestamp: null
  });
});
```

### Handling Edge Cases

Consider these scenarios:

1. **Code blocks**: Ensure code is preserved
2. **Images/Files**: May need special handling
3. **Streaming responses**: Wait for completion
4. **Multi-part messages**: Combine or split as needed
5. **Edited messages**: Handle duplicates
6. **System messages**: Decide whether to include

### Testing Checklist

- [ ] Messages are extracted in correct order
- [ ] User/assistant roles are correctly identified
- [ ] All message content is captured
- [ ] Special characters are preserved
- [ ] Code blocks are handled properly
- [ ] Long conversations work
- [ ] Works after page refresh
- [ ] No duplicate messages
- [ ] Empty/deleted messages are handled

## Example: Adding Perplexity

Here's a complete example of adding Perplexity support:

### 1. Config (config-loader.js)

```javascript
perplexity: {
  name: 'Perplexity',
  domains: ['perplexity.ai', 'www.perplexity.ai'],
  contentScript: 'content-scripts/perplexity.js',
  enabled: true
}
```

### 2. Config (config.js)

```javascript
perplexity: {
  name: 'Perplexity',
  urls: ['https://www.perplexity.ai/*'],
  contentScript: 'content-scripts/perplexity.js',
  enabled: true
}
```

### 3. Platform Map (utils/common.js)

```javascript
'perplexity.ai': 'Perplexity'
```

### 4. Content Script (content-scripts/perplexity.js)

See the template in Step 3 above, customized for Perplexity's DOM structure.

### 5. Rebuild

```bash
node build-manifest.js
```

## Updating Multiple Platforms at Once

You can add multiple platforms in one go:

1. Add all platforms to both config files
2. Add all domains to the platform map
3. Create all content scripts
4. Run `node build-manifest.js` once
5. Test each platform individually

## Disabling a Platform Temporarily

To disable a platform without removing it:

Set `enabled: false` in both config files:

```javascript
perplexity: {
  name: 'Perplexity',
  // ... other settings ...
  enabled: false  // Platform is disabled
}
```

Then rebuild the manifest:

```bash
node build-manifest.js
```

## Troubleshooting

### Platform not appearing in supported list

- Check that `enabled: true` in both config files
- Verify you ran `node build-manifest.js`
- Reload the extension

### Extraction not working

- Check the browser console for errors
- Verify the content script is loading
- Inspect the DOM selectors
- Test with a simple conversation first

### Messages in wrong order

- Check if the platform loads messages dynamically
- You may need to scroll to load all messages first
- Verify the DOM selector order matches display order

## Best Practices

1. **Start with `enabled: false`** until you've tested
2. **Test with various conversation types** (short, long, with code, etc.)
3. **Handle edge cases** gracefully
4. **Log errors** to help debugging
5. **Keep selectors specific** to avoid false matches
6. **Document unusual platform behavior** in comments
7. **Test after platform updates** as DOM may change

## Configuration Files Reference

| File | Purpose |
|------|---------|
| `config.js` | Build-time config (for manifest generation) |
| `config-loader.js` | Runtime config (for popup and scripts) |
| `utils/common.js` | Platform name mapping |
| `content-scripts/*.js` | Platform-specific extraction logic |

## Future Platforms

These platforms are already in the config but disabled:

- Perplexity
- Bard (deprecated, but kept for reference)
- Microsoft Copilot
- Poe
- HuggingChat

To enable any of these, just create the content script and set `enabled: true`.
