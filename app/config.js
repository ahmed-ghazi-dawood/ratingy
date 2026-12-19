// Ratingy settings. Everything is optional: left like this, the app runs as a demo with sample movies.
// The README explains how to set up your own shared list. Don't publish a copy that has your keys or room code in it.
window.APP_CONFIG = {
  names: { a: "You", b: "Alex" },

  // themoviedb.org > Settings > API. Turns on search for every movie, title logos and the "For you" picks.
  tmdbKey: "",
  language: "en",

  // Your Firebase web app settings and a secret room code (20 to 64 letters and numbers).
  // Both people use the same ones and see the same list, live.
  firebase: null,
  room: "",
};
