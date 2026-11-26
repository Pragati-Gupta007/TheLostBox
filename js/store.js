/* Local-only data layer: reports are saved in this browser's localStorage. */
(function () {
  var LS_KEY = "lostbox_reports";

  function readLocal() {
    try {
      var data = JSON.parse(localStorage.getItem(LS_KEY) || "[]");
      return Array.isArray(data) ? data : [];
    } catch (e) { return []; }
  }

  function same(a, b) {
    return String(a.email || "").toLowerCase() === String(b.email || "").toLowerCase() &&
      a.type === b.type &&
      String(a.item_name || "").toLowerCase() === String(b.item_name || "").toLowerCase() &&
      a.item_date === b.item_date;
  }

  var DUP_MSG = "You have already submitted this report (same item, type and date).";

  function toDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      var objectUrl = window.URL.createObjectURL(file);
      img.onload = function () {
        var max = 900;
        var scale = Math.min(1, max / Math.max(img.width, img.height));
        var canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        var ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        window.URL.revokeObjectURL(objectUrl);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = function () {
        window.URL.revokeObjectURL(objectUrl);
        reject(new Error("The uploaded file could not be read as an image."));
      };
      img.src = objectUrl;
    });
  }

  async function list() {
    return readLocal().sort(function (a, b) {
      return String(b.created_at || "").localeCompare(String(a.created_at || ""));
    });
  }

  async function submit(rep, file) {
    if (readLocal().some(function (item) { return same(item, rep); })) {
      throw new Error(DUP_MSG);
    }

    var row = {
      id: String(Date.now()),
      created_at: new Date().toISOString(),
      type: rep.type,
      email: rep.email,
      item_name: rep.item_name,
      description: rep.description,
      item_date: rep.item_date,
      location: rep.location,
      image_url: await toDataUrl(file)
    };

    var all = readLocal();
    all.push(row);
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(all));
    } catch (e) {
      throw new Error("This browser's storage is full. Try a smaller photo or remove older reports from this browser.");
    }
  }

  window.Store = { live: false, list: list, submit: submit };
})();
