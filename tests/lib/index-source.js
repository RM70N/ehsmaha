'use strict';
// يقرأ index.html «مفروداً» كما كان قبل تجزئة الأجزاء (assets/chunks): للاختبارات التي تفحص نصّ المصدر لا سلوك المتصفح.
const fs = require('fs'), path = require('path');
module.exports = function readIndexInline(root) {
  root = root || path.join(__dirname, '..', '..');
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const mime = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif' };
  html = html.replace(/<script src="\/(assets\/chunks\/s-[0-9a-f]{10}\.js)"><\/script>/g, (a, n) => '<script>' + fs.readFileSync(path.join(root, n), 'utf8') + '</script>');
  return html.replace(/\/(assets\/chunks\/i-[0-9a-f]{10}\.(webp|png|jpg|gif))/g, (a, n, e) => 'data:' + mime[e] + ';base64,' + fs.readFileSync(path.join(root, n)).toString('base64'));
};
