/*
 * AI Tools Hub central provider-age policy.
 * Android WebView receives only a coarse tier from the trusted native bridge.
 * Standalone browsers have no independent age assurance yet, so all AI-tool
 * launch links remain disabled there. This client policy is not a substitute
 * for server-side age assurance; native Android launch checks provide a second
 * enforcement layer inside the app.
 */
(function () {
  "use strict";

  const PROVIDER_POLICY = Object.freeze({
    "ChatGPT": { minAge: 13, group: "A" },
    "Google Gemini": { minAge: 13, group: "A" },
    "Microsoft Copilot": { minAge: 13, group: "A" },
    "Grok": { minAge: 13, group: "A" },
    "Canva AI": { minAge: 13, group: "A" },
    "Canva Magic Write": { minAge: 13, group: "A" },
    "Grammarly": { minAge: 13, group: "A" },
    "GitHub Copilot": { minAge: 13, group: "A" },
    "Replit AI": { minAge: 13, group: "A" },
    "Codeium": { minAge: 13, group: "A" },
    "Quizlet AI": { minAge: 13, group: "A" },
    "Descript": { minAge: 13, group: "A" },
    "Pictory AI": { minAge: 13, group: "A" },
    "Duolingo Max AI": { minAge: 13, group: "A" },

    "Murf AI": { minAge: 16, group: "B" },
    "Lumen5": { minAge: 16, group: "B" },
    "Udio": { minAge: 16, group: "B" },
    // Scenario's minor-consent route is not verified in AI Tools Hub.
    "Scenario AI": { minAge: 18, group: "B", consentPathPending: true },

    // Conditional provider pathways are unavailable to minors until the Hub
    // can verify the provider-specific parent/guardian consent requirements.
    "Wolfram Alpha": { minAge: 18, group: "C", consentPathPending: true },
    "Khan Academy + Khanmigo": { minAge: 18, group: "C", consentPathPending: true },
    "Speechify": { minAge: 18, group: "C", consentPathPending: true },
    "InVideo AI": { minAge: 18, group: "C", consentPathPending: true },
    "Soundraw": { minAge: 18, group: "C", consentPathPending: true },
    "Synthesia AI": { minAge: 18, group: "C", consentPathPending: true },

    "Claude": { minAge: 18, group: "D" },
    "Perplexity AI": { minAge: 18, group: "D" },
    "ElevenLabs": { minAge: 18, group: "D" },
    "Ludo AI": { minAge: 18, group: "D" },
    "Inworld AI": { minAge: 18, group: "D" },
    "Writesonic": { minAge: 18, group: "D" },

    "Notion AI": { locked: true, group: "E" },
    "Surfer SEO": { locked: true, group: "E" },
    "AIVA": { locked: true, group: "E" },
    // Trending extra; not part of the completed 33-provider audit.
    "Runway ML": { locked: true, group: "PENDING" }
  });

  function readTier() {
    try {
      if (window.Android && typeof window.Android.getToolAccessTier === "function") {
        const tier = String(window.Android.getToolAccessTier() || "UNVERIFIED");
        if (["AGE_13_15", "AGE_16_17", "ADULT_18_PLUS"].includes(tier)) return tier;
      }
    } catch (e) {
      // Fail closed if the native bridge is unavailable or fails.
    }
    return "UNVERIFIED_WEB";
  }

  const tier = readTier();
  const minimumAgeForTier = {
    AGE_13_15: 13,
    AGE_16_17: 16,
    ADULT_18_PLUS: 18
  };

  function toolNameFor(container, anchor) {
    const explicit = container && container.dataset ? container.dataset.name : "";
    return (explicit || (anchor && anchor.textContent) || "").replace(/\s+/g, " ").trim();
  }

  function getDecision(name) {
    const rule = PROVIDER_POLICY[name];
    if (tier === "UNVERIFIED_WEB") {
      return { allowed: false, label: "Age verification required", reason: "AI tool links are disabled in this browser because independent website age assurance has not been integrated." };
    }
    if (!rule || rule.locked) {
      return { allowed: false, label: "Temporarily unavailable", reason: "This provider's age requirements have not yet been confirmed." };
    }
    const verifiedMinimum = minimumAgeForTier[tier] || 0;
    if (verifiedMinimum < rule.minAge) {
      return { allowed: false, label: rule.minAge >= 18 ? "18+ only" : rule.minAge + "+ only", reason: "This provider is restricted by its age requirements." };
    }
    return { allowed: true, label: "", reason: "" };
  }

  function applyToTool(container) {
    if (!container || !container.classList || !container.classList.contains("tool")) return;
    const anchor = container.querySelector("a");
    if (!anchor) return;
    const name = toolNameFor(container, anchor);
    if (!name) return;
    const decision = getDecision(name);

    if (!anchor.dataset.agePolicyOriginalHref && anchor.getAttribute("href")) {
      anchor.dataset.agePolicyOriginalHref = anchor.getAttribute("href");
    }

    let label = container.querySelector(":scope > .tool-left .age-policy-label, :scope > .age-policy-label, .tool-left .age-policy-label");
    if (!decision.allowed) {
      container.dataset.ageLocked = "true";
      anchor.removeAttribute("href");
      anchor.setAttribute("aria-disabled", "true");
      anchor.setAttribute("tabindex", "-1");
      anchor.title = decision.reason;
      if (!label) {
        label = document.createElement("span");
        label.className = "age-policy-label";
        const parent = anchor.parentElement || container;
        parent.appendChild(label);
      }
      label.textContent = decision.label;
      label.title = decision.reason;
    } else {
      delete container.dataset.ageLocked;
      if (anchor.dataset.agePolicyOriginalHref) {
        anchor.setAttribute("href", anchor.dataset.agePolicyOriginalHref);
      }
      anchor.removeAttribute("aria-disabled");
      anchor.removeAttribute("tabindex");
      anchor.removeAttribute("title");
      if (label) label.remove();
    }
  }

  function scan(root) {
    if (!root) return;
    if (root.matches && root.matches(".tool")) applyToTool(root);
    if (root.querySelectorAll) root.querySelectorAll(".tool").forEach(applyToTool);
  }

  function showStandaloneNotice() {
    if (tier !== "UNVERIFIED_WEB" || document.getElementById("agePolicyNotice")) return;
    const notice = document.createElement("div");
    notice.id = "agePolicyNotice";
    notice.setAttribute("role", "status");
    notice.textContent = "AI tool links are disabled in this browser because independent website age assurance is not yet available. Open AI Tools Hub in the age-verified Android app to use eligible tools. Learning Hub and other public information remain available.";
    const header = document.querySelector(".header");
    if (header && header.parentNode) header.parentNode.insertBefore(notice, header.nextSibling);
    else document.body.insertBefore(notice, document.body.firstChild);
  }

  document.addEventListener("click", function (event) {
    const anchor = event.target && event.target.closest ? event.target.closest("a") : null;
    if (!anchor) return;
    const container = anchor.closest(".tool");
    if (!container) return;
    applyToTool(container);
    if (container.dataset.ageLocked === "true") {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      const label = container.querySelector(".age-policy-label");
      window.alert(label && label.title ? label.title : "This AI tool is not available for the current verified age status.");
    }
  }, true);

  function initialise() {
    showStandaloneNotice();
    scan(document);
    const observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (mutation) {
        mutation.addedNodes.forEach(function (node) {
          if (node.nodeType === Node.ELEMENT_NODE) scan(node);
        });
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialise, { once: true });
  else initialise();

  // Expose read-only policy metadata for diagnostics, not as an access grant.
  window.AIToolsHubAgePolicy = Object.freeze({
    version: "1.0",
    accessTier: tier,
    providerCount: Object.keys(PROVIDER_POLICY).length
  });
})();
