import { CommunityReport } from "./CommunityReport";
import { SakuraFlower, SakuraIcon } from "./SakuraHome";

type AppOverlaysProps = Record<string, any>;

export function AppOverlays(props: AppOverlaysProps) {
  const { appleMobile, confirmation, confirmationMessage, nav, navigate, reportTarget, resolveConfirmation, sendCommunityReport, setActiveFolder, setReportTarget, setShowInstallHelp, showInstallHelp } = props;
  return (
    <>
      {showInstallHelp && (
        <div className="sk-overlay sk-install-overlay">
          <section className="sk-modal sk-install-help" role="dialog" aria-labelledby="sk-install-title">
            <h2 id="sk-install-title">Installa Sakura Universe</h2>
            {appleMobile
              ? <p>Apri Sakura Universe in Safari. Tocca «Condividi», poi «Aggiungi alla schermata Home».</p>
              : <p>Apri il menu del browser e scegli «Installa app» o «Aggiungi a schermata Home».</p>}
            <button type="button" className="sk-add-pill" autoFocus onClick={() => setShowInstallHelp(false)}>Chiudi</button>
          </section>
        </div>
      )}

      {reportTarget && <CommunityReport target={reportTarget} onClose={() => setReportTarget(undefined)}
        onSend={(reason, details) => sendCommunityReport(reportTarget, reason, details)} />}

      <dialog ref={confirmation} className="sk-confirm-dialog" aria-labelledby="sk-confirm-title" aria-describedby="sk-confirm-message" onClose={(event) => {
        const resolve = resolveConfirmation.current;
        resolveConfirmation.current = null;
        resolve?.(event.currentTarget.returnValue === "confirm");
      }}>
        <form method="dialog">
          <h2 id="sk-confirm-title">Conferma l’azione</h2>
          <p id="sk-confirm-message">{confirmationMessage}</p>
          <footer>
            <button type="submit" className="sk-add-pill" value="cancel" autoFocus>Annulla</button>
            <button type="submit" className="sk-catalog-button" value="confirm">Conferma</button>
          </footer>
        </form>
      </dialog>

      <nav className="sk-universe-nav" aria-label="Navigazione principale">
        <button type="button" aria-current={nav === "Home" ? "page" : undefined} onClick={() => navigate("Home")}>
          <SakuraIcon name="home" /><span>Home</span>
        </button>
        <button type="button" aria-current={nav === "News" ? "page" : undefined} onClick={() => navigate("News")}>
          <SakuraIcon name="news" /><span>News</span>
        </button>
        <button type="button" className="sk-universe-center" aria-label="Catalogo Drama"
          aria-current={nav === "Discover" ? "page" : undefined} onClick={() => navigate("Discover")}>
          <span className="sk-universe-emblem"><SakuraFlower /></span><span>Drama</span>
        </button>
        <button type="button" aria-current={nav === "Ost" ? "page" : undefined} onClick={() => navigate("Ost")}>
          <SakuraIcon name="ost" /><span>OST</span>
        </button>
        <button type="button" aria-current={nav === "Community" ? "page" : undefined} onClick={() => navigate("Community")}>
          <SakuraIcon name="community" /><span>Community</span>
        </button>
        <button type="button" aria-current={["Profile", "Lists", "Watch", "Calendar"].includes(nav) ? "page" : undefined}
          onClick={() => { setActiveFolder(""); navigate("Profile"); }}>
          <SakuraIcon name="profile" /><span>Profilo</span>
        </button>
      </nav>
    </>
  );
}
