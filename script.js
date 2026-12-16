// UK BMI Calculator: shared script for every page.
// Runs entirely in the browser. No data is sent or stored.

(function () {
  'use strict';

  // Cookie notice: remembers the choice in this browser only.
  // This runs on every page, so it is placed before the calculator code.
  var banner = document.getElementById('cookie-banner');
  if (banner) {
    var saved = null;
    try { saved = localStorage.getItem('cookieChoice'); } catch (e) { saved = null; }
    if (!saved) banner.hidden = false;

    var choose = function (value) {
      try { localStorage.setItem('cookieChoice', value); } catch (e) { /* ignore */ }
      banner.hidden = true;
    };
    var acceptBtn = document.getElementById('cookie-accept');
    var declineBtn = document.getElementById('cookie-decline');
    if (acceptBtn) acceptBtn.addEventListener('click', function () { choose('accepted'); });
    if (declineBtn) declineBtn.addEventListener('click', function () { choose('declined'); });
  }

  // Calculator code only runs on pages that have the BMI form.
  var form = document.getElementById('bmi-form');
  if (!form) return;

  var resultBox = document.getElementById('result');
  var numberEl = document.getElementById('bmi-number');
  var categoryEl = document.getElementById('bmi-category');
  var rangeEl = document.getElementById('healthy-range');
  var errorEl = document.getElementById('form-error');
  var copyBtn = document.getElementById('copy-btn');
  var resetBtn = document.getElementById('reset-btn');
  var metricFields = document.querySelector('.metric-fields');
  var imperialFields = document.querySelector('.imperial-fields');
  var unitRadios = document.querySelectorAll('input[name="units"]');

  var lastText = '';

  function showError(message, fieldIds) {
    errorEl.textContent = message;
    errorEl.hidden = false;
    resultBox.hidden = true;
    document.querySelectorAll('input').forEach(function (el) { el.classList.remove('invalid'); });
    (fieldIds || []).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.classList.add('invalid');
    });
  }

  function clearError() {
    errorEl.hidden = true;
    errorEl.textContent = '';
    document.querySelectorAll('input').forEach(function (el) { el.classList.remove('invalid'); });
  }

  function currentUnits() {
    var checked = document.querySelector('input[name="units"]:checked');
    return checked ? checked.value : 'metric';
  }

  // Reads a box as a number. Empty boxes count as missing (NaN).
  function readNumber(id) {
    var el = document.getElementById(id);
    var raw = el ? el.value.trim() : '';
    if (raw === '') return NaN;
    return Number(raw);
  }

  // Turns the entered values into height in metres and weight in kilograms.
  function getMetrics() {
    if (currentUnits() === 'metric') {
      var cm = readNumber('height-cm');
      var kg = readNumber('weight-kg');
      return {
        heightM: cm / 100,
        weightKg: kg,
        heightIds: ['height-cm'],
        weightIds: ['weight-kg'],
        heightRaw: cm,
        weightRaw: kg
      };
    }

    var ft = readNumber('height-ft');
    var inch = readNumber('height-in');
    var st = readNumber('weight-st');
    var lb = readNumber('weight-lb');
    var totalInches = (ft * 12) + (isNaN(inch) ? 0 : inch);
    var totalPounds = (isNaN(st) ? 0 : st * 14) + (isNaN(lb) ? 0 : lb);
    return {
      heightM: totalInches * 0.0254,
      weightKg: totalPounds * 0.45359237,
      heightIds: ['height-ft', 'height-in'],
      weightIds: ['weight-st', 'weight-lb'],
      heightRaw: totalInches,
      weightRaw: totalPounds
    };
  }

  // NHS categories and the colour class used for each one.
  function categoryFor(bmi) {
    if (bmi < 18.5) return { label: 'Underweight', cls: 'is-under' };
    if (bmi < 25) return { label: 'Healthy weight', cls: 'is-healthy' };
    if (bmi < 30) return { label: 'Overweight', cls: 'is-over' };
    return { label: 'Obese', cls: 'is-obese' };
  }

  // Converts kilograms into stone and pounds for the healthy range.
  function kgToStonePounds(kg) {
    var totalPounds = kg / 0.45359237;
    var st = Math.floor(totalPounds / 14);
    var lb = Math.round(totalPounds - st * 14);
    if (lb === 14) { st += 1; lb = 0; }
    return st + ' stone ' + lb + ' pounds';
  }

  // Checks the values are present and realistic. Returns null if all is well.
  function validate(m) {
    var heightCm = m.heightM * 100;
    var weightKg = m.weightKg;

    if (currentUnits() === 'metric') {
      if (isNaN(m.heightRaw) || isNaN(m.weightRaw)) {
        return { message: 'Please enter both your height and your weight.', fields: m.heightIds.concat(m.weightIds) };
      }
      if (heightCm < 50 || heightCm > 250) {
        return { message: 'Please check your height. It should be between 50 and 250 centimetres.', fields: m.heightIds };
      }
      if (weightKg < 20 || weightKg > 300) {
        return { message: 'Please check your weight. It should be between 20 and 300 kilograms.', fields: m.weightIds };
      }
      return null;
    }

    if (isNaN(readNumber('height-ft')) || m.heightRaw <= 0) {
      return { message: 'Please enter your height in feet and inches.', fields: m.heightIds };
    }
    if (heightCm < 50 || heightCm > 250) {
      return { message: 'Please check your height. It should be between about 1 foot 8 inches and 8 feet 2 inches.', fields: m.heightIds };
    }
    if (isNaN(m.weightRaw) || m.weightRaw <= 0) {
      return { message: 'Please enter your weight in stone and pounds, or in pounds.', fields: m.weightIds };
    }
    if (weightKg < 20 || weightKg > 300) {
      return { message: 'Please check your weight. It should be between about 3 stone and 47 stone.', fields: m.weightIds };
    }
    return null;
  }

  function showResult(bmi, m) {
    var cat = categoryFor(bmi);
    var minKg = 18.5 * m.heightM * m.heightM;
    var maxKg = 24.9 * m.heightM * m.heightM;

    numberEl.textContent = bmi.toFixed(1);
    categoryEl.textContent = cat.label;
    rangeEl.textContent = 'A healthy weight for your height is about ' +
      minKg.toFixed(1) + ' to ' + maxKg.toFixed(1) + ' kilograms (' +
      kgToStonePounds(minKg) + ' to ' + kgToStonePounds(maxKg) + ').';

    resultBox.className = 'result ' + cat.cls;
    resultBox.hidden = false;

    lastText = 'My BMI is ' + bmi.toFixed(1) + ' (' + cat.label + '). Checked with the UK BMI calculator.';
    resultBox.setAttribute('tabindex', '-1');
    resultBox.focus();
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearError();

    var m = getMetrics();
    var problem = validate(m);
    if (problem) {
      showError(problem.message, problem.fields);
      return;
    }

    var bmi = m.weightKg / (m.heightM * m.heightM);
    if (!isFinite(bmi) || bmi <= 0) {
      showError('Something went wrong with those numbers. Please check them and try again.', []);
      return;
    }
    showResult(bmi, m);
  });

  // Switches the visible boxes between metric and imperial.
  unitRadios.forEach(function (radio) {
    radio.addEventListener('change', function () {
      var imperial = currentUnits() === 'imperial';
      metricFields.hidden = imperial;
      imperialFields.hidden = !imperial;
      clearError();
      resultBox.hidden = true;
    });
  });

  resetBtn.addEventListener('click', function () {
    form.reset();
    clearError();
    resultBox.hidden = true;
    lastText = '';
  });

  copyBtn.addEventListener('click', function () {
    if (!lastText) return;
    var done = function () {
      copyBtn.textContent = 'Copied';
      setTimeout(function () { copyBtn.textContent = 'Copy result'; }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lastText).then(done, done);
    } else {
      done();
    }
  });
})();
