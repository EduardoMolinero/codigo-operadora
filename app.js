(() => {
  'use strict';

  const DEFAULT_OLD_CODE = '015';
  const DEFAULT_NEW_CODE = '021';
  const input = document.querySelector('#vcard-input');
  const dropZone = document.querySelector('#drop-zone');
  const fileError = document.querySelector('#file-error');
  const codeError = document.querySelector('#code-error');
  const oldCodeInput = document.querySelector('#old-code-input');
  const newCodeInput = document.querySelector('#new-code-input');
  const conversion = document.querySelector('#conversion');
  const results = document.querySelector('#results');
  const stats = document.querySelector('#stats');
  const previewList = document.querySelector('#preview-list');
  const noChanges = document.querySelector('#no-changes');
  const downloadButton = document.querySelector('#download-button');
  const downloadStatus = document.querySelector('#download-status');
  const resetButton = document.querySelector('#reset-button');
  let output = null;
  let selectedSource = null;

  input.addEventListener('change', () => {
    if (input.files && input.files[0]) processFile(input.files[0]);
  });

  [oldCodeInput, newCodeInput].forEach((codeInput) => {
    codeInput.addEventListener('input', () => {
      codeInput.value = codeInput.value.replace(/\D/g, '').slice(0, 3);
      updateCodeSelection();
    });
  });

  ['dragenter', 'dragover'].forEach((eventName) => {
    dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropZone.classList.add('drag-over');
    });
  });

  ['dragleave', 'drop'].forEach((eventName) => {
    dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropZone.classList.remove('drag-over');
    });
  });

  dropZone.addEventListener('drop', (event) => {
    const file = event.dataTransfer.files && event.dataTransfer.files[0];
    if (file) processFile(file);
  });

  dropZone.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      input.click();
    }
  });

  resetButton.addEventListener('click', resetApp);
  downloadButton.addEventListener('click', saveVCard);

  async function processFile(file) {
    clearError();
    if (!file.name.toLowerCase().endsWith('.vcf') && file.type && !/vcard/i.test(file.type)) {
      showError('Selecione um arquivo de contatos no formato .vcf.');
      return;
    }

    try {
      const text = await file.text();
      selectedSource = { text, name: file.name };
      analyzeCurrentSource();
    } catch (error) {
      showError('Não foi possível ler este arquivo. Tente exportar novamente os contatos como vCard.');
    }
  }

  function analyzeCurrentSource(shouldScroll = true) {
    const codes = getCodes();
    if (!codes || !selectedSource) {
      output = null;
      results.hidden = true;
      return;
    }
    const parsed = transformVCard(selectedSource.text, codes.oldCode, codes.newCode);
      if (!parsed.contactCount) {
        showError('Não encontramos nenhum contato vCard neste arquivo.');
        return;
      }
      output = {
        text: parsed.text,
        sourceName: selectedSource.name,
        oldCode: codes.oldCode,
        newCode: codes.newCode,
        changedContacts: parsed.changedContacts,
        changedPhones: parsed.changedPhones,
        phoneCount: parsed.phoneCount,
        contactCount: parsed.contactCount
      };
      renderResults(shouldScroll);
  }

  function transformVCard(source, oldCode, newCode) {
    const cleanSource = source.replace(/^\uFEFF/, '');
    const newline = cleanSource.includes('\r\n') ? '\r\n' : '\n';
    const normalized = cleanSource.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const endedWithNewline = normalized.endsWith('\n');
    const physicalLines = normalized.split('\n');
    if (endedWithNewline) physicalLines.pop();

    // vCard allows long lines to continue on a line beginning with space/tab.
    // Unfolding before editing ensures a folded phone value is still read as one value.
    const logicalLines = [];
    for (const physicalLine of physicalLines) {
      if (/^[ \t]/.test(physicalLine) && logicalLines.length) {
        logicalLines[logicalLines.length - 1] += physicalLine.slice(1);
      } else {
        logicalLines.push(physicalLine);
      }
    }

    let contactCount = 0;
    let phoneCount = 0;
    let changedPhones = 0;
    const changedContacts = [];
    let activeContact = null;
    const transformedLines = logicalLines.map((line) => {
      if (/^BEGIN:VCARD\s*$/i.test(line)) {
        contactCount += 1;
        activeContact = { name: 'Contato sem nome', changes: [] };
      }
      const nameMatch = line.match(/^(?:[^.;:]+\.)?FN(?:;[^:]*)?:(.*)$/i);
      if (nameMatch && activeContact) activeContact.name = decodeValue(nameMatch[1]) || activeContact.name;

      const telMatch = line.match(/^((?:[^.;:\r\n]+\.)*TEL)(;[^:]*)?:(.*)$/i);
      let transformedLine = line;
      if (telMatch) {
        phoneCount += 1;
        const value = telMatch[3];
        if (value.startsWith(oldCode)) {
          const replacement = newCode + value.slice(oldCode.length);
          changedPhones += 1;
          if (activeContact) activeContact.changes.push({ oldValue: value, newValue: replacement });
          transformedLine = telMatch[1] + (telMatch[2] || '') + ':' + replacement;
        }
      }
      if (/^END:VCARD\s*$/i.test(line) && activeContact) {
        if (activeContact.changes.length) changedContacts.push(activeContact);
        activeContact = null;
      }
      return transformedLine;
    });

    return {
      text: transformedLines.join(newline) + (endedWithNewline ? newline : ''),
      contactCount,
      phoneCount,
      changedPhones,
      changedContacts
    };
  }

  function decodeValue(value) {
    return value.replace(/\\n/gi, ' ').replace(/\\([,;:])/g, '$1').replace(/\\\\/g, '\\').trim();
  }

  function renderResults(shouldScroll = true) {
    stats.innerHTML = [
      stat(output.contactCount, 'contatos lidos'),
      stat(output.phoneCount, 'telefones verificados'),
      stat(output.changedPhones, 'telefones a atualizar')
    ].join('');

    previewList.innerHTML = '';
    let shown = 0;
    output.changedContacts.forEach((contact) => {
      contact.changes.forEach((change) => {
        if (shown >= 100) return;
        const row = document.createElement('div');
        row.className = 'preview-row';
        row.innerHTML = '<span class="preview-name"></span><span class="phone"></span><span class="phone-arrow" aria-hidden="true">→</span><span class="phone changed"></span>';
        row.children[0].textContent = contact.name;
        row.children[1].textContent = change.oldValue;
        row.children[3].textContent = change.newValue;
        previewList.appendChild(row);
        shown += 1;
      });
    });
    const remaining = output.changedPhones - shown;
    if (remaining > 0) {
      const more = document.createElement('div');
      more.className = 'preview-more';
      more.textContent = `+ ${remaining} ${remaining === 1 ? 'alteração não exibida' : 'alterações não exibidas'} na prévia`;
      previewList.appendChild(more);
    }
    previewList.hidden = output.changedPhones === 0;
    noChanges.textContent = `Nenhum telefone começa exatamente com ${output.oldCode}. O arquivo original não foi alterado.`;
    noChanges.hidden = output.changedPhones !== 0;
    results.hidden = false;
    if (shouldScroll) results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function stat(value, label) {
    return `<div class="stat"><span class="stat-value">${value}</span><span class="stat-label">${label}</span></div>`;
  }

  async function saveVCard() {
    if (!output) return;
    const fileName = output.sourceName.replace(/\.vcf$/i, '') + `-codigo-${output.newCode}.vcf`;
    const file = new File([output.text], fileName, { type: 'text/vcard;charset=utf-8' });
    downloadStatus.textContent = '';

    try {
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: fileName, text: `Contatos com o código ${output.oldCode} substituído por ${output.newCode}.` });
        downloadStatus.textContent = 'Arquivo enviado para o destino escolhido.';
        return;
      }
    } catch (error) {
      if (error && error.name === 'AbortError') return;
    }

    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    downloadStatus.textContent = 'Download iniciado. Abra o arquivo no app Contatos.';
  }

  function resetApp() {
    input.value = '';
    oldCodeInput.value = DEFAULT_OLD_CODE;
    newCodeInput.value = DEFAULT_NEW_CODE;
    selectedSource = null;
    output = null;
    results.hidden = true;
    clearError();
    clearCodeError();
    downloadStatus.textContent = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function showError(message) {
    fileError.textContent = message;
    fileError.hidden = false;
  }

  function clearError() {
    fileError.textContent = '';
    fileError.hidden = true;
  }

  function getCodes() {
    const oldCode = oldCodeInput.value;
    const newCode = newCodeInput.value;
    if (!/^\d{3}$/.test(oldCode) || !/^\d{3}$/.test(newCode) || oldCode === newCode) {
      codeError.hidden = false;
      return null;
    }
    clearCodeError();
    return { oldCode, newCode };
  }

  function clearCodeError() {
    codeError.hidden = true;
  }

  function updateCodeSelection() {
    const codes = getCodes();
    conversion.setAttribute('aria-label', `Conversão de ${oldCodeInput.value || 'código antigo'} para ${newCodeInput.value || 'código novo'}`);
    if (!codes) {
      output = null;
      results.hidden = true;
      return;
    }
    if (selectedSource) {
      clearError();
      analyzeCurrentSource(false);
    }
  }
})();
