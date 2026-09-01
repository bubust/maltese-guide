(function () {
  "use strict";

  /* =============================================
     儲存層：優先 window.storage，其次 localStorage，最後記憶體
     ============================================= */
  var mem = {};
  var store = {
    get: async function (k) {
      try { if (window.storage) { var r = await window.storage.get(k, false); return r ? r.value : null; } } catch (e) {}
      try { return localStorage.getItem(k); } catch (e) {}
      return (k in mem) ? mem[k] : null;
    },
    set: async function (k, v) {
      try { if (window.storage) { await window.storage.set(k, v, false); return; } } catch (e) {}
      try { localStorage.setItem(k, v); return; } catch (e) {}
      mem[k] = v;
    }
  };

  /* =============================================
     進度勾選
     ============================================= */
  var groups = document.querySelectorAll('.track[data-g]');
  groups.forEach(function (g) {
    var key = 'maltese:' + g.dataset.g;
    var boxes = g.querySelectorAll('input[type=checkbox]');
    store.get(key).then(function (v) {
      if (!v) return;
      var arr;
      try { arr = JSON.parse(v); } catch (e) { return; }
      if (!Array.isArray(arr)) return;
      boxes.forEach(function (b, i) { b.checked = !!arr[i]; });
    });
    g.addEventListener('change', function () {
      var arr = [];
      boxes.forEach(function (b) { arr.push(b.checked); });
      store.set(key, JSON.stringify(arr));
    });
  });

  var resetBtn = document.getElementById('reset');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      document.querySelectorAll('.track input[type=checkbox]').forEach(function (b) { b.checked = false; });
      groups.forEach(function (g) {
        var boxes = g.querySelectorAll('input[type=checkbox]');
        var arr = []; boxes.forEach(function () { arr.push(false); });
        store.set('maltese:' + g.dataset.g, JSON.stringify(arr));
      });
    });
  }

  /* =============================================
     熱量計算機
     ============================================= */
  function calc() {
    var w = parseFloat(document.getElementById('w').value);
    var f = parseFloat(document.getElementById('st').value);
    var kc = parseFloat(document.getElementById('kc').value);
    var m = parseInt(document.getElementById('ml').value, 10);
    var out = document.getElementById('kcalout');
    if (!out) return;
    if (!(w > 0) || !(kc > 0)) { out.textContent = '請輸入有效的體重與飼料熱量。'; return; }
    var rer = 70 * Math.pow(w, 0.75);
    var mer = rer * f;
    var grams = mer / kc * 100;
    var perMeal = grams / m;
    var treat = mer * 0.1;
    out.innerHTML =
      '每日熱量約 <b>' + Math.round(mer) + '</b> kcal<br>' +
      '換算飼料約 <b>' + grams.toFixed(1) + '</b> 克／天，分 ' + m + ' 餐，每餐約 <b>' + perMeal.toFixed(1) + '</b> 克<br>' +
      '<span style="color:var(--amber)">零食上限約 ' + Math.round(treat) + ' kcal／天（須從主食扣除）</span>';
  }
  ['w', 'st', 'kc', 'ml'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) { el.addEventListener('input', calc); el.addEventListener('change', calc); }
  });
  calc();

  /* =============================================
     列印：先展開全部 details
     ============================================= */
  var wasOpen = [];
  function expandAll() {
    wasOpen = [];
    document.querySelectorAll('details').forEach(function (d, i) { wasOpen[i] = d.open; d.open = true; });
  }
  function restoreAll() {
    document.querySelectorAll('details').forEach(function (d, i) { d.open = !!wasOpen[i]; });
  }
  window.addEventListener('beforeprint', expandAll);
  window.addEventListener('afterprint', restoreAll);

  var pb = document.getElementById('printbtn');
  if (pb) {
    pb.addEventListener('click', function (e) {
      e.preventDefault();
      expandAll();
      setTimeout(function () { window.print(); }, 60);
    });
  }

  /* =============================================
     標出今天的星期
     ============================================= */
  (function () {
    var t = document.getElementById('weektable');
    if (!t) return;
    var d = new Date().getDay();
    var row = t.querySelector('tr[data-d="' + d + '"]');
    if (row) {
      row.style.background = 'var(--pine-soft)';
      row.style.boxShadow = 'inset 4px 0 0 var(--pine)';
      var c = row.querySelector('td');
      if (c) { c.innerHTML = c.innerHTML + '<div style="font-size:12px;color:var(--pine);font-weight:700;margin-top:2px">今天</div>'; }
    }
  })();

  /* =============================================
     3 秒手感計時器
     ============================================= */
  var beatBtn = document.getElementById('beatbtn');
  var beatDisp = document.getElementById('beat');
  var beatMsg = document.getElementById('beatmsg');
  var beatTimer = null, beatStart = 0, beatRunning = false;

  function beatStop(text, color) {
    clearInterval(beatTimer);
    beatRunning = false;
    if (beatBtn) beatBtn.textContent = '再試一次';
    if (beatMsg) beatMsg.textContent = text;
    if (beatDisp) beatDisp.style.color = color;
  }

  if (beatBtn) {
    beatBtn.addEventListener('click', function () {
      if (!beatRunning) {
        beatRunning = true;
        beatStart = Date.now();
        beatBtn.textContent = '零食到了！';
        if (beatMsg) beatMsg.textContent = '現在把手伸過去。';
        if (beatDisp) beatDisp.style.color = 'var(--pine)';
        beatTimer = setInterval(function () {
          var left = 3 - (Date.now() - beatStart) / 1000;
          if (left <= 0) {
            if (beatDisp) beatDisp.textContent = '0.0';
            beatStop('超過 3 秒了。牠這時候可能已經站起來，你獎勵到的是「站起來」。', 'var(--danger)');
          } else {
            if (beatDisp) beatDisp.textContent = left.toFixed(1);
          }
        }, 60);
      } else {
        var el = (Date.now() - beatStart) / 1000;
        if (beatDisp) beatDisp.textContent = el.toFixed(1);
        if (el <= 1) {
          beatStop(el.toFixed(1) + ' 秒。這個速度連結最清楚。', 'var(--pine)');
        } else {
          beatStop(el.toFixed(1) + ' 秒，還在有效範圍內，但可以更快。零食先握在手上會差很多。', 'var(--amber)');
        }
      }
    });
  }

})();
