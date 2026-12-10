(() => {
  'use strict';

  const DEFAULT_PRICES = Object.freeze({
    mainland: 15000,
    freezone: 12000,
    visa: 5000,
    flexi: 5000,
    shared: 10000,
    private: 25000,
    establishment: 2000,
    name: 700,
    documents: 1500,
    banking: 2500
  });
  const PRICE_STORAGE_KEY = 'settleuae-calculator-prices-v1';
  const priceInputs = [...document.querySelectorAll('[data-price]')];
  const totalElement = document.getElementById('total-amount');
  const breakdownElement = document.getElementById('breakdown');
  const visaInput = document.getElementById('visa-count');
  const currencyFormatter = new Intl.NumberFormat('en-AE', { maximumFractionDigits: 0 });
  let prices = { ...DEFAULT_PRICES };

  function formatAED(amount) {
    return `AED ${currencyFormatter.format(amount)}`;
  }

  function loadPrices() {
    try {
      const saved = JSON.parse(localStorage.getItem(PRICE_STORAGE_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        for (const key of Object.keys(DEFAULT_PRICES)) {
          const value = Number(saved[key]);
          if (Number.isFinite(value) && value >= 0) prices[key] = value;
        }
      }
    } catch (error) {
      // Private browsing or blocked storage: use the built-in editable defaults.
    }
  }

  function updatePriceEditor() {
    priceInputs.forEach((input) => { input.value = String(prices[input.dataset.price]); });
  }

  function updateDisplayedPrices() {
    document.querySelectorAll('[data-office-price]').forEach((element) => {
      element.textContent = formatAED(prices[element.dataset.officePrice] || 0);
    });
    document.querySelectorAll('[data-service-price]').forEach((element) => {
      element.textContent = formatAED(prices[element.dataset.servicePrice] || 0);
    });
  }

  function selectedRadioValue(name) {
    return document.querySelector(`input[name="${name}"]:checked`)?.value;
  }

  function addLine(lines, label, amount) {
    if (amount > 0) lines.push({ label, amount });
  }

  function calculate() {
    const jurisdiction = selectedRadioValue('jurisdiction') || 'mainland';
    const office = selectedRadioValue('office') || 'none';
    const visas = Math.min(20, Math.max(0, Number.parseInt(visaInput.value, 10) || 0));
    visaInput.value = String(visas);

    const lines = [];
    addLine(lines, `${jurisdiction === 'mainland' ? 'Mainland' : 'Free Zone'} license`, prices[jurisdiction]);
    addLine(lines, `Visa processing × ${visas}`, prices.visa * visas);
    if (office !== 'none') {
      const officeNames = { flexi: 'Flexi desk', shared: 'Shared office', private: 'Private office' };
      addLine(lines, officeNames[office], prices[office]);
    }
    document.querySelectorAll('input[name="service"]:checked').forEach((checkbox) => {
      const labels = { establishment: 'Establishment / immigration card', name: 'Trade name reservation', documents: 'Legal documents assistance', banking: 'Business banking assistance' };
      addLine(lines, labels[checkbox.value], prices[checkbox.value]);
    });

    const total = lines.reduce((sum, line) => sum + line.amount, 0);
    totalElement.textContent = currencyFormatter.format(total);
    breakdownElement.replaceChildren();
    if (lines.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'breakdown-empty';
      empty.textContent = 'Choose options to build your estimate.';
      breakdownElement.append(empty);
    } else {
      lines.forEach(({ label, amount }) => {
        const row = document.createElement('div');
        row.className = 'breakdown-row';
        const name = document.createElement('span');
        const value = document.createElement('span');
        name.textContent = label;
        value.textContent = formatAED(amount);
        row.append(name, value);
        breakdownElement.append(row);
      });
    }

    document.querySelectorAll('.choice-card').forEach((card) => {
      card.classList.toggle('selected', card.dataset.choice === jurisdiction);
    });
    document.querySelectorAll('.office-option').forEach((option) => {
      option.classList.toggle('selected', option.querySelector('input').checked);
    });
  }

  function savePrices() {
    try { localStorage.setItem(PRICE_STORAGE_KEY, JSON.stringify(prices)); } catch (error) { /* Storage is optional. */ }
  }

  priceInputs.forEach((input) => {
    input.addEventListener('input', () => {
      const key = input.dataset.price;
      const value = Number(input.value);
      if (Number.isFinite(value) && value >= 0) {
        prices[key] = value;
        updateDisplayedPrices();
        savePrices();
        calculate();
      }
    });
  });

  document.querySelectorAll('input[name="jurisdiction"], input[name="office"], input[name="service"]').forEach((input) => {
    input.addEventListener('change', calculate);
  });
  visaInput.addEventListener('input', calculate);
  document.getElementById('visa-minus').addEventListener('click', () => {
    visaInput.value = String(Math.max(0, (Number.parseInt(visaInput.value, 10) || 0) - 1));
    calculate();
  });
  document.getElementById('visa-plus').addEventListener('click', () => {
    visaInput.value = String(Math.min(20, (Number.parseInt(visaInput.value, 10) || 0) + 1));
    calculate();
  });
  document.getElementById('reset-button').addEventListener('click', () => {
    document.querySelector('input[name="jurisdiction"][value="mainland"]').checked = true;
    document.querySelector('input[name="office"][value="none"]').checked = true;
    document.querySelectorAll('input[name="service"]').forEach((input) => { input.checked = false; });
    visaInput.value = '2';
    calculate();
    document.getElementById('calculator').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.getElementById('restore-prices').addEventListener('click', () => {
    prices = { ...DEFAULT_PRICES };
    updatePriceEditor();
    updateDisplayedPrices();
    savePrices();
    calculate();
  });
  document.getElementById('print-button').addEventListener('click', () => window.print());

  loadPrices();
  updatePriceEditor();
  updateDisplayedPrices();
  calculate();
})();
