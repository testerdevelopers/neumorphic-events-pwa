/* Correct Bikram Sambat — anchor 2080-01-01 BS = 2023-04-14 AD */
(function () {
  var DAYS = {
    2075:[31,31,32,31,31,31,30,29,30,29,30,30],
    2076:[31,31,32,32,31,30,30,29,30,29,30,30],
    2077:[31,32,31,32,31,30,30,30,29,29,30,30],
    2078:[31,32,31,32,31,30,30,30,29,30,29,31],
    2079:[31,31,32,31,31,31,30,29,30,29,30,30],
    2080:[31,31,32,31,31,31,30,29,30,29,30,30],
    2081:[31,31,32,32,31,30,30,29,30,29,30,30],
    2082:[31,32,31,32,31,30,30,30,29,29,30,31],
    2083:[31,31,31,32,31,31,29,30,30,29,30,30],
    2084:[31,31,32,31,31,31,30,29,30,29,30,30],
    2085:[31,32,31,32,31,30,30,30,29,29,30,31],
    2086:[30,32,31,32,31,30,30,30,29,30,29,31],
    2087:[31,31,32,31,31,31,30,29,30,29,30,30],
    2088:[31,31,32,32,31,30,30,29,30,29,30,30],
    2089:[31,32,31,32,31,30,30,30,29,29,30,31],
    2090:[30,32,31,32,31,30,30,30,29,30,29,31]
  };
  var EN = ['Baisakh','Jestha','Ashadh','Shrawan','Bhadra','Ashwin','Kartik','Mangsir','Poush','Magh','Falgun','Chaitra'];
  var NP = ['बैशाख','जेठ','असार','साउन','भदौ','असोज','कार्तिक','मंसिर','पुस','माघ','फागुन','चैत'];
  var REF = new Date(2023, 3, 14);

  function daysIn(y, m) {
    if (DAYS[y]) return DAYS[y][m];
    return [31,31,32,31,31,31,30,29,30,29,30,30][m];
  }

  function adToBs(adInput) {
    var ad;
    if (typeof adInput === 'string') {
      var p = adInput.split('-');
      ad = new Date(+p[0], +p[1] - 1, +p[2]);
    } else {
      ad = new Date(adInput.getFullYear(), adInput.getMonth(), adInput.getDate());
    }
    var diff = Math.round((ad - REF) / 86400000);
    var y = 2080, m = 0, md;
    if (diff >= 0) {
      while (true) {
        md = daysIn(y, m);
        if (diff < md) return { y: y, m: m, d: diff + 1 };
        diff -= md;
        m++;
        if (m > 11) { m = 0; y++; }
        if (y > 2100) return null;
      }
    } else {
      diff = -diff;
      while (diff > 0) {
        m--;
        if (m < 0) { m = 11; y--; }
        md = daysIn(y, m);
        if (diff <= md) return { y: y, m: m, d: md - diff + 1 };
        diff -= md;
        if (y < 1970) return null;
      }
      return { y: 2080, m: 0, d: 1 };
    }
  }

  function formatNepali(adStr) {
    var bs = adToBs(adStr);
    if (!bs) return '';
    return EN[bs.m] + ' ' + bs.d + ', ' + bs.y + ' BS · ' + NP[bs.m] + ' ' + bs.d;
  }
  function formatNepaliShort(adStr) {
    var bs = adToBs(adStr);
    if (!bs) return '';
    return EN[bs.m] + ' ' + bs.d + ', ' + bs.y;
  }

  function applyOverrides() {
    try {
      window.adToBs = adToBs;
      window.formatNepali = formatNepali;
      window.formatNepaliShort = formatNepaliShort;
    } catch (e) {}
  }

  applyOverrides();
  document.addEventListener('DOMContentLoaded', applyOverrides);
  window.addEventListener('load', function () {
    applyOverrides();
    try {
      if (typeof renderToday === 'function') renderToday();
    } catch (e) {}
  });
  setTimeout(applyOverrides, 0);
  setTimeout(applyOverrides, 50);
  setTimeout(function () {
    applyOverrides();
    var t = new Date();
    var ds = t.getFullYear() + '-' + String(t.getMonth()+1).padStart(2,'0') + '-' + String(t.getDate()).padStart(2,'0');
    var el = document.getElementById('today-nepali-label');
    if (el) el.textContent = formatNepali(ds);
    var calN = document.getElementById('selected-day-nepali');
    var sel = document.querySelector('.cal-day.selected');
    if (calN && sel && sel.dataset.date) calN.textContent = formatNepali(sel.dataset.date);
  }, 120);
})();
