// The movies the demo knows: 35 that come with the page, and 2,000 well-known ones (movies.json) that follow a moment later.
// Facts, stories and pictures are from TMDB. The sample scores are made up.
import { img } from "./tmdb.js";
import { both, avgOf, sameMovie } from "./movie.js";

// in the order they are recommended to someone who hasn't rated anything yet
const FIRST = [
  { tmdbId: 687163, imdb: "tt12042730", title: "Project Hail Mary", year: "2026", poster: "/iOb2fjXLbpJgyQXe46n1WtGCnaa.jpg", backdrop: "/2I1OFQJ0L9T0dpU6FobKFWV2PxX.jpg", plot: "A teacher wakes up alone on a spaceship, light years from home, and slowly remembers why he's there: the Sun is dying, and he's the one who has to save it." },
  { tmdbId: 155, imdb: "tt0468569", title: "The Dark Knight", year: "2008", poster: "/qJ2tW6WMUDux911r6m7haRef0WH.jpg", backdrop: "/cfT29Im5VDvjE0RpyKOSdCKZal7.jpg", plot: "Batman raises the stakes in his war on crime. With the help of Lt. Jim Gordon and District Attorney Harvey Dent, Batman sets out to dismantle the remaining criminal organizations that plague the streets." },
  { tmdbId: 11324, imdb: "tt1130884", title: "Shutter Island", year: "2010", poster: "/nrmXQ0zcZUL8jFLrakWc90IR8z9.jpg", backdrop: "/lavdyiJWciCJvyLG37ZOs6HJijg.jpg", plot: "World War II soldier-turned-U.S. Marshal Teddy Daniels investigates the disappearance of a patient from a hospital for the criminally insane, but his efforts are compromised by troubling visions and a mysterious doctor." },
  { tmdbId: 1054867, imdb: "tt30144839", title: "One Battle After Another", year: "2025", poster: "/lbBWwxBht4JFP5PsuJ5onpMqugW.jpg", backdrop: "/hiazLNa1UXuX35OTnMQRKOx3eTk.jpg", plot: "Washed-up revolutionary Bob exists in a state of stoned paranoia, surviving off-grid with his spirited, self-reliant daughter, Willa." },
  { tmdbId: 496243, imdb: "tt6751668", title: "Parasite", year: "2019", poster: "/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg", backdrop: "/TU9NIjwzjoKPwQHoHshkFcQUCG.jpg", plot: "All unemployed, Ki-taek's family takes peculiar interest in the wealthy and glamorous Parks for their livelihood until they get entangled in an unexpected incident." },
  { tmdbId: 911430, imdb: "tt16311594", title: "F1", year: "2025", poster: "/9PXZIUsSDh4alB80jheWX4fhZmy.jpg", backdrop: "/lkDYN0whyE82mcM20rwtwjbniKF.jpg", plot: "Racing legend Sonny Hayes is coaxed out of retirement to lead a struggling Formula 1 team—and mentor a young hotshot driver—while chasing one more chance at glory." },
  { tmdbId: 550, imdb: "tt0137523", title: "Fight Club", year: "1999", poster: "/jSziioSwPVrOy9Yow3XhWIBDjq1.jpg", backdrop: "/c6OLXfKAk5BKeR6broC8pYiCquX.jpg", plot: "A ticking-time-bomb insomniac and a slippery soap salesman channel primal male aggression into a shocking new form of therapy. Their concept catches on, with underground \"fight clubs\" forming in every town, until an eccentric gets in the way and ignites an out-of-control spiral toward oblivion." },
  { tmdbId: 634649, imdb: "tt10872600", title: "Spider-Man: No Way Home", year: "2021", poster: "/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg", backdrop: "/iQFcwSGbZXMkeyKrxbPnwnRo5fl.jpg", plot: "Peter Parker is unmasked and no longer able to separate his normal life from the high-stakes of being a super-hero. When he asks for help from Doctor Strange the stakes become even more dangerous, forcing him to discover what it truly means to be Spider-Man." },
  { tmdbId: 807, imdb: "tt0114369", title: "Se7en", also: "Seven", year: "1995", poster: "/191nKfP0ehp3uIvWqgPbFmI4lv9.jpg", backdrop: "/jwBs4djVIe9Kz3Vu9rsI9aEEKWU.jpg", plot: "Two homicide detectives are on a desperate hunt for a serial killer whose crimes are based on the \"seven deadly sins\" in this dark and haunting film that takes viewers from the tortured remains of one victim to the next." },
  { tmdbId: 278, imdb: "tt0111161", title: "The Shawshank Redemption", year: "1994", poster: "/9cqNxx0GxF0bflZmeSMuL5tnGzr.jpg", backdrop: "/v8xVDqt8uCul3c3mgx4VpGCwxJC.jpg", plot: "Framed in the 1940s for the double murder of his wife and her lover, upstanding banker Andy Dufresne begins a new life at the Shawshank prison, where he puts his accounting skills to work for an amoral warden." },
  { tmdbId: 68718, imdb: "tt1853728", title: "Django Unchained", year: "2012", poster: "/7oWY8VDWW7thTzWh3OKYRkWUlD5.jpg", backdrop: "/2oZklIzUbvZXXzIFzv7Hi68d6xf.jpg", plot: "With the help of a German bounty hunter, a freed slave sets out to rescue his wife from a brutal Mississippi plantation owner." },
  { tmdbId: 64690, imdb: "tt0780504", title: "Drive", year: "2011", poster: "/602vevIURmpDfzbnv5Ubi6wIkQm.jpg", backdrop: "/hoyAALgfmjMEK7O1wZ4r8wT91RP.jpg", plot: "Driver is a skilled Hollywood stuntman who moonlights as a getaway driver for criminals. Though he projects an icy exterior, lately he's been warming up to a pretty neighbor named Irene and her young son, Benicio." },
  { tmdbId: 146233, imdb: "tt1392214", title: "Prisoners", year: "2013", poster: "/uhviyknTT5cEQXbn6vWIqfM4vGm.jpg", backdrop: "/3RFmTz5h2UuFWEV4oH00XICBR9y.jpg", plot: "Keller Dover faces a parent's worst nightmare when his 6-year-old daughter, Anna, and her friend go missing. The only lead is an old motorhome that had been parked on their street." },
  { tmdbId: 106646, imdb: "tt0993846", title: "The Wolf of Wall Street", year: "2013", poster: "/kW9LmvYHAaS9iA0tHmZVq8hQYoq.jpg", backdrop: "/7Nwnmyzrtd0FkcRyPqmdzTPppQa.jpg", plot: "A New York stockbroker refuses to cooperate in a large securities fraud case involving corruption on Wall Street, corporate banking world and mob infiltration. Based on Jordan Belfort's autobiography." },
  { tmdbId: 1078605, imdb: "tt26581740", title: "Weapons", year: "2025", poster: "/cpf7vsRZ0MYRQcnLWteD5jK9ymT.jpg", backdrop: "/8VyTWJrNEyV2MTWvniDVp0MpOAe.jpg", plot: "When all but one child from the same class mysteriously vanish on the same night at exactly the same time, a community is left questioning who or what is behind their disappearance." },
  { tmdbId: 1422, imdb: "tt0407887", title: "The Departed", year: "2006", poster: "/nT97ifVT2J1yMQmeq20Qblg61T.jpg", backdrop: "/6WRrGYalXXveItfpnipYdayFkQB.jpg", plot: "To take down South Boston's Irish Mafia, the police send in one of their own to infiltrate the underworld, not realizing the syndicate has done likewise. While an undercover cop curries favor with the mob kingpin, a career criminal rises through the police ranks." },
  { tmdbId: 242582, imdb: "tt2872718", title: "Nightcrawler", year: "2014", poster: "/j9HrX8f7GbZQm1BrBiR40uFQZSb.jpg", backdrop: "/aCnpRvVBqltC8ZuVP67C4fdUCb4.jpg", plot: "When Lou Bloom, desperate for work, muscles into the world of L.A. crime journalism, he blurs the line between observer and participant to become the star of his own story. Aiding him in his effort is Nina, a TV-news veteran." },
  { tmdbId: 101, imdb: "tt0110413", title: "Léon: The Professional", year: "1994", poster: "/bxB2q91nKYp8JNzqE7t7TWBVupB.jpg", backdrop: "/fj0hwDJEOOHllRim2BMt5L7tbjf.jpg", plot: "Léon, the top hit man in New York, has earned a rep as an effective \"cleaner\". But when his next-door neighbors are wiped out by a loose-cannon DEA agent, he becomes the unwilling custodian of 12-year-old Mathilda." },
  { tmdbId: 96721, imdb: "tt1979320", title: "Rush", year: "2013", poster: "/yqR7mzBKCv1ih6F2cXa0I8vFh3v.jpg", backdrop: "/caKZWDGmv5iW2U99skHs75MmOmU.jpg", plot: "In the 1970s, a rivalry propels race car drivers Niki Lauda and James Hunt to fame and glory — until a horrible accident threatens to end it all." },
  { tmdbId: 1402, imdb: "tt0454921", title: "The Pursuit of Happyness", year: "2006", poster: "/lBYOKAMcxIvuk9s9hMuecB9dPBV.jpg", backdrop: "/5jhG1lTgV0MS6tDkBMQSSitttTT.jpg", plot: "A struggling salesman takes custody of his son as he's poised to begin a life-changing professional career." },
  { tmdbId: 8329, imdb: "tt1038988", title: "[REC]", year: "2007", poster: "/hgyJR4sgMsee6xMFM3xYiG6cDCh.jpg", backdrop: "/xfrguTH6maYiGsC8FXiQ9N3lZXw.jpg", plot: "A television reporter and cameraman follow emergency workers into a dark apartment building and are quickly locked inside with something terrifying." },
  { tmdbId: 1930, imdb: "tt0948470", title: "The Amazing Spider-Man", year: "2012", poster: "/3zbb5XD0hEA8IpAcUmv1J9Rej3B.jpg", backdrop: "/sxskOU71CO8LaNX2LOtjYFUtKv7.jpg", plot: "Peter Parker is an outcast high schooler abandoned by his parents as a boy, leaving him to be raised by his Uncle Ben and Aunt May. Like most teenagers, Peter is trying to figure out who he is and how he got to be the person he is today." },
  { tmdbId: 1359, imdb: "tt0144084", title: "American Psycho", year: "2000", poster: "/9uGHEgsiUXjCNq8wdq4r49YL8A1.jpg", backdrop: "/5oaMV2q0qzxkIW2ukU3lldLu5q2.jpg", plot: "A wealthy New York investment banking executive hides his alternate psychopathic ego from his co-workers and friends as he escalates deeper into his illogical, gratuitous fantasies." },
  { tmdbId: 302699, imdb: "tt1489889", title: "Central Intelligence", year: "2016", poster: "/hXQVMbRNpf7c93e8clMY4W5DRm6.jpg", backdrop: "/12gfRwL8RuZUQ4kiGzq9kRYBK5J.jpg", plot: "After he reunites with an old pal through Facebook, a mild-mannered accountant is lured into the world of international espionage." },
  { tmdbId: 488623, imdb: "tt7057496", title: "Forgotten", year: "2017", poster: "/cBgj41y1RvmW1zJCEX0uNWL0UjW.jpg", backdrop: "/tGFII2hY0O0qXPAPGE1fBDOONQJ.jpg", plot: "Jin-seok's brother is kidnapped in front of him. Nineteen days later he comes home, but Jin-seok is sure that this is someone else." },
  { tmdbId: 980489, imdb: "tt4495098", title: "Gran Turismo", year: "2023", poster: "/51tqzRtKMMZEYUpSYkrUE7v9ehm.jpg", backdrop: "/7qlvs1lasmOVBZ0o7h5qkg4J6bd.jpg", plot: "The ultimate wish-fulfillment tale of a teenage Gran Turismo player whose gaming skills won him a series of Nissan competitions to become an actual professional racecar driver." },
  { tmdbId: 1317149, imdb: "tt31514146", title: "I Swear", year: "2025", poster: "/vUwyhNWBKkSwK8ELvEeBRwV724h.jpg", backdrop: "/4mKczHAW4XPDXGk7V5k7Ui3dgUk.jpg", plot: "The true story of John Davidson, who grew up with Tourette's syndrome at a time when hardly anyone knew what it was." },
  { tmdbId: 297, imdb: "tt0119643", title: "Meet Joe Black", year: "1998", poster: "/fDPAjvfPMomkKF7cMRmL5Anak61.jpg", backdrop: "/uMBByiSDpgFwWVegAtwwnuzvogJ.jpg", plot: "When the grim reaper comes to collect the soul of megamogul Bill Parrish, he arrives with a proposition: Host him for a \"vacation\" among the living in trade for a few more days of existence." },
  { tmdbId: 290250, imdb: "tt3799694", title: "The Nice Guys", year: "2016", poster: "/clq4So9spa9cXk3MZy2iMdqkxP2.jpg", backdrop: "/oLp6ueqQXNWvWCFwrb6tXDnH0Ye.jpg", plot: "A private eye investigates the apparent suicide of a fading porn star in 1970s Los Angeles and uncovers a conspiracy." },
  { tmdbId: 1339713, imdb: "tt37287335", title: "Obsession", year: "2025", poster: "/bRwnj8WEKBCvmfeUNOukJPwB43K.jpg", backdrop: "/5lTZyuBTNOfawsfPT8Q0cIg6qAF.jpg", plot: "Baron buys a charm that grants one wish, and wishes that Nikki would love him. She does, more than anyone should." },
  { tmdbId: 168530, imdb: "tt1408253", title: "Ride Along", year: "2014", poster: "/qrt65VVaP5DEEBZgB5XYctA82Qv.jpg", backdrop: "/b7FwWsTgJ1lDcwvjnqu4uNqFdCd.jpg", plot: "For the past two years, high-school security guard Ben has been trying to show decorated APD detective James that he's more than just a video-game junkie who's unworthy of James' sister, Angela." },
  { tmdbId: 9475, imdb: "tt0105323", title: "Scent of a Woman", year: "1992", poster: "/4adI7IaveWb7EidYXfLb3MK3CgO.jpg", backdrop: "/fa03pD2qYmms4ZMgAv7PMqfFiGO.jpg", plot: "Charlie Simms is a student at a private preparatory school who comes from a poor family." },
  { tmdbId: 81481, imdb: "tt2070649", title: "Silenced", year: "2011", poster: "/mbMp0oIFmYnw0i5gzRoKt8cH5ve.jpg", backdrop: "/3xTS1lDlbpwg63slWSMeHdamOS1.jpg", plot: "A new teacher at a school for deaf children finds out what is being done to them, and takes the people behind it to court. Based on a true story." },
  { tmdbId: 307081, imdb: "tt1798684", title: "Southpaw", year: "2015", poster: "/kSQ49Fi3NVTqGGXILmxV2T2pdkG.jpg", backdrop: "/zT9iYKMtmU82Jo44WbiuMOW7jRi.jpg", plot: "Billy \"The Great\" Hope, the reigning junior middleweight boxing champion, has an impressive career, a loving wife and daughter, and a lavish lifestyle. However, when tragedy strikes, Billy hits rock bottom, losing his family, his house and his manager." },
  { tmdbId: 7345, imdb: "tt0469494", title: "There Will Be Blood", year: "2007", poster: "/fa0RDkAlCec0STeMNAhPaF89q6U.jpg", backdrop: "/9UAKA6ceZi6TgQwTAAMt7DWwYPI.jpg", plot: "Ruthless silver miner, turned oil prospector, Daniel Plainview, moves to oil-rich California. Using his son to project a trustworthy, family-man image, Plainview cons local landowners into selling him their valuable properties for a pittance." },
];

// IMDb id, your score, Alex's score, how many days ago you watched it
const SCORES = [
  ["tt12042730", 9.1, 8.8, 1], // Project Hail Mary
  ["tt16311594", 8.2, 7.6, 4], // F1
  ["tt30144839", 8.4, 8.6, 8], // One Battle After Another
  ["tt26581740", 7.4, 8.1, 13], // Weapons
  ["tt10872600", 8.0, 9.2, 19], // Spider-Man: No Way Home
  ["tt0468569", 9.6, 9.4, 26], // The Dark Knight
  ["tt0137523", 9.0, 9.1, 33], // Fight Club
  ["tt0993846", 8.3, 8.9, 41], // The Wolf of Wall Street
  ["tt0114369", 9.2, 8.9, 48], // Se7en
  ["tt6751668", 8.8, 8.6, 57], // Parasite
  ["tt0780504", 8.5, 6.9, 66], // Drive
  ["tt2872718", 8.6, 8.4, 74], // Nightcrawler
  ["tt3799694", 7.9, 8.0, 83], // The Nice Guys
  ["tt1392214", 8.7, 8.8, 95], // Prisoners
  ["tt0144084", 7.2, 8.4, 104], // American Psycho
  ["tt1979320", 8.1, 8.3, 117], // Rush
  ["tt0454921", 8.9, 8.9, 126], // The Pursuit of Happyness
  ["tt0105323", 8.9, 7.8, 138], // Scent of a Woman
  ["tt0948470", 6.8, 7.9, 151], // The Amazing Spider-Man
  ["tt1038988", 7.1, 4.0, 163], // [REC]
  ["tt1489889", 5.9, 7.0, 178], // Central Intelligence
  ["tt4495098", 7.0, null, 190], // Gran Turismo
];
const UP_NEXT = ["tt0111161", "tt1798684", "tt31514146", "tt0119643"];

const DAY = 24 * 3600 * 1000;
const full = (m) => ({ ...m, kind: "movie", tmdbType: "movie", poster: img(m.poster, "w500"), backdrop: img(m.backdrop, "w1280") });
const known = new Map(FIRST.map((m) => [m.tmdbId, full(m)])); // TMDB number → movie
const byImdb = new Map([...known.values()].map((m) => [m.imdb, m]));

export const firstMovies = () => [...byImdb.values()];
export const sampleMovies = () => SCORES.map(([id, a, b, days]) => ({ ...byImdb.get(id), id, a, b, addedAt: Date.now() - days * DAY }));
export const sampleWatchlist = () => UP_NEXT.map((id, i) => ({ ...byImdb.get(id), id, addedAt: Date.now() - (i + 1) * DAY }));
export const notOnLists = (movies, watch) => [...known.values()].filter((c) => ![...movies, ...watch].some((m) => sameMovie(m, c)));

// ---------- the other 2,000 ----------
const about = new Map(); // TMDB number → its genres, themes, director and actors, as numbers
let weights = [];        // how much each of those says about a movie: the rarer, the more

// Gives back how many movies there are. If the internet drops, it tries again; at worst the first 35 are all there is.
export async function loadMovies() {
  for (let tries = 0; tries < 6; tries++) {
    try {
      const list = await (await fetch("movies.json")).json();
      weights = list.weights;
      list.movies.forEach(([tmdbId, imdb, title, year, poster, backdrop, vote, tags, plot], i) => {
        about.set(tmdbId, { tags: new Set(tags), size: tags.reduce((sum, t) => sum + weights[t] ** 2, 0), vote: vote ?? 7.5, fame: 1 - i / list.movies.length });
        if (!known.has(tmdbId)) known.set(tmdbId, full({ tmdbId, imdb: imdb ? "tt" + String(imdb).padStart(7, "0") : null, title, year: String(year), poster: `/${poster}.jpg`, backdrop: `/${backdrop}.jpg`, plot }));
      });
      break;
    } catch { await new Promise((again) => setTimeout(again, 2500)); }
  }
  return known.size;
}

// ---------- recommending ----------
// How alike two movies are, from 0 to 1: what they share, against everything there is to say about both.
const LITTLE = 150; // keeps a movie we know hardly anything about from looking like a perfect match
function alike(a, b) {
  const x = about.get(a.tmdbId), y = about.get(b.tmdbId);
  if (!x || !y) return 0;
  let shared = 0;
  for (const t of x.tags) if (y.tags.has(t)) shared += weights[t] ** 2;
  return shared / Math.sqrt((x.size + LITTLE) * (y.size + LITTLE));
}

// What to watch next. Until there is a movie you both loved (8 or more on average), the well-known ones.
// After that, the good ones most like it. If you loved several, they take turns, and once there are
// two that are very much alike (two Harry Potters, say), the next one of that kind is skipped.
export function recommend(movies, watch) {
  const rest = notOnLists(movies, watch);
  const loved = movies.filter((m) => both(m) && avgOf(m) >= 8 && about.has(m.tmdbId)).sort((x, y) => avgOf(y) - avgOf(x)).slice(0, 12);
  const good = rest.filter((m) => about.get(m.tmdbId)?.vote >= 7);
  const rows = loved.map((l) => good
    .map((m) => ({ ...m, because: l.title, fits: alike(l, m) * about.get(m.tmdbId).vote * (1.5 + about.get(m.tmdbId).fame) }))
    .sort((x, y) => y.fits - x.fits).slice(0, 80));
  const picks = new Map();
  while (picks.size < 40 && rows.some((row) => row.length)) {
    for (const row of rows) {
      while (row.length) {
        const m = row.shift();
        if (picks.has(m.tmdbId) || [...picks.values()].filter((p) => alike(p, m) > 0.3).length > 1) continue;
        picks.set(m.tmdbId, m);
        break;
      }
    }
  }
  return [...picks.values(), ...rest.filter((m) => !picks.has(m.tmdbId))];
}

// ---------- searching ----------
const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
// First the titles that start with what was typed, then the ones with a word that does. Last, "spiderman" finds Spider-Man.
export function searchCatalog(q) {
  const s = plain(q), tight = s.replace(/ /g, "");
  if (!s) return [];
  const place = (m) => {
    const t = plain(`${m.title} ${m.also || ""}`);
    if (t.startsWith(s) || t.replace(/^(the|a|an) /, "").startsWith(s)) return 0;
    if (` ${t}`.includes(` ${s}`)) return 1;
    return tight.length > 3 && t.replace(/ /g, "").includes(tight) ? 2 : 3;
  };
  return [...known.values()].map((m) => ({ m, at: place(m) })).filter((x) => x.at < 3).sort((x, y) => x.at - y.at).slice(0, 8).map((x) => x.m);
}
