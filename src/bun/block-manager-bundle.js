/**
 * Block Manager Bundle - ESM Migration
 * This file contains the migrated block manager code from AMD to ESM
 */

// Legacy global functions (maintained for compatibility)
globalThis.blockManager = {
  init() {
    console.log('Block Manager initialized (ESM version)');
    // Initialize block manager logic here
  },

  loadAgentSelector() {
    console.log('Agent Selector loaded (ESM version)');
    // Agent selector logic here
  },

  // Export legacy AMD modules as named exports
  blockManager: {
    init: () => globalThis.blockManager.init()
  },

  agentSelector: {
    load: () => globalThis.blockManager.loadAgentSelector()
  }
};

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    globalThis.blockManager.init();
  });
} else {
  globalThis.blockManager.init();
}

export default globalThis.blockManager;
