// The Weekly Thing signup on the subscribe card (partials/wt-subscribe.html,
// 2.0.11). The card takes the address and asks the Librarian's /auth, as the
// Weekly Thing website's forms do: check first, then subscribe, resend the
// confirmation or resubscribe, by what the check says. Nothing posts to
// Buttondown. The Librarian adds the reader, tags them source:blog and
// sends Buttondown's confirmation mail.
//
// Every Weekly Thing signup passes Cloudflare Turnstile (the Librarian
// enforces it for this card since 2026-10-20). Cloudflare's script loads only
// once a reader starts on the form (the field or the button), never for a
// reader who doesn't. From then on the card does what Cloudflare's own guide
// for a form does (2.0.45, 2026-12-02, after Road Sign Math's sign-in; until
// then the widget was hidden unless Cloudflare asked, the button always
// worked, and a press waited three seconds for a token, posted without one,
// and on a refusal waited up to 45 more and posted again):
//
// - The widget is always shown (appearance 'always', Cloudflare's default),
//   managed, as wide as the card ('flexible'; 'compact' under 300px), so a
//   reader sees it working, asking or failing instead of nothing.
// - The button follows the widget, not a clock. It is held (disabled, with
//   CHECKING under the widget, or ASKING while a checkbox shows) until the
//   widget gives a token, then it is free and a press sends at once. A token
//   that expires holds it again until the widget's own refresh. No timer
//   ever sends the form without a token.
// - A check that can't run is said on the card before any press: BLOCKED
//   when Cloudflare's script didn't load (script-blocked: a content blocker
//   or the network), came without its API (script-empty) or never arrived
//   (loading-timeout); UNSUPPORTED when Cloudflare says the browser can't
//   run it; STUCK for the codes Cloudflare never retries (FINAL_CODES) and a
//   widget that gave nothing in GIVE_UP (never while a checkbox is showing,
//   which is the reader's to answer). What the button does then is the
//   mode's (data-turnstile-mode, from turnstile_mode in data/signup.json):
//   in enforce, where the Librarian refuses a post without a token, it stays
//   held and the sentence is drawn as an error; in observe it comes free and
//   the sentence ends with STILL. A token that comes later frees it either
//   way.
// - A Cloudflare error is not the end: the widget retries on its own
//   (RETRY_INTERVAL) and the button stays held meanwhile.
// - One press, one request. A press checks the address and, when it is new,
//   subscribes it with the same token (the Librarian keeps a token's verdict
//   for five minutes and three uses, bound to the address, for exactly this).
//   Once a request has used the token, whatever came of it (subscribed,
//   refused, unreachable), the widget is reset and the button held until the
//   new token. Resend and Resubscribe are presses of their own and follow the
//   widget the same way. A refusal is said in the Librarian's words and is
//   not retried by itself.
//
// Without JavaScript the card's Subscribe button goes to the Weekly Thing's
// own form. Tinylytics hears each outcome as subscribe.<what happened>, with
// the placement as its value.
(function () {
  var SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=thingSignupTurnstile';
  var TIMEOUT = 12000;
  // How long a widget with no token, no final error and no checkbox showing
  // holds the button before the card says it didn't finish (Cloudflare: a
  // check "typically takes only a few seconds").
  var GIVE_UP = 15000;
  // How often the widget retries after an error (Cloudflare's default is 8 s).
  var RETRY_INTERVAL = 2000;
  // The error codes Cloudflare documents as never retried.
  var FINAL_CODES = ['110100', '110110', '110200', '200100', '400020', '400021', '400070'];
  var BLOCKED_REASONS = ['script-blocked', 'script-empty', 'loading-timeout'];
  var EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
  var UNREACHABLE = 'Could not reach the Weekly Thing just now. Please try again in a minute.';
  // Under the widget while it works, and while it asks.
  var CHECKING = 'Checking your browser…';
  var ASKING = 'Check the box above to continue.';
  // Why there is no token, said before any press (the owner's words, shared
  // with Road Sign Math's sign-in).
  var BLOCKED = 'Your browser didn’t load the check that confirms you’re not a bot. If you use a content or ad blocker, turn it off for this site and reload the page, or try another browser.';
  var UNSUPPORTED = 'This browser can’t run the check that confirms you’re not a bot. Try another browser.';
  var STUCK = 'The check that confirms you’re not a bot didn’t finish. Reload the page to try again, or try another browser.';
  // Added in observe, where the button comes free anyway.
  var STILL = ' You can still subscribe.';
  var loading = null;

  // Cloudflare's script, once a page: resolves to its API, or rejects with
  // why there is none.
  function turnstile() {
    if (!loading) {
      loading = new Promise(function (resolve, reject) {
        function ready() {
          var api = window.turnstile;
          if (api && typeof api.render === 'function') resolve(api);
          else reject(new Error('script-empty'));
        }
        if (window.turnstile) { ready(); return; }
        window.thingSignupTurnstile = ready;
        var script = document.createElement('script');
        script.src = SCRIPT;
        script.async = true;
        script.onerror = function () { reject(new Error('script-blocked')); };
        document.head.appendChild(script);
      });
    }
    return loading;
  }

  // One Turnstile widget in the card's slot. show() is told of every change.
  function widgetFor(slot, siteKey, show) {
    var state = { asked: false, token: '', final: '', interactive: false };
    var widget = null;
    var loaded = false;
    var lastError = '';
    var timer = 0;

    function stop(reason) {
      state.token = '';
      state.final = reason;
      show();
    }

    // Nothing in GIVE_UP: said, unless a checkbox is showing.
    function giveUp() {
      timer = 0;
      if (state.token || state.final) return;
      if (state.interactive) { arm(); return; }
      stop(lastError || (loaded ? 'solving-timeout' : 'loading-timeout'));
    }

    function disarm() {
      if (timer) window.clearTimeout(timer);
      timer = 0;
    }

    function arm() {
      disarm();
      timer = window.setTimeout(giveUp, GIVE_UP);
    }

    // Drawn even when the script came after the card said it never arrived:
    // a token from it frees the button all the same.
    function render(api) {
      loaded = true;
      var compact = slot.clientWidth > 0 && slot.clientWidth < 300;
      slot.setAttribute('data-size', compact ? 'compact' : 'flexible');
      try {
        widget = api.render(slot, {
          sitekey: siteKey,
          action: 'subscribe',
          appearance: 'always',
          size: compact ? 'compact' : 'flexible',
          'refresh-expired': 'auto',
          retry: 'auto',
          'retry-interval': RETRY_INTERVAL,
          'response-field': false,
          callback: function (value) {
            state.token = value;
            state.final = '';
            state.interactive = false;
            lastError = '';
            // The wait ends with the token.
            disarm();
            show();
          },
          'expired-callback': function () { state.token = ''; show(); arm(); },
          // A checkbox that shows after the wait ran out means the check
          // can go on: the words follow the widget, and the wait runs again
          // for whatever comes after the checkbox.
          'before-interactive-callback': function () { state.interactive = true; state.final = ''; arm(); show(); },
          'after-interactive-callback': function () {
            state.interactive = false;
            if (!state.token && !state.final) arm();
            show();
          },
          'unsupported-callback': function () { stop('unsupported'); },
          'error-callback': function (code) {
            // Remembered, while Cloudflare's own retry may still bring a
            // token; the end only for a code it never retries. Falsy: "let
            // Turnstile handle the retry".
            var clean = String(code || '').replace(/[^a-z0-9]/gi, '').slice(0, 12) || 'unknown';
            state.token = '';
            state.interactive = false;
            lastError = 'error:' + clean;
            if (FINAL_CODES.indexOf(clean) !== -1) state.final = lastError;
            // A retry after a token had come gets a wait of its own, so one
            // that stalls is said too. A wait that is running is left
            // alone: errors that keep coming must not push its end away.
            else if (!timer && !state.final) arm();
            show();
            return false;
          }
        });
      } catch (e) {
        stop('script-empty');
      }
    }

    // The reader has started on the form: draw the widget.
    function ask() {
      if (state.asked) return;
      state.asked = true;
      if (!siteKey) { stop('script-empty'); return; }
      show();
      arm();
      turnstile().then(render, function (err) {
        loaded = true;
        stop(err && err.message === 'script-empty' ? 'script-empty' : 'script-blocked');
      });
    }

    // A request used the token: ask the widget for a new one.
    function spend() {
      state.token = '';
      if (window.turnstile && widget !== null) {
        try { window.turnstile.reset(widget); } catch (e) { /* a widget already gone */ }
      }
      if (!state.final) arm();
      show();
    }

    return { state: state, ask: ask, spend: spend, blocked: function () { return BLOCKED_REASONS.indexOf(state.final) !== -1; } };
  }

  // Tinylytics counts clicks on data-tinylytics-event elements, so an
  // outcome is a click on a hidden one.
  function track(name, value) {
    var sink = document.createElement('button');
    sink.type = 'button';
    sink.hidden = true;
    sink.setAttribute('data-tinylytics-event', name);
    sink.setAttribute('data-tinylytics-event-value', value);
    document.body.appendChild(sink);
    sink.click();
    sink.remove();
  }

  function start(card) {
    var form = card.querySelector('[data-signup-form]');
    var input = form && form.querySelector('input[type="email"]');
    var button = form && form.querySelector('button[type="submit"]');
    var status = card.querySelector('[data-signup-status]');
    var slot = card.querySelector('[data-signup-turnstile]');
    var api = (card.getAttribute('data-api') || '').replace(/\/$/, '');
    if (!input || !button || !status || !slot || !api || !window.fetch) return;
    var source = card.getAttribute('data-source') || 'blog-post';
    var ref = card.getAttribute('data-ref') || 'blog';
    // enforce (the default): a post with no token is refused, so the button
    // stays held. observe: it comes free with the reason said.
    var hold = card.getAttribute('data-turnstile-mode') !== 'observe';
    var label = button.textContent;
    var sending = false;
    var followUp = null;
    // The address the last press checked: its subscribe, Resend or
    // Resubscribe goes to it, whatever the field says by then (the
    // Librarian binds a token's verdict to the first address it saw).
    var checked = '';
    var told = '';

    // The words under the widget (created here, so the card without scripts
    // is as it always was).
    var note = document.createElement('p');
    note.className = 'subscribe-card__note';
    note.setAttribute('aria-live', 'polite');
    note.hidden = true;
    slot.parentNode.insertBefore(note, slot.nextSibling);

    var check = widgetFor(slot, card.getAttribute('data-site-key'), show);

    function free() {
      var s = check.state;
      return !!s.token || (!!s.final && !hold);
    }

    // The button, and a Resend or Resubscribe, follow the widget.
    function show() {
      var s = check.state;
      var held = s.asked && !free();
      button.disabled = sending || held;
      if (held && !sending) button.setAttribute('data-held', '');
      else button.removeAttribute('data-held');
      if (followUp) followUp.disabled = sending || held;
      if (!s.asked) return;
      slot.setAttribute('data-turnstile', check.blocked() ? 'none' : 'on');
      if (s.token) { tell('', ''); return; }
      if (!s.final) { tell('wait', s.interactive ? ASKING : CHECKING); return; }
      var why = s.final === 'unsupported' ? UNSUPPORTED : check.blocked() ? BLOCKED : STUCK;
      tell(hold ? 'stop' : 'wait', hold ? why : why + STILL);
      if (told !== s.final) {
        told = s.final;
        track('subscribe.turnstile_unavailable', source + '.' + s.final);
      }
    }

    function tell(kind, text) {
      note.setAttribute('data-kind', kind);
      if (note.textContent !== text) note.textContent = text;
      note.hidden = !text;
    }

    function say(text, action, onAction) {
      status.textContent = text || '';
      followUp = null;
      if (action) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = action;
        b.addEventListener('click', function () {
          if (b.disabled || sending || !free()) return;
          b.disabled = true;
          followUp = null;
          onAction();
        });
        status.appendChild(b);
        followUp = b;
        show();
      }
    }

    // A request is out (text: the button's word meanwhile), or none ('').
    function busy(text) {
      sending = !!text;
      button.textContent = text || label;
      show();
    }

    function email() { return input.value.trim(); }

    function post(body) {
      var controller = window.AbortController ? new AbortController() : null;
      var timer = window.setTimeout(function () { if (controller) controller.abort(); }, TIMEOUT);
      return fetch(api + '/auth', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller ? controller.signal : undefined
      }).then(function (response) {
        window.clearTimeout(timer);
        return response.json().catch(function () { return {}; }).then(function (data) {
          return { ok: response.ok, status: response.status, data: data || {} };
        });
      }, function (err) {
        window.clearTimeout(timer);
        throw err;
      });
    }

    function refused(result) {
      return result.status === 403 && result.data.status === 'turnstile_failed';
    }

    // One /auth call with the press's token (none only in observe, when the
    // check can't run). A refusal is counted and said, never retried here.
    function ask(action, token) {
      var body = { action: action, email: checked, source: source };
      if (action === 'subscribe' || action === 'resend_confirmation') {
        body.attribution = {
          ref: ref,
          landing_url: window.location.href,
          referrer_url: document.referrer || undefined,
          captured_at: new Date().toISOString()
        };
      }
      if (token) body.turnstile_token = token;
      return post(body).then(function (result) {
        if (refused(result)) track('subscribe.turnstile_failed', source + '.' + action);
        return result;
      });
    }

    // The press is over. A token it used is spent: the widget makes a new
    // one, and the button is held until it comes.
    function done(token) {
      busy('');
      if (token) check.spend();
    }

    function failed(where, token) {
      done(token);
      say(UNREACHABLE);
      track('subscribe.unreachable', source + '.' + where);
    }

    function subscribe(token) {
      busy('Subscribing…');
      ask('subscribe', token).then(function (result) {
        done(token);
        var data = result.data;
        if (result.ok && data.status === 'subscribed') {
          say(data.message || 'Check your inbox to confirm your subscription.');
          track('subscribe.submitted', source);
        } else if (result.ok && data.status === 'needs_jamie') {
          // Buttondown refused the address or its firewall held it. The
          // Librarian has it and Jamie hears about it; data.error says so.
          say(data.error);
          track('subscribe.needs_jamie', source);
        } else if (result.status === 429) {
          say(data.error || 'Too many tries. Please try again in a bit.');
        } else {
          say(data.error || data.message || 'Could not add that address just now. Please try again in a minute.');
          track('subscribe.failed', source + '.' + result.status);
        }
      }, function () { failed('subscribe', token); });
    }

    // Resend and Resubscribe: a press of their own, with the widget's
    // current token.
    function resend() {
      var token = check.state.token;
      sending = true;
      show();
      ask('resend_confirmation', token).then(function (result) {
        done(token);
        var data = result.data;
        if (result.ok && data.status === 'reminder_sent') {
          say(data.message || 'Confirmation sent. Check your inbox.');
          track('subscribe.confirmation_resent', source);
        } else {
          say(data.error || data.message || 'Could not resend the confirmation just now.');
        }
      }, function () {
        done(token);
        say('Could not resend the confirmation just now.');
      });
    }

    function resubscribe() { subscribe(check.state.token); }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      check.ask();
      if (sending) return;
      if (!EMAIL.test(email())) {
        say('Please enter a valid email address.');
        input.focus();
        return;
      }
      if (!free()) return;
      var token = check.state.token;
      checked = email();
      say('');
      busy('Checking…');
      ask('check', token).then(function (result) {
        var data = result.data;
        if (result.ok && data.status === 'not_found') {
          // The same press goes on to subscribe, with the same token.
          subscribe(token);
          return;
        }
        done(token);
        if (result.ok && (data.status === 'active' || data.status === 'premium')) {
          say('You’re already subscribed. Thank you for reading!');
          track('subscribe.already_subscribed', source + '.' + data.status);
        } else if (result.ok && data.status === 'unconfirmed') {
          say('You signed up but haven’t confirmed yet.', 'Resend the confirmation', resend);
          track('subscribe.unconfirmed', source);
        } else if (result.status === 403 && data.status === 'inactive' && data.under_review) {
          // Held by Buttondown's firewall for Jamie to review; resubscribing
          // would only say so again.
          say(data.error);
          track('subscribe.under_review', source);
        } else if (result.status === 403 && data.status === 'inactive') {
          say('That address is no longer subscribed.', 'Resubscribe', resubscribe);
          track('subscribe.inactive', source);
        } else if (result.status === 429) {
          say(data.error || 'Too many tries. Please try again in a bit.');
        } else if (result.status === 400) {
          say(data.error || 'Please enter a valid email address.');
        } else {
          say(data.error || UNREACHABLE);
          track('subscribe.failed', source + '.check-' + result.status);
        }
      }, function () { failed('check', token); });
    });
    input.addEventListener('focus', check.ask);
    input.addEventListener('input', function () {
      check.ask();
      if (!sending) say('');
    });
    // A press that starts on the button (no field focused first) asks too.
    button.addEventListener('focus', check.ask);
    button.addEventListener('pointerdown', check.ask);

    // The form replaces the button to the Weekly Thing's form, and a row
    // left with nothing in it goes too.
    Array.prototype.forEach.call(card.querySelectorAll('[data-signup-fallback]'), function (link) {
      link.hidden = true;
      var row = link.parentNode;
      if (!row.querySelector('a:not([hidden])')) row.hidden = true;
    });
    form.hidden = false;

    // The header's Subscribe jumps to #subscribe: put the reader in the box.
    document.addEventListener('click', function (e) {
      var link = e.target.closest && e.target.closest('a[href="#subscribe"]');
      if (link) window.setTimeout(function () { input.focus({ preventScroll: true }); }, 0);
    });
  }

  function startAll() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-signup]'), function (card) {
      if (card.getAttribute('data-signup') === 'on') return;
      card.setAttribute('data-signup', 'on');
      start(card);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startAll);
  } else {
    startAll();
  }
})();
