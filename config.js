/**
 * Centralized configuration for LLM Chat Switcher
 * This is the single source of truth for all supported platforms
 */

const LLM_PLATFORMS = {
  chatgpt: {
    name: 'ChatGPT',
    urls: [
      'https://chat.openai.com/*',
      'https://chatgpt.com/*'
    ],
    contentScript: 'content-scripts/chatgpt.js',
    enabled: true
  },
  claude: {
    name: 'Claude',
    urls: [
      'https://claude.ai/*'
    ],
    contentScript: 'content-scripts/claude.js',
    enabled: true
  },
  gemini: {
    name: 'Gemini',
    urls: [
      'https://gemini.google.com/*'
    ],
    contentScript: 'content-scripts/gemini.js',
    enabled: true
  },
  // Future platforms - set enabled: false until implemented
  perplexity: {
    name: 'Perplexity',
    urls: [
      'https://www.perplexity.ai/*'
    ],
    contentScript: 'content-scripts/perplexity.js',
    enabled: false
  },
  bard: {
    name: 'Bard',
    urls: [
      'https://bard.google.com/*'
    ],
    contentScript: 'content-scripts/bard.js',
    enabled: false
  },
  copilot: {
    name: 'Microsoft Copilot',
    urls: [
      'https://copilot.microsoft.com/*',
      'https://www.bing.com/chat*'
    ],
    contentScript: 'content-scripts/copilot.js',
    enabled: false
  },
  poe: {
    name: 'Poe',
    urls: [
      'https://poe.com/*'
    ],
    contentScript: 'content-scripts/poe.js',
    enabled: false
  },
  huggingchat: {
    name: 'HuggingChat',
    urls: [
      'https://huggingface.co/chat*'
    ],
    contentScript: 'content-scripts/huggingchat.js',
    enabled: false
  }
};

/**
 * Helper functions to work with the configuration
 */
const Config = {
  /**
   * Get all enabled platforms
   */
  getEnabledPlatforms() {
    return Object.entries(LLM_PLATFORMS)
      .filter(([_, platform]) => platform.enabled)
      .reduce((acc, [key, platform]) => {
        acc[key] = platform;
        return acc;
      }, {});
  },

  /**
   * Get all URLs for manifest host_permissions
   */
  getAllUrls() {
    return Object.values(this.getEnabledPlatforms())
      .flatMap(platform => platform.urls);
  },

  /**
   * Get content scripts configuration for manifest
   */
  getContentScriptsConfig() {
    return Object.values(this.getEnabledPlatforms()).map(platform => ({
      matches: platform.urls,
      js: ['utils/common.js', platform.contentScript],
      run_at: 'document_idle'
    }));
  },

  /**
   * Check if a URL belongs to a supported platform
   * @param {string} url - The URL to check
   * @returns {object|null} Platform config or null
   */
  getPlatformFromUrl(url) {
    for (const [key, platform] of Object.entries(this.getEnabledPlatforms())) {
      const urlPatterns = platform.urls.map(pattern =>
        pattern.replace(/\*/g, '.*').replace(/\//g, '\\/')
      );

      if (urlPatterns.some(pattern => new RegExp(pattern).test(url))) {
        return { key, ...platform };
      }
    }
    return null;
  },

  /**
   * Get platform name from URL
   * @param {string} url - The URL to check
   * @returns {string} Platform name or 'Unknown'
   */
  getPlatformName(url) {
    const platform = this.getPlatformFromUrl(url);
    return platform ? platform.name : 'Unknown';
  },

  /**
   * Get content script file for a URL
   * @param {string} url - The URL to check
   * @returns {string|null} Content script file path or null
   */
  getContentScriptForUrl(url) {
    const platform = this.getPlatformFromUrl(url);
    return platform ? platform.contentScript : null;
  },

  /**
   * Check if URL is supported
   * @param {string} url - The URL to check
   * @returns {boolean}
   */
  isSupported(url) {
    return this.getPlatformFromUrl(url) !== null;
  },

  /**
   * Get list of supported platform names
   * @returns {string[]}
   */
  getSupportedPlatformNames() {
    return Object.values(this.getEnabledPlatforms()).map(p => p.name);
  }
};

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
  // Node.js environment (for build scripts)
  module.exports = { LLM_PLATFORMS, Config };
}
