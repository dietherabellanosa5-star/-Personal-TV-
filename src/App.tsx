import { useState } from 'react'
import { Activity, ArrowDown, ArrowUpRight, AudioLines, Bell, Bot, Check, ChevronDown, CircleHelp, Clapperboard, Cloud, FileVideo, FolderOpen, Gauge, Home, Layers3, Menu, Mic, MonitorPlay, MoreHorizontal, Play, Plus, Search, Settings2, ShieldCheck, Sparkles, Upload, WandSparkles, X } from 'lucide-react'

type Page = 'Home' | 'Create video' | 'Manual editor' | 'XTENS FILE' | 'Production history' | 'Settings'
const nav: { label: Page; icon: typeof Home }[] = [
  { label: 'Home', icon: Home }, { label: 'Create video', icon: Plus }, { label: 'Manual editor', icon: Layers3 },
  { label: 'XTENS FILE', icon: FolderOpen }, { label: 'Production history', icon: Activity }, { label: 'Settings', icon: Settings2 },
]

function Moby({ onClick, compact = false }: { onClick: () => void; compact?: boolean }) {
  return <button className={compact ? 'moby-orb compact' : 'moby-orb'} onClick={onClick} aria-label="Talk to Moby">
    <span className="moby-glow" /><span className="moby-face"><i /><i /></span>
    {!compact && <span className="moby-tag">MOBY</span>}
  </button>
}

export default function App() {
  const [page, setPage] = useState<Page>('Home')
  const [prompt, setPrompt] = useState('')
  const [mobyOpen, setMobyOpen] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const [format, setFormat] = useState('YouTube Shorts')
  const [duration, setDuration] = useState('60 seconds')
  const [toast, setToast] = useState('')

  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2600) }
  const startCreation = () => {
    if (!prompt.trim()) { notify('Describe the video you want to create first.'); return }
    notify('Creation workflow UI is ready. Connect the production backend to generate a video.')
  }

  return <div className="app-shell">
    <aside className={mobileNav ? 'sidebar show' : 'sidebar'}>
      <div className="brand"><div className="brand-mark">X</div><div><strong>XTENSION</strong><small>BY VELOCITY</small></div><button className="icon-btn mobile-close" onClick={() => setMobileNav(false)}><X size={18}/></button></div>
      <button className="workspace-switch"><span className="workspace-dot">D</span><span><b>Personal workspace</b><small>Free workspace</small></span><ChevronDown size={15}/></button>
      <div className="nav-label">WORKSPACE</div>
      <nav>{nav.map(item => { const Icon = item.icon; return <button key={item.label} className={page === item.label ? 'nav-item active' : 'nav-item'} onClick={() => { setPage(item.label); setMobileNav(false) }}><Icon size={18}/><span>{item.label}</span>{item.label === 'XTENS FILE' && <span className="nav-count">0</span>}</button> })}</nav>
      <div className="sidebar-bottom"><div className="cloud-card"><div className="cloud-icon"><Cloud size={17}/></div><div><b>Cloud workspace</b><small>Ready to connect</small></div><span className="status-dot"/></div><button className="help-link" onClick={() => setMobyOpen(true)}><CircleHelp size={16}/> Help with Xtension</button><div className="profile-row"><div className="avatar">D</div><div><b>Creator account</b><small>Velocity workspace</small></div><MoreHorizontal size={18}/></div></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><button className="icon-btn menu-btn" onClick={() => setMobileNav(true)}><Menu size={20}/></button><div className="breadcrumbs"><span>Workspace</span><span className="crumb-sep">/</span><b>{page}</b></div><div className="top-actions"><button className="icon-btn search-btn" onClick={() => notify('Search will be connected to your projects.')}><Search size={18}/></button><button className="icon-btn" onClick={() => notify('No new notifications.')}><Bell size={18}/></button><div className="top-avatar">D</div></div></header>

      {page === 'Home' && <div className="page-content">
        <section className="welcome-row"><div><div className="eyebrow"><span className="live-dot"/> YOUR CREATIVE WORKSPACE</div><h1>Make something <em>remarkable.</em></h1><p>Plan, produce and refine videos with AI — all in one workspace.</p></div><button className="primary-btn" onClick={() => setPage('Create video')}><Plus size={17}/> New project</button></section>
        <section className="hero-card"><div className="hero-copy"><div className="hero-kicker"><Sparkles size={15}/> AI VIDEO PRODUCTION</div><h2>Your idea.<br/>A complete video.</h2><p>Turn a simple brief into a structured production workflow, from script and scenes to final review.</p><button className="light-btn" onClick={() => setPage('Create video')}>Start creating <ArrowUpRight size={16}/></button></div><div className="hero-art"><div className="art-ring ring-one"/><div className="art-ring ring-two"/><div className="play-tile"><Play size={32} fill="currentColor"/></div><div className="floating-chip chip-top"><AudioLines size={15}/> Voice & narration</div><div className="floating-chip chip-bottom"><WandSparkles size={15}/> AI-assisted editing</div></div></section>
        <section className="section-heading"><div><h3>Start with a workflow</h3><p>Choose how you want to work today.</p></div><button className="text-btn" onClick={() => setPage('Create video')}>View all <ArrowUpRight size={14}/></button></section>
        <div className="workflow-grid"><button className="workflow-card" onClick={() => setPage('Create video')}><div className="workflow-icon purple"><WandSparkles size={20}/></div><b>AI video creation</b><span>Build a video from a prompt, idea or brief.</span><ArrowUpRight className="workflow-arrow" size={17}/></button><button className="workflow-card" onClick={() => setPage('Manual editor')}><div className="workflow-icon red"><Layers3 size={20}/></div><b>Manual editing</b><span>Work with tracks, captions, audio and effects.</span><ArrowUpRight className="workflow-arrow" size={17}/></button><button className="workflow-card" onClick={() => setPage('XTENS FILE')}><div className="workflow-icon blue"><FolderOpen size={20}/></div><b>Open your files</b><span>Find projects, exports and previous versions.</span><ArrowUpRight className="workflow-arrow" size={17}/></button></div>
        <section className="section-heading recent-heading"><div><h3>Recent projects</h3><p>Your latest work will appear here.</p></div><button className="text-btn" onClick={() => setPage('XTENS FILE')}>Open library <ArrowUpRight size={14}/></button></section>
        <div className="empty-projects"><div className="empty-icon"><FileVideo size={22}/></div><b>No projects yet</b><span>Your creations will show up here once you start a project.</span><button className="outline-btn" onClick={() => setPage('Create video')}>Create your first video</button></div>
      </div>}

      {page === 'Create video' && <div className="page-content narrow"><div className="eyebrow"><Sparkles size={14}/> NEW PRODUCTION</div><h1>Create a video</h1><p className="page-lead">Tell Xtension what you want to make. Moby can help shape the brief before production begins.</p><div className="create-panel"><label htmlFor="video-prompt">YOUR VIDEO IDEA</label><textarea id="video-prompt" value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Describe your video, topic, audience, tone, visual style and anything else that matters..." /><div className="prompt-footer"><span>{prompt.length} characters</span><button className="subtle-btn" onClick={() => setMobyOpen(true)}><Bot size={15}/> Ask Moby to help</button></div><div className="form-row"><div><label>PLATFORM / FORMAT</label><select value={format} onChange={e => setFormat(e.target.value)}><option>YouTube Shorts</option><option>YouTube long-form</option><option>TikTok</option><option>Instagram Reels</option><option>Multi-platform</option><option>Custom format</option></select></div><div><label>DURATION</label><select value={duration} onChange={e => setDuration(e.target.value)}><option>30 seconds</option><option>60 seconds</option><option>90 seconds</option><option>5 minutes</option><option>10 minutes</option><option>30 minutes</option><option>1 hour</option><option>Custom duration</option></select></div></div><button className="primary-btn full" onClick={startCreation}><Sparkles size={17}/> Prepare production brief</button><p className="fine-print"><ShieldCheck size={14}/> Nothing is published without your approval.</p></div></div>}

      {page === 'Manual editor' && <div className="page-content"><div className="eyebrow">EDITING WORKSPACE</div><h1>Manual Edit Studio</h1><p className="page-lead">A professional editing workspace with a preview, timeline and layered tracks.</p><div className="editor-shell"><div className="preview-area"><div className="preview-placeholder"><MonitorPlay size={34}/><span>Video preview</span><small>Import a project to begin editing</small></div><div className="preview-controls"><span>00:00:00:00</span><button className="icon-btn"><Play size={16}/></button><span>00:00:00:00</span></div></div><div className="timeline-head"><b>Timeline</b><div><button className="icon-btn"><ArrowDown size={15}/></button><button className="icon-btn"><Plus size={15}/></button></div></div>{['Video','Narration','Music & SFX','Captions'].map((track,i)=><div className="track-row" key={track}><span>{track}</span><div className={'track-lane lane-'+i}>{i===0 && <small>Drop video clips here</small>}</div></div>)}</div></div>}

      {page === 'XTENS FILE' && <div className="page-content"><div className="section-heading"><div><h1>XTENS FILE</h1><p>Your cloud video library and project versions.</p></div><button className="primary-btn" onClick={() => notify('Cloud upload will be enabled after storage is connected.')}><Upload size={16}/> Upload</button></div><div className="library-tabs"><button className="selected">My files <span>0</span></button><button>Deleted files <span>0</span></button></div><div className="empty-projects tall"><div className="empty-icon"><FolderOpen size={23}/></div><b>Your library is empty</b><span>Finished videos and editable projects will be stored here.</span></div></div>}

      {page === 'Production history' && <div className="page-content"><h1>Production history</h1><p className="page-lead">Follow every production job, from the first brief to quality review and export.</p><div className="empty-projects tall"><div className="empty-icon"><Activity size={23}/></div><b>No production activity</b><span>Your production jobs and their status will appear here.</span></div></div>}

      {page === 'Settings' && <div className="page-content narrow"><h1>Settings</h1><p className="page-lead">Manage your Xtension workspace and Moby preferences.</p><div className="settings-card"><div className="settings-row"><div><b>Moby assistant</b><small>Floating companion and contextual help.</small></div><button className="outline-btn" onClick={() => setMobyOpen(true)}>Configure</button></div><div className="settings-row"><div><b>Screen access</b><small>Optional, platform-dependent permission. Off by default.</small></div><span className="settings-off">Not connected</span></div><div className="settings-row"><div><b>Cloud production</b><small>Remote rendering and background jobs.</small></div><span className="settings-off">Backend not connected</span></div><div className="settings-row"><div><b>Connected social accounts</b><small>Authorize publishing through supported platform integrations.</small></div><span className="settings-off">None connected</span></div></div></div>}
      <footer className="footer"><span>XTENSION <i>BY VELOCITY</i></span><span>Workspace preview · v0.1.0</span></footer>
    </main>

    <Moby compact onClick={() => setMobyOpen(!mobyOpen)}/>
    {mobyOpen && <div className="moby-panel"><div className="moby-panel-head"><div className="moby-mini"><span className="moby-face"><i/><i/></span></div><div><b>Moby</b><small>Your Xtension companion</small></div><button className="icon-btn" onClick={() => setMobyOpen(false)}><X size={17}/></button></div><div className="moby-message"><span className="moby-label">MOBY</span><p>I'm here. I can help you plan a video, understand this workspace or work through an editing question.</p><small>Assistant preview — AI service not connected yet.</small></div><div className="moby-suggestions"><button onClick={() => {setPage('Create video');setMobyOpen(false)}}>Help me create a video</button><button onClick={() => notify('Contextual guidance is being prepared.')}>Explain this screen</button></div><div className="moby-input"><input placeholder="Ask Moby anything..." onKeyDown={e => {if(e.key==='Enter') notify('Connect the Moby AI service to send messages.')}}/><button onClick={() => notify('Connect the Moby AI service to send messages.')}><ArrowUpRight size={17}/></button></div></div>}
    {toast && <div className="toast">{toast}</div>}
  </div>
}