# Debugging ChatGPT Extraction

## How to Debug Missing Assistant Messages

If assistant messages aren't being extracted, follow these steps:

### Step 1: Check Browser Console

1. Go to ChatGPT and have a conversation
2. Press **F12** to open DevTools
3. Go to the **Console** tab
4. Click the extension icon and click "Extract Chat"
5. Look for console messages like:
   ```
   LLM Chat Switcher: ChatGPT content script loaded
   Starting ChatGPT message extraction...
   Found X elements with data-message-author-role
   Extracted user message (123 chars)
   Extracted assistant message (456 chars)
   Total messages extracted: X
   ```

### Step 2: Check What's Being Found

In the console, run this manually to see what elements exist:

```javascript
// Check for data-message-author-role elements
const elements = document.querySelectorAll('[data-message-author-role]');
console.log('Total elements:', elements.length);

elements.forEach((el, index) => {
  const role = el.getAttribute('data-message-author-role');
  const text = el.innerText || el.textContent;
  console.log(`${index + 1}. Role: ${role}, Length: ${text.length} chars`);
  console.log('First 100 chars:', text.substring(0, 100));
});
```

### Step 3: Inspect Message Structure

1. Right-click on an **assistant response** in ChatGPT
2. Click "Inspect Element"
3. Look for:
   - Parent element with `data-message-author-role="assistant"`
   - Child elements with class `whitespace-pre-wrap`, `markdown`, or `prose`
   - Where the actual text content lives

### Step 4: Check for UI Updates

ChatGPT frequently updates their UI. Check if:

```javascript
// Run in console to check structure
const assistantMessages = document.querySelectorAll('[data-message-author-role="assistant"]');
console.log('Found', assistantMessages.length, 'assistant messages');

if (assistantMessages.length > 0) {
  const first = assistantMessages[0];
  console.log('First assistant message structure:');
  console.log('- Classes:', first.className);
  console.log('- Child elements:', first.children.length);
  console.log('- Has .whitespace-pre-wrap?', first.querySelector('.whitespace-pre-wrap') !== null);
  console.log('- Has .markdown?', first.querySelector('.markdown') !== null);
  console.log('- Text length:', first.innerText.length);
}
```

### Step 5: Test Alternative Selectors

Try these in console to find what works:

```javascript
// Method 1: data-message-author-role
console.log('Method 1:', document.querySelectorAll('[data-message-author-role="assistant"]').length);

// Method 2: data-testid
console.log('Method 2:', document.querySelectorAll('[data-testid^="conversation-turn-"]').length);

// Method 3: article tags
console.log('Method 3:', document.querySelectorAll('main article').length);

// Method 4: group classes
console.log('Method 4:', document.querySelectorAll('main [class*="group"]').length);
```

## Common Issues

### Issue: Only User Messages Extracted

**Symptom:** JSON shows user messages but few/no assistant messages

**Possible Causes:**
1. Assistant messages use different selectors
2. Content is in nested elements we're not checking
3. Role detection is failing for assistant messages

**Solution:** Check console logs to see which extraction method is being used

### Issue: Messages Are Truncated

**Symptom:** First few lines of message captured, rest missing

**Possible Causes:**
1. Only getting first `<p>` or `<div>` instead of all content
2. Code blocks or special formatting being skipped

**Solution:** We need to get `element.innerText` from the parent container, not child

### Issue: Duplicate Messages

**Symptom:** Same message appears multiple times

**Possible Causes:**
1. Message content nested in multiple divs
2. Different selectors finding same message

**Solution:** Already handled with `processedContent` Set

## Manual Extraction Test

Run this in console on ChatGPT to manually test extraction:

```javascript
function testExtraction() {
  const messages = [];

  // Try to find all messages
  const elements = document.querySelectorAll('[data-message-author-role]');

  elements.forEach(el => {
    const role = el.getAttribute('data-message-author-role');

    // Try different content selectors
    let content = '';

    const prose = el.querySelector('[class*="prose"]');
    const whitespace = el.querySelector('.whitespace-pre-wrap');
    const markdown = el.querySelector('.markdown');

    if (prose) {
      content = prose.innerText;
      console.log(`Using prose for ${role}`);
    } else if (whitespace) {
      content = whitespace.innerText;
      console.log(`Using whitespace for ${role}`);
    } else if (markdown) {
      content = markdown.innerText;
      console.log(`Using markdown for ${role}`);
    } else {
      content = el.innerText;
      console.log(`Using element.innerText for ${role}`);
    }

    messages.push({
      role: role,
      content: content.substring(0, 200), // First 200 chars
      length: content.length
    });
  });

  console.table(messages);
  return messages;
}

// Run it
testExtraction();
```

## Report Structure Issue

If you find the issue, please report:

1. **What selector works:** (e.g., `[data-message-author-role="assistant"]`)
2. **Where content lives:** (e.g., `element.querySelector('.prose').innerText`)
3. **Any special cases:** (e.g., "Code blocks are in separate divs")
4. **Screenshot of DOM structure:** (Use DevTools Elements tab)

This will help us fix the content script!
