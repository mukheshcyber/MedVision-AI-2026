import React, { useRef, useState } from 'react';
import { Loader2, Upload, X } from 'lucide-react';
import { Study, XrayView } from '../types/radiology';
import { analyzeUploadedXray } from '../utils/imageAnalyzer';

interface UploadStudyModalProps {
  onClose: () => void;
  onStudyCreated: (study: Study) => void;
}

export const UploadStudyModal: React.FC<UploadStudyModalProps> = ({
  onClose,
  onStudyCreated,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [patientName, setPatientName] = useState('');
  const [mrn, setMrn] = useState('');
  const [age, setAge] = useState('48');
  const [sex, setSex] = useState<'M' | 'F' | 'O'>('M');
  const [view, setView] = useState<XrayView>('PA');
  const [indication, setIndication] = useState('');
  const [referringPhysician, setReferringPhysician] = useState('Dr. Attending Physician');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFile = (f?: File | null) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) {
      setError('Please select a PNG, JPG, JPEG, or WebP chest X-ray image.');
      return;
    }
    setError('');
    setFile(f);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please choose a chest X-ray image to analyze.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const study = await analyzeUploadedXray({
        file,
        patientName,
        mrn,
        age: Number(age) || 45,
        sex,
        view,
        indication,
        referringPhysician,
      });
      onStudyCreated(study);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Upload size={16} color="#22d3ee" /> Upload & Analyze Chest X-Ray
            </h2>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
              Runs real client-side histogram & lung-field asymmetry telemetry + demo heuristic overlay
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form className="card-body" onSubmit={handleSubmit}>
          <div
            className={`dropzone ${dragActive ? 'drag-active' : ''}`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              handleFile(e.dataTransfer.files?.[0]);
            }}
            style={{ marginBottom: 16 }}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            <Upload size={26} color="#22d3ee" style={{ marginBottom: 8 }} />
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>
              {file ? file.name : 'Click or drop a Chest X-Ray image here'}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
              Supports PNG, JPG, JPEG, WebP · Processed locally in your browser (no upload leaves your device)
            </div>
          </div>

          <div className="form-grid-2" style={{ marginBottom: 12 }}>
            <div>
              <label className="form-label">Patient Name</label>
              <input
                className="input"
                placeholder="e.g., Arjun Mehta"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
              />
            </div>
            <div>
              <label className="form-label">MRN (optional)</label>
              <input
                className="input"
                placeholder="Auto-generated if blank"
                value={mrn}
                onChange={(e) => setMrn(e.target.value)}
              />
            </div>
          </div>

          <div className="form-grid-2" style={{ marginBottom: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label className="form-label">Age</label>
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                />
              </div>
              <div>
                <label className="form-label">Sex</label>
                <select
                  className="select"
                  value={sex}
                  onChange={(e) => setSex(e.target.value as 'M' | 'F' | 'O')}
                >
                  <option value="M">M</option>
                  <option value="F">F</option>
                  <option value="O">Other</option>
                </select>
              </div>
            </div>
            <div>
              <label className="form-label">View Projection</label>
              <select
                className="select"
                value={view}
                onChange={(e) => setView(e.target.value as XrayView)}
              >
                <option value="PA">PA</option>
                <option value="AP">AP</option>
                <option value="AP Portable">AP Portable</option>
                <option value="PA + Lateral">PA + Lateral</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <label className="form-label">Clinical Indication</label>
            <input
              className="input"
              placeholder="e.g., Persistent cough and low-grade fever for 4 days"
              value={indication}
              onChange={(e) => setIndication(e.target.value)}
            />
          </div>

          <div style={{ marginBottom: 14 }}>
            <label className="form-label">Referring Physician</label>
            <input
              className="input"
              value={referringPhysician}
              onChange={(e) => setReferringPhysician(e.target.value)}
            />
          </div>

          {error && (
            <div
              style={{
                padding: '9px 12px',
                borderRadius: 8,
                background: 'var(--critical-soft)',
                color: '#fca5a5',
                fontSize: 12.5,
                marginBottom: 12,
              }}
            >
              {error}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={14} className="spin" /> Analyzing...
                </>
              ) : (
                <>
                  <Upload size={14} /> Run AI Analysis
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
