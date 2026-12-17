import { API_BASE, MEDICINE } from '../config/site';

const cache = new Map();

async function getJson(path) {
  if (cache.has(path)) return cache.get(path);
  const p = fetch(`${API_BASE}${path}`, { headers: { Accept: 'application/json' } })
    .then(async (res) => {
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      return res.json();
    })
    .catch((err) => {
      cache.delete(path); // never cache failures
      throw err;
    });
  cache.set(path, p);
  return p;
}

const FACULTY_ORIGIN = 'https://24x7.medicalglobalacademy.com';
const asList = (d) => (Array.isArray(d) ? d : Array.isArray(d?.data) ? d.data : []);
const norm = (x) => String(x || '').trim().toLowerCase();
const isTestFaculty = (f) => /^FACULTY\d+$/i.test(String(f.name || '').trim());

// ---------- Courses (unchanged) ----------
export const isMedicineCourse = (c) =>
  MEDICINE.EXTRA_COURSE_SLUGS.includes(c.slug) ||
  MEDICINE.categories.some((n) => norm(n) === norm(c.category?.name));

// Course detail has no category object, only `department` (a JSON string like '["Medicine"]') and category_id.
const isMedicineDetail = (c) => {
  if (MEDICINE.EXTRA_COURSE_SLUGS.includes(c.slug)) return true;
  let depts = [];
  try { depts = JSON.parse(c.department || '[]'); } catch { depts = String(c.department || '').split(','); }
  return depts.some((d) => MEDICINE.categories.map(norm).includes(norm(d)));
};

export const getCourses = () => getJson('/course-list').then((l) => l.filter(isMedicineCourse));
export const getCourse = (slug) =>
  getJson(`/course-details/${encodeURIComponent(slug)}`).then((c) => {
    if (!isMedicineDetail(c)) throw new Error('Request failed (404)');
    return c;
  });

// ---------- Faculty (endpoint: website-faculty-list) ----------
// The website faculty API has no id, and image_url can be null.
const toFaculty = (f, i) => {
  const photo = f.image_url ? new URL(f.image_url, FACULTY_ORIGIN).href : null;
  return {
    id: `${i}-${f.name}`,
    name: (f.name || '').trim(),
    qualification: f.qualification || '',
    department: (f.department || '').replace(/\s*\|\s*/g, ', ').trim(),
    photo,
    image: photo,
    image_url: photo,
  };
};

// Test records are hidden. Phone and email are never mapped, so they are never shown.
export const getFaculty = () =>
  getJson('/website-faculty-list').then((d) =>
    asList(d)
      .map(toFaculty)
      .filter((f) => f.name && !isTestFaculty(f)),
  );