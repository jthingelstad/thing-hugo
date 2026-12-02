# thing-hugo

The theme for [www.thingelstad.com](https://www.thingelstad.com), Jamie
Thingelstad's blog on [micro.blog](https://micro.blog). It is a micro.blog
**plug-in installed over the Blank design**, built for micro.blog's Hugo 0.158.

- **IndieWeb:** h-entry on every post, reply and page; an author h-card; rel=me;
  `u-in-reply-to` on replies; micro.blog's `microblog_head` and conversations
  kept intact.
- **v2 design:** black and white on white, with a dark mode that follows the
  reader's system. Colour marks only Jamie's other sites: the Weekly Thing
  (blue), Another Thing (crimson), Thingy (tangerine) and Things I've built
  (green). Inter Tight headings and Inter body, self-hosted (SIL OFL,
  `static/assets/fonts/`). One 1120px frame shared by the sites strip, header,
  content and footer; lists, posts and pages add a rail.
- **Home:** a hello beside a Weekly Thing subscribe card, then the stream.
  Titled posts show an excerpt, microposts show whole. Stream photos are 4:3
  crops; three or more become a square grid with a "+N" tile. A post's own
  page shows its photos whole.
- **The rail:** Ask Thingy, recent Weekly Thing issues, Another Thing, On This
  Day, Browse and the Blogroll (micro.blog's Recommendations, in the order set
  there). Every page has it but Not Found.
- **Under a post:** Kudos, reply links and "Explore with Thingy", a Weekly Thing
  card, Keep going (one more post, from the post's most specific category
  that is not a trip, and the podcast), then Earlier / Later, which run on
  across years.
- **Archive:** `/archive/` is a photo tile for every year plus the categories;
  each year page lists every post by month, 100 to a page. `/photos/` shows
  the first photo of every post, 240 to a page under a heading a year.
- **Dates in the blog's time zone:** posts are filed and dated in
  `time_zone` (US Central), since micro.blog hands Hugo every date at a fixed
  -05:00 whatever the season.
- **On This Day:** the theme writes a day file for every date
  (`/otd/MM-DD.json`); the rail and the On This Day page read them.
- **[Pagefind](https://pagefind.app/) search:** the Search page draws results
  in the theme's style, with Best match / Newest and year and category filters
  (rows above the results on phones); Ask Thingy is the second path.
- **Trips:** a category whose name holds a year ("Iceland 2022") is a trip:
  its page reads oldest first, and each of its posts names the posts either
  side of it in the trip.
- **Tinylytics built in:** page hits and Kudos, no plug-in needed.
- **Embeds as the theme's own:** a post from X is a quote card (X's
  `widgets.js` and its `ref_src` are dropped); a YouTube video is its
  thumbnail and a play button, and the player (from youtube-nocookie.com)
  loads only when clicked.
- **Listening:** a post Jamie read aloud (micro.blog's narration) has a Listen
  button with its length, and audio posts and their micro.blog transcripts
  link to each other (`data/transcripts.json` pairs them).
- **[llms.txt](https://llmstxt.org/):** one capped, site-level `/llms.txt`.
- **Jamie's sites:** a strip above the header, ending in All Things (the list
  of everything live on thingelstad.xyz), and an "Also from Jamie" footer,
  from `data/sites.json`.
- **Weekly Thing signup:** the card takes the address and asks the Librarian's
  `/auth`, with Cloudflare Turnstile loaded once a reader starts on the form.
  The widget is then always shown, and the button follows it: held until the
  widget gives a token, with any check that can't run said on the card before
  a press (`turnstile_mode` in `data/signup.json`: `enforce` keeps the button
  held then, `observe` frees it). Without JavaScript its button goes to the
  Weekly Thing's own form.
- **Minimal:** two stylesheets (the tokens and the theme), built from CSS
  custom properties and cache-busted with `?v=`. Scripts: the phone menu, the
  rail's lists, Pagefind on the Search page, the signup, On This Day,
  click-to-play video and Listen (only where there is one), Tinylytics, and
  micro.blog's `conversation.js`. Every page reads in full without them.

## Install on micro.blog

1. **Design:** set the blog's design to **Blank** and Hugo version to **0.158**.
2. **Plug-in:** Plug-ins → Find Plug-ins → install from this repository
   (micro.blog installs `main`). micro.blog layers the plug-in over Blank: Blank
   supplies `microblog_head` and the feeds; this theme supplies everything else,
   including the `/archive/` and `/photos/` pages. Remove any other theme
   plug-in (Tiny Theme) so the two don't layer over each other: a template it
   has and this theme lacks (Tiny's `post/single.html`) still wins. Remove the
   **Search page** plug-in (it owns `/search/`) and **Archive with months**
   (it replaces `/archive/`). If the Tinylytics plug-in is installed,
   uninstall it: the theme loads Tinylytics itself.
3. **Pagefind:** on the blog's settings page, Edit Actions → add **Pagefind**. micro.blog runs it on
   every publish and serves the bundle at `/pagefind/`. Search results update
   on the next publish after any theme change.
4. **Search page:** create a page titled **Search** at `/search/` whose body is
   just:

   ```
   {{< search >}}
   ```

   (micro.blog discards custom front matter, so a shortcode, not a `layout:`
   field, selects the search UI.) Leave "Include this page in your blog
   navigation" off: the header adds its own Search link. Do not create a page
   at `/pagefind/`: that path belongs to the Pagefind bundle.
5. Republish and check `/search/`, `/archive/`, a year page, `/llms.txt` and a
   post's page source.

## Trips

A trip is a category whose name holds a year ("Iceland 2022", "MEA 2021 Road
Trip"; `partials/is-trip.html`), so filing a post in a new trip is all it
takes. The trip's category page lists its posts oldest first, with its pages
running Earlier / Later. Under each post in it, a card names the trip
(linking to that page) and the posts just before and after this one in the
trip, titled or not. Dated series, such as a photo challenge, read the same
way. Keep going never picks a trip or a post in the post's own trips, so it
offers something from outside the trip.

micro.blog also writes a page for each category, holding its Intro. For a
name with an apostrophe ("Tammy's NYC Birthday Trip 2023") Hugo files that
page and the category's posts as two categories at one address, and keeps
whichever it writes last; `partials/term-twin.html` lets each borrow what it
lacks from the other, so the page always has both the posts and the Intro.

## Settings

micro.blog shows the `plugin.json` fields on the plug-in's settings page. They are
single-line inputs, so lists are comma-separated.

| Setting | Default | Purpose |
| --- | --- | --- |
| `sites_include` | empty | Ids of sites left out of the strip (`in_sites_strip` false) to list anyway, e.g. `escape` |
| `signup_sites` | empty | Ids of sites to show subscribe links for in the footer, e.g. `weekly, another` |
| `home_greeting` | "Hi, I'm" and the first name | The home page's greeting |
| `intro` | a sentence about the blog | Home intro beside the Weekly Thing card (Markdown) |
| `rail_categories` | `Weekly Thing, Kubb, Coffee, Minnestar, Pokémon` | Categories in the rail's Browse list |
| `on_this_day_feed` | `on` | Any text shows On This Day in the rail; blank turns it off |
| `on_this_day_path` | `/on-this-day/` | The full On This Day page |
| `featured_category` | `Featured` | Category whose camera photos lead each year's tile on `/archive/` |
| `photo_proxy` | micro.blog's resizer | Thumbnails of `/uploads/` photos; `off` uses the originals |
| `llmstxt_recent` | `50` | Recent titled posts listed in `/llms.txt` |
| `tinylytics_id` | the blog's site id | Tinylytics site id (`data-site` on Tinylytics' one script tag); blank turns Tinylytics and Kudos off. Hits, Kudos, countries, events and the rest are set in the site's Tinylytics settings |

Other params (`config.json` defaults, or the site's own config):

| Param | Default | Purpose |
| --- | --- | --- |
| `contentTypeName` | `post` | Content type treated as posts on home, lists and llms.txt |
| `showPostMeta` | `true` | Date and reading-time line on posts |
| `showReadingTime` | `true` | Reading time beside a titled post's date |
| `pagefindEnabled` | `true` | Pagefind attributes and the Search link |
| `search_path` | `/search/` | Where the Search page lives |
| `llmsTxtEnabled` | `true` | Advertise `/llms.txt` in `<head>` and the footer |
| `time_zone` | `America/Chicago` | The zone posts are filed and dated in: every date shown, year pages, archive lists, On This Day and search's year filter |
| `thingy_blurb` | "Ask me about coffee, kubb, or two decades of links." | The line under Ask Thingy in the rail |
| `thingy_placeholder` | "What has Jamie written about kubb?" | The Ask Thingy box's placeholder |
| `subtitle`, `intro`, `keywords`, `dateFormat` | | As in v1 |

From micro.blog's own settings: `description`, `author.{name,avatar,username}`,
`github_username`, `include_conversation`, `plugins_js`, `theme_seconds`.

## Plug-ins and microhooks

The theme calls no Tiny-style microhooks. A category's Intro (set on
micro.blog's Categories page) is the category page's content, and the theme
shows it under the title. What the blog used microhooks for is built in, as are the styles post bodies
lean on: `.callout`, `.aside`, `.alert` and the `.chat` conversation markup
(Tiny-era Custom CSS no longer needs to carry them). It does detect the partials these micro.blog plug-ins ship and adds each one to
the pill row under a post: Reply by Email (`reply-by-email.html`) and Conversation
Link (`conversation-link.html`). It links to no social network: no Reply on
Mastodon, and no `u-syndication` link to a post's Bluesky copy.
Menu links keep Tiny's `page-link {Name}` classes for Custom CSS.

Plug-in scripts (`plugins_js`) load deferred. One listed in `data/pins.json`
loads that exact version with its integrity hash instead: the Video streaming
plug-in asks for the latest hls.js. hls.js loads only on a page that shows a
streaming (`.m3u8`) video, a post or a page of cards with one
(`embed-scripts.html`, which also writes `js/video.js` beside a YouTube card);
the plug-in's own script stays on every page. micro.blog's `conversation.js` runs with
`history.pushState` limited to hiding its sign-in token in place; unwrapped, it
added a history entry on every post and dropped the address's `?ref=`.

## Design tokens

`static/assets/css/tokens.css` is **generated**. The source of truth is
`design/tokens.css` in the private workspace, copied in by
`scripts/sync-shared.sh` together with `data/sites.json` (from
`shared/sites.json`). Edit those, not the copies. `--theme-color` and
`--theme-color-dark` are also copied into `data/tokens.json` for the
`theme-color` meta.

## Structure

```
config.json                   llmstxt output, ten micro.blog home outputs + llmstxt, params
plugin.json                   micro.blog plug-in manifest and settings fields
data/release.json             the release version, the CSS/JS cache buster
data/pins.json                plug-in scripts held to one version and hash
data/signup.json              the Weekly Thing signup's API, Turnstile key and mode, and ref
data/year-photos.json         photos the /archive/ year tiles pass over
data/transcripts.json         each micro.blog transcript page and the post it is of
data/sites.json               Jamie's sites (generated copy)
data/tokens.json              theme-color values (generated copy)
layouts/
  _default/{baseof,single,list}.html   list.html also draws the year pages
  list.archivehtml.html       /archive/: year tiles and categories
  list.photoshtml.html        /photos/: photo grid with alt text, 240 to a page
                              as the home output (micro.blog's content page
                              can't paginate, so it shows all)
  index.html                  home: hello, Weekly Thing card, stream, rail
  opengraph.html              social card micro.blog renders to an image (plain Go templates, no Hugo functions)
  index.llmstxt.txt           /llms.txt
  replies/section.html        /replies/
  archive/list.html           paginated archive section, if one exists
  page/search.html            search layout (the shortcode is the micro.blog path)
  robots.txt                  allow all + sitemap
  partials/                   head, header, footer, h-card, asset, rail,
                              post-card, stream-content, post-meta,
                              post-actions, keep-going, year-page,
                              archive-list, local-date, otd-days,
                              search-page, search-ui, pagefind-meta,
                              is-trip, trip-nav, embeds, youtube,
                              embed-scripts, narration, listen,
                              transcripts, post-transcripts,
                              transcript-of, pager, term-twin,
                              plugin-script, sites*, ...
  shortcodes/{figure,image,on-this-day,search,youtube}.html
static/assets/
  css/{tokens,thing}.css      linked one each by partials/asset.html
  fonts/                      Inter and Inter Tight (woff2, OFL)
  js/nav.js                   the phone menu
  js/sites.js                 the rail's lists and cards
  js/search.js                the Search page
  js/subscribe.js             the Weekly Thing signup
  js/on-this-day.js           the On This Day page
  js/video.js                 a YouTube card's player, on a click
  js/listen.js                Listen on a narrated post
```

All CSS and JS go through `partials/asset.html`, which links the file under
`static/assets/` with `?v=` and the version in `data/release.json`. micro.blog
ignores a plug-in's module mounts, so there is no Hugo Pipes bundle or
fingerprint and `resources.Get` finds nothing there: bump `data/release.json`
with `plugin.json`'s version in every release so browsers fetch the new files.
It is a data file, not a `config.json` param, because Pull from GitHub
refreshes a plug-in's templates and data but leaves its params as they were.

## Developing

Develop in the workspace, which pins Hugo 0.158, generates micro.blog-shaped
sample content, and gates every change with `scripts/check.sh` (zero warnings,
no deprecations, links, microformats, Pagefind scope, llms.txt cap).

## License

MIT
