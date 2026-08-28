# Testing the Extension

## Before You Begin

1. ✅ Create the icon PNG files (see INSTALL.md)
2. ✅ Load the extension in your browser
3. ✅ The extension icon should appear in your toolbar

## Quick Test (5 minutes)

### Test 1: ChatGPT

1. Open https://chatgpt.com/ (or https://chat.openai.com/)
2. Log in if needed
3. Start a new chat or open an existing one
4. Send a simple message: "What is 2 + 2?"
5. Wait for the response
6. Click the LLM Chat Switcher extension icon
7. Click "Extract Chat"
8. You should see:
   - Status: "Chat extracted successfully!"
   - Source: ChatGPT
   - Messages: 2 (or more)
   - JSON preview showing your conversation
9. Click "Copy JSON"
10. Paste into a text editor to verify the JSON

**Expected Output:**
```json
{
  "source": "ChatGPT",
  "timestamp": "2025-11-29T...",
  "url": "https://chatgpt.com/c/...",
  "messages": [
    {
      "id": 1,
      "role": "user",
      "content": "What is 2 + 2?",
      "timestamp": null
    },
    {
      "id": 2,
      "role": "assistant",
      "content": "2 + 2 equals 4.",
      "timestamp": null
    }
  ],
  "totalMessages": 2
}
```

### Test 2: Claude

1. Open https://claude.ai/
2. Log in if needed
3. Start a new chat
4. Send: "Tell me a short joke"
5. Wait for response
6. Click the extension icon
7. Click "Extract Chat"
8. Verify the extraction works
9. Check the JSON shows "source": "Claude"

### Test 3: Gemini

1. Open https://gemini.google.com/
2. Log in if needed
3. Start a new chat
4. Send: "What's the weather like?"
5. Wait for response
6. Click the extension icon
7. Click "Extract Chat"
8. Verify the extraction works
9. Check the JSON shows "source": "Gemini"

## Advanced Tests

### Test 4: Multi-Turn Conversation

1. Go to any LLM
2. Have a conversation with 5+ exchanges
3. Extract the chat
4. Verify all messages are captured
5. Check the message IDs are sequential
6. Verify roles alternate between user and assistant

### Test 5: Code in Messages

1. Ask an LLM: "Write a hello world in Python"
2. The response will contain code
3. Extract the chat
4. Check that code blocks are preserved in the JSON

### Test 6: Long Messages

1. Ask an LLM: "Write a 500-word essay about space"
2. Wait for the full response
3. Extract the chat
4. Verify long content is captured completely

### Test 7: Special Characters

1. Send a message with special characters: "Test: émojis 🎉, quotes 'single' and \"double\", symbols @#$%"
2. Extract the chat
3. Verify special characters are properly escaped in JSON

### Test 8: Page Refresh

1. Start a conversation
2. Refresh the page
3. Open the extension popup
4. Extract the chat
5. Verify it still works after refresh

## Troubleshooting During Testing

### If extraction fails:

1. **Open DevTools** (F12)
2. **Check Console** for errors
3. **Look for:** "LLM Chat Switcher: [Platform] content script loaded"
4. **If missing:** Refresh the page
5. **Try again**

### If no messages are extracted:

1. Verify you're on the correct URL
2. Check that messages are visible on the page
3. Scroll through all messages to ensure they're loaded
4. Try a simple 2-message conversation first

### If JSON is malformed:

1. Copy the JSON
2. Paste into https://jsonlint.com/
3. Check for validation errors
4. Report any issues

## Performance Testing

### Test Large Conversations:

1. Create or open a chat with 20+ messages
2. Scroll through to load all messages
3. Extract the chat
4. Time how long it takes
5. Verify all messages are captured

### Expected Performance:
- Small chats (2-5 messages): < 1 second
- Medium chats (6-20 messages): 1-2 seconds
- Large chats (20+ messages): 2-5 seconds

## Verification Checklist

- [ ] Extension loads without errors
- [ ] Icon appears in toolbar
- [ ] Popup opens when clicked
- [ ] ChatGPT extraction works
- [ ] Claude extraction works
- [ ] Gemini extraction works
- [ ] Copy to clipboard works
- [ ] JSON is valid and well-formatted
- [ ] All messages are captured
- [ ] User/assistant roles are correct
- [ ] Message content is complete
- [ ] Special characters work
- [ ] Code blocks are preserved
- [ ] Works after page refresh

## Known Issues to Expect

1. **First load:** May need to refresh the LLM page once after installing
2. **Timestamps:** Currently set to null (feature for future version)
3. **Complex formatting:** Some rich media (images, etc.) may not extract
4. **Message detection:** Accuracy depends on LLM website structure

## Next Steps

Once basic testing passes:
- ✅ You're ready to use the extension!
- ✅ Proceed with additional features (as planned)
- ✅ Test with real-world use cases

## Reporting Test Results

When reporting issues:
- Which test failed?
- What was the expected result?
- What actually happened?
- Any console errors?
- Screenshots if helpful
