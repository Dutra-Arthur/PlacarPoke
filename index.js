const studentForm = document.getElementById('student-form');
const studentNameInput = document.getElementById('student-name');
const studentPokemonInput = document.getElementById('student-pokemon');
const studentList = document.getElementById('student-list');
const studentCount = document.getElementById('student-count');
const overallRankingEl = document.getElementById('overall-ranking');
const charmanderRankingEl = document.getElementById('charmander-ranking');
const squirtleRankingEl = document.getElementById('squirtle-ranking');
const bulbasaurRankingEl = document.getElementById('bulbasaur-ranking');

const STORAGE_KEY = 'pokemon-students-data';
const DATA_FILE = 'dados.json';
const FALLBACK_DATA_FILE = 'data.json';
const EXPORT_FILE_NAME = 'dados.json';
const isGithubPages = location.hostname.includes('github.io') || location.hostname.includes('githubusercontent.com');
const shouldUseLocalStorage = isGithubPages;

const pokemonData = {
  bulbasaur: {
    label: 'Bulbassauro',
    stages: ['image/bulba.jpg', 'image/ivy.png', 'image/venu.jpg'],
    names: ['Bulbassauro', 'Ivysaur', 'Venusaur'],
  },
  squirtle: {
    label: 'Squirtle',
    stages: ['image/squi.webp', 'image/war.jpg', 'image/bla.jpg'],
    names: ['Squirtle', 'Wartortle', 'Blastoise'],
  },
  charmander: {
    label: 'Charmander',
    stages: ['image/der.jpg', 'image/lion.png', 'image/zard.jpg'],
    names: ['Charmander', 'Charmeleon', 'Charizard'],
  },
};

const students = [];

function getEvolutionStage(points) {
  return Math.min(Math.floor(points / 100), 2);
}

function getTotalPoints(student) {
  return student.activities.reduce((sum, value) => sum + value, 0);
}

function getPokemonData(species) {
  return pokemonData[species] || pokemonData.bulbasaur;
}

function normalizeStudentData(raw) {
  const name = String(raw.name || '').trim();
  const species = raw.species && pokemonData[raw.species] ? raw.species : 'charmander';
  const activities = Array.isArray(raw.activities)
    ? raw.activities.slice(0, 10).map((value) => {
        const numberValue = Number(value);
        return Number.isNaN(numberValue) ? 0 : Math.min(Math.max(numberValue, 0), 100);
      })
    : Array.from({ length: 10 }, () => 0);

  if (activities.length < 10) {
    return {
      name,
      species,
      activities: activities.concat(Array.from({ length: 10 - activities.length }, () => 0)),
    };
  }

  return {
    name,
    species,
    activities,
  };
}

function getStoredStudents() {
  if (!shouldUseLocalStorage) return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.students)) return null;
    return parsed.students.map(normalizeStudentData).filter((student) => student.name);
  } catch {
    return null;
  }
}

async function fetchDataFile() {
  const candidates = [DATA_FILE, FALLBACK_DATA_FILE];

  for (const file of candidates) {
    try {
      const response = await fetch(file, { cache: 'no-store' });
      if (!response.ok) continue;
      const data = await response.json();
      if (!data || !Array.isArray(data.students)) continue;
      return data.students.map(normalizeStudentData).filter((student) => student.name);
    } catch {
      continue;
    }
  }

  return null;
}

function saveToLocalStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ students }));
  } catch {
    // localStorage may be unavailable in some environments
  }
}

function saveData() {
  saveToLocalStorage();
}

async function loadInitialData() {
  if (shouldUseLocalStorage) {
    const stored = getStoredStudents();
    if (stored) {
      students.push(...stored);
      return;
    }
  }

  const fileStudents = await fetchDataFile();
  if (fileStudents) {
    students.push(...fileStudents);
    return;
  }

  const stored = getStoredStudents();
  if (stored) {
    students.push(...stored);
  }
}

function getRanking(list, limit = 3) {
  return [...list]
    .sort((a, b) => {
      const scoreDiff = getTotalPoints(b) - getTotalPoints(a);
      if (scoreDiff !== 0) return scoreDiff;
      return a.name.localeCompare(b.name);
    })
    .slice(0, limit);
}

function renderRanking(container, students) {
  container.innerHTML = '';

  if (students.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = 'Sem alunos ainda.';
    container.appendChild(empty);
    return;
  }

  students.forEach((student, index) => {
    const item = document.createElement('li');
    item.textContent = `${index + 1}. ${student.name} — ${getTotalPoints(student)} pontos`;
    container.appendChild(item);
  });
}

function renderRankings() {
  renderRanking(overallRankingEl, getRanking(students));
  renderRanking(charmanderRankingEl, getRanking(students.filter((student) => student.species === 'charmander')));
  renderRanking(squirtleRankingEl, getRanking(students.filter((student) => student.species === 'squirtle')));
  renderRanking(bulbasaurRankingEl, getRanking(students.filter((student) => student.species === 'bulbasaur')));
}

function renderStudents() {
  studentList.innerHTML = '';

  if (students.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = 'Nenhum aluno cadastrado ainda.';
    studentList.appendChild(empty);
    studentCount.textContent = '0 alunos';
    renderRankings();
    return;
  }

  students.forEach((student, index) => {
    const item = document.createElement('li');
    item.className = 'student-item';
    item.dataset.index = index;

    const info = document.createElement('div');
    info.className = 'student-info';
    const name = document.createElement('strong');
    name.textContent = student.name;

    const totalPoints = getTotalPoints(student);
    const species = getPokemonData(student.species);
    const stageIndex = getEvolutionStage(totalPoints);
    const stageName = species.names[stageIndex];
    const avatar = document.createElement('img');
    avatar.src = species.stages[stageIndex];
    avatar.alt = stageName;
    avatar.className = 'student-avatar';

    const totalInfo = document.createElement('div');
    totalInfo.className = 'student-total';
    const totalLabel = document.createElement('span');
    totalLabel.textContent = `Total: ${totalPoints}`;
    const stageInfo = document.createElement('span');
    stageInfo.className = 'student-stage';
    stageInfo.textContent = stageName;
    totalInfo.append(totalLabel, stageInfo);

    const activityGrid = document.createElement('div');
    activityGrid.className = 'activity-grid';
    student.activities.forEach((value, activityIndex) => {
      const activityItem = document.createElement('div');
      activityItem.className = 'activity-item';

      const activityLabel = document.createElement('label');
      activityLabel.textContent = `Atividade ${activityIndex + 1}`;
      activityLabel.htmlFor = `student-${index}-activity-${activityIndex}`;

      const activityInput = document.createElement('input');
      activityInput.type = 'number';
      activityInput.min = '0';
      activityInput.max = '100';
      activityInput.value = value;
      activityInput.id = `student-${index}-activity-${activityIndex}`;
      activityInput.className = 'activity-input';
      activityInput.dataset.index = index;
      activityInput.dataset.activity = activityIndex;
      activityInput.setAttribute('aria-label', `Atividade ${activityIndex + 1} de ${student.name}`);

      activityItem.append(activityLabel, activityInput);
      activityGrid.append(activityItem);
    });

    info.append(name, totalInfo, activityGrid);

    const actions = document.createElement('div');
    actions.className = 'student-actions';

    item.append(avatar, info, actions);

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'action-button delete-button';
    deleteButton.textContent = 'Remover';
    deleteButton.dataset.action = 'delete';

    actions.append(deleteButton);
    studentList.appendChild(item);
  });

  studentCount.textContent = `${students.length} ${students.length === 1 ? 'aluno' : 'alunos'}`;
  renderRankings();
}

function addStudent(name, species) {
  const trimmedName = name.trim();
  const pokemonSpecies = species || studentPokemonInput.value;
  const speciesData = getPokemonData(pokemonSpecies);
  if (!trimmedName || !speciesData) return;

  students.push({ name: trimmedName, activities: Array.from({ length: 10 }, () => 0), species: pokemonSpecies });
  saveData();
  studentNameInput.value = '';
  studentPokemonInput.value = 'charmander';
  studentNameInput.focus();
  renderStudents();
}

function updateActivityScore(index, activityIndex, points) {
  if (index < 0 || index >= students.length) return;
  if (activityIndex < 0 || activityIndex >= students[index].activities.length) return;

  students[index].activities[activityIndex] = Math.min(Math.max(points, 0), 100);
  saveData();
}

function deleteStudent(index) {
  if (index < 0 || index >= students.length) return;
  students.splice(index, 1);
  saveData();
  renderStudents();
}

studentForm.addEventListener('submit', (event) => {
  event.preventDefault();
  addStudent(studentNameInput.value, studentPokemonInput.value);
});

studentList.addEventListener('change', (event) => {
  const input = event.target.closest('.activity-input');
  if (!input) return;

  const index = Number(input.dataset.index);
  const activityIndex = Number(input.dataset.activity);
  const value = Number(input.value);
  updateActivityScore(index, activityIndex, Number.isNaN(value) ? 0 : value);
  renderStudents();
});

studentList.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;

  const item = button.closest('.student-item');
  if (!item) return;

  const index = Number(item.dataset.index);
  const action = button.dataset.action;

  if (action === 'delete') {
    deleteStudent(index);
  }
});

(async function init() {
  await loadInitialData();
  renderStudents();
})();
