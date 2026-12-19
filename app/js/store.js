// Where the movies are kept.
//
// With Firebase settings in config.js, both people share one live list through Firestore. It works offline too:
// a change is saved on the computer first and sent when the connection is back.
// Without them, everything stays in this browser, starting from a few sample movies, so anyone can try the app
// without setting anything up.
import { CFG, memory } from "./util.js";
import { sampleMovies, sampleWatchlist } from "./catalog.js";

const FIREBASE = "https://www.gstatic.com/firebasejs/10.14.1/";
const roomOk = /^[A-Za-z0-9]{20,64}$/.test(String(CFG.room || ""));

async function cloudStore() {
  const [{ initializeApp }, fs] = await Promise.all([import(FIREBASE + "firebase-app.js"), import(FIREBASE + "firebase-firestore.js")]);
  const db = fs.initializeFirestore(initializeApp(CFG.firebase), {
    localCache: fs.persistentLocalCache({ tabManager: fs.persistentSingleTabManager() }),
  });
  const list = (name) => {
    const col = fs.collection(db, "rooms", CFG.room, name);
    return {
      watch: (onData, onError) => fs.onSnapshot(col, (snap) => onData(snap.docs.map((d) => ({ ...d.data(), id: d.id }))), onError),
      save: (id, body, merge = false) => fs.setDoc(fs.doc(col, id), body, { merge }),
      remove: (id) => fs.deleteDoc(fs.doc(col, id)),
    };
  };
  return { kind: "cloud", movies: list("movies"), watchlist: list("watchlist") };
}

function browserStore() {
  const list = (name, sample) => {
    let rows = memory.get(name, null) || sample();
    const listeners = [];
    const changed = () => { memory.set(name, rows); listeners.forEach((tell) => tell(rows.slice())); };
    return {
      watch: (onData) => { listeners.push(onData); queueMicrotask(() => onData(rows.slice())); },
      save: async (id, body, merge = false) => {
        const old = rows.find((r) => r.id === id), row = { ...(merge ? old : {}), ...body, id };
        rows = old ? rows.map((r) => (r === old ? row : r)) : [...rows, row];
        changed();
      },
      remove: async (id) => { rows = rows.filter((r) => r.id !== id); changed(); },
    };
  };
  return { kind: "browser", movies: list("movies", sampleMovies), watchlist: list("watchlist", sampleWatchlist) };
}

export const openStore = () => (CFG.firebase && roomOk ? cloudStore() : Promise.resolve(browserStore()));
