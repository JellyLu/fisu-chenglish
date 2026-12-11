import { abandonChallenge, type Challenge } from "./challenge";
import { loadGame, saveGame, SaveConflict, type SavedGame } from "./challenge-storage";

const activeChallengeKey = "chenglish-word-chain:active-page";

function getReloadDeparture() {
  const [navigation] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (navigation?.type !== "reload") return undefined;
  try {
    const id = window.sessionStorage.getItem(activeChallengeKey);
    return id ? { id, at: performance.timeOrigin } : undefined;
  } catch {
    return undefined;
  }
}

const reloadDeparture = getReloadDeparture();

export function trackActiveChallenge(id: string) {
  try {
    window.sessionStorage.setItem(activeChallengeKey, id);
  } catch {
    // Page departure can still be recorded by the pagehide handler.
  }
}

function departureKey(id: string) {
  return `chenglish-word-chain:departed:${id}`;
}

function readDeparture(id: string) {
  try {
    const timestamp = Number(window.localStorage.getItem(departureKey(id)));
    return Number.isFinite(timestamp) && timestamp > 0 ? timestamp : undefined;
  } catch {
    return undefined;
  }
}

export function noteDeparture(challenge: Challenge) {
  const at = readDeparture(challenge.id) ?? Date.now();
  try {
    // A closing document may stop before an IndexedDB write commits.
    window.localStorage.setItem(departureKey(challenge.id), String(at));
  } catch {
    // Still attempt to save the challenge directly to IndexedDB.
  }
  return { id: challenge.id, at };
}

export async function settleDeparture(game: SavedGame, departure?: ReturnType<typeof noteDeparture>) {
  const current = game.current;
  if (!current || (departure && departure.id !== current.id)) return game;

  const at = departure?.at ?? readDeparture(current.id)
    ?? (reloadDeparture?.id === current.id ? reloadDeparture.at : undefined);
  if (at === undefined) return game;

  const finished = abandonChallenge(current, at);
  const saved = finished === current ? game : await saveGame(game, finished);
  if (!departure) {
    try {
      window.localStorage.removeItem(departureKey(current.id));
    } catch {
      // The result has already been saved in IndexedDB.
    }
  }
  return saved;
}

export async function restoreGame() {
  try {
    return await settleDeparture(await loadGame());
  } catch (error) {
    if (error instanceof SaveConflict) return settleDeparture(await loadGame());
    throw error;
  }
}
