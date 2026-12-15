'use strict';

// À l'installation et à chaque mise à jour, Chrome n'injecte pas les content
// scripts dans les onglets déjà ouverts : on le fait ici, pour que l'extension
// marche tout de suite sans recharger les pages. L'ancienne copie du script,
// s'il y en a une, s'arrête d'elle-même (voir TAKEOVER_EVENT dans content.js).
chrome.runtime.onInstalled.addListener(async () => {
  const tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] });

  for (const tab of tabs) {
    if (tab.discarded) continue;

    const target = { tabId: tab.id, allFrames: true };
    chrome.scripting.insertCSS({ target, files: ['content.css'] }).catch(() => {});
    chrome.scripting.executeScript({ target, files: ['settings.js', 'content.js'] }).catch(() => {});
  }
});
