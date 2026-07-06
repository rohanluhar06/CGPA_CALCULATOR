const canvas = document.getElementById('confetti-canvas');
const ctx = canvas.getContext('2d');
let particles = [];
let animationFrame = null;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const colors = ['#5B6ABF', '#F7C948', '#6BBF8A', '#E8A87C'];

function fireConfetti() {
  for (let i = 0; i < 80; i++) {
    particles.push({
      x: canvas.width / 2,
      y: canvas.height / 2,
      r: Math.random() * 6 + 2,
      dx: Math.random() * 10 - 5,
      dy: Math.random() * -10 - 2,
      color: colors[Math.floor(Math.random() * colors.length)],
      tilt: Math.random() * 10,
      tiltAngle: 0,
      tiltAngleInc: (Math.random() * 0.07) + 0.05
    });
  }

  if (!animationFrame) {
    animateConfetti();
  }
}

function animateConfetti() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  let activeParticles = 0;

  particles.forEach((p, index) => {
    if (p.y < canvas.height) {
      activeParticles++;
      p.tiltAngle += p.tiltAngleInc;
      p.y += (Math.cos(p.tiltAngle) + 1 + p.r / 2) / 2;
      p.x += Math.sin(p.tiltAngle) * 2;

      ctx.beginPath();
      ctx.lineWidth = p.r;
      ctx.strokeStyle = p.color;
      ctx.moveTo(p.x + p.tilt + p.r, p.y);
      ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r);
      ctx.stroke();
    }
  });

  if (activeParticles > 0) {
    animationFrame = requestAnimationFrame(animateConfetti);
  } else {
    particles = [];
    cancelAnimationFrame(animationFrame);
    animationFrame = null;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
}

const GRADE_SYSTEM = {
  10: { letter: 'AA', color: 'var(--grade-aa)' },
  9: { letter: 'AB', color: 'var(--grade-ab)' },
  8: { letter: 'BB', color: 'var(--grade-bb)' },
  7: { letter: 'BC', color: 'var(--grade-bc)' },
  6: { letter: 'CC', color: 'var(--grade-cc)' },
  5: { letter: 'CD', color: 'var(--grade-cd)' },
  4: { letter: 'DD', color: 'var(--grade-dd)' },
  0: { letter: 'FF', color: 'var(--grade-ff)' }
};

let state = {
  subjects: [],
  history: []
};

let previousCgpa = 0;

function init() {
  const saved = localStorage.getItem('humanized_gpa_state');
  if (saved) {
    try {
      state = JSON.parse(saved);
    } catch (e) {
      console.error('State parse error');
    }
  }
  renderAll();
}

function saveState() {
  localStorage.setItem('humanized_gpa_state', JSON.stringify(state));
}

function addSubject(e) {
  e.preventDefault();

  const name = document.getElementById('subjName').value.trim();
  const credits = parseFloat(document.getElementById('subjCredits').value);
  const gradeVal = parseFloat(document.getElementById('subjGrade').value);

  if (!name || isNaN(credits) || isNaN(gradeVal)) return;

  const subj = {
    id: Date.now(),
    name,
    credits,
    gradeValue: gradeVal,
    gradeLetter: GRADE_SYSTEM[gradeVal].letter,
    color: GRADE_SYSTEM[gradeVal].color
  };

  state.subjects.push(subj);

  if (gradeVal >= 9) {
    fireConfetti();
  }

  document.getElementById('subjName').value = '';
  document.getElementById('subjGrade').value = '';

  renderAll();

  const list = document.getElementById('subjectsList');
  setTimeout(() => { list.scrollTop = list.scrollHeight; }, 100);
}

function deleteSubject(id) {
  state.subjects = state.subjects.filter(s => s.id !== id);
  renderAll();
}

function clearSemester() {
  if (state.subjects.length === 0) return;

  let pts = 0;
  let creds = 0;
  state.subjects.forEach(s => {
    pts += s.credits * s.gradeValue;
    creds += s.credits;
  });

  const spi = creds > 0 ? (pts / creds) : 0;

  state.history.push({
    id: Date.now(),
    credits: creds,
    spi: spi,
    name: `Semester ${state.history.length + 1}`
  });

  state.subjects = [];
  renderAll();
}

function deleteHistory(id) {
  state.history = state.history.filter(h => h.id !== id);
  renderAll();
}

function confirmReset() {
  if (confirm("Are you sure you want to reset all your progress?")) {
    state.subjects = [];
    state.history = [];
    localStorage.removeItem('humanized_gpa_state');
    renderAll();
  }
}

function renderAll() {
  renderSubjects();
  renderHistory();
  const stats = calculateStats();
  updateDashboard(stats);
  updateSimulation(stats);
  saveState();
}

function renderSubjects() {
  const list = document.getElementById('subjectsList');

  if (state.subjects.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-seedling"></i>
        <h3>Ready to grow</h3>
        <p style="font-size: 0.9rem;">Add your first subject above to start tracking your progress.</p>
      </div>
    `;
    return;
  }

  list.innerHTML = '';
  state.subjects.forEach(s => {
    const div = document.createElement('div');
    div.className = 'subject-item';
    div.innerHTML = `
      <div class="subject-info">
        <span class="subject-name">${s.name}</span>
        <span class="subject-meta">${s.credits.toFixed(1)} Credits</span>
      </div>
      <div class="subject-actions">
        <div class="grade-pill" style="background-color: ${s.color};">
          ${s.gradeLetter}
        </div>
        <button class="btn-icon" onclick="deleteSubject(${s.id})" title="Remove">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      </div>
    `;
    list.appendChild(div);
  });
}

function renderHistory() {
  const list = document.getElementById('historyList');

  if (state.history.length === 0) {
    list.innerHTML = `
      <div class="empty-state" style="padding: 1.5rem 1rem;">
        <p style="font-size: 0.9rem;">No completed semesters yet. Finish your current semester to add it here.</p>
      </div>
    `;
    return;
  }

  list.innerHTML = '';
  state.history.forEach(h => {
    const div = document.createElement('div');
    div.className = 'history-item';
    div.innerHTML = `
      <div>
        <div style="font-weight: 600; color: var(--text-main);">${h.name}</div>
        <div style="font-size: 0.85rem; color: var(--text-muted);">${h.credits.toFixed(1)} Credits</div>
      </div>
      <div style="display: flex; align-items: center; gap: 1rem;">
        <div style="font-weight: 700; color: var(--primary); font-size: 1.1rem;">${h.spi.toFixed(2)}</div>
        <button class="btn-icon" style="width: 36px; height: 36px; font-size: 0.85rem;" onclick="deleteHistory(${h.id})">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
    `;
    list.appendChild(div);
  });
}

function calculateStats() {
  let curPts = 0, curCreds = 0;
  state.subjects.forEach(s => { curPts += s.credits * s.gradeValue; curCreds += s.credits; });

  let histPts = 0, histCreds = 0;
  state.history.forEach(h => { histPts += h.credits * h.spi; histCreds += h.credits; });

  const totalCreds = curCreds + histCreds;
  const totalPts = curPts + histPts;

  const spi = curCreds > 0 ? (curPts / curCreds) : 0;
  const cgpa = totalCreds > 0 ? (totalPts / totalCreds) : 0;

  return { spi, cgpa, curCreds, totalCreds, totalPts };
}

function updateDashboard(stats) {
  document.getElementById('displayCgpa').textContent = stats.cgpa.toFixed(2);
  document.getElementById('displaySpi').textContent = stats.spi.toFixed(2);
  document.getElementById('displayTotalCredits').textContent = stats.totalCreds.toFixed(1);

  const ring = document.getElementById('cgpaRing');
  const offset = 502 - (502 * (stats.cgpa / 10));
  ring.style.strokeDashoffset = offset;

  let color = 'var(--primary)';
  let msg = '✨ Let\'s begin your academic journey!';

  if (stats.totalCreds > 0) {
    if (stats.cgpa >= 9) {
      color = 'var(--success)';
      msg = '🌟 Outstanding achievement!';
    } else if (stats.cgpa >= 7) {
      color = 'var(--primary)';
      msg = '💪 Great job, keep going!';
    } else if (stats.cgpa >= 5) {
      color = 'var(--secondary)';
      msg = '📈 You\'re on the right track!';
    } else {
      color = 'var(--accent)';
      msg = '🌱 Every journey starts with a step!';
    }
  } else {
    color = 'var(--bg-color)';
  }

  ring.style.stroke = color;

  const msgEl = document.getElementById('encouragementMsg');
  if (msgEl.textContent !== msg) {
    msgEl.textContent = msg;
    msgEl.style.animation = 'none';
    msgEl.offsetHeight;
    msgEl.style.animation = 'popIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
  }

  if (stats.cgpa > previousCgpa && stats.totalCreds > 0 && previousCgpa > 0) {
    fireConfetti();
  }
  previousCgpa = stats.cgpa;
}

function updateSimulation(stats) {
  if (!stats) stats = calculateStats();

  const simCreds = parseFloat(document.getElementById('simCredits').value);
  const simGpa = parseFloat(document.getElementById('simGpa').value);

  document.getElementById('simCreditsVal').textContent = simCreds.toFixed(1);
  document.getElementById('simGpaVal').textContent = simGpa.toFixed(2);

  const projCreds = stats.totalCreds + simCreds;
  const projPts = stats.totalPts + (simCreds * simGpa);
  const projCgpa = projCreds > 0 ? (projPts / projCreds) : simGpa;

  document.getElementById('projCgpa').textContent = projCgpa.toFixed(2);

  const diff = projCgpa - stats.cgpa;
  const diffEl = document.getElementById('projDiff');
  const descEl = document.getElementById('projDesc');

  if (stats.totalCreds === 0) {
    diffEl.className = 'projection-diff diff-none';
    diffEl.textContent = 'Starting Point';
    descEl.innerHTML = `Your first <strong>${simCreds.toFixed(1)}</strong> credits will set your initial CGPA.`;
  } else if (diff > 0.005) {
    diffEl.className = 'projection-diff diff-up';
    diffEl.innerHTML = `<i class="fa-solid fa-arrow-up"></i> ${diff.toFixed(2)}`;
    descEl.innerHTML = `Scoring <strong>${simGpa.toFixed(2)}</strong> on your next <strong>${simCreds.toFixed(1)}</strong> credits will <strong>improve</strong> your CGPA.`;
  } else if (diff < -0.005) {
    diffEl.className = 'projection-diff diff-down';
    diffEl.innerHTML = `<i class="fa-solid fa-arrow-down"></i> ${Math.abs(diff).toFixed(2)}`;
    descEl.innerHTML = `Scoring <strong>${simGpa.toFixed(2)}</strong> on your next <strong>${simCreds.toFixed(1)}</strong> credits will <strong>lower</strong> your CGPA.`;
  } else {
    diffEl.className = 'projection-diff diff-none';
    diffEl.textContent = 'No Change';
    descEl.innerHTML = `Scoring <strong>${simGpa.toFixed(2)}</strong> maintains your current academic standing.`;
  }
}

init();