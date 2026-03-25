import { useState, useEffect } from 'react';
import { ref, onValue, push, set, update, remove } from 'firebase/database';
import { db } from './firebase';
import './index.css';

const avatarColors = [
  { bg: '#d9f1fb', color: '#005f8a' }, { bg: '#dbeafe', color: '#1e40af' }, { bg: '#fef0e6', color: '#92400e' },
  { bg: '#fce7f3', color: '#9d174d' }, { bg: '#ede9fe', color: '#5b21b6' }, { bg: '#fee2e2', color: '#991b1b' }
];

function App() {
  const [patients, setPatients] = useState([]);

  useEffect(() => {
    const patientsRef = ref(db, 'patients');
    const unsubscribe = onValue(patientsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const patientsData = Object.keys(data).map(key => ({ id: key, notes: [], dosages: [], ...data[key] }));
        setPatients(patientsData);
      } else {
        setPatients([]);
      }
    });
    return () => unsubscribe();
  }, []);
  const [selectedId, setSelectedId] = useState(null);
  const [currentTab, setCurrentTab] = useState('overview');

  const [isAddPatientModalOpen, setAddPatientModalOpen] = useState(false);
  const [isAddDosageModalOpen, setAddDosageModalOpen] = useState(false);
  const [editPatientId, setEditPatientId] = useState(null);

  const [toast, setToast] = useState({ message: '', visible: false });
  let toastTimeout = null;

  const showToast = (message) => {
    setToast({ message, visible: true });
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => setToast({ message: '', visible: false }), 2500);
  };

  const selectedPatient = patients.find(p => p.id === selectedId);

  return (
    <div className="dash">
      <Sidebar
        patients={patients}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onAddPatient={() => { setEditPatientId(null); setAddPatientModalOpen(true); }}
      />
      <div className="main">
        <Topbar
          patient={selectedPatient}
          currentTab={currentTab}
          onTabChange={setCurrentTab}
        />
        <div className="content">
          <DashboardStats patients={patients} />

          {currentTab === 'overview' && (
            <OverviewTab
              patient={selectedPatient}
              onEdit={() => { setEditPatientId(selectedPatient.id); setAddPatientModalOpen(true); }}
              onDischarge={async (id) => {
                await remove(ref(db, `patients/${id}`));
                setSelectedId(null);
                showToast(selectedPatient.name + ' discharged and removed');
              }}
            />
          )}

          {currentTab === 'dosage' && (
            <DosageTab
              patient={selectedPatient}
              onAddDosage={() => setAddDosageModalOpen(true)}
              onRemoveDosage={async (idx) => {
                const updatedDosages = selectedPatient.dosages.filter((_, i) => i !== idx);
                await update(ref(db, `patients/${selectedPatient.id}`), { dosages: updatedDosages });
                showToast('Medication removed');
              }}
            />
          )}

          {currentTab === 'notes' && (
            <NotesTab
              patient={selectedPatient}
              onAddNote={async (text) => {
                const newNote = { text, time: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) };
                const updatedNotes = [...selectedPatient.notes, newNote];
                await update(ref(db, `patients/${selectedPatient.id}`), { notes: updatedNotes });
                showToast('Note saved');
              }}
            />
          )}
        </div>
      </div>

      <AddPatientModal
        isOpen={isAddPatientModalOpen}
        onClose={() => setAddPatientModalOpen(false)}
        patient={editPatientId ? patients.find(p => p.id === editPatientId) : null}
        onSave={async (data) => {
          try {
            if (editPatientId) {
              await update(ref(db, `patients/${editPatientId}`), data);
              showToast('Patient updated');
            } else {
              const newPatientData = { notes: [], dosages: [], ...data };
              const newRef = push(ref(db, 'patients'));
              await set(newRef, newPatientData);
              setSelectedId(newRef.key);
              showToast('Patient admitted successfully');
            }
          } catch (e) { console.error(e); showToast('Error saving patient'); }
          setAddPatientModalOpen(false);
        }}
      />

      <AddDosageModal
        isOpen={isAddDosageModalOpen}
        onClose={() => setAddDosageModalOpen(false)}
        onSave={async (data) => {
          const updatedDosages = [...selectedPatient.dosages, data];
          await update(ref(db, `patients/${selectedPatient.id}`), { dosages: updatedDosages });
          setAddDosageModalOpen(false);
          showToast('Medication added');
        }}
      />

      <div className={`toast ${toast.visible ? 'show' : ''}`}>{toast.message}</div>
    </div>
  );
}

// Subcomponents

function getInitials(name) { return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase(); }

function StatusBadge({ status }) {
  const map = { stable: 'badge-stable', critical: 'badge-critical', obs: 'badge-obs', discharge: 'badge-discharge' };
  const label = { stable: 'Stable', critical: 'Critical', obs: 'Under observation', discharge: 'Ready for discharge' };
  return <span className={`badge ${map[status] || 'badge-stable'}`}>{label[status] || status}</span>;
}

function Sidebar({ patients, selectedId, onSelect, onAddPatient }) {
  return (
    <div className="sidebar">
      <div className="logo">
        <div className="logo-icon">
          <svg viewBox="0 0 24 24"><path d="M12 4v16M4 12h16" strokeLinecap="round" /></svg>
        </div>
        <div>
          <div className="logo-text">Sanjeevani</div>
          <div className="logo-sub">Ward Management System</div>
        </div>
      </div>
      <div className="ward-label">Ward B — General</div>
      <div className="patient-list">
        {patients.length > 0 ? patients.map((p, i) => {
          const c = avatarColors[i % avatarColors.length];
          const dotColor = { stable: '#639922', critical: '#E24B4A', obs: '#EF9F27', discharge: '#1D9E75' }[p.status] || '#888';
          return (
            <div key={p.id} className={`patient-item ${p.id === selectedId ? 'active' : ''}`} onClick={() => onSelect(p.id)}>
              <div className="p-avatar" style={{ background: c.bg, color: c.color }}>{getInitials(p.name)}</div>
              <div><div className="p-name">{p.name}</div><div className="p-bed">Bed {p.bed || '—'}</div></div>
              <div className="status-dot" style={{ background: dotColor }}></div>
            </div>
          );
        }) : <div style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', padding: '8px 10px' }}>No patients admitted</div>}
      </div>
      <button className="add-btn" onClick={onAddPatient}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 4v16M4 12h16" strokeLinecap="round" /></svg>
        Admit new patient
      </button>
    </div>
  );
}

function Topbar({ patient, currentTab, onTabChange }) {
  return (
    <div className="topbar">
      <div>
        <div className="topbar-title">{patient ? patient.name : 'Select a patient'}</div>
        <div className="topbar-sub">
          {patient ? `Bed ${patient.bed || '—'} · ${patient.diag || 'No diagnosis'} · ${patient.age} yrs` : 'Choose from the list or admit a new patient'}
        </div>
      </div>
      <div className="tab-bar">
        {['overview', 'dosage', 'notes'].map(tab => (
          <button key={tab} className={`tab ${currentTab === tab ? 'active' : ''}`} onClick={() => onTabChange(tab)}>
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>
    </div>
  );
}

function DashboardStats({ patients }) {
  const critical = patients.filter(p => p.status === 'critical').length;
  const obs = patients.filter(p => p.status === 'obs').length;
  const meds = patients.reduce((a, p) => a + p.dosages.length, 0);
  return (
    <div className="stats-row">
      <div className="stat-card"><div className="stat-label">Total patients</div><div className="stat-val">{patients.length}</div><div className="stat-delta" style={{ color: '#00a9e0' }}>Ward B</div></div>
      <div className="stat-card" style={{ borderLeftColor: '#ef4444' }}><div className="stat-label">Critical</div><div className="stat-val" style={{ color: '#991b1b' }}>{critical}</div><div className="stat-delta" style={{ color: '#991b1b' }}>Needs attention</div></div>
      <div className="stat-card" style={{ borderLeftColor: '#f47920' }}><div className="stat-label">Under observation</div><div className="stat-val" style={{ color: '#92400e' }}>{obs}</div><div className="stat-delta" style={{ color: '#92400e' }}>Monitoring</div></div>
      <div className="stat-card" style={{ borderLeftColor: '#00a9e0' }}><div className="stat-label">Active medications</div><div className="stat-val">{meds}</div><div className="stat-delta" style={{ color: '#0d2d6b' }}>Across all patients</div></div>
    </div>
  );
}

function OverviewTab({ patient, onEdit, onDischarge }) {
  if (!patient) return <div id="overviewTab"><div className="two-col"><div className="panel"><div className="panel-header"><span className="panel-title">Patient details</span></div><div className="panel-body"><div className="empty-state">No patient selected</div></div></div><div className="panel"><div className="panel-header"><span className="panel-title">Assigned medications</span><span className="tag tag-blue">0 active</span></div><div className="panel-body"><div className="empty-state">No patient selected</div></div></div></div></div>;

  const rows = [
    ['Age', patient.age + ' years'], ['Gender', patient.gender || '—'], ['Blood group', patient.blood || '—'],
    ['Bed', patient.bed || '—'], ['Admitted', patient.date || '—'], ['Diagnosis', patient.diag || '—'],
    ['Allergies', patient.allergy || 'None'], ['Physician', patient.doc || '—']
  ];

  return (
    <div id="overviewTab">
      <div className="two-col">
        <div className="panel">
          <div className="panel-header"><span className="panel-title">Patient details</span></div>
          <div className="panel-body">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '1rem' }}>
              <div className="p-avatar" style={{ width: '44px', height: '44px', fontSize: '14px', background: '#d9f1fb', color: '#005f8a', borderRadius: '10px' }}>{getInitials(patient.name)}</div>
              <div><div style={{ fontSize: '15px', fontWeight: 500 }}>{patient.name}</div><StatusBadge status={patient.status} /></div>
            </div>
            <table style={{ width: '100%', fontSize: '13px', borderCollapse: 'collapse' }}>
              <tbody>
                {rows.map(([k, v]) => (
                  <tr key={k}><td style={{ padding: '6px 0', color: 'var(--color-text-secondary)', width: '40%' }}>{k}</td><td style={{ padding: '6px 0', color: 'var(--color-text-primary)', fontWeight: 500 }}>{v}</td></tr>
                ))}
              </tbody>
            </table>
            <div className="action-row">
              <button className="btn-sec" style={{ fontSize: '12px', padding: '5px 10px' }} onClick={() => onDischarge(patient.id)}>Discharge</button>
              <button className="btn-primary" style={{ fontSize: '12px', padding: '5px 10px' }} onClick={onEdit}>Edit</button>
            </div>
          </div>
        </div>
        <div className="panel">
          <div className="panel-header"><span className="panel-title">Assigned medications</span><span className="tag tag-blue">{patient.dosages.length} active</span></div>
          <div>
            {patient.dosages.length ? (
              <table className="dosage-table">
                <thead><tr><th>Medication</th><th>Dose</th><th>Frequency</th><th>Route</th></tr></thead>
                <tbody>{patient.dosages.map((m, i) => (
                  <tr key={i}><td style={{ fontWeight: 500 }}>{m.name}</td><td>{m.dose}</td><td>{m.freq}</td><td><span className="tag tag-blue">{m.route}</span></td></tr>
                ))}</tbody>
              </table>
            ) : <div className="empty-state">No medications assigned</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

function DosageTab({ patient, onAddDosage, onRemoveDosage }) {
  return (
    <div id="dosageTab">
      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">Dosage management</span>
          <button className="btn-primary" style={{ fontSize: '12px', padding: '6px 12px' }} onClick={onAddDosage} disabled={!patient}>+ Add medication</button>
        </div>
        <div>
          {patient ? (
            patient.dosages.length ? (
              <table className="dosage-table">
                <thead><tr><th>Medication</th><th>Dosage</th><th>Frequency</th><th>Route</th><th>Duration</th><th>Start</th><th>Instructions</th><th>Dr.</th><th></th></tr></thead>
                <tbody>{patient.dosages.map((m, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 500 }}>{m.name}</td>
                    <td>{m.dose}</td><td>{m.freq}</td>
                    <td><span className="tag tag-blue">{m.route}</span></td>
                    <td>{m.dur}</td><td>{m.start || '—'}</td>
                    <td style={{ color: 'var(--color-text-secondary)' }}>{m.instr || '—'}</td>
                    <td style={{ color: 'var(--color-text-secondary)' }}>{m.doc || '—'}</td>
                    <td><button className="del-btn" onClick={() => onRemoveDosage(idx)}>×</button></td>
                  </tr>
                ))}</tbody>
              </table>
            ) : <div className="empty-state">No medications. Click "+ Add medication" to prescribe.</div>
          ) : <div className="empty-state">Select a patient to manage dosages</div>}
        </div>
      </div>
    </div>
  );
}

function NotesTab({ patient, onAddNote }) {
  const [text, setText] = useState('');
  if (!patient) return <div id="notesTab"><div className="panel"><div className="panel-header"><span className="panel-title">Clinical notes</span></div><div className="panel-body"><div className="empty-state">Select a patient</div></div></div></div>;

  return (
    <div id="notesTab">
      <div className="panel">
        <div className="panel-header"><span className="panel-title">Clinical notes</span></div>
        <div className="panel-body">
          <div className="form-group">
            <label>Add note</label>
            <textarea rows="3" value={text} onChange={(e) => setText(e.target.value)} placeholder="Enter clinical note..."></textarea>
          </div>
          <div className="action-row">
            <button className="btn-primary" onClick={() => { if (text.trim()) { onAddNote(text.trim()); setText(''); } }}>Save note</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '1rem' }}>
            {patient.notes.length ? [...patient.notes].reverse().map((n, i) => (
              <div key={i} style={{ border: '0.5px solid var(--color-border-tertiary)', borderRadius: 'var(--radius-md)', padding: '10px 12px' }}>
                <div style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginBottom: '4px' }}>{n.time}</div>
                <div style={{ fontSize: '13px' }}>{n.text}</div>
              </div>
            )) : <div style={{ fontSize: '13px', color: 'var(--color-text-tertiary)' }}>No notes yet.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

function AddPatientModal({ isOpen, onClose, patient, onSave }) {
  const [data, setData] = useState({});

  if (!isOpen) return null;

  // Initialize data when modal opens
  if (Object.keys(data).length === 0) {
    if (patient) {
      setData({ ...patient });
    } else {
      setData({ status: 'stable', date: new Date().toISOString().split('T')[0], gender: '', blood: '' });
    }
  }

  const handleChange = (e) => setData({ ...data, [e.target.name]: e.target.value });

  return (
    <div className={`modal-overlay ${isOpen ? 'open' : ''}`}>
      <div className="modal">
        <div className="modal-hdr">
          <span className="modal-hdr-title">{patient ? 'Edit Patient' : 'Admit new patient'}</span>
          <button className="modal-close" onClick={() => { setData({}); onClose(); }}>×</button>
        </div>
        <div className="modal-body">
          <div className="form-grid">
            <div className="form-group"><label>Full name *</label><input name="name" value={data.name || ''} onChange={handleChange} placeholder="e.g. Priya Sharma" /></div>
            <div className="form-group"><label>Age *</label><input name="age" type="number" value={data.age || ''} onChange={(e) => setData({ ...data, age: parseInt(e.target.value) || '' })} placeholder="e.g. 42" min="0" max="120" /></div>
            <div className="form-group"><label>Gender</label>
              <select name="gender" value={data.gender || ''} onChange={handleChange}><option value="">Select</option><option>Male</option><option>Female</option><option>Other</option></select>
            </div>
            <div className="form-group"><label>Blood group</label>
              <select name="blood" value={data.blood || ''} onChange={handleChange}><option value="">Select</option><option>A+</option><option>A−</option><option>B+</option><option>B−</option><option>O+</option><option>O−</option><option>AB+</option><option>AB−</option></select>
            </div>
            <div className="form-group"><label>Bed number</label><input name="bed" value={data.bed || ''} onChange={handleChange} placeholder="e.g. B-12" /></div>
            <div className="form-group"><label>Admission date</label><input name="date" type="date" value={data.date || ''} onChange={handleChange} /></div>
            <div className="form-group"><label>Diagnosis</label><input name="diag" value={data.diag || ''} onChange={handleChange} placeholder="e.g. Hypertension" /></div>
            <div className="form-group"><label>Status</label>
              <select name="status" value={data.status || 'stable'} onChange={handleChange}><option value="stable">Stable</option><option value="critical">Critical</option><option value="obs">Under observation</option><option value="discharge">Ready for discharge</option></select>
            </div>
            <div className="form-group full"><label>Allergies</label><input name="allergy" value={data.allergy || ''} onChange={handleChange} placeholder="e.g. Penicillin, Aspirin" /></div>
            <div className="form-group full"><label>Attending physician</label><input name="doc" value={data.doc || ''} onChange={handleChange} placeholder="e.g. Dr. Mehta" /></div>
          </div>
          <div className="action-row">
            <button className="btn-sec" onClick={() => { setData({}); onClose(); }}>Cancel</button>
            <button className="btn-primary" onClick={() => {
              if (!data.name || !data.age) return;
              onSave(data);
              setData({});
            }}>{patient ? 'Save Changes' : 'Admit patient'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AddDosageModal({ isOpen, onClose, onSave }) {
  const [data, setData] = useState({ freq: 'Once daily', route: 'Oral', start: new Date().toISOString().split('T')[0] });

  if (!isOpen) return null;

  const handleChange = (e) => setData({ ...data, [e.target.name]: e.target.value });

  return (
    <div className={`modal-overlay ${isOpen ? 'open' : ''}`}>
      <div className="modal">
        <div className="modal-hdr">
          <span className="modal-hdr-title">Add medication</span>
          <button className="modal-close" onClick={() => { setData({ freq: 'Once daily', route: 'Oral', start: new Date().toISOString().split('T')[0] }); onClose(); }}>×</button>
        </div>
        <div className="modal-body">
          <div className="form-grid">
            <div className="form-group full"><label>Medication name *</label><input name="name" value={data.name || ''} onChange={handleChange} placeholder="e.g. Metformin 500mg" /></div>
            <div className="form-group"><label>Dosage</label><input name="dose" value={data.dose || ''} onChange={handleChange} placeholder="e.g. 500mg" /></div>
            <div className="form-group"><label>Frequency</label>
              <select name="freq" value={data.freq || 'Once daily'} onChange={handleChange}><option>Once daily</option><option>Twice daily</option><option>Three times daily</option><option>Every 6 hours</option><option>Every 8 hours</option><option>As needed</option><option>Weekly</option></select>
            </div>
            <div className="form-group"><label>Route</label>
              <select name="route" value={data.route || 'Oral'} onChange={handleChange}><option>Oral</option><option>IV</option><option>IM</option><option>Topical</option><option>Subcutaneous</option><option>Sublingual</option></select>
            </div>
            <div className="form-group"><label>Duration</label><input name="dur" value={data.dur || ''} onChange={handleChange} placeholder="e.g. 7 days" /></div>
            <div className="form-group full"><label>Instructions</label><input name="instr" value={data.instr || ''} onChange={handleChange} placeholder="e.g. Take after meals" /></div>
            <div className="form-group"><label>Start date</label><input name="start" type="date" value={data.start || ''} onChange={handleChange} /></div>
            <div className="form-group"><label>Prescribed by</label><input name="doc" value={data.doc || ''} onChange={handleChange} placeholder="e.g. Dr. Mehta" /></div>
          </div>
          <div className="action-row">
            <button className="btn-sec" onClick={() => { setData({ freq: 'Once daily', route: 'Oral', start: new Date().toISOString().split('T')[0] }); onClose(); }}>Cancel</button>
            <button className="btn-primary" onClick={() => {
              if (!data.name) return;
              onSave(data);
              setData({ freq: 'Once daily', route: 'Oral', start: new Date().toISOString().split('T')[0] });
            }}>Add medication</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
