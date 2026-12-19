# Ratingy

[![Ratingy. Two tastes, one match.](docs/cover.jpg)](https://vimeo.com/1253685575)

A movie app for two. You and a friend or partner rate every movie you watch together, and Ratingy shows how alike your taste is.

**[Try it in your browser](https://ahmed-ghazi-dawood.github.io/ratingy/)**. It opens with sample movies and needs no account. You can also [watch the launch film](https://vimeo.com/1253685575) or see [the whole project on Behance](https://www.behance.net/gallery/259663215/Ratingy-two-tastes-one-match).

![Adding tonight's movie, then both people give it a score](docs/rate.gif)

## What it does

- **Both of you rate it.** Each movie keeps two scores and tells you who liked it more.
- **Taste match.** Every movie you both rate adds to one number: how often you agree.
- **A receipt for every movie night.** Both scores, the average and a stamp with the verdict, drawn as a picture you can share.
- **Guess the quote.** One line from a movie on your list, four posters, one right answer.
- **Picks for you.** Well-rated movies close to the ones you both loved. Each pick says which movie it comes from.
- **Up next and challenges.** A list of what to watch, and goals that tick off on their own.

![A movie-night receipt coming out of a small printer](docs/receipt.jpg)

## How it's made

Plain HTML, CSS and JavaScript, with no framework and no build step. The app is in [`app/`](app):

| File | What it does |
|---|---|
| [`js/app.js`](app/js/app.js) | The page: the wall of movies, the windows, search, saving |
| [`js/store.js`](app/js/store.js) | Keeps the list: shared and live through Firestore, or only in this browser |
| [`js/receipt.js`](app/js/receipt.js) | Draws the receipt on a canvas, 1080 × 1920 |
| [`js/colours.js`](app/js/colours.js) | Reads the main colours of each poster for the glow and the background |
| [`js/lines.js`](app/js/lines.js) | Finds real lines from each movie on Wikiquote and cleans them up |
| [`js/floating.js`](app/js/floating.js) | Looks for an empty spot on the screen where a quote can float by |
| [`js/catalog.js`](app/js/catalog.js) | The sample movies for the demo |

To run it on your computer: `npx serve app`.

## Use it with someone

1. Get a free API key from [TMDB](https://www.themoviedb.org/settings/api) and put it in `app/config.js`. Now the search knows every movie.
2. Make a [Firebase](https://console.firebase.google.com) project, turn on Firestore and publish [`firestore.rules`](firestore.rules). Copy the web app settings into `config.js`.
3. Make up a room code of 20 to 64 letters and numbers, and put it in `config.js` too. Anyone with the code can see and change the list, so it's only for the two of you.
4. Put your copy somewhere private, or turn it into a small desktop app with [Neutralinojs](https://neutralino.js.org): `npm install`, `npx neu update`, `npx neu build`.

Don't push a copy that has your keys or your room code in it.

## Credits

This product uses the TMDB API but is not endorsed or certified by TMDB. Quotes come from [Wikiquote](https://en.wikiquote.org) (CC BY-SA). Movie posters, pictures and quotes belong to their owners.

Designed and directed by [Ahmed Ghazi](https://www.behance.net/ahmedqi23ghazt), built with AI assistance.
