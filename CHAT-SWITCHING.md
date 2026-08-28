# Chat Switching Feature

## Overview

The extension now supports **automatic chat switching** between different LLM platforms! You can extract a conversation from one platform (e.g., ChatGPT) and seamlessly continue it on another (e.g., Claude or Gemini).

## How It Works

### 1. Extract Chat
- Click "Extract Chat" on any supported LLM platform
- The conversation is extracted and formatted as JSON

### 2. Select Target Platform
- A new "Switch to Another LLM" section appears
- Select your target platform from the dropdown
- **Note:** The current platform is disabled (marked as "Current")

### 3. Switch Chat
- Click "Switch Chat" button
- A new tab opens with the target platform
- The conversation is automatically pasted into the input field
- **Note:** The conversation is NOT submitted automatically - you can review it first

## Features

### ✅ Smart Platform Detection
- Automatically detects which platform you're currently on
- Disables the current platform in the selector (can't switch to yourself)
- Updates the UI to show "ChatGPT (Current)", etc.

### ✅ Formatted Conversation
The conversation is formatted as:
```
Continue the following conversation:

User: [First user message]