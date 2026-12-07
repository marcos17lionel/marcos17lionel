const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('só exporta o lote após conferir a saída pendente', async () => {
  const elements = new Map();
  let exportedFile;
  let downloads = 0;
  const document = {
    querySelector(selector) {
      if (!elements.has(selector)) {
        elements.set(selector, { value: '', validity: { valid: true }, focus() {} });
      }
      return elements.get(selector);
    },
    createElement() { return { click() { downloads++; } }; }
  };
  const source = fs.readFileSync(path.join(__dirname, 'ponto.js'), 'utf8');
  vm.runInNewContext(source, {
    document, Blob, setTimeout() {},
    URL: { createObjectURL(file) { exportedFile = file; return 'blob:teste'; } }
  });
  elements.get('#load').onclick();
  const end = elements.get('#end');
  const download = elements.get('#download');
  for (const value of ['', '08:59', '09:00']) {
    end.value = value;
    end.oninput();
    assert.equal(download.disabled, true);
    download.onclick();
    assert.equal(downloads, 0);
  }
  end.value = '13:30';
  end.oninput();
  assert.equal(download.disabled, false);
  download.onclick();
  assert.equal(downloads, 1);
  assert.match(await exportedFile.text(), /Caio;09:00;13:30;270/);
  end.value = '';
  end.oninput();
  assert.equal(download.disabled, true);
});
