/* GYM-WORKOUT registration: "g-" handler + workout overlays. */
import { registerHandler } from "../../core/actions";
import { registerOverlay, registerModalCheck, registerBack } from "../../app/registry";
import { S, G, render } from "../../core/state";
import { dismissSetWin, gymAction } from "../../logic/workout";
import { SetWinOverlay, ExWinOverlay, CompleteOverlay, StrengthFullOverlay } from "../workout/fx";

export function registerGym() {
  registerHandler("g-", (a, b, ev) => gymAction(a, b, ev));

  registerOverlay("g-setwin", SetWinOverlay, 95);
  registerOverlay("g-exwin", ExWinOverlay, 95);
  registerOverlay("g-complete", CompleteOverlay, 94);
  registerOverlay("g-strength", StrengthFullOverlay, 96);

  registerModalCheck(() => !!(S.gDone || S.gExWin || S.gStrFull || S.gSetWin));

  registerBack(() => {
    if (S.gStrFull) {
      S.gStrFull = false;
      render();
      return true;
    }
    if (S.gExWin && S.gExWin._close) {
      S.gExWin._close();
      return true;
    }
    if (S.gSetWin) {
      dismissSetWin();
      return true;
    }
    if (S.gDone) {
      S.gDone = null;
      G().screen = "home";
      render();
      return true;
    }
    if (S.gymSheet) {
      S.gymSheet = null;
      render();
      return true;
    }
    if (S.gPeek) {
      S.gPeek = null;
      render();
      return true;
    }
    return false;
  });
}
