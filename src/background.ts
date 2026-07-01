chrome.runtime.onInstalled.addListener(() => {
  // Enable the side panel to open on extension action (icon) click
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error: Error) => console.error(error));
});
