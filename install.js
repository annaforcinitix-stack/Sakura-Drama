
let deferredPrompt;

const installButton = document.getElementById("installApp");

const isIOS = /iphone|ipad|ipod/i.test(
  navigator.userAgent
);

const isStandalone =
  window.matchMedia("(display-mode: standalone)").matches ||
  navigator.standalone === true;

if (installButton) {
  if (isStandalone) {
    installButton.style.display = "none";
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredPrompt = event;
    installButton.style.display = "block";
  });

  installButton.addEventListener("click", async () => {
    if (isIOS) {
      alert(
        "Per installare l'app:\n\n" +
        "1. Premi Condividi in Safari.\n" +
        "2. Seleziona Aggiungi alla schermata Home.\n" +
        "3. Premi Aggiungi."
      );
      return;
    }

    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
    }
  });
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js");
  });
}
