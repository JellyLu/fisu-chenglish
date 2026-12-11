import { isFinished, type Challenge } from "./challenge";

type Profile = {
  revision: number;
  difficulty: number;
  unlocked: number;
  currentId?: string;
};

export type SavedGame = {
  profile: Profile;
  current?: Challenge;
  records: Challenge[];
};

const initialProfile: Profile = { revision: 0, difficulty: 0, unlocked: 0 };
const stores = ["profile", "challenges"];
let database: Promise<IDBDatabase> | undefined;

function openDatabase() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("chenglish-word-chain", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("profile");
      request.result.createObjectStore("challenges", { keyPath: "id" });
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        database = undefined;
      };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  }).catch(error => {
    database = undefined;
    throw error;
  });
  return database;
}

function read<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function committed(transaction: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function loadGame(): Promise<SavedGame> {
  const db = await openDatabase();
  const transaction = db.transaction(stores);
  const [profile = initialProfile, challenges] = await Promise.all([
    read<Profile | undefined>(transaction.objectStore("profile").get("game")),
    read<Challenge[]>(transaction.objectStore("challenges").getAll()),
    committed(transaction),
  ]);
  return {
    profile,
    current: challenges.find(challenge => challenge.id === profile.currentId),
    records: challenges.filter(isFinished).sort((a, b) => b.startedAt - a.startedAt),
  };
}

export class SaveConflict extends Error {}

export async function saveGame(
  game: SavedGame,
  settings: Partial<Pick<Profile, "difficulty" | "unlocked">>,
  challenge?: Challenge,
): Promise<SavedGame> {
  const db = await openDatabase();
  const transaction = db.transaction(stores, "readwrite");
  const profileStore = transaction.objectStore("profile");
  const profile = {
    ...game.profile,
    ...settings,
    revision: game.profile.revision + 1,
    currentId: challenge?.id ?? game.profile.currentId,
  };
  let conflicted = false;
  const currentProfile = profileStore.get("game");
  currentProfile.onsuccess = () => {
    const revision = currentProfile.result?.revision ?? initialProfile.revision;
    if (revision !== game.profile.revision) {
      conflicted = true;
      transaction.abort();
      return;
    }
    profileStore.put(profile, "game");
    if (challenge) transaction.objectStore("challenges").put(challenge);
  };

  try {
    await committed(transaction);
  } catch (error) {
    if (conflicted) throw new SaveConflict("The game changed in another tab.");
    throw error;
  }

  return {
    profile,
    current: challenge ?? game.current,
    records: challenge && isFinished(challenge)
      ? [challenge, ...game.records.filter(record => record.id !== challenge.id)]
      : game.records,
  };
}
