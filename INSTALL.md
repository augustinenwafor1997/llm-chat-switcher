# Quick Installation Guide

## Step 1: Create Icon Files

Before you can load the extension, you need to create PNG icon files. You have several options:

### Option A: Use an Online Converter (Easiest)

1. Go to https://cloudconvert.com/svg-to-png or https://convertio.co/svg-png/
2. Upload the file `icons/icon.svg` from this project
3. Convert it to PNG at these sizes:
   - 16x16 pixels → Save as `icons/icon16.png`
   - 48x48 pixels → Save as `icons/icon48.png`
   - 128x128 pixels → Save as `icons/icon128.png`

### Option B: Use ImageMagick (Command Line)

If you have ImageMagick installed:

```bash
cd LLM-chat-switcher
convert icons/icon.svg -resize 16x16 icons/icon16.png
convert icons/icon.svg -resize 48x48 icons/icon48.png
convert icons/icon.svg -resize 128x128 icons/icon128.png
```

### Option C: Use Any Image Editor

Open `icons/icon.svg` in:
- Photoshop
- GIMP
- Inkscape
- Paint.NET
- Or any other image editor

Then export/save as PNG at the three sizes listed above.

## Step 2: Load the Extension

### For Chrome:

1. Open Chrome
2. Go to `chrome://extensions/`
3. Turn ON "Developer mode" (toggle in top-right)
4. Click "Load unpacked"
5. Select the `LLM-chat-switcher` folder
6. Done! The extension icon should appear in your toolbar

### For Edge:

1. Open Edge
2. Go to `edge://extensions/`
3. Turn ON "Developer mode" (toggle in left sidebar)
4. Click "Load unpacked"
5. Select the `LLM-chat-switcher` folder
6. Done!

### For Brave:

1. Open Brave
2. Go to `brave://extensions/`
3. Turn ON "Developer mode" (toggle in top-right)
4. Click "Load unpacked"
5. Select the `LLM-chat-switcher` folder
6. Done!

## Step 3: Test It

1. Go to one of these websites:
   - https://chat.openai.com (ChatGPT)
   - https://claude.ai (Claude)
   - https://gemini.google.com (Gemini)

2. Start or continue a conversation

3. Click the extension icon in your browser toolbar

4. Click "Extract Chat"

5. Click "Copy JSON" to copy the structured conversation

## Troubleshooting

**"Could not load icon"**
- You need to create the PNG icon files (see Step 1)

**"Failed to load extension"**
- Make sure you selected the correct folder
- Check that all files are present
- Verify that `manifest.json` exists in the root

**"Extract Chat doesn't work"**
- Make sure you're on a supported website
- Try refreshing the page
- Make sure you're logged in and have an active chat

**Extension doesn't appear in toolbar**
- Click the puzzle piece icon in your browser
- Find "LLM Chat Switcher" and pin it

## Need Help?

Check the main [README.md](README.md) file for more detailed information.
