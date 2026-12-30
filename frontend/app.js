'use strict';

const detectorUrl = 'http://127.0.0.1:5001';
const form = document.querySelector('#analysis-form');
const textInput = document.querySelector('#analysis-text');
const characterCount = document.querySelector('#character-count');
const analyzeButton = document.querySelector('#analyze-button');
const buttonLabel = analyzeButton.querySelector('.button-label');
const errorMessage = document.querySelector('#error-message');
const serviceStatus = document.querySelector('#service-status');
const emptyState = document.querySelector('#empty-state');
const reportContent = document.querySelector('#report-content');

const examples = {
  hiring: 'Prioritize candidates with recent graduation dates, a flexible schedule, and a strong cultural fit. Consider employment gaps when comparing applicants.',
  lending: 'Review applicants from affluent neighborhoods with stable employment histories and established family backgrounds for preferred loan terms.',
};

function setServiceStatus(online) {
  serviceStatus.classList.toggle('offline', !online);
  serviceStatus.lastChild.textContent = online ? 'Detector connected' : 'Detector offline';
}

function makeFinding(name, detail, confidence) {
  const card = document.createElement('div');
  card.className = 'finding-card';

  const copy = document.createElement('div');
  const title = document.createElement('span');
  title.className = 'finding-name';
  title.textContent = name.replaceAll('_', ' ');
  copy.append(title);

  if (detail) {
    const description = document.createElement('span');
    description.className = 'finding-detail';
    description.textContent = detail;
    copy.append(description);
  }

  const confidenceLabel = document.createElement('span');
  confidenceLabel.className = 'finding-confidence';
  confidenceLabel.textContent = `${Math.round(confidence * 100)}%`;
  card.append(copy, confidenceLabel);
  return card;
}

function renderFindings(container, entries, getFields, emptyText) {
  container.replaceChildren();

  if (!entries.length) {
    const empty = document.createElement('p');
    empty.className = 'no-findings';
    empty.textContent = emptyText;
    container.append(empty);
    return;
  }

  entries.forEach((entry) => container.append(makeFinding(...getFields(entry))));
}

function renderReport(report) {
  const score = Math.max(0, Math.min(100, Number(report.input_bias_score) || 0));
  const risk = score >= 60 ? 'high' : score >= 30 ? 'moderate' : 'low';
  const riskLabel = document.querySelector('#risk-label');
  const scoreFill = document.querySelector('#score-fill');
  const attributes = Array.isArray(report.protected_attributes) ? report.protected_attributes : [];
  const proxies = Array.isArray(report.proxy_variables) ? report.proxy_variables : [];
  const decisions = Array.isArray(report.decision_points) ? report.decision_points : [];

  document.querySelector('#score-value').textContent = score.toFixed(1);
  riskLabel.textContent = `${risk} indicator`;
  riskLabel.className = `risk-label ${risk}`;
  scoreFill.style.width = `${score}%`;
  scoreFill.className = risk;

  document.querySelector('#attribute-count').textContent = attributes.length;
  document.querySelector('#proxy-count').textContent = proxies.length;
  renderFindings(
    document.querySelector('#attribute-list'),
    attributes,
    (item) => [item.attribute || 'Unknown attribute', item.matched_text ? `Matched: ${item.matched_text}` : '', Number(item.confidence) || 0],
    'No protected attribute keywords detected.',
  );
  renderFindings(
    document.querySelector('#proxy-list'),
    proxies,
    (item) => [item.variable || 'Unknown proxy', item.mapped_to ? `May correlate with ${item.mapped_to}` : '', Number(item.confidence) || 0],
    'No potential proxy variables detected.',
  );

  const decisionSection = document.querySelector('#decision-section');
  const decisionList = document.querySelector('#decision-list');
  decisionList.replaceChildren();
  decisions.forEach((decision) => {
    const item = document.createElement('li');
    item.textContent = decision;
    decisionList.append(item);
  });
  decisionSection.hidden = decisions.length === 0;
  emptyState.hidden = true;
  reportContent.hidden = false;
}

document.querySelectorAll('[data-example]').forEach((button) => {
  button.addEventListener('click', () => {
    textInput.value = examples[button.dataset.example] || '';
    textInput.dispatchEvent(new Event('input'));
    textInput.focus();
  });
});

textInput.addEventListener('input', () => {
  characterCount.textContent = `${textInput.value.length.toLocaleString()} / 50,000`;
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorMessage.hidden = true;

  const text = textInput.value.trim();
  if (!text) {
    errorMessage.textContent = 'Enter some text before starting the analysis.';
    errorMessage.hidden = false;
    textInput.focus();
    return;
  }

  analyzeButton.disabled = true;
  buttonLabel.textContent = 'Analyzing…';

  try {
    const response = await fetch(`${detectorUrl}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.detail || result.error || `Analysis failed (${response.status}).`);
    }

    renderReport(result);
    setServiceStatus(true);
  } catch (error) {
    errorMessage.textContent = error.message.includes('Failed to fetch')
      ? 'Could not reach the local detector. Make sure it is running on port 5001, then try again.'
      : error.message;
    errorMessage.hidden = false;
    setServiceStatus(false);
  } finally {
    analyzeButton.disabled = false;
    buttonLabel.textContent = 'Analyze text';
  }
});

fetch(`${detectorUrl}/health`)
  .then((response) => {
    if (!response.ok) throw new Error('Detector health check failed.');
    return response.json();
  })
  .then((health) => setServiceStatus(health.status === 'ok'))
  .catch(() => setServiceStatus(false));
