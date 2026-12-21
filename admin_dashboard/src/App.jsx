import { useEffect, useMemo, useRef, useState } from 'react'
import {
  LayoutDashboard, FileText, Languages, ShieldCheck, Search,
  Bell, ChevronDown, ArrowUpRight, Clock3, CheckCircle2,
  AlertCircle, Menu, Mic2, RefreshCw, X, Eye, Mic, Square,
  Trash2
} from 'lucide-react'

const API = 'http://127.0.0.1:8000'

const fallback = [
  { id: 'KVA-1001', applicant: 'Ramesh Kumar', form_type: 'Crop Loan', village: 'Mandya', submitted: '2026-12-14', status: 'Needs review', confidence: 82, language: 'Kannada' },
  { id: 'KVA-1002', applicant: 'Lakshmi Devi', form_type: 'Crop Insurance', village: 'Mysuru', submitted: '2026-12-14', status: 'Approved', confidence: 97, language: 'Kannada' },
  { id: 'KVA-1003', applicant: 'Shivappa', form_type: 'Land Record Update', village: 'Dharwad', submitted: '2026-12-13', status: 'Pending', confidence: 68, language: 'Kannada' },
  { id: 'KVA-1004', applicant: 'Anitha', form_type: 'Crop Loan', village: 'Tumakuru', submitted: '2026-12-12', status: 'Approved', confidence: 94, language: 'Kannada' },
]

function App() {
  const [items, setItems] = useState(fallback)
  const [stats, setStats] = useState({
    total: 4, pending: 1, needs_review: 1, approved: 2
  })

  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All applications')
  const [apiState, setApiState] = useState('Connecting')
  const [busy, setBusy] = useState(false)

  const [showAddForm, setShowAddForm] = useState(false)
  const [newApplicant, setNewApplicant] = useState('')
  const [newFormType, setNewFormType] = useState('')
  const [newVillage, setNewVillage] = useState('')
  const [saving, setSaving] = useState(false)

  const [selectedApplication, setSelectedApplication] = useState(null)

  // Kannada voice recognition states
  const [transcript, setTranscript] = useState('')
  const [interim, setInterim] = useState('')
  const [listening, setListening] = useState(false)
  const [voiceError, setVoiceError] = useState('')

  // Translation states
  const [translatedText, setTranslatedText] = useState('')
  const [translating, setTranslating] = useState(false)
  const [translationError, setTranslationError] = useState('')

  const recognitionRef = useRef(null)
  const finalTranscriptRef = useRef('')

  // Load applications and statistics
  async function load() {
    setBusy(true)

    try {
      const [a, s] = await Promise.all([
        fetch(`${API}/api/applications`),
        fetch(`${API}/api/stats`)
      ])

      if (!a.ok || !s.ok) throw new Error('API unavailable')

      const applications = await a.json()
      const statistics = await s.json()

      setItems(applications)
      setStats(statistics)
      setApiState('Connected')
    } catch (error) {
      console.error('Loading error:', error)
      setApiState('Demo mode')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    load()

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort()
      }
    }
  }, [])

  // Start Kannada speech recognition
  function startRecording() {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      setVoiceError(
        'Speech recognition is not supported. Please use Google Chrome.'
      )
      return
    }

    try {
      const recognition = new SpeechRecognition()

      recognition.lang = 'kn-IN'
      recognition.continuous = true
      recognition.interimResults = true

      finalTranscriptRef.current = transcript
      setInterim('')
      setVoiceError('')

      recognition.onstart = () => {
        setListening(true)
        setVoiceError('')
      }

      recognition.onresult = (event) => {
        let newFinal = ''
        let newInterim = ''

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const text = event.results[i][0].transcript

          if (event.results[i].isFinal) {
            newFinal += text + ' '
          } else {
            newInterim += text
          }
        }

        finalTranscriptRef.current += newFinal
        setTranscript(finalTranscriptRef.current)
        setInterim(newInterim)
      }

      recognition.onerror = (event) => {
        console.error('Voice recognition error:', event.error)

        if (event.error === 'not-allowed') {
          setVoiceError(
            'Microphone permission denied. Allow microphone access in Chrome.'
          )
        } else if (event.error === 'no-speech') {
          setVoiceError(
            'No speech detected. Please try speaking again.'
          )
        } else {
          setVoiceError(`Voice recognition error: ${event.error}`)
        }

        setListening(false)
      }

      recognition.onend = () => {
        setListening(false)
        setInterim('')
      }

      recognitionRef.current = recognition
      recognition.start()

    } catch (error) {
      console.error(error)
      setVoiceError('Could not start microphone. Please try again.')
      setListening(false)
    }
  }

  // Stop recording
  function stopRecording() {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
    }

    setListening(false)
  }

  // Clear recognized text
  function clearTranscript() {
    if (recognitionRef.current && listening) {
      recognitionRef.current.stop()
    }

    finalTranscriptRef.current = ''
    setTranscript('')
    setInterim('')
    setVoiceError('')
    setTranslatedText('')
    setTranslationError('')
    setListening(false)
  }

  // Kannada to English translation
  async function translateTranscript() {
    if (!transcript.trim()) {
      setTranslationError('Please speak in Kannada first.')
      return
    }

    setTranslating(true)
    setTranslationError('')
    setTranslatedText('')

    try {
      const response = await fetch(`${API}/api/translate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          text: transcript.trim()
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Translation failed')
      }

      setTranslatedText(data.translated_text)

    } catch (error) {
      console.error('Translation error:', error)
      setTranslationError(error.message || 'Translation failed')
    } finally {
      setTranslating(false)
    }
  }

  // Add application
  async function addApplication(e) {
    e.preventDefault()

    if (!newApplicant.trim() || !newFormType.trim() || !newVillage.trim()) {
      alert('Please fill in all fields.')
      return
    }

    setSaving(true)

    const newApp = {
      id: 'KVA-' + Date.now(),
      applicant: newApplicant.trim(),
      form_type: newFormType.trim(),
      village: newVillage.trim(),
      submitted: new Date().toISOString().slice(0, 10),
      status: 'Pending',
      confidence: 100,
      language: 'Kannada'
    }

    try {
      const response = await fetch(`${API}/api/applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newApp)
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || 'Could not add application')
      }

      setNewApplicant('')
      setNewFormType('')
      setNewVillage('')
      setShowAddForm(false)

      await load()
      alert('Application added successfully!')
    } catch (error) {
      console.error(error)
      alert(error.message || 'Could not add application.')
    } finally {
      setSaving(false)
    }
  }

  // Update application status
  async function update(id, status) {
    try {
      const response = await fetch(`${API}/api/applications/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      })

      if (!response.ok) throw new Error('Status update failed')

      await load()
    } catch (error) {
      console.error(error)
      alert('Could not update status. Please try again.')
    }
  }

  // Search and filter
  const visible = useMemo(() => {
    return items.filter(x => {
      const q = query.toLowerCase()

      const matches =
        `${x.id} ${x.applicant} ${x.village} ${x.form_type}`
          .toLowerCase()
          .includes(q)

      return matches &&
        (filter === 'All applications' || x.status === filter)
    })
  }, [items, query, filter])

  return (
    <div className="shell">

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Mic2 size={21} /></div>
          <div>
            <b>Vaani<span>AI</span></b>
            <small>VOICE FORM ASSISTANT</small>
          </div>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav>
          <a className="active">
            <LayoutDashboard size={18} /> Overview
          </a>
          <a>
            <FileText size={18} /> Applications
            <em>{items.length}</em>
          </a>
          <a><Languages size={18} /> Voice reviews</a>
          <a><ShieldCheck size={18} /> Privacy & security</a>
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">✦</div>
            <b>Need a hand?</b>
            <p>Review the workflow and application guidelines.</p>
            <button>View guide <ArrowUpRight size={14} /></button>
          </div>

          <div className="profile">
            <div className="avatar">AD</div>
            <div>
              <b>Admin user</b>
              <small>Workspace administrator</small>
            </div>
            <ChevronDown size={16} />
          </div>
        </div>
      </aside>

      {/* Main dashboard */}
      <main className="main">
        <header className="topbar">
          <button className="mobile-menu"><Menu /></button>

          <div className="crumb">
            Workspace <span>/</span> <b>Overview</b>
          </div>

          <div className="top-actions">
            <div className={`api-pill ${apiState === 'Connected' ? 'good' : ''}`}>
              <i /> {apiState}
            </div>
            <button className="icon-btn">
              <Bell size={18} /><i />
            </button>
            <div className="top-avatar">AD</div>
          </div>
        </header>

        <section className="content">

          {/* Welcome */}
          <div className="welcome-row">
            <div>
              <div className="eyebrow">MONDAY, 21 DECEMBER 2026</div>
              <h1>Good afternoon, Admin <span>✦</span></h1>
              <p>Here's what's happening with your applications today.</p>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button className="refresh" onClick={() => setShowAddForm(true)}>
                + Add Application
              </button>

              <button className="refresh" onClick={load} disabled={busy}>
                <RefreshCw size={15} className={busy ? 'spin' : ''} />
                Refresh data
              </button>
            </div>
          </div>

          {/* Kannada Voice Assistant */}
          <div className="table-card voice-panel" style={{ padding: '24px', marginBottom: '22px' }}>
            <div style={{ marginBottom: '18px' }}>
              <span style={{
                fontSize: '11px',
                fontWeight: '700',
                letterSpacing: '1.5px',
                color: '#64748b'
              }}>
                VAANIAI VOICE ASSISTANT
              </span>

              <h2 style={{ margin: '8px 0' }}>
                Kannada Voice Input 🎤
              </h2>

              <p style={{ color: '#64748b', fontSize: '14px' }}>
                Speak in Kannada. Your speech will appear as text below.
              </p>
            </div>

            <div style={{
              display: 'flex',
              gap: '12px',
              flexWrap: 'wrap',
              marginBottom: '18px'
            }}>
              {!listening ? (
                <button
                  className="refresh"
                  onClick={startRecording}
                  style={{ background: '#3157a4' }}
                >
                  <Mic size={17} /> Start Recording
                </button>
              ) : (
                <button
                  className="refresh voice-recording"
                  onClick={stopRecording}
                  style={{ background: '#dc4444' }}
                >
                  <Square size={15} /> Stop Recording
                </button>
              )}

              <button
                type="button"
                onClick={clearTranscript}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '10px 15px',
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  background: 'white',
                  cursor: 'pointer'
                }}
              >
                <Trash2 size={15} /> Clear
              </button>
            </div>

            <div style={{
              padding: '18px',
              minHeight: '110px',
              border: '1px solid #e2e8f0',
              borderRadius: '10px',
              background: '#f8fafc'
            }}>
              <div style={{
                fontSize: '12px',
                fontWeight: '700',
                color: '#64748b',
                marginBottom: '12px'
              }}>
                RECOGNIZED KANNADA TEXT
              </div>

              <p style={{
                fontSize: '17px',
                lineHeight: '1.8',
                color: '#172033',
                overflowWrap: 'anywhere'
              }}>
                {transcript || interim
                  ? <>{transcript}<span style={{ color: '#64748b' }}>{interim}</span></>
                  : 'Your Kannada speech will appear here...'}
              </p>
            </div>

            {listening && (
              <p style={{
                color: '#16a34a',
                fontSize: '13px',
                marginTop: '12px'
              }}>
                ● Listening... Speak in Kannada.
              </p>
            )}

            {voiceError && (
              <p style={{
                color: '#dc2626',
                fontSize: '13px',
                marginTop: '12px'
              }}>
                {voiceError}
              </p>
            )}

            <p style={{
              color: '#94a3b8',
              fontSize: '11px',
              marginTop: '14px'
            }}>
              Language: Kannada (kn-IN) · Browser speech recognition · Internet may be required
            </p>
          </div>

          {/* Kannada Translation Section */}
          <div className="table-card" style={{
            padding: '24px',
            marginBottom: '22px'
          }}>
            <h2 style={{ marginBottom: '10px' }}>
              <Languages size={20} /> Kannada to English Translation
            </h2>

            <p style={{ color: '#64748b', fontSize: '14px' }}>
              Convert your recognized Kannada speech into English.
            </p>

            <button
              className="refresh"
              onClick={translateTranscript}
              disabled={translating || !transcript.trim()}
              style={{ marginTop: '15px' }}
            >
              <Languages size={16} />
              {translating ? 'Translating...' : 'Translate to English'}
            </button>

            {translationError && (
              <p style={{ color: '#dc2626', marginTop: '15px' }}>
                {translationError}
              </p>
            )}

            {translatedText && (
              <div style={{
                marginTop: '20px',
                padding: '18px',
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                borderRadius: '10px'
              }}>
                <b style={{ color: '#15803d' }}>
                  ENGLISH TRANSLATION
                </b>

                <p style={{
                  fontSize: '17px',
                  lineHeight: '1.8',
                  color: '#172033',
                  marginTop: '10px'
                }}>
                  {translatedText}
                </p>
              </div>
            )}
          </div>

          {/* Add application form */}
          {showAddForm && (
            <div className="table-card" style={{ padding: '24px', marginBottom: '22px' }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '18px'
              }}>
                <h2>Add New Application</h2>
                <button
                  onClick={() => setShowAddForm(false)}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
                >
                  <X size={20} />
                </button>
              </div>

              <form
                onSubmit={addApplication}
                style={{ display: 'grid', gap: '14px', maxWidth: '500px' }}
              >
                <input
                  placeholder="Applicant Name"
                  value={newApplicant}
                  onChange={e => setNewApplicant(e.target.value)}
                  required
                  style={inputStyle}
                />

                <input
                  placeholder="Form Type"
                  value={newFormType}
                  onChange={e => setNewFormType(e.target.value)}
                  required
                  style={inputStyle}
                />

                <input
                  placeholder="Village"
                  value={newVillage}
                  onChange={e => setNewVillage(e.target.value)}
                  required
                  style={inputStyle}
                />

                <button className="refresh" type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Application'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  style={{
                    padding: '11px',
                    border: '1px solid #ddd',
                    borderRadius: '8px',
                    background: 'white',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
              </form>
            </div>
          )}

          {/* Privacy notice */}
          <div className="notice">
            <div className="notice-icon"><ShieldCheck size={19} /></div>
            <div>
              <b>Privacy-first application review</b>
              <p>
                Only access applicant information when required for verification.
                This dashboard currently uses sample records.
              </p>
            </div>
            <span className="notice-tag">SECURE WORKSPACE</span>
          </div>

          {/* Statistics */}
          <div className="section-head">
            <div>
              <h2>Application overview</h2>
              <p>A snapshot of submitted forms and review progress.</p>
            </div>
            <span className="period">All time <ChevronDown size={14} /></span>
          </div>

          <div className="stats-grid">
            <Stat icon={<FileText />} label="Total applications" value={stats.total} note="Across all form types" tone="blue" />
            <Stat icon={<Clock3 />} label="Pending" value={stats.pending} note="Waiting for review" tone="amber" />
            <Stat icon={<AlertCircle />} label="Needs review" value={stats.needs_review} note="Low-confidence fields" tone="violet" />
            <Stat icon={<CheckCircle2 />} label="Approved" value={stats.approved} note="Successfully reviewed" tone="green" />
          </div>

          {/* Applications */}
          <div className="section-head table-heading">
            <div>
              <h2>Recent applications</h2>
              <p>Review, verify and update incoming applications.</p>
            </div>

            <button
              className="outline-btn"
              onClick={() => {
                setFilter('All applications')
                setQuery('')
              }}
            >
              View all applications <ArrowUpRight size={15} />
            </button>
          </div>

          <div className="table-card">
            <div className="table-tools">
              <div className="search">
                <Search size={17} />
                <input
                  placeholder="Search name, ID or village..."
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                />
              </div>

              <select value={filter} onChange={e => setFilter(e.target.value)}>
                <option>All applications</option>
                <option>Pending</option>
                <option>Needs review</option>
                <option>Approved</option>
                <option>Rejected</option>
              </select>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>APPLICANT</th>
                    <th>FORM TYPE</th>
                    <th>SUBMITTED</th>
                    <th>AI CONFIDENCE</th>
                    <th>STATUS</th>
                    <th>ACTION</th>
                    <th>VIEW</th>
                  </tr>
                </thead>

                <tbody>
                  {visible.map(x => (
                    <tr key={x.id}>
                      <td>
                        <div className="person">
                          <div className="person-avatar">
                            {x.applicant.split(' ').map(n => n[0]).slice(0, 2).join('')}
                          </div>
                          <div>
                            <b>{x.applicant}</b>
                            <small>{x.id} · {x.village}</small>
                          </div>
                        </div>
                      </td>

                      <td>{x.form_type}</td>
                      <td>{x.submitted}</td>

                      <td>
                        <div className="confidence">
                          <div className="bar">
                            <i style={{ width: `${x.confidence}%` }} />
                          </div>
                          <b>{x.confidence}%</b>
                        </div>
                      </td>

                      <td><Status status={x.status} /></td>

                      <td>
                        <select
                          className="action-select"
                          value={x.status}
                          onChange={e => update(x.id, e.target.value)}
                        >
                          <option>Pending</option>
                          <option>Needs review</option>
                          <option>Approved</option>
                          <option>Rejected</option>
                        </select>
                      </td>

                      <td>
                        <button
                          onClick={() => setSelectedApplication(x)}
                          style={viewButtonStyle}
                        >
                          <Eye size={16} /> View
                        </button>
                      </td>
                    </tr>
                  ))}

                  {!visible.length && (
                    <tr>
                      <td colSpan="7" className="empty">
                        No applications match your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="table-footer">
              Showing <b>{visible.length}</b> of <b>{items.length}</b> applications
              <span>Kannada voice submissions</span>
            </div>
          </div>

          <footer>
            © 2026 VaaniAI · Kannada Voice Form Assistant
            <span>Built with privacy in mind</span>
          </footer>
        </section>
      </main>

      {/* Application details popup */}
      {selectedApplication && (
        <div onClick={() => setSelectedApplication(null)} style={overlayStyle}>
          <div onClick={e => e.stopPropagation()} style={modalStyle}>
            <div style={modalHeaderStyle}>
              <div>
                <small style={{ color: '#64748b' }}>APPLICATION INFORMATION</small>
                <h2>Application Details</h2>
              </div>

              <button
                onClick={() => setSelectedApplication(null)}
                style={closeButtonStyle}
              >
                <X size={20} />
              </button>
            </div>

            <div style={detailsGridStyle}>
              <Detail label="Application ID" value={selectedApplication.id} />
              <Detail label="Applicant Name" value={selectedApplication.applicant} />
              <Detail label="Form Type" value={selectedApplication.form_type} />
              <Detail label="Village" value={selectedApplication.village} />
              <Detail label="Submission Date" value={selectedApplication.submitted} />
              <Detail label="Language" value={selectedApplication.language} />
              <Detail label="AI Confidence" value={`${selectedApplication.confidence}%`} />
              <Detail label="Application Status" value={selectedApplication.status} />
            </div>

            <div style={modalFooterStyle}>
              <span>VaaniAI · Application Review</span>
              <button className="refresh" onClick={() => setSelectedApplication(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const inputStyle = {
  width: '100%',
  padding: '12px',
  border: '1px solid #ddd',
  borderRadius: '8px',
  fontSize: '14px',
  outline: 'none',
  boxSizing: 'border-box'
}

const viewButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '7px 10px',
  border: '1px solid #dbe3f0',
  borderRadius: '7px',
  background: '#fff',
  color: '#3157a4',
  cursor: 'pointer',
  fontSize: '12px',
  fontWeight: '600'
}

const overlayStyle = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(15, 23, 42, 0.55)',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  padding: '20px',
  zIndex: 2000
}

const modalStyle = {
  background: '#fff',
  width: '520px',
  maxWidth: '100%',
  borderRadius: '16px',
  padding: '26px',
  boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
  maxHeight: '90vh',
  overflowY: 'auto'
}

const modalHeaderStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  borderBottom: '1px solid #eee',
  paddingBottom: '18px',
  marginBottom: '20px'
}

const closeButtonStyle = {
  border: 'none',
  background: '#f1f5f9',
  borderRadius: '8px',
  padding: '8px',
  cursor: 'pointer'
}

const detailsGridStyle = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '18px'
}

const modalFooterStyle = {
  borderTop: '1px solid #eee',
  marginTop: '24px',
  paddingTop: '18px',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  fontSize: '12px',
  color: '#64748b'
}

function Detail({ label, value }) {
  return (
    <div style={{ background: '#f8fafc', borderRadius: '9px', padding: '13px' }}>
      <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '7px' }}>
        {label}
      </div>
      <div style={{
        fontSize: '14px',
        color: '#172033',
        fontWeight: '600',
        overflowWrap: 'anywhere'
      }}>
        {value || 'Not available'}
      </div>
    </div>
  )
}

function Stat({ icon, label, value, note, tone }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}>{icon}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-note">{note}</div>
    </div>
  )
}

function Status({ status }) {
  const cls = status.toLowerCase().replace(' ', '-')

  return (
    <span className={`status ${cls}`}>
      <i />{status}
    </span>
  )
}

export default App