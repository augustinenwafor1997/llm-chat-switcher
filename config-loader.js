/**
 * Config loader for browser environment
 * This loads the platform configuration for use in popup and other scripts
 */

// Platform configuration - single source of truth
const LLM_PLATFORMS = {
  chatgpt: {
    name: 'ChatGPT',
    domains: ['chat.openai.com', 'chatgpt.com'],
    contentScript: 'content-scripts/chatgpt.js',
    enabled: true
  },
  claude: {
    name: 'Claude',
    domains: ['claude.ai'],
    contentScript: 'content-scripts/claude.js',
    enabled: true
  },
  gemini: {
    name: 'Gemini',
    domains: ['gemini.google.com'],
    contentScript: 'content-scripts/gemini.js',
    enabled: true
  },
  // Future platforms - set enabled: false until implemented
  perplexity: {
    name: 'Perplexity',
    domains: ['perplexity.ai', 'www.perplexity.ai'],
    contentScript: 'content-scripts/perplexity.js',
    enabled: false
  },
  bard: {
    name: 'Bard',
    domains: ['bard.google.com'],
    contentScript: 'content-scripts/bard.js',
    enabled: false
  },
  copilot: {
    name: 'Microsoft Copilot',
    domains: ['copilot.microsoft.com', 'bing.com'],
    contentScript: 'content-scripts/copilot.js',
    enabled: false
  },
  poe: {
    name: 'Poe',
    domains: ['poe.com'],
    contentScript: 'content-scripts/poe.js',
    enabled: false
  },
  huggingchat: {
    name: 'HuggingChat',
    domains: ['huggingface.co'],
    contentScript: 'content-scripts/huggingchat.js',
    enabled: false
  }
};

/**
 * Platform configuration helper
 */
const PlatformConfig = {
  /**
   * Get all enabled platforms
   */
  getEnabled() {
    return Object.entries(LLM_PLATFORMS)
      .filter(([_, platform]) => platform.enabled)
      .map(([key, platform]) => ({ key, ...platform }));
  },

  /**
   * Check if a URL is supported
   * @param {string} url - The URL to check
   * @returns {boolean}
   */
  isSupported(url) {
    return this.getPlatformFromUrl(url) !== null;
  },

  /**
   * Get platform configuration from URL
   * @param {string} url - The URL to check
   * @returns {object|null} Platform config or null
   */
  getPlatformFromUrl(url) {
    const enabled = this.getEnabled();

    for (const platform of enabled) {
      if (platform.domains.some(domain => url.includes(domain))) {
        return platform;
      }
    }

    return null;
  },

  /**
   * Get content script file for a URL
   * @param {string} url - The URL to check
   * @returns {string|null} Content script file path or null
   */
  getContentScript(url) {
    const platform = this.getPlatformFromUrl(url);
    return platform ? platform.contentScript : null;
  },

  /**
   * Get platform name from URL
   * @param {string} url - The URL to check
   * @returns {string|null} Platform name or null
   */
  getPlatformName(url) {
    const platform = this.getPlatformFromUrl(url);
    return platform ? platform.name : null;
  },

  /**
   * Get list of supported platform names
   * @returns {string[]}
   */
  getSupportedNames() {
    return this.getEnabled().map(p => p.name);
  },

  /**
   * Get friendly error message with supported platforms
   * @returns {string}
   */
  getUnsupportedMessage() {
    const platforms = this.getSupportedNames().join(', ');
    return `Please navigate to a supported platform: ${platforms}`;
  }
};
