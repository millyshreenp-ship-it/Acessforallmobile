/* Loaded before the site's own scripts. Does nothing in a normal browser. */
(function () {
  var cap = window.Capacitor;
  if (!cap || !cap.isNativePlatform || !cap.isNativePlatform()) return;

  // Android WebView has no speechSynthesis: provide the small part app.js uses.
  var current = null;
  function Utterance(text) { this.text = text; }
  var synth = {
    speak: function (u) {
      current = u;
      function done(name) { return function () { if (current === u && u[name]) u[name](); }; }
      cap.nativePromise('TextToSpeech', 'speak', { text: u.text.slice(0, 3900), lang: 'en-US', rate: 1 })
        .then(done('onend'), done('onerror'));
    },
    cancel: function () { current = null; cap.nativePromise('TextToSpeech', 'stop', {}).catch(function () {}); }
  };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  window.SpeechSynthesisUtterance = Utterance;

  // Reports: a WebView cannot open or download blob files, so hand them to the share sheet.
  async function share(url, name) {
    try {
      var data = await (await fetch(url)).text();
      var file = await cap.nativePromise('Filesystem', 'writeFile', { path: name, data: data, directory: 'CACHE', encoding: 'utf8' });
      await cap.nativePromise('Share', 'share', { title: name, files: [file.uri] });
    } catch (e) { console.warn('share failed', e); }
  }
  var open = window.open.bind(window);
  window.open = function (url) {
    if (url) return open.apply(null, arguments);
    var w = { close: function () {} };
    Object.defineProperty(w, 'location', { set: function (u) { share(u, 'accessforall-report.html'); } });
    return w;
  };
  var click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.download && this.href.indexOf('blob:') === 0) return share(this.href, this.download);
    return click.call(this);
  };

  // Back button: previous screen, or leave the app from the first one.
  cap.addListener('App', 'backButton', function (e) {
    if (e.canGoBack) history.back();
    else cap.nativePromise('App', 'exitApp', {});
  });
})();
