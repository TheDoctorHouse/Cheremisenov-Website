(function () {
  const config = window.siteConfig || {};
  const fallbackProject = "radiosol";
  const validProjects = new Set(["radiosol", "minecraft"]);

  for (const [key, value] of Object.entries(config)) {
    const element = document.querySelector(`[data-config="${key}"]`);
    if (element && typeof value === "string") {
      element.textContent = value;
    }
  }

  const normalizeProject = () => {
    const hash = window.location.hash.replace("#", "").toLowerCase();
    return validProjects.has(hash) ? hash : fallbackProject;
  };

  const setProject = (project) => {
    document.body.classList.toggle("theme-radiosol", project === "radiosol");
    document.body.classList.toggle("theme-minecraft", project === "minecraft");

    document.querySelectorAll("[data-project]").forEach((panel) => {
      panel.classList.toggle("is-active", panel.dataset.project === project);
    });

    document.querySelectorAll("[data-project-link]").forEach((link) => {
      link.classList.toggle("is-active", link.dataset.projectLink === project);
    });
  };

  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }

    const input = document.createElement("textarea");
    input.value = text;
    input.setAttribute("readonly", "");
    input.style.position = "fixed";
    input.style.left = "-9999px";
    document.body.appendChild(input);
    input.select();
    document.execCommand("copy");
    input.remove();
  };

  document.querySelectorAll("[data-copy-value]").forEach((button) => {
    const defaultText = button.textContent;
    const toast = button.parentElement?.querySelector(".copy-toast");

    button.addEventListener("click", async () => {
      const value = button.dataset.copyValue || defaultText;

      try {
        await copyText(value);
        button.classList.add("is-copied");
        if (toast) {
          toast.classList.remove("is-visible");
          void toast.offsetWidth;
          toast.textContent = "copied";
          toast.classList.add("is-visible");
        }
        window.setTimeout(() => {
          button.classList.remove("is-copied");
        }, 1300);
      } catch (error) {
        if (toast) {
          toast.classList.remove("is-visible");
          void toast.offsetWidth;
          toast.textContent = "copy failed";
          toast.classList.add("is-visible");
        }
      }
    });
  });

  window.addEventListener("hashchange", () => setProject(normalizeProject()));

  if (!window.location.hash) {
    window.history.replaceState(null, "", "#radiosol");
  }

  setProject(normalizeProject());
})();
