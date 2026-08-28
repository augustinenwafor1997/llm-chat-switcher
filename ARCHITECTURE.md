# Architecture Overview

## Centralized Configuration System

The extension now uses a **centralized configuration system** where all platform definitions are maintained in a single location. This makes it easy to add, remove, or modify supported platforms.

## Key Design Principles

1. **Single Source of Truth**: Platform configurations are defined once in config files
2. **Auto-generation**: The manifest.json is auto-generated from the config
3. **Easy Extension**: Adding a new platform requires minimal changes
4. **Maintainability**: Update URLs in one place, reflected everywhere

## Configuration Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    Configuration Files                       │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  config.js (Build-time)          config-loader.js (Runtime) │
│  ├── Platform definitions        ├── Platform definitions   │
│  ├── URL patterns                ├── Domain matching        │
│  └── Content script paths        └── Helper functions       │
│                                                              │
└──────────────┬───────────────────────────────┬──────────────┘
               │                               │
               ▼                               ▼
      ┌────────────────┐              ┌──────────────┐
      │ build-manifest │              │   popup.js   │
      │     .js        │              │  (runtime)   │
      └────────┬───────┘              └──────────────┘
               │
               ▼
      ┌────────────────┐
      │  manifest.json │
      │ (auto-generated)│
      └────────────────┘
```

## File Responsibilities

### Configuration Layer

**config.js** (Build-time configuration)
- Defines all supported platforms
- Used by build script to generate manifest.json
- Contains URL patterns in manifest format
- Node.js compatible for build scripts

**config-loader.js** (Runtime configuration)
- Defines all supported platforms (browser-compatible)
- Used by popup.js and other runtime scripts
- Contains domain matching logic
- Provides helper functions for platform detection

**utils/common.js**
- Platform name mapping
- Shared utility functions
- Used by all content scripts

### Build Layer

**build-manifest.js**
- Reads config.js
- Generates manifest.json
- Outputs build status

**package.json**
- Defines npm scripts
- Makes building easier: `npm run build`

### Runtime Layer

**manifest.json** (auto-generated)
- Browser extension configuration
- Generated from config.js
- Should not be edited manually

**popup.js**
- Uses PlatformConfig from config-loader.js
- Dynamically checks platform support
- Injects appropriate content scripts

**content-scripts/*.js**
- Platform-specific extraction logic
- One file per platform
- Uses shared utilities from common.js

## Data Flow

### Extraction Process

```
User clicks "Extract Chat"
         │
         ▼
   ┌──────────┐
   │ popup.js │
   └────┬─────┘
        │
        ├─► Check URL using PlatformConfig.isSupported()
        │
        ├─► Get content script using PlatformConfig.getContentScript()
        │
        ├─► Inject content script if needed
        │
        ▼
   ┌──────────────────┐
   │ Content Script   │
   │ (chatgpt.js,     │
   │  claude.js, etc) │
   └────┬─────────────┘
        │
        ├─► Extract messages from DOM
        │
        ├─► Use cleanText() from common.js
        │
        ├─► Use structureChatData() from common.js
        │
        ├─► Use getCurrentLLMSource() from common.js
        │
        ▼
   ┌──────────┐
   │ JSON Data│
   └────┬─────┘
        │
        ▼
   Send back to popup.js
        │
        ▼
   Display in UI + Enable copy button
```

## Adding a New Platform

### Step-by-Step

1. **Add to config.js**
   ```javascript
   newplatform: {
     name: 'New Platform',
     urls: ['https://newplatform.com/*'],
     contentScript: 'content-scripts/newplatform.js',
     enabled: true
   }
   ```

2. **Add to config-loader.js**
   ```javascript
   newplatform: {
     name: 'New Platform',
     domains: ['newplatform.com'],
     contentScript: 'content-scripts/newplatform.js',
     enabled: true
   }
   ```

3. **Add to utils/common.js**
   ```javascript
   'newplatform.com': 'New Platform'
   ```

4. **Create content-scripts/newplatform.js**
   - Implement message extraction logic
   - Follow the pattern of existing scripts

5. **Build**
   ```bash
   npm run build
   ```

6. **Test**
   - Reload extension
   - Visit platform
   - Extract chat

## Benefits of This Architecture

### 1. Maintainability
- One place to update URLs
- No hardcoded platform checks scattered throughout code
- Easy to see all supported platforms at a glance

### 2. Scalability
- Adding platforms is straightforward
- Can easily enable/disable platforms
- Future platforms already stubbed out

### 3. Consistency
- All platforms follow the same pattern
- Uniform error messages
- Standardized JSON output

### 4. Developer Experience
- Clear documentation
- Simple build process
- Easy to understand flow

## Platform Support Status

### Currently Enabled
- ✅ ChatGPT (chat.openai.com, chatgpt.com)
- ✅ Claude (claude.ai)
- ✅ Gemini (gemini.google.com)

### Configured but Disabled
- ⏸️ Perplexity (perplexity.ai)
- ⏸️ Bard (bard.google.com)
- ⏸️ Microsoft Copilot (copilot.microsoft.com, bing.com)
- ⏸️ Poe (poe.com)
- ⏸️ HuggingChat (huggingface.co)

To enable any disabled platform:
1. Create the content script
2. Set `enabled: true` in both config files
3. Run `npm run build`

## Error Handling

### Platform Detection
- PlatformConfig.isSupported(url) → boolean
- Returns false for unsupported platforms
- Popup shows friendly error with supported platform list

### Content Script Injection
- Attempts dynamic injection if script not loaded
- Falls back gracefully if injection fails
- Provides clear error messages

### Message Extraction
- Each content script has try/catch
- Errors sent back to popup
- User sees specific error message

## Future Enhancements

### Potential Improvements
1. **Runtime config updates**: Allow enabling platforms without rebuild
2. **User settings**: Let users enable/disable platforms in UI
3. **Custom platform support**: User-defined extraction rules
4. **Platform detection**: Auto-detect new platforms
5. **Cloud sync**: Sync settings across devices

### Extension Points
- Config system is designed to support these features
- Platform definitions can include metadata
- Easy to add new fields to config

## Security Considerations

### Permissions
- Only requests access to explicitly configured domains
- Scripting permission for dynamic injection
- No broad permissions

### Content Scripts
- Run in isolated environment
- Can't access extension code directly
- Message passing for communication

### Data Handling
- All data stays local
- No external API calls
- User controls when to copy/export

## Performance

### Optimization Strategies
1. **Lazy loading**: Content scripts load only on matched URLs
2. **Caching**: Config loaded once at runtime
3. **Efficient selectors**: DOM queries optimized per platform
4. **Minimal processing**: Simple text extraction and formatting

### Resource Usage
- Lightweight popup (~50KB)
- Small content scripts (~5-10KB each)
- No background processing
- No network requests

## Testing Strategy

### Unit Testing (Future)
- Test config helper functions
- Validate platform detection logic
- Mock DOM for extraction testing

### Integration Testing
- Manual testing on each platform
- Verify JSON output format
- Test edge cases (long chats, special chars, etc)

### Regression Testing
- Test after platform UI updates
- Verify manifest generation
- Check all platforms still work

## Conclusion

This centralized configuration architecture provides:
- ✅ Single source of truth for platform definitions
- ✅ Easy addition of new platforms
- ✅ Maintainable and scalable codebase
- ✅ Clear separation of concerns
- ✅ Future-proof extensibility

The system is designed to grow with the extension, making it simple to add support for new LLM platforms as they emerge.
