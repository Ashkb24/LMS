/* ============================================================
   WAYPOINT — app logic
   Enrollment + progress are simulated with localStorage so the
   whole flow works with zero backend.
   ============================================================ */

const STORE_KEY = "waypoint_enrollments"; // { [courseId]: { completed: [0,1,2] } }

const TERRAIN_GRADIENTS = {
  "Foothills": ["#5b7f5e", "#34492f"],
  "Ridgeline": ["#3a5568", "#22323e"],
  "Overlook": ["#a8503f", "#6e3226"],
  "Switchback": ["#d9a441", "#a97a26"],
  "Summit route": ["#34492f", "#12201a"],
  "Trailhead": ["#7fa77f", "#5b7f5e"],
};

function getEnrollments() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
  } catch (e) {
    return {};
  }
}

function saveEnrollments(data) {
  localStorage.setItem(STORE_KEY, JSON.stringify(data));
}

function isEnrolled(courseId) {
  return Object.prototype.hasOwnProperty.call(getEnrollments(), courseId);
}

function enroll(courseId) {
  const data = getEnrollments();
  if (!data[courseId]) {
    data[courseId] = { completed: [] };
    saveEnrollments(data);
  }
}

function markModuleComplete(courseId, moduleIndex) {
  const data = getEnrollments();
  if (!data[courseId]) data[courseId] = { completed: [] };
  if (!data[courseId].completed.includes(moduleIndex)) {
    data[courseId].completed.push(moduleIndex);
    saveEnrollments(data);
  }
}

function courseProgress(courseId) {
  const course = getCourseById(courseId);
  const data = getEnrollments();
  const entry = data[courseId];
  if (!course || !entry) return { pct: 0, completed: [], total: 0 };
  const total = course.syllabus.length;
  const done = entry.completed.length;
  return { pct: Math.round((done / total) * 100), completed: entry.completed, total };
}

/* ---------------- nav ---------------- */
function initNav() {
  const toggle = document.querySelector(".nav-toggle");
  const menu = document.querySelector(".mobile-menu");
  if (toggle && menu) {
    toggle.addEventListener("click", () => menu.classList.toggle("open"));
  }
}

/* ---------------- toast ---------------- */
function showToast(message) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6L9 17l-5-5"/></svg><span></span>`;
    document.body.appendChild(toast);
  }
  toast.querySelector("span").textContent = message;
  toast.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.remove("show"), 2600);
}

/* ---------------- icons ---------------- */
const ICON_STAR = `<svg width="14" height="14" viewBox="0 0 24 24" fill="#d9a441" stroke="#d9a441"><polygon points="12 2 15 9 22 9.5 17 14.5 18.5 22 12 18 5.5 22 7 14.5 2 9.5 9 9"/></svg>`;
const ICON_CHECK = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6L9 17l-5-5"/></svg>`;

/* ---------------- course card ---------------- */
function courseCardHTML(course) {
  const [c1, c2] = TERRAIN_GRADIENTS[course.terrain] || ["#5b7f5e", "#34492f"];
  return `
  <a class="course-card" href="course.html?id=${course.id}">
    <div class="course-thumb" style="--c1:${c1};--c2:${c2}">
      <svg viewBox="0 0 300 108" preserveAspectRatio="none"><polyline points="0,90 60,55 110,75 170,30 220,50 300,10" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="3"/></svg>
      <span class="terrain-tag">${course.terrain}</span>
    </div>
    <div class="course-body">
      <span class="course-cat">${course.category}</span>
      <h3>${course.title}</h3>
      <div class="course-meta">
        <span>${course.instructor}</span><span class="dot"></span><span>${course.duration}</span>
      </div>
      <div class="course-rating">${ICON_STAR}<b>${course.rating}</b><span>(${course.reviews.toLocaleString()})</span></div>
      <div class="course-foot">
        <span class="course-price">$${course.price}</span>
        <span class="course-level">${course.level}</span>
      </div>
    </div>
  </a>`;
}

/* ---------------- render: course listing (index.html) ---------------- */
function renderCourseGrid() {
  const grid = document.getElementById("course-grid");
  if (!grid) return;

  const chips = document.querySelectorAll(".filter-chip");
  const render = (category) => {
    const list = category === "All" ? COURSES : COURSES.filter((c) => c.category === category);
    grid.innerHTML = list.length
      ? list.map(courseCardHTML).join("")
      : `<div class="empty-state">No trails in this category yet — check back soon.</div>`;
  };

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      chips.forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      render(chip.dataset.category);
    });
  });

  render("All");
}

/* ---------------- render: course detail (course.html) ---------------- */
function renderCourseDetail() {
  const root = document.getElementById("course-detail-root");
  if (!root) return;

  const params = new URLSearchParams(window.location.search);
  const course = getCourseById(params.get("id")) || COURSES[0];
  document.title = `${course.title} — Waypoint`;

  const [c1, c2] = TERRAIN_GRADIENTS[course.terrain] || ["#5b7f5e", "#34492f"];

  document.getElementById("detail-eyebrow").textContent = `${course.category} · ${course.terrain}`;
  document.getElementById("detail-title").textContent = course.title;
  document.getElementById("detail-tagline").textContent = course.tagline;
  document.getElementById("detail-rating").innerHTML = `${ICON_STAR} <b>${course.rating}</b> (${course.reviews.toLocaleString()} reviews)`;
  document.getElementById("detail-students").innerHTML = `<b>${course.students.toLocaleString()}</b> learners on this trail`;
  document.getElementById("detail-duration").innerHTML = `<b>${course.duration}</b> total`;
  document.getElementById("detail-level").innerHTML = `<b>${course.level}</b> level`;
  document.getElementById("detail-description").textContent = course.description;

  document.getElementById("outcomes-list").innerHTML = course.outcomes
    .map((o) => `<li>${ICON_CHECK}<span>${o}</span></li>`)
    .join("");

  const progress = courseProgress(course.id);
  document.getElementById("syllabus-trail").innerHTML = course.syllabus
    .map((m, i) => {
      const done = progress.completed.includes(i);
      const typeLabel = m.type === "project" ? "Summit project" : m.type === "exercise" ? "Checkpoint" : "Lesson";
      return `<li data-type="${m.type}">
        <div class="waypoint-marker">${done ? ICON_CHECK : String(i + 1).padStart(2, "0")}</div>
        <div class="waypoint-title">${m.title}</div>
        <div class="waypoint-sub">${typeLabel} · ${m.duration}</div>
      </li>`;
    })
    .join("");

  document.getElementById("instructor-initials").textContent = course.instructor
    .split(" ").map((n) => n[0]).join("");
  document.getElementById("instructor-name").textContent = course.instructor;
  document.getElementById("instructor-role").textContent = course.instructorRole;

  document.getElementById("enroll-price").innerHTML = `$${course.price} <span>one-time</span>`;

  const enrollBtn = document.getElementById("enroll-btn");
  const updateEnrollBtn = () => {
    if (isEnrolled(course.id)) {
      enrollBtn.textContent = "Continue on dashboard →";
      enrollBtn.onclick = () => (window.location.href = "dashboard.html");
    } else {
      enrollBtn.textContent = "Enroll now";
      enrollBtn.onclick = () => openEnrollModal(course);
    }
  };
  updateEnrollBtn();

  window._updateEnrollBtn = updateEnrollBtn;
}

function openEnrollModal(course) {
  const overlay = document.getElementById("enroll-modal");
  overlay.querySelector(".modal-body").innerHTML = `
    <button class="modal-close" aria-label="Close" onclick="closeEnrollModal()">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
    </button>
    <div class="modal-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 20l-6-6M3 14l6 6L21 6"/></svg></div>
    <h3>Enroll in ${course.title}?</h3>
    <p>You'll get full access to all ${course.syllabus.length} waypoints, lifetime updates, and a certificate at the summit. One-time payment of <b>$${course.price}</b>.</p>
    <div class="modal-actions">
      <button class="btn-outline btn-flex" onclick="closeEnrollModal()">Cancel</button>
      <button class="btn-primary btn-flex" onclick="confirmEnroll('${course.id}')">Confirm enrollment</button>
    </div>
  `;
  overlay.classList.add("open");
}

function confirmEnroll(courseId) {
  enroll(courseId);
  const course = getCourseById(courseId);
  const overlay = document.getElementById("enroll-modal");
  overlay.querySelector(".modal-body").innerHTML = `
    <button class="modal-close" aria-label="Close" onclick="closeEnrollModal()">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
    </button>
    <div class="modal-icon modal-success"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg></div>
    <h3>You're on the trail</h3>
    <p>You're enrolled in <b>${course.title}</b>. Head to your dashboard to start the first waypoint.</p>
    <div class="modal-actions">
      <button class="btn-outline btn-flex" onclick="closeEnrollModal()">Stay here</button>
      <a class="btn-primary btn-flex" href="dashboard.html">Go to dashboard</a>
    </div>
  `;
  if (window._updateEnrollBtn) window._updateEnrollBtn();
}

function closeEnrollModal() {
  document.getElementById("enroll-modal").classList.remove("open");
}

/* ---------------- render: dashboard ---------------- */
function miniTrailHTML(total, completedCount) {
  let html = "";
  for (let i = 0; i < total; i++) {
    const done = i < completedCount;
    const isCurrent = i === completedCount;
    html += `<span class="pt ${done ? "done" : isCurrent ? "current" : ""}"></span>`;
    if (i < total - 1) html += `<span class="seg ${i < completedCount - 1 || (done && i + 1 <= completedCount) ? "done" : ""}"></span>`;
  }
  return html;
}

function renderDashboard() {
  const root = document.getElementById("dash-course-list");
  if (!root) return;

  document.getElementById("student-name").textContent = STUDENT.name;
  document.getElementById("student-initials").textContent = STUDENT.avatarInitials;
  document.querySelectorAll(".nav-student-name").forEach((el) => (el.textContent = STUDENT.name));
  document.querySelectorAll(".avatar").forEach((el) => (el.textContent = STUDENT.avatarInitials));

  const enrollments = getEnrollments();
  const ids = Object.keys(enrollments);

  const totalHours = ids.reduce((sum, id) => {
    const course = getCourseById(id);
    if (!course) return sum;
    const hrs = parseFloat(course.duration) || 0;
    const progress = courseProgress(id);
    return sum + hrs * (progress.pct / 100);
  }, 0);

  const completedCourses = ids.filter((id) => courseProgress(id).pct === 100).length;
  const inProgress = ids.length - completedCourses;

  document.getElementById("stat-enrolled").textContent = ids.length;
  document.getElementById("stat-progress").textContent = inProgress;
  document.getElementById("stat-completed").textContent = completedCourses;
  document.getElementById("stat-hours").textContent = totalHours.toFixed(1) + "h";

  if (!ids.length) {
    root.innerHTML = `<div class="empty-state">
      You haven't set out on a course yet.<br><br>
      <a class="btn-primary" href="index.html">Browse the catalogue →</a>
    </div>`;
    return;
  }

  root.innerHTML = ids
    .map((id) => {
      const course = getCourseById(id);
      if (!course) return "";
      const progress = courseProgress(id);
      const nextModule = course.syllabus[progress.completed.length];
      const isDone = progress.pct === 100;
      return `
      <div class="dash-course">
        <div class="dash-course-top">
          <div>
            <span class="course-cat">${course.category} · ${course.terrain}</span>
            <h3>${course.title}</h3>
          </div>
          <div class="progress-pct">${progress.pct}%<span>complete</span></div>
        </div>
        <div class="dash-trail-row">${miniTrailHTML(progress.total, progress.completed.length)}</div>
        <div class="dash-course-foot">
          <div class="next-up">${isDone ? "🏁 Course complete — nice work." : `Next: <b>${nextModule ? nextModule.title : ""}</b>`}</div>
          <div style="display:flex;gap:10px;">
            ${!isDone ? `<button class="btn-ochre btn-sm" onclick="markModuleComplete('${course.id}', ${progress.completed.length}); renderDashboard();">Mark next lesson done</button>` : ""}
            <a class="btn-outline btn-sm" href="course.html?id=${course.id}">View course</a>
          </div>
        </div>
      </div>`;
    })
    .join("");
}

/* ---------------- init ---------------- */
document.addEventListener("DOMContentLoaded", () => {
  initNav();
  renderCourseGrid();
  renderCourseDetail();
  renderDashboard();
});