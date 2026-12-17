import { useState } from 'react';
import useAsync from '../hooks/useAsync';
import { getCourses } from '../api/client';

// Backend ka URL. Live website ke liye yahan apne server ka HTTPS URL likhein.
const API_URL = 'http://localhost:5000';

async function saveLead(data) {
  const res = await fetch(`${API_URL}/api/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
}

const COUNTRIES = [
  ['India', '+91'], ['United Arab Emirates', '+971'], ['Saudi Arabia', '+966'], ['Qatar', '+974'],
  ['Kuwait', '+965'], ['Oman', '+968'], ['Bahrain', '+973'], ['Nepal', '+977'],
  ['Bangladesh', '+880'], ['Sri Lanka', '+94'], ['Pakistan', '+92'], ['Nigeria', '+234'],
  ['Kenya', '+254'], ['United Kingdom', '+44'], ['United States', '+1'], ['Other', ''],
];

const QUALIFICATIONS = ['MBBS', 'MD', 'MS', 'DNB', 'BDS / MDS', 'BAMS / BHMS / BUMS', 'Diploma', 'Other'];

/**
 * course   : (optional) course ka raw naam. Diya to dropdown us course par lock ho jata hai.
 * onSubmit : (optional) leads save karne ke liye, form data milta hai.
 */
export default function EnquiryForm({ course, onSubmit, className = '' }) {
  const courses = useAsync(getCourses, []);
  const empty = {
    name: '', email: '', code: '+91', phone: '', country: 'India', course: course || '', qual: '',
  };
  const [f, setF] = useState(empty);

  const [status, setStatus] = useState(''); // '' | 'saving' | 'saved' | 'error'

  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const setCountry = (e) => {
    const name = e.target.value;
    const dial = COUNTRIES.find(([n]) => n === name)?.[1];
    setF((p) => ({ ...p, country: name, code: dial || p.code }));
  };

  const submit = async (e) => {
    e.preventDefault();
    onSubmit?.(f);
    setStatus('saving');
    try {
      await saveLead({ ...f, source: window.location.pathname });
      setF(empty);
      setStatus('saved');
    } catch (err) {
      console.error('Lead save failed:', err);
      setStatus('error');
    }
  };

  const options = courses.data || [];

  return (
    <form className={`enq ${className}`} onSubmit={submit}>
      <div className="enq__head">
        <span className="enq__badge">Priority 2026 batch application</span>
        <h3>Apply for a Program</h3>
        <p>Get the full curriculum and next batch details</p>
      </div>

      <div className="enq__body">
        <h4>Fast-track your medical career</h4>
        <p className="enq__sub">
          Advance your clinical expertise with Fellowship, PG Diploma and Certificate programs.
        </p>

        <label className="enq__f">
          <span>Doctor full name *</span>
          <input required placeholder="e.g. Dr. Rajesh Kumar" value={f.name} onChange={set('name')} autoComplete="name" />
        </label>

        <label className="enq__f">
          <span>Email *</span>
          <input required type="email" placeholder="Email address" value={f.email} onChange={set('email')} autoComplete="email" />
        </label>

        <div className="enq__f">
          <span>Mobile number *</span>
          <div className="enq__phone">
            <input
              aria-label="Country code"
              className="enq__code"
              required
              value={f.code}
              onChange={set('code')}
              inputMode="tel"
            />
            <input
              aria-label="Mobile number"
              required
              type="tel"
              placeholder="Mobile no."
              value={f.phone}
              onChange={(e) => setF((p) => ({ ...p, phone: e.target.value.replace(/[^\d\s-]/g, '') }))}
              pattern="[0-9\s\-]{6,15}"
              autoComplete="tel-national"
            />
          </div>
        </div>

        <label className="enq__f">
          <span>Country *</span>
          <select required value={f.country} onChange={setCountry}>
            {COUNTRIES.map(([n]) => <option key={n}>{n}</option>)}
          </select>
        </label>

        <label className="enq__f">
          <span>Course program *</span>
          <select required value={f.course} onChange={set('course')} disabled={!!course}>
            <option value="">- Select course program -</option>
            {course && !options.some((c) => c.name === course) && <option value={course}>{course}</option>}
            {options.map((c) => <option key={c.id ?? c.name} value={c.name}>{c.name}</option>)}
          </select>
        </label>

        <label className="enq__f">
          <span>Highest qualification *</span>
          <select required value={f.qual} onChange={set('qual')}>
            <option value="">Select qualification</option>
            {QUALIFICATIONS.map((q) => <option key={q}>{q}</option>)}
          </select>
        </label>

        <button className="enq__submit" type="submit" disabled={status === 'saving'}>
          {status === 'saving' ? 'Submitting...' : <>Submit form &rarr;</>}
        </button>
        {status === 'saved' && <p className="enq__note" role="status">Thank you! Your application has been received.</p>}
        {status === 'error' && <p className="enq__note" role="alert">We could not save your form. Please try again.</p>}
        <p className="enq__note">Programs are skill-development courses, not government degrees.</p>
      </div>
    </form>
  );
}