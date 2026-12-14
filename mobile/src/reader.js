(function () {
  var $ = function (id) { return document.getElementById(id); };
  var worker, speaking = false;
  var dir = new URL('../vendor/ocr', location.href).href;

  function stop() {
    if (window.speechSynthesis) speechSynthesis.cancel();
    speaking = false; $('say').textContent = 'Read aloud';
  }
  function speak() {
    var u = new SpeechSynthesisUtterance($('text').textContent);
    u.onend = u.onerror = function () { speaking = false; $('say').textContent = 'Read aloud'; };
    speaking = true; $('say').textContent = 'Stop reading';
    speechSynthesis.speak(u);
  }
  // Large camera photos are slow to recognise, so shrink them first.
  async function shrink(file) {
    var img = await createImageBitmap(file);
    var k = Math.min(1, 1800 / Math.max(img.width, img.height));
    var c = document.createElement('canvas');
    c.width = img.width * k; c.height = img.height * k;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  $('say').onclick = function () { speaking ? stop() : speak(); };
  async function onPick() {
    var file = this.files[0];
    if (!file) return;
    this.value = '';
    stop(); $('say').hidden = true; $('text').textContent = '';
    $('file').disabled = $('pick').disabled = true; $('status').textContent = 'Reading the photo…';
    try {
      worker = worker || await Tesseract.createWorker('eng', 1, {
        workerPath: dir + '/worker.min.js', corePath: dir, langPath: dir, gzip: false, workerBlobURL: false
      });
      var text = (await worker.recognize(await shrink(file))).data.text.trim();
      $('text').textContent = text;
      $('status').textContent = text ? 'Done.' : 'No text found. Move closer and try again.';
      if (text && window.speechSynthesis) { $('say').hidden = false; speak(); }
    } catch (e) {
      $('status').textContent = 'Could not read the photo: ' + (e.message || e);
    }
    $('file').disabled = $('pick').disabled = false;
  }
  $('file').onchange = $('pick').onchange = onPick;
})();
