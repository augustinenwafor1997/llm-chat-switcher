/**
 * Build script to generate manifest.json from config.js
 * Run this with: node build-manifest.js
 */

const fs = require('fs');
const path = require('path');

// Load config
const { Config } = require('./config.js');

// Base manifest template
const manifestTemplate = {
  manifest_version: 3,
  name: 'LLM Chat Switcher',
  version: '1.0.0',
  description: 'Copy and structure chat conversations from ChatGPT, Claude, and Gemini into JSON format',
  permissions: [
    'activeTab',
    'storage',
    'clipboardWrite',
    'scripting'
  ],
  host_permissions: Config.getAllUrls(),
  action: {
    default_popup: 'popup.html',
    default_icon: {
      '16': 'icons/icon16.png',
      '48': 'icons/icon48.png',
      '128': 'icons/icon128.png'
    }
  },
  content_scripts: Config.getContentScriptsConfig(),
  background: {
    service_worker: 'background.js'
  },
  icons: {
    '16': 'icons/icon16.png',
    '48': 'icons/icon48.png',
    '128': 'icons/icon128.png'
  }
};

// Write manifest.json
const manifestPath = path.join(__dirname, 'manifest.json');
fs.writeFileSync(
  manifestPath,
  JSON.stringify(manifestTemplate, null, 2),
  'utf8'
);

console.log('✅ manifest.json has been generated successfully!');
console.log('\nEnabled platforms:');
Config.getSupportedPlatformNames().forEach(name => {
  console.log(`  - ${name}`);
});
console.log('\nTotal URLs configured:', Config.getAllUrls().length);
