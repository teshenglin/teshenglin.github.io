(function () {
  'use strict';
  function element(id) { return document.getElementById(id); }
  function read(key) { try { return localStorage.getItem(key); } catch (_) { return null; } }
  function save(key, value) { try { localStorage.setItem(key, value); } catch (_) {} }
  function pad(n) { return ('0' + n).slice(-2); }
  function taiwanDate(time) { return new Date(time + 8 * 3600000); }
  function hhmm(date) { return pad(date.getUTCHours()) + ':' + pad(date.getUTCMinutes()); }
  function tick() {
    var date = taiwanDate(Date.now());
    element('digits').textContent = hhmm(date);
    element('seconds').textContent = pad(date.getUTCSeconds());
    element('date').textContent = (date.getUTCMonth() + 1) + '月' + date.getUTCDate() + '日　星期' + '日一二三四五六'[date.getUTCDay()];
  }
  function theme(light) {
    document.body.classList.toggle('light', light);
    element('theme').textContent = light ? '深色' : '淺色';
  }
  function condition(code) {
    if (code === 0) return '晴朗';
    if (code <= 2) return '晴時多雲';
    if (code === 3) return '陰天';
    if (code <= 48) return '有霧';
    if (code <= 57) return '毛毛雨';
    if (code <= 67 || (code >= 80 && code <= 82)) return '有雨';
    if (code <= 86) return '降雪';
    return '雷雨';
  }
  function render(snapshot, cached) {
    var data = snapshot.data;
    element('temp').textContent = Math.round(data.current.temperature_2m) + '°C';
    element('condition').textContent = condition(data.current.weather_code);
    var hourly = data.hourly;
    var forecast = element('forecast');
    forecast.textContent = '';
    var count = 0;
    var currentHour = taiwanDate(Date.now()).toISOString().slice(0, 13);
    hourly.time.some(function (time, index) {
      if (time.slice(0, 13) <= currentHour) return false;
      var hour = document.createElement('div');
      hour.className = 'hour';
      hour.appendChild(document.createTextNode(time.slice(11, 16)));
      var temperature = document.createElement('strong');
      temperature.textContent = hourly.temperature_2m[index] === null ? '—' : Math.round(hourly.temperature_2m[index]) + '°';
      hour.appendChild(temperature);
      var rain = hourly.precipitation_probability[index];
      hour.appendChild(document.createTextNode(rain == null ? '降雨 —' : '降雨 ' + rain + '%'));
      forecast.appendChild(hour);
      count += 1;
      return count === 3;
    });
    var updated = taiwanDate(snapshot.time);
    element('status').textContent = (cached ? '上次取得 ' : '更新於 ') +
      (updated.getUTCMonth() + 1) + '/' + updated.getUTCDate() + ' ' + hhmm(updated);
  }
  var snapshot;
  try { snapshot = JSON.parse(read('weather-v1')); if (snapshot) render(snapshot, true); } catch (_) { snapshot = null; }
  var url = 'https://api.open-meteo.com/v1/forecast?latitude=24.79&longitude=121.00&current=temperature_2m,weather_code&hourly=temperature_2m,precipitation_probability&timezone=Asia%2FTaipei&forecast_days=2';
  var pending = false;
  function updateWeather() {
    if (pending) return;
    pending = true;
    var request = new XMLHttpRequest();
    request.open('GET', url);
    request.timeout = 12000;
    function failed() {
      pending = false;
      if (snapshot) render(snapshot, true);
      else element('condition').textContent = '暫時無法取得天氣';
    }
    request.onload = function () {
      pending = false;
      if (request.status !== 200) { failed(); return; }
      try {
        var data = JSON.parse(request.responseText);
        if (typeof data.current.temperature_2m !== 'number' ||
            typeof data.current.weather_code !== 'number' || !Array.isArray(data.hourly.time)) {
          failed();
          return;
        }
        var next = {data: data, time: Date.now()};
        render(next, false);
        snapshot = next;
        save('weather-v1', JSON.stringify(snapshot));
      } catch (_) { failed(); }
    };
    request.onerror = request.ontimeout = failed;
    request.send();
  }
  tick();
  setInterval(tick, 250);
  theme(read('light') === '1');
  element('theme').onclick = function () {
    var light = !document.body.classList.contains('light');
    theme(light);
    save('light', light ? '1' : '0');
  };
  element('install').onclick = function () {
    var help = element('help');
    help.hidden = !help.hidden;
    this.setAttribute('aria-expanded', String(!help.hidden));
  };
  if (navigator.standalone || window.matchMedia('(display-mode: standalone)').matches) {
    document.body.classList.add('standalone');
  }
  updateWeather();
  setInterval(updateWeather, 15 * 60 * 1000);
  window.addEventListener('online', updateWeather);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      tick();
      if (!snapshot || Date.now() - snapshot.time >= 15 * 60 * 1000) updateWeather();
    }
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(function () {});
}());
