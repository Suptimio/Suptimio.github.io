/* =========================================================
   Figuren des Cyberspace – Avatare als SVG gezeichnet.
   ========================================================= */
(function (BO) {
  'use strict';

  var uid = 0;

  BO.chars = {
    aria:   { name: 'ARIA',   role: 'Alte Systemroutine · deine Begleiterin', color: '#3de0ff' },
    watt:   { name: 'Watt',   role: 'Kraftwerksmeister · Energiekern',        color: '#ffd84d' },
    bool:   { name: 'Bool',   role: 'Vorarbeiterin · Logikfabrik',            color: '#4dff9a' },
    krypta: { name: 'Krypta', role: 'Archivarin · Krypto-Archiv',             color: '#b77dff' },
    hop:    { name: 'Hop',    role: 'Paketbote · Router-Knoten',              color: '#3de0ff' },
    pixel:  { name: 'Pixel',  role: 'Lichtkünstler · Pixelviertel',           color: '#ff4fd8' },
    kernel: { name: 'KERNEL', role: 'Herz des Netzes',                         color: '#ffffff' },
    system: { name: 'SYSTEM', role: '',                                       color: '#ff4466' }
  };

  function eyes(c, y, gap, r) {
    return '<g class="eye"><ellipse cx="' + (50 - gap) + '" cy="' + y + '" rx="' + r + '" ry="' + (r * 1.3) + '" fill="' + c + '"/>' +
      '<ellipse cx="' + (50 + gap) + '" cy="' + y + '" rx="' + r + '" ry="' + (r * 1.3) + '" fill="' + c + '"/></g>';
  }

  var shapes = {
    aria: function (c) {
      return '<ellipse cx="50" cy="50" rx="44" ry="12" fill="none" stroke="' + c + '" stroke-width="1.5" opacity=".6" transform="rotate(-18 50 50)"/>' +
        '<circle cx="50" cy="50" r="30" fill="#07121f" stroke="' + c + '" stroke-width="3"/>' +
        '<circle cx="50" cy="50" r="22" fill="none" stroke="' + c + '" stroke-width="1" opacity=".35"/>' +
        eyes(c, 48, 10, 4.5) +
        '<path d="M42 60 Q50 65 58 60" stroke="' + c + '" stroke-width="2" fill="none" stroke-linecap="round"/>' +
        '<circle cx="88" cy="38" r="3" fill="' + c + '"/>';
    },
    watt: function (c) {
      return '<polygon points="50,10 85,30 85,70 50,90 15,70 15,30" fill="#16130a" stroke="' + c + '" stroke-width="3"/>' +
        '<path d="M15 38 L85 38" stroke="' + c + '" stroke-width="2" opacity=".5"/>' +
        '<polygon points="54,14 44,30 51,30 46,40 58,25 51,25" fill="' + c + '"/>' +
        eyes(c, 54, 12, 5) +
        '<rect x="38" y="68" width="24" height="4" rx="2" fill="' + c + '"/>';
    },
    bool: function (c) {
      return '<rect x="16" y="16" width="68" height="68" rx="8" fill="#08160f" stroke="' + c + '" stroke-width="3"/>' +
        '<path d="M50 16 L50 84" stroke="' + c + '" stroke-width="1.5" opacity=".4"/>' +
        '<rect x="50" y="16" width="34" height="68" fill="' + c + '" opacity=".14"/>' +
        '<g class="eye"><rect x="31" y="38" width="5" height="18" fill="' + c + '"/>' +
        '<circle cx="66" cy="47" r="8" fill="none" stroke="' + c + '" stroke-width="4"/></g>' +
        '<rect x="38" y="66" width="24" height="3" fill="' + c + '"/>';
    },
    krypta: function (c) {
      return '<polygon points="50,8 90,50 50,92 10,50" fill="#120a1f" stroke="' + c + '" stroke-width="3"/>' +
        '<polygon points="50,20 78,50 50,80 22,50" fill="none" stroke="' + c + '" stroke-width="1" opacity=".35"/>' +
        eyes(c, 44, 11, 4) +
        '<circle cx="61" cy="44" r="9" fill="none" stroke="' + c + '" stroke-width="2"/>' +
        '<path d="M70 46 L76 62" stroke="' + c + '" stroke-width="1.5"/>' +
        '<circle cx="50" cy="63" r="4" fill="' + c + '"/><rect x="48.5" y="63" width="3" height="9" fill="' + c + '"/>';
    },
    hop: function (c) {
      return '<path d="M4 38 H18 M0 50 H14 M4 62 H18" stroke="' + c + '" stroke-width="3" stroke-linecap="round" opacity=".55"/>' +
        '<path d="M26 18 Q22 18 22 24 L22 76 Q22 82 28 80 L86 54 Q92 50 86 46 L28 20 Z" fill="#071722" stroke="' + c + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<g class="eye"><ellipse cx="44" cy="44" rx="4" ry="6" fill="' + c + '"/><ellipse cx="58" cy="47" rx="4" ry="6" fill="' + c + '"/></g>' +
        '<path d="M42 60 Q50 64 58 59" stroke="' + c + '" stroke-width="2" fill="none" stroke-linecap="round"/>';
    },
    pixel: function (c) {
      var px = '', cols = ['#ff4fd8', '#3de0ff', '#ffd84d', '#4dff9a', '#b77dff'];
      var map = ['..XXXX..', '.XXXXXX.', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX', '.XXXXXX.', '..XXXX..'];
      for (var r = 0; r < 8; r++) for (var k = 0; k < 8; k++) {
        if (map[r][k] === 'X') {
          var edge = (r === 0 || r === 7 || k === 0 || k === 7 || map[r][k - 1] === '.' || map[r][k + 1] === '.' || (map[r - 1] && map[r - 1][k] === '.') || (map[r + 1] && map[r + 1][k] === '.'));
          var col = edge ? cols[(r + k) % cols.length] : '#1a0a1a';
          px += '<rect x="' + (14 + k * 9) + '" y="' + (14 + r * 9) + '" width="8.4" height="8.4" fill="' + col + '" opacity="' + (edge ? 0.9 : 1) + '"/>';
        }
      }
      return px + '<path d="M22 22 Q50 0 80 18 L74 26 Q50 14 28 28 Z" fill="' + c + '"/>' +
        '<g class="eye"><rect x="35" y="44" width="8" height="8" fill="#fff"/><rect x="58" y="44" width="8" height="8" fill="#fff"/></g>' +
        '<rect x="42" y="62" width="17" height="4" fill="#fff"/>';
    },
    kernel: function (c) {
      return '<polygon points="50,8 88,28 88,72 50,92 12,72 12,28" fill="#0b1020" stroke="#bfefff" stroke-width="2.5"/>' +
        '<polygon points="50,8 88,28 50,48 12,28" fill="rgba(61,224,255,.18)" stroke="#bfefff" stroke-width="1.5"/>' +
        '<path d="M50 48 L50 92" stroke="#bfefff" stroke-width="1.5"/>' +
        '<g class="eye"><ellipse cx="50" cy="66" rx="13" ry="9" fill="none" stroke="' + c + '" stroke-width="2.5"/>' +
        '<circle cx="50" cy="66" r="5" fill="#3de0ff"/></g>';
    },
    system: function (c) {
      return '<rect x="14" y="20" width="72" height="60" fill="#1a0610" stroke="' + c + '" stroke-width="3"/>' +
        '<text x="50" y="58" text-anchor="middle" font-family="monospace" font-size="32" font-weight="900" fill="' + c + '">!</text>';
    }
  };

  /** Liefert SVG-Markup eines Avatars. */
  BO.avatar = function (id) {
    var ch = BO.chars[id] || BO.chars.system;
    var fid = 'glow' + (uid++);
    return '<svg viewBox="0 0 100 100" aria-hidden="true">' +
      '<defs><filter id="' + fid + '" x="-30%" y="-30%" width="160%" height="160%">' +
      '<feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>' +
      '<g class="float" filter="url(#' + fid + ')">' + (shapes[id] || shapes.system)(ch.color) + '</g></svg>';
  };
})(window.BO);
