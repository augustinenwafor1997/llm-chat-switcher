# Troubleshooting Guide

## Common Issues and Solutions

### "Could not connect. Please refresh the page and try again."

**Cause:** The content script hasn't loaded on the page yet, or there was a communication error.

**Solutions:**
1. Refresh the LLM website page (press F5 or Ctrl+R)
2. Try clicking "Extract Chat" again
3. If it still doesn't work:
   - Go to chrome://extensions/ (or edge://extensions/)
   - Find "LLM Chat Switcher"
   - Click the reload icon 🔄
   - Go back to the LLM site and refresh the page
   - Try again

### "Please navigate to ChatGPT, Claude, or Gemini"

**Cause:** You're not on a supported website.

**Supported URLs:**
- https://chat.openai.com/*
- https://chatgpt.com/*
- https://claude.ai/*
- https://gemini.google.com/*

**Solution:** Navigate to one of the supported URLs above.

### Extension icon doesn't appear in toolbar

**Solution:**
1. Click the puzzle piece icon (🧩) in your browser toolbar
2. Find "LLM Chat Switcher" in the list
3. Click the pin icon to pin it to the toolbar

### "Could not load icon" error when loading extension

**Cause:** The PNG icon files are missing.

**Solution:** You need to create the icon files:
1. Go to https://cloudconvert.com/svg-to-png
2. Upload `icons/icon.svg`
3. Convert to PNG at sizes: 16x16, 48x48, 128x128
4. Save as `icon16.png`, `icon48.png`, `icon128.png` in the `icons/` folder
5. Reload the extension

### No messages extracted (0 messages)

**Possible causes:**
1. The chat conversation is empty
2. The website updated its structure
3. The page hasn't fully loaded

**Solutions:**
1. Make sure you have an active chat conversation
2. Wait for the page to fully load (including all messages)
3. Scroll through the entire conversation to ensure all messages are loaded
4. Try refreshing the page and waiting a moment before extracting

### Extracted messages are incomplete or garbled

**Possible causes:**
1. The website's DOM structure has changed
2. Messages are still loading
3. Complex formatting (code blocks, images, etc.)

**Solutions:**
1. Wait for all messages to fully load before extracting
2. Scroll through the entire conversation first
3. Check if there are pending responses
4. Report the issue with:
   - Which LLM platform (ChatGPT/Claude/Gemini)
   - What the conversation contains (code, images, etc.)

### "Failed to extract chat" error

**Cause:** JavaScript error in the content script.

**Solutions:**
1. Open browser DevTools (F12)
2. Check the Console tab for error messages
3. Refresh the page
4. Try again
5. If the error persists:
   - Note the error message
   - Check if the LLM website updated recently
   - You may need to update the content script selectors

### Permission errors

**Cause:** Extension doesn't have necessary permissions.

**Solution:**
1. Remove and reload the extension:
   - Go to chrome://extensions/
   - Remove "LLM Chat Switcher"
   - Load it again using "Load unpacked"
2. When prompted, grant all requested permissions

## Debugging Steps

### 1. Check Extension Status

1. Go to chrome://extensions/
2. Find "LLM Chat Switcher"
3. Ensure it's enabled (toggle is blue/on)
4. Check for error messages under the extension

### 2. Check Content Script Loaded

1. Open the LLM website
2. Open DevTools (F12)
3. Go to Console tab
4. You should see: "LLM Chat Switcher: [Platform] content script loaded"
5. If you don't see this, the content script didn't load

### 3. Check for JavaScript Errors

1. Open DevTools (F12)
2. Go to Console tab
3. Try extracting a chat
4. Look for red error messages
5. If you see errors, they will help identify the problem

### 4. Inspect the Extension Popup

1. Click the extension icon
2. Right-click anywhere in the popup
3. Select "Inspect"
4. This opens DevTools for the popup
5. Check Console for errors

### 5. Check Background Script

1. Go to chrome://extensions/
2. Find "LLM Chat Switcher"
3. Click "service worker" or "background page"
4. Check the console for any errors

## Still Having Issues?

If none of the above solutions work:

1. **Reload Everything:**
   - Reload the extension (chrome://extensions/)
   - Refresh the LLM website
   - Close and reopen the browser

2. **Check Browser Compatibility:**
   - Make sure you're using Chrome, Edge, or Brave
   - Update your browser to the latest version

3. **Test on Different LLM:**
   - Try a different LLM platform
   - This helps identify if it's platform-specific

4. **Clear Extension Data:**
   ```javascript
   // Open DevTools on the extension popup
   // Run in Console:
   chrome.storage.local.clear()
   ```

## Reporting Issues

When reporting an issue, please include:

1. **Browser & Version:** (e.g., Chrome 120.0.6099.109)
2. **Extension Version:** 1.0.0
3. **LLM Platform:** (ChatGPT/Claude/Gemini)
4. **URL:** The exact URL where the error occurred
5. **Error Message:** The exact error message shown
6. **Console Errors:** Any errors from DevTools Console
7. **Steps to Reproduce:** What you did when the error occurred

## Performance Tips

- **Large conversations:** The extension may take a few seconds for very long chats
- **Wait for loading:** Ensure all messages are loaded before extracting
- **One at a time:** Extract one conversation at a time for best results
