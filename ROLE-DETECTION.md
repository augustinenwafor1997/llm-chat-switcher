# Role Detection Strategies

This document explains how the extension determines whether a message is from the user or the AI assistant.

## Overview

Each platform-specific content script now uses **multiple detection strategies** to accurately identify message roles. The strategies are tried in order of reliability, with fallbacks if earlier methods don't work.

## Detection Strategies

### 1. Data Attributes (Most Reliable)
Checks for HTML data attributes that explicitly indicate the role:
- `data-message-author-role="user"` or `"assistant"`
- `data-testid` containing "user" or "assistant"
- `data-role="user"` or `"model"`

**Example:**
```html
<div data-message-author-role="user">
  User's message here
</div>
```

### 2. CSS Class Names
Looks for class names that indicate the role:
- Classes containing "user", "human", "query"
- Classes containing "assistant", "model", "claude", "chatgpt", "response"

**Example:**
```html
<div class="user-message">...</div>
<div class="assistant-response">...</div>
```

### 3. Text Alignment and Positioning (Your Suggestion!)
Checks CSS positioning to determine role:
- **Right-aligned** (`text-align: right`, `justify-content: flex-end`) → **User**
- **Left/Center-aligned** (`text-align: left`, `justify-content: flex-start`) → **Assistant**

**Example:**
```css
.user-message {
  text-align: right;        /* User on the right */
}

.assistant-message {
  text-align: left;         /* Assistant on the left */
}
```

### 4. Parent Container Positioning
Checks parent elements for flexbox positioning:
- Parent with `justify-content: flex-end` → User
- Parent with `justify-content: flex-start` → Assistant

### 5. Avatar/Icon Detection
Looks for user or AI avatar images:
- Images with alt text containing "user", "you"
- Images with alt text containing "assistant", "chatgpt", "claude", "gemini"

**Example:**
```html
<img alt="User avatar" />    <!-- User -->
<img alt="ChatGPT" />        <!-- Assistant -->
```

### 6. Background Color
Checks for background colors:
- Messages with colored backgrounds often indicate user messages
- Transparent/no background often indicates assistant messages

### 7. Nested Container Detection
Searches up the DOM tree for role indicators in parent elements:
```javascript
element.closest('[class*="user"]')      // User
element.closest('[class*="assistant"]') // Assistant
```

### 8. Alternating Pattern (Last Resort)
If all else fails, assumes messages alternate between user and assistant:
- Message 1: User
- Message 2: Assistant
- Message 3: User
- etc.

## Platform-Specific Implementation

### ChatGPT

**Primary Strategy:**
```javascript
// Method 1: data-message-author-role attribute
document.querySelectorAll('[data-message-author-role]')
```

**Fallback Strategies:**
1. `data-testid^="conversation-turn-"` with role detection
2. Generic positioning-based detection
3. Avatar detection

**Example DOM Structure:**
```html
<div data-message-author-role="user">
  <div class="whitespace-pre-wrap">User message</div>
</div>
<div data-message-author-role="assistant">
  <div class="whitespace-pre-wrap">Assistant response</div>
</div>
```

### Claude

**Primary Strategy:**
```javascript
// Look for Claude-specific selectors
'[class*="Message"]', '[data-role]', '[data-test-render-count]'
```

**Key Detection Features:**
1. Class name detection ("user", "assistant", "claude")
2. Background color (user messages often have backgrounds)
3. Text alignment
4. Avatar detection

**Typical Patterns:**
- User messages: Right-aligned or with background color
- Assistant messages: Left-aligned, no background

### Gemini

**Primary Strategy:**
```javascript
// Gemini-specific data attributes
'[data-test-id*="user"]', '[data-test-id*="model"]'
```

**Key Detection Features:**
1. Test ID attributes
2. Class names ("user-query", "model-response")
3. Flexbox positioning
4. Avatar/icon detection

**Typical Patterns:**
- User queries: Often marked with `user-query` class
- Model responses: Often marked with `model-response` class

## Testing Role Detection

### How to Verify

1. **Extract a chat** from any platform
2. **Check the JSON output**:
   ```json
   {
     "messages": [
       {
         "id": 1,
         "role": "user",      ← Should be "user"
         "content": "What is 2 + 2?"
       },
       {
         "id": 2,
         "role": "assistant",  ← Should be "assistant"
         "content": "2 + 2 equals 4."
       }
     ]
   }
   ```

3. **Verify roles are correct**:
   - User messages should have `"role": "user"`
   - AI responses should have `"role": "assistant"`

### Common Issues

**Problem:** Roles are swapped (user shows as assistant, vice versa)
**Solution:** The platform may have updated its UI. Inspect the DOM and update the detection strategies.

**Problem:** All messages show as "assistant"
**Solution:** The specific selectors may not be working. Enable the console to see which fallback method is being used.

**Problem:** Messages are in wrong order
**Solution:** This is usually not a role detection issue, but an extraction order issue.

## Debugging

### Enable Console Logging

Each content script logs which methods it's using:
```javascript
console.log('LLM Chat Switcher: ChatGPT content script loaded');
console.warn('Using fallback extraction method for Claude');
```

### Check in Browser DevTools

1. Open the LLM chat page
2. Press F12 to open DevTools
3. Go to Console tab
4. Look for "LLM Chat Switcher" messages
5. Extract a chat and watch the console

### Manual Testing

You can test the detection logic manually in the browser console:

```javascript
// Select a message element
const message = document.querySelector('[data-message-author-role]');

// Check its role
console.log(message.getAttribute('data-message-author-role'));

// Check computed styles
const style = window.getComputedStyle(message);
console.log('Text align:', style.textAlign);
console.log('Justify content:', style.justifyContent);
```

## Future Improvements

### Potential Enhancements

1. **Machine Learning**: Use ML to detect patterns in message structure
2. **User Feedback**: Let users manually correct misidentified roles
3. **Platform Fingerprinting**: Automatically detect platform version/structure
4. **Confidence Scores**: Return confidence level with each role detection
5. **Visual Indicators**: Show detected roles in the UI before extraction

### Adding Detection for New Platforms

When adding a new platform, implement the `detectRole()` function:

```javascript
function detectPlatformRole(element) {
  // Strategy 1: Data attributes
  // Strategy 2: Class names
  // Strategy 3: Positioning (YOUR SUGGESTION!)
  // Strategy 4: Avatars
  // Strategy 5: Background color
  // Strategy 6: Fallback

  return 'user' or 'assistant';
}
```

## Credits

The **positioning-based detection** (Strategy 3) was suggested by the user:
> "text positioned right is usually the user, and centralized text is the agent/AI"

This turned out to be an excellent and reliable detection method across all platforms!

## Summary

The extension now uses a **comprehensive multi-strategy approach** to role detection:

✅ **7+ detection strategies** per platform
✅ **Fallback methods** if primary strategies fail
✅ **Position-based detection** (right = user, left/center = assistant)
✅ **Platform-specific optimizations**
✅ **Duplicate prevention**
✅ **Robust error handling**

This ensures accurate role identification even when platforms update their UI!
