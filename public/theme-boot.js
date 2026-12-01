/* Plain-JS theme boot (inlined in index.html for no-flash). Safe to edit here and sync to index. */
(function cotidieThemeBoot() {
  var PRESETS = [
    { id: 'graphite', mode: 'dark', h: 285, s: 5, L: 6, ac: '#F7768E' },
    { id: 'ember', mode: 'dark', h: 26, s: 16, L: 7, ac: '#F2A65A' },
    { id: 'ink', mode: 'dark', h: 222, s: 26, L: 7.5, ac: '#7CC4FF' },
    { id: 'moss', mode: 'dark', h: 125, s: 9, L: 6.5, ac: '#C6F36B' },
    { id: 'plum', mode: 'dark', h: 268, s: 18, L: 8.5, ac: '#B69CFF' },
    { id: 'paper', mode: 'light', h: 45, s: 24, L: 95.5, ac: '#2F5BFF' },
    { id: 'linen', mode: 'light', h: 34, s: 40, L: 93.5, ac: '#C8553D' },
    { id: 'mist', mode: 'light', h: 205, s: 24, L: 96, ac: '#0E9F8E' },
  ];
  var DEF = {
    preset: 'graphite',
    accent: null,
    warmth: 0,
    contrast: 1,
    wash: 3,
    font: 'Onest',
    density: 'comfortable',
    motion: 'on',
    osMotion: true,
    follow: false,
    darkPair: 'graphite',
    lightPair: 'paper',
  };
  var FONTS = {
    Onest: "'Onest Variable', 'Onest', system-ui, sans-serif",
    'Inter Tight': "'Inter Tight', system-ui, sans-serif",
    Manrope: "'Manrope', system-ui, sans-serif",
    'Schibsted Grotesk': "'Schibsted Grotesk', system-ui, sans-serif",
    'Instrument Sans': "'Instrument Sans', system-ui, sans-serif",
  };
  var DENSITY = { compact: [0.8, 0.94], comfortable: [1, 1], roomy: [1.22, 1.05] };

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }
  function hexToRgb(h) {
    h = String(h).replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHsl(rgb) {
    var r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    var h = 0, s = 0, l = (mx + mn) / 2;
    if (mx !== mn) {
      var d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return [h, s * 100, l * 100];
  }
  function hslToRgb(h, s, l) {
    s /= 100; l /= 100;
    var k = function (n) { return (n + h / 30) % 12; };
    var a = s * Math.min(l, 1 - l);
    var f = function (n) { return l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); };
    return [f(0) * 255, f(8) * 255, f(4) * 255].map(Math.round);
  }
  function H(h, s, l) {
    var rgb = hslToRgb(((h % 360) + 360) % 360, clamp(s, 0, 100), clamp(l, 0, 100));
    return '#' + rgb.map(function (x) { return clamp(x, 0, 255).toString(16).padStart(2, '0'); }).join('');
  }
  function mixHue(a, b, t) {
    var d = ((b - a + 540) % 360) - 180;
    return a + d * t;
  }
  function lum(hex) {
    var c = hexToRgb(hex).map(function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function cr(a, b) {
    var x = lum(a), y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  function tokens(p, t) {
    var dark = p.mode === 'dark';
    var w = t.warmth / 50;
    var c = t.contrast;
    var h = p.h, s = p.s;
    if (w > 0) { h = mixHue(h, 32, w * 0.85); s += w * 14; }
    else if (w < 0) { h = mixHue(h, 218, -w * 0.85); s += -w * 14; }
    s = clamp(s, 0, 60);
    var L = p.L, V = {};
    if (dark) {
      V = {
        bg: H(h, s, L), s1: H(h, s, L + 3.6 * c), s2: H(h, s, L + 6.6 * c),
        s3: H(h, s * 0.9, L + 11 * c), line: H(h, s * 0.9, L + 9.5 * c),
        sb: H(h, s, Math.max(2.5, L - 1.4)),
        tx: H(h, 10, clamp(92 + (c - 1) * 8, 80, 99)),
        tx2: H(h, 7, clamp(65 + (c - 1) * 22, 50, 82)),
        tx3: H(h, 6, clamp(45 + (c - 1) * 18, 34, 62)),
        inv: H(h, Math.min(s * 2 + 6, 30), 93), invTx: H(h, 12, 11), invTx2: H(h, 7, 40),
        shadow: 'rgba(0,0,0,.5)', dark: true,
      };
    } else {
      V = {
        bg: H(h, s, L), s1: H(h, Math.min(s * 1.3, 60), Math.min(99.5, L + 3.6)),
        s2: H(h, s, L - 3.8 * c), s3: H(h, s * 0.9, L - 8.5 * c),
        line: H(h, s * 0.8, L - 9.5 * c), sb: H(h, s, L - 5.5),
        tx: H(h, 14, clamp(11 - (c - 1) * 8, 3, 22)),
        tx2: H(h, 9, clamp(35 - (c - 1) * 16, 22, 46)),
        tx3: H(h, 7, clamp(54 - (c - 1) * 16, 40, 64)),
        inv: H(h, Math.min(s, 22), 14), invTx: H(h, 10, 95), invTx2: H(h, 6, 68),
        shadow: 'rgba(40,30,20,.16)', dark: false,
      };
    }
    var acHex = t.accent || p.ac;
    var ahsl = rgbToHsl(hexToRgb(acHex));
    var ah = ahsl[0], asl = ahsl[1], al = ahsl[2];
    var dl = clamp(al, 60, 76), ll = clamp(al, 30, 42), acl = dark ? dl : ll;
    var sd = dl > al + 4 ? Math.min(asl, 78) : asl;
    var sl = ll < al - 4 ? Math.min(asl, 85) : asl;
    var sa = dark ? sd : sl;
    V.ac = H(ah, sa, acl);
    V.acH = H(ah, sa, dark ? acl + 7 : acl - 7);
    var rgb = hexToRgb(V.ac);
    V.acM = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (dark ? 0.16 : 0.12) + ')';
    V.acOn = cr(V.ac, '#ffffff') >= cr(V.ac, H(ah, 40, 9)) ? '#ffffff' : H(ah, 40, 9);
    return V;
  }
  function apply(V, th) {
    var el = document.documentElement;
    var st = el.style;
    st.setProperty('--bg', V.bg);
    st.setProperty('--s1', V.s1);
    st.setProperty('--s2', V.s2);
    st.setProperty('--s3', V.s3);
    st.setProperty('--line', V.line);
    st.setProperty('--sb', V.sb);
    st.setProperty('--tx', V.tx);
    st.setProperty('--tx2', V.tx2);
    st.setProperty('--tx3', V.tx3);
    st.setProperty('--inv', V.inv);
    st.setProperty('--inv-tx', V.invTx);
    st.setProperty('--inv-tx2', V.invTx2);
    st.setProperty('--shadow', V.shadow);
    st.setProperty('--ac', V.ac);
    st.setProperty('--ac-h', V.acH);
    st.setProperty('--ac-m', V.acM);
    st.setProperty('--ac-on', V.acOn);
    st.setProperty('--wash', (th.wash / 11 * 46).toFixed(1) + '%');
    st.setProperty('--font', "'" + th.font + "'");
    var dens = DENSITY[th.density] || DENSITY.comfortable;
    st.setProperty('--d', String(dens[0]));
    st.setProperty('--fs', String(dens[1]));
    st.setProperty('--sans', FONTS[th.font] || FONTS.Onest);
    el.classList.toggle('light', !V.dark);
    var osReduce = th.osMotion && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.classList.toggle('motion-off', th.motion === 'off');
    el.classList.toggle('motion-reduced', th.motion === 'reduced' || (osReduce && th.motion === 'on'));
    el.setAttribute('data-theme-boot', '1');
  }
  function fallbackGraphite() {
    apply(
      {
        bg: '#0F0E10', s1: '#18171A', s2: '#201F23', s3: '#2B2A2F', line: '#2A292E',
        sb: '#141316', tx: '#F1EFF2', tx2: '#A9A6AE', tx3: '#6B6870',
        inv: '#F3EEF0', invTx: '#1d1a1c', invTx2: '#6b6469', shadow: 'rgba(0,0,0,.5)',
        ac: '#F7768E', acH: '#ff8fa3', acM: 'rgba(247,118,142,.15)', acOn: '#2a0c12', dark: true,
      },
      DEF,
    );
  }

  try {
    var th = Object.assign({}, DEF);
    try {
      var raw = localStorage.getItem('cotidie-theme');
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') Object.assign(th, parsed);
      }
    } catch (e) { /* ignore corrupt storage */ }
    var presetId = th.preset;
    if (th.follow) {
      var dk = window.matchMedia('(prefers-color-scheme: dark)').matches;
      presetId = dk ? th.darkPair : th.lightPair;
    }
    var preset = PRESETS.find(function (p) { return p.id === presetId; }) || PRESETS[0];
    apply(tokens(preset, th), th);
  } catch (e) {
    fallbackGraphite();
  }
})();