import { renderCreatorView } from "./creator.js";
import { renderSocialView } from "./social.js";
import { renderOwner } from "./owner.js";
import { hideWishFlightOverlay, renderVisitor, renderWish } from "./visitor.js";

export function renderBottleView(view, container, { query } = {}) {
  if (!container) {
    return;
  }

  hideWishFlightOverlay();
  const stateOverride = query?.get("state") ?? undefined;

  switch (view) {
    case "create": {
      const mode = query?.get("mode") === "edit" ? "edit" : "create";
      renderCreatorView(container, { mode });
      break;
    }
    case "owner":
      renderOwner(container, { stateOverride });
      break;
    case "visitor":
      renderVisitor(container, { stateOverride });
      break;
    case "wish":
      renderWish(container, { stateOverride });
      break;
    case "social":
      renderSocialView(container, { query });
      break;
    default:
      break;
  }
}

export { hideWishFlightOverlay };
