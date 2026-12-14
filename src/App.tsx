import { useEffect, useMemo, useRef, useState } from 'react'
import { Activity, ArrowUpRight, AudioLines, Bell, Bot, ChevronDown, CircleHelp, Cloud, FileVideo, FolderOpen, Home, Layers3, Menu, MonitorPlay, MoreHorizontal, Play, Plus, Search, Settings2, ShieldCheck, Sparkles, Upload, WandSparkles, X, Trash2, RotateCcw, Download, Film, Send, Mic, Share2 } from 'lucide-react'
import { listMedia, saveMedia, updateMedia, removeMedia, type StoredMedia } from './lib/media'
import SocialStudio from './SocialStudio'

type Page = 'Home' | 'Create video' | 'Manual editor' | 'XTENS FILE' | 'Production history' | 'Social Studio' | 'Settings'
type Project = { id: string; title: string; prompt: string; format: string; duration: string; createdAt: number; status: 'Draft' | 'Queued' }
const nav: { label: Page; icon: typeof Home }[] = [
  { label: 'Home', icon: Home }, { label: 'Create video', icon: Plus }, { label: 'Manual editor', icon: Layers3 },
  { label: 'XTENS FILE', icon: FolderOpen }, { label: 'Production history', icon: Activity }, { label: 'Social Studio', icon: Share2 }, { label: 'Settings', icon: Settings2 }, 
]
const PROJECT_KEY = 'xtension-projects-v1'
function readProjects(): Project[] { try { return JSON.parse(localStorage.getItem(PROJECT_KEY) || '[]') as Project[] } catch { return [] } }
function formatSize(bytes: number) { if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB'; return (bytes / 1024 / 1024).toFixed(1) + ' MB' }
function Moby({ onClick, compact = false }: { onClick: () => void; compact?: boolean }) {
  return <button className={compact ? 'moby-orb compact' : 'moby-orb'} onClick={onClick} aria-label="Open Moby assistant"><span className="moby-glow" /><span className="moby-face"><i /><i /></span>{!compact && <span className="moby-tag">MOBY</span>}</button>
}
export default function App() {
  const [page, setPage] = useState<Page>('Home')
  const [prompt, setPrompt] = useState('')
  const [mobyOpen, setMobyOpen] = useState(false)
  const [mobyText, setMobyText] = useState('')
  const [mobyReply, setMobyReply] = useState('I can explain Xtension features and guide you through the current workspace. Live AI connection is not configured yet.')
  const [mobileNav, setMobileNav] = useState(false)
  const [format, setFormat] = useState('YouTube Shorts')
  const [duration, setDuration] = useState('60 seconds')
  const [toast, setToast] = useState('')
  const [projects, setProjects] = useState<Project[]>([])
  const [media, setMedia] = useState<StoredMedia[]>([])
  const [showDeleted, setShowDeleted] = useState(false)
  const [activeMedia, setActiveMedia] = useState<StoredMedia | null>(null)
  const [mediaUrl, setMediaUrl] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2800) }
  const refreshMedia = async () => { try { setMedia(await listMedia()) } catch { notify('Local file storage is unavailable in this browser.') } }
  useEffect(() => { setProjects(readProjects()); void refreshMedia() }, [])
  useEffect(() => { localStorage.setItem(PROJECT_KEY, JSON.stringify(projects)) }, [projects])
  useEffect(() => { if (mediaUrl) return () => URL.revokeObjectURL(mediaUrl) }, [mediaUrl])
  const visibleMedia = useMemo(() => media.filter(m => showDeleted ? m.deletedAt !== null : m.deletedAt === null).filter(m => m.name.toLowerCase().includes(searchTerm.toLowerCase())), [media, showDeleted, searchTerm])
  const createProject = () => {
    if (!prompt.trim()) { notify('Add a video idea before saving the brief.'); return }
    const project: Project = { id: crypto.randomUUID(), title: prompt.trim().split(/[.!?\n]/)[0].slice(0, 64) || 'Untitled project', prompt: prompt.trim(), format, duration, createdAt: Date.now(), status: 'Draft' }
    setProjects(current => [project, ...current]); setPrompt(''); setPage('Home')
    notify('Production brief saved on this device. Cloud generation is not connected yet.')
  }
  const importFiles = async (files: FileList | null) => {
    if (!files?.length) return
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('video/')) { notify(file.name + ' is not a recognized video file.'); continue }
      try { await saveMedia(file) } catch { notify('Could not store this file. Check available device storage.'); break }
    }
    await refreshMedia(); notify('Video imported into this browser’s local library.')
  }
  const openEditor = (item: StoredMedia) => {
    if (mediaUrl) URL.revokeObjectURL(mediaUrl)
    setActiveMedia(item); setMediaUrl(URL.createObjectURL(item.blob)); setPage('Manual editor')
  }
  const softDelete = async (item: StoredMedia) => { await updateMedia({ ...item, deletedAt: Date.now() }); await refreshMedia(); if (activeMedia?.id === item.id) { setActiveMedia(null); setMediaUrl('') } notify('Moved to Deleted files.') }
  const recover = async (item: StoredMedia) => { await updateMedia({ ...item, deletedAt: null }); await refreshMedia(); notify('File recovered to My files.') }
  const permanentlyDelete = async (item: StoredMedia) => { if (!window.confirm('Permanently delete ' + item.name + '? This cannot be undone.')) return; await removeMedia(item.id); await refreshMedia(); notify('File permanently deleted.') }
  const sendMoby = () => {
    const q = mobyText.trim().toLowerCase(); if (!q) return
    let answer = 'I can guide you through Xtension, but live AI reasoning and external app control are not connected in this preview.'
    if (q.includes('create') || q.includes('video')) answer = 'To start a video, open Create video, describe the topic and audience, choose a platform and duration, then save the production brief. Cloud generation will be connected in a later backend stage.'
    else if (q.includes('file') || q.includes('upload')) answer = 'Open XTENS FILE and use Upload to import a video from this device. The current library stores files in this browser only; it is not synced to cloud storage.'
    else if (q.includes('edit') || q.includes('capcut')) answer = 'Open Manual editor and import a video into the local library first. This preview supports video playback; multitrack editing tools and external CapCut control are not implemented yet.'
    else if (q.includes('privacy') || q.includes('screen')) answer = 'Screen access is off by default. This web preview cannot control other apps or read your whole device screen. Native integrations will require explicit platform permissions.'
    else if (q.includes('publish') || q.includes('post')) answer = 'Publishing is not connected. Xtension will use authorized platform APIs where available and ask you to approve posts; it will never need your social account password.'
    setMobyReply(answer); setMobyText('')
  }

  return <div className="app-shell">
    <aside className={mobileNav ? 'sidebar show' : 'sidebar'}>
      <div className="brand"><div className="brand-mark">X</div><div><strong>XTENSION</strong><small>BY VELOCITY</small></div><button className="icon-btn mobile-close" onClick={() => setMobileNav(false)}><X size={18}/></button></div>
      <button className="workspace-switch"><span className="workspace-dot">D</span><span><b>Personal workspace</b><small>Local preview</small></span><ChevronDown size={15}/></button>
      <div className="nav-label">WORKSPACE</div>
      <nav>{nav.map(item => { const Icon = item.icon; return <button key={item.label} className={page === item.label ? 'nav-item active' : 'nav-item'} onClick={() => { setPage(item.label); setMobileNav(false) }}><Icon size={18}/><span>{item.label}</span>{item.label === 'XTENS FILE' && <span className="nav-count">{media.filter(m=>m.deletedAt===null).length}</span>}</button> })}</nav>
      <div className="sidebar-bottom"><div className="cloud-card"><div className="cloud-icon"><Cloud size={17}/></div><div><b>Local workspace</b><small>Cloud backend not connected</small></div><span className="status-dot"/></div><button className="help-link" onClick={() => setMobyOpen(true)}><CircleHelp size={16}/> Help with Xtension</button><div className="profile-row"><div className="avatar">D</div><div><b>Creator account</b><small>Device-only preview</small></div><MoreHorizontal size={18}/></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><button className="icon-btn menu-btn" onClick={() => setMobileNav(true)}><Menu size={20}/></button><div className="breadcrumbs"><span>Workspace</span><span className="crumb-sep">/</span><b>{page}</b></div><div className="top-actions"><label className="search-wrap"><Search size={15}/><input aria-label="Search files" placeholder="Search files" value={searchTerm} onChange={e=>setSearchTerm(e.target.value)}/></label><button className="icon-btn" onClick={() => notify('Notifications will be available when cloud jobs are connected.')}><Bell size={18}/></button><div className="top-avatar">D</div></div></header>
      {page === 'Home' && <div className="page-content">
        <section className="welcome-row"><div><div className="eyebrow"><span className="live-dot"/> YOUR CREATIVE WORKSPACE</div><h1>Make something <em>remarkable.</em></h1><p>Plan, produce and refine videos with AI — all in one workspace.</p></div><button className="primary-btn" onClick={() => setPage('Create video')}><Plus size={17}/> New project</button></section>
        <section className="hero-card"><div className="hero-copy"><div className="hero-kicker"><Sparkles size={15}/> AI VIDEO PRODUCTION</div><h2>Your idea.<br/>A complete video.</h2><p>Turn a simple brief into a structured production workflow, from script and scenes to final review.</p><button className="light-btn" onClick={() => setPage('Create video')}>Start creating <ArrowUpRight size={16}/></button></div><div className="hero-art"><div className="art-ring ring-one"/><div className="art-ring ring-two"/><div className="play-tile"><Play size={32} fill="currentColor"/></div><div className="floating-chip chip-top"><AudioLines size={15}/> Voice & narration</div><div className="floating-chip chip-bottom"><WandSparkles size={15}/> AI-assisted editing</div></div></section>
        <section className="section-heading"><div><h3>Start with a workflow</h3><p>Choose how you want to work today.</p></div></section>
        <div className="workflow-grid"><button className="workflow-card" onClick={() => setPage('Create video')}><div className="workflow-icon purple"><WandSparkles size={20}/></div><b>AI video creation</b><span>Save a production brief and plan your next video.</span></button><button className="workflow-card" onClick={() => setPage('Manual editor')}><div className="workflow-icon red"><Layers3 size={20}/></div><b>Manual editing</b><span>Preview imported videos in the editing workspace.</span></button><button className="workflow-card" onClick={() => setPage('XTENS FILE')}><div className="workflow-icon blue"><FolderOpen size={20}/></div><b>Open your files</b><span>Manage videos stored in this browser.</span></button></div>
        <section className="section-heading recent-heading"><div><h3>Recent projects</h3><p>Your saved production briefs.</p></div><button className="text-btn" onClick={() => setPage('Production history')}>View history <ArrowUpRight size={14}/></button></section>
        {projects.length ? <div className="project-list">{projects.slice(0,4).map(p=><button className="project-row" key={p.id} onClick={()=>{setPrompt(p.prompt);setFormat(p.format);setDuration(p.duration);setPage('Create video')}}><div className="project-thumb"><FileVideo size={19}/></div><div className="project-info"><b>{p.title}</b><small>{p.format} · {p.duration} · {new Date(p.createdAt).toLocaleDateString()}</small></div><span className="draft-pill">Draft</span></button>)}</div> : <div className="empty-projects"><div className="empty-icon"><FileVideo size={22}/></div><b>No projects yet</b><span>Your saved production briefs will appear here.</span><button className="outline-btn" onClick={() => setPage('Create video')}>Create your first brief</button></div>}
      </div>}
      {page === 'Create video' && <div className="page-content narrow"><div className="eyebrow"><Sparkles size={14}/> NEW PRODUCTION</div><h1>Create a video</h1><p className="page-lead">Describe your idea and save a production brief. Actual AI generation is not connected yet.</p><div className="create-panel"><label htmlFor="video-prompt">YOUR VIDEO IDEA</label><textarea id="video-prompt" value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Describe your video, topic, audience, tone, visual style and anything else that matters..." /><div className="prompt-footer"><span>{prompt.length} characters</span><button className="subtle-btn" onClick={() => setMobyOpen(true)}><Bot size={15}/> Ask Moby to help</button></div><div className="form-row"><div><label>PLATFORM / FORMAT</label><select value={format} onChange={e => setFormat(e.target.value)}><option>YouTube Shorts</option><option>YouTube long-form</option><option>TikTok</option><option>Instagram Reels</option><option>Multi-platform</option><option>Custom format</option></select></div><div><label>DURATION</label><select value={duration} onChange={e => setDuration(e.target.value)}><option>30 seconds</option><option>60 seconds</option><option>90 seconds</option><option>5 minutes</option><option>10 minutes</option><option>30 minutes</option><option>1 hour</option><option>Custom duration</option></select></div></div><button className="primary-btn full" onClick={createProject}><Plus size={17}/> Save production brief</button><p className="fine-print"><ShieldCheck size={14}/> Saving a brief does not start cloud rendering or publish anything.</p></div></div>}
      {page === 'Manual editor' && <div className="page-content"><div className="eyebrow">EDITING WORKSPACE</div><h1>Manual Edit Studio</h1><p className="page-lead">Import and preview local video files. Full timeline editing and cloud project sync are not implemented yet.</p><div className="editor-shell"><div className="preview-area">{mediaUrl && activeMedia ? <video className="video-preview" src={mediaUrl} controls playsInline /> : <div className="preview-placeholder"><MonitorPlay size={34}/><span>Video preview</span><small>Import a video from XTENS FILE to preview it here</small><button className="outline-btn" onClick={()=>setPage('XTENS FILE')}>Open XTENS FILE</button></div>}</div><div className="timeline-head"><b>{activeMedia?.name || 'Timeline'}</b><div><button className="icon-btn" onClick={()=>{setActiveMedia(null);setMediaUrl('')}} title="Clear preview"><X size={15}/></button></div></div>{['Video','Narration','Music & SFX','Captions'].map((track,i)=><div className="track-row" key={track}><span>{track}</span><div className={'track-lane lane-'+i}>{i===0 && <small>{activeMedia ? activeMedia.name : 'Import a video to preview'}</small>}</div></div>)}</div></div>}
      {page === 'XTENS FILE' && <div className="page-content"><div className="section-heading"><div><h1>XTENS FILE</h1><p>Local browser library. Files are not uploaded to a cloud account.</p></div><button className="primary-btn" onClick={()=>fileInput.current?.click()}><Upload size={16}/> Import video</button><input ref={fileInput} type="file" accept="video/*" multiple hidden onChange={e=>void importFiles(e.target.files)}/></div><div className="library-tabs"><button className={!showDeleted?'selected':''} onClick={()=>setShowDeleted(false)}>My files <span>{media.filter(m=>m.deletedAt===null).length}</span></button><button className={showDeleted?'selected':''} onClick={()=>setShowDeleted(true)}>Deleted files <span>{media.filter(m=>m.deletedAt!==null).length}</span></button></div>{visibleMedia.length ? <div className="media-list">{visibleMedia.map(item=><div className="media-row" key={item.id}><div className="media-thumb"><Film size={21}/></div><div className="media-info"><b>{item.name}</b><small>{formatSize(item.size)} · {new Date(item.createdAt).toLocaleString()}</small></div>{showDeleted ? <><button className="icon-btn" title="Recover" onClick={()=>void recover(item)}><RotateCcw size={17}/></button><button className="icon-btn danger" title="Delete permanently" onClick={()=>void permanentlyDelete(item)}><Trash2 size={17}/></button></> : <><button className="outline-btn compact-btn" onClick={()=>openEditor(item)}>Open in editor</button><button className="icon-btn danger" title="Move to deleted files" onClick={()=>void softDelete(item)}><Trash2 size={17}/></button></>}</div>)}</div> : <div className="empty-projects tall"><div className="empty-icon"><FolderOpen size={23}/></div><b>{showDeleted?'No deleted files':'Your library is empty'}</b><span>{showDeleted?'Deleted items will appear here.':'Import a video to store it in this browser and preview it in the editor.'}</span>{!showDeleted && <button className="outline-btn" onClick={()=>fileInput.current?.click()}>Import your first video</button>}</div>}</div>}
      {page === 'Production history' && <div className="page-content"><h1>Production history</h1><p className="page-lead">Saved briefs on this device. Cloud production jobs will appear after the backend is connected.</p>{projects.length ? <div className="project-list">{projects.map(p=><div className="project-row" key={p.id}><div className="project-thumb"><Activity size={19}/></div><div className="project-info"><b>{p.title}</b><small>{p.format} · {p.duration} · {new Date(p.createdAt).toLocaleString()}</small></div><span className="draft-pill">Draft</span></div>)}</div> : <div className="empty-projects tall"><div className="empty-icon"><Activity size={23}/></div><b>No production activity</b><span>Saved production briefs will appear here.</span></div>}</div>}
      {page === 'Social Studio' && <SocialStudio notify={notify} />}
      {page === 'Settings' && <div className="page-content narrow"><h1>Settings</h1><p className="page-lead">Manage Moby and workspace permissions. This web preview does not request device-wide access.</p><div className="settings-card"><div className="settings-row"><div><b>Moby assistant</b><small>Floating companion and contextual help.</small></div><button className="outline-btn" onClick={() => setMobyOpen(true)}>Open Moby</button></div><div className="settings-row"><div><b>AI provider</b><small>Gemini is the planned default for Moby and creative workflows. The provider is not connected yet; API credentials must remain server-side.</small></div><span className="settings-off">Gemini · planned</span></div><div className="settings-row"><div><b>Screen access</b><small>Native screen awareness requires a separate app and explicit OS permission.</small></div><span className="settings-off">Off</span></div><div className="settings-row"><div><b>Cloud production</b><small>Remote rendering and background jobs.</small></div><span className="settings-off">Not connected</span></div><div className="settings-row"><div><b>Social accounts</b><small>OAuth publishing integrations are not connected.</small></div><span className="settings-off">None connected</span></div><div className="settings-row"><div><b>Local data</b><small>Video files are stored in this browser's IndexedDB.</small></div><button className="outline-btn" onClick={()=>notify('Browser data is stored locally. Export and cloud backup are planned.')}>Storage info</button></div></div></div>}
      <footer className="footer"><span>XTENSION <i>BY VELOCITY</i></span><span>Development preview · v0.3.0</span></footer>
    </main>
    <Moby compact onClick={() => setMobyOpen(!mobyOpen)}/>
    {mobyOpen && <div className="moby-panel"><div className="moby-panel-head"><div className="moby-mini"><span className="moby-face"><i/><i/></span></div><div><b>Moby</b><small>Contextual assistant preview</small></div><button className="icon-btn" onClick={() => setMobyOpen(false)}><X size={17}/></button></div><div className="moby-message"><span className="moby-label">MOBY</span><p>{mobyReply}</p><small>Local guided help · No AI service connected</small></div><div className="moby-input"><input value={mobyText} onChange={e=>setMobyText(e.target.value)} placeholder="Ask about Xtension..." onKeyDown={e=>{if(e.key==='Enter')sendMoby()}}/><button onClick={sendMoby} aria-label="Send message"><Send size={16}/></button></div></div>}
    {toast && <div className="toast">{toast}</div>}
  </div>
}
