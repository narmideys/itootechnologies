document.addEventListener("DOMContentLoaded", () => {
  const tabs = Array.from(document.querySelectorAll("[data-fr-tab]"));
  const panels = Array.from(document.querySelectorAll("[data-fr-panel]"));

  const activateTab = (key) => {
    tabs.forEach((tab) => {
      const active = tab.getAttribute("data-fr-tab") === key;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });
    panels.forEach((panel) => {
      const active = panel.getAttribute("data-fr-panel") === key;
      panel.classList.toggle("is-active", active);
      if (active) {
        panel.removeAttribute("hidden");
      } else {
        panel.setAttribute("hidden", "");
      }
    });
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const key = tab.getAttribute("data-fr-tab");
      if (key) activateTab(key);
    });
  });
});
