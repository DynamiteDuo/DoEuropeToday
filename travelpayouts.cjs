function widgetParts() {
  return {
    head: `<script>
      (function () {
        var script = document.createElement("script");
        script.async = 1;
        script.type = "module";
        script.src = "https://tpwdg.com/wl_web/main.js?wl_id=26742";
        document.head.appendChild(script);
      })();
    </script>`,
    widget: '<div id="tpwl-search"></div>',
    results: '<div id="tpwl-tickets"></div>'
  };
}

function widgetPage(parts) {
  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Travelpayouts flight search</title><link rel="stylesheet" href="/styles.css">' +
    parts.head +
    '</head><body><header class="topbar"><a class="brand" href="/">DoEuropeToday</a></header><main class="partner-page"><h1>Partner flight search</h1><p>Check flight times and airport transfers before booking.</p><section>' +
    parts.widget + '</section><section>' +
    parts.results + '</section></main></body></html>';
}

module.exports = { widgetParts, widgetPage };
