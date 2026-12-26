import { useEffect, useMemo, useRef, useState } from 'react'
import { Activity, ArrowUpRight, AudioLines, Bell, Bot, ChevronDown, CircleHelp, Cloud, FileVideo, FolderOpen, Home, Layers3, Menu, MonitorPlay, MoreHorizontal, Play, Plus, Search, Settings2, ShieldCheck, Sparkles, Upload, WandSparkles, X, Trash2, RotateCcw, Download, Film, Send, Mic, Share2 } from 'lucide-react'
import SocialStudio from './SocialStudio'
import AuthScreen from './AuthScreen'
import { supabase, supabaseConfigured } from './lib/supabase'
import { loadProjects, saveProject, listCloudMedia, uploadCloudMedia, downloadCloudMedia, setCloudMediaDeleted, permanentlyDeleteCloudMedia, cloudErrorMessage, type CloudProject, type CloudMedia } from './lib/cloud'
import type { Session } from '@supabase/supabase-js'

type Page = 'Home' | 'Create video' | 'Manual editor' | 'XTENS FILE' | 'Production history' | 'Social Studio' | 'Settings'
type Project = CloudProject
const nav: { label: Page; icon: typeof Home }[] = [
  { label: 'Home', icon: Home }, { label: 'Create video', icon: Plus }, { label: 'Manual editor', icon: Layers3 },
  { label: 'XTENS FILE', icon: FolderOpen }, { label: 'Production history', icon: Activity }, { label: 'Social Studio', icon: Share2 }, { label: 'Settings', icon: Settings2 }, 
]
function formatSize(bytes: number) { if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB'; return (bytes / 1024 / 1024).toFixed(1) + ' MB' }
function Moby({ onClick, compact = false }: { onClick: () => void; compact?: boolean }) {
  return <button className={compact ? 'moby-orb compact' : 'moby-orb'} onClick={onClick} aria-label="Open Moby assistant"><span className="moby-glow" /><span className="moby-face"><i /><i /></span>{!compact && <span className="moby-tag">MOBY</span>}</button>
}
function Workspace({ userEmail, onSignOut }: { userEmail: string; onSignOut: () => void }) {
  const [page, setPage] = useState<Page>('Home')
  const [prompt, setPrompt] = useState('')
  const [mobyOpen, setMobyOpen] = useState(false)
  const [mobyText, setMobyText] = useState('')
  const [mobyReply, setMobyReply] = useState('I’m Moby. Ask me about planning, production, editing, or using Xtension.')
  const [mobyMessages, setMobyMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([])
  const [mobyBusy, setMobyBusy] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const [format, setFormat] = useState('YouTube Shorts')
  const [duration, setDuration] = useState('5 seconds')
  const [generationBusy, setGenerationBusy] = useState(false)
  const [generationStatus, setGenerationStatus] = useState('')
  const [generationJobId, setGenerationJobId] = useState('')
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState('')
  const [toast, setToast] = useState('')
  const [projects, setProjects] = useState<Project[]>([])
  const [media, setMedia] = useState<CloudMedia[]>([])
  const [showDeleted, setShowDeleted] = useState(false)
  const [activeMedia, setActiveMedia] = useState<CloudMedia | null>(null)
  const [mediaUrl, setMediaUrl] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2800) }
  const refreshMedia = async () => { try { setMedia(await listCloudMedia()) } catch (error) { notify(cloudErrorMessage(error, 'Could not load your cloud files.')) } }
  useEffect(() => { void (async () => { try { setProjects(await loadProjects()); await refreshMedia() } catch (error) { notify(cloudErrorMessage(error, 'Could not load your cloud workspace.')) } })() }, [])
  useEffect(() => { if (mediaUrl) return () => URL.revokeObjectURL(mediaUrl) }, [mediaUrl])
  const visibleMedia = useMemo(() => media.filter(m => showDeleted ? m.deletedAt !== null : m.deletedAt === null).filter(m => m.name.toLowerCase().includes(searchTerm.toLowerCase())), [media, showDeleted, searchTerm])
  const createProject = () => {
    if (!prompt.trim()) { notify('Add a video idea before saving the brief.'); return }
    const project: Project = { id: crypto.randomUUID(), title: prompt.trim().split(/[.!?\\n]/)[0].slice(0, 64) || 'Untitled project', prompt: prompt.trim(), format, duration, createdAt: Date.now(), status: 'Draft' }
    void (async () => { try { await saveProject(project); setProjects(current => [project, ...current]); setPrompt(''); setPage('Home'); notify('Production brief saved to your cloud account.') } catch (error) { notify(cloudErrorMessage(error, 'Could not save this project to the cloud.')) } })()
  }
  const generateVideo = async () => {
    if (!prompt.trim()) { notify('Describe the video before generating.'); return }
    if (generationBusy) return
    setGenerationBusy(true)
    setGeneratedVideoUrl('')
    setGenerationJobId('')
    setGenerationStatus('Starting secure video generation…')
    try {
      if (!supabase) throw new Error('Secure sign-in is unavailable. Refresh and sign in again.')
      const { data } = await supabase.auth.getSession()
      const accessToken = data.session?.access_token
      if (!accessToken) throw new Error('Your session expired. Sign in again.')
      const seconds = Number.parseInt(duration, 10)
      const aspectRatio = ['YouTube Shorts', 'TikTok', 'Instagram Reels'].includes(format) ? '9:16' : '16:9'
      const started = await fetch('/api/video/generate', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + accessToken },
        body: JSON.stringify({ prompt: prompt.trim(), duration: seconds, aspectRatio })
      })
      const startData = await started.json().catch(() => ({}))
      if (!started.ok) throw new Error(startData.error || 'Could not start video generation.')
      const requestId = String(startData.requestId || '')
      if (!requestId) throw new Error('The video provider did not return a generation ID.')
      setGenerationJobId(requestId)
      setGenerationStatus('Generation queued. Preparing your video…')
      for (let attempt = 0; attempt < 180; attempt++) {
        await new Promise(resolve => window.setTimeout(resolve, 4000))
        const checked = await fetch('/api/video/status?requestId=' + encodeURIComponent(requestId), {
          headers: { authorization: 'Bearer ' + accessToken }
        })
        const statusData = await checked.json().catch(() => ({}))
        if (!checked.ok) throw new Error(statusData.error || 'Could not check generation progress.')
        if (statusData.status === 'COMPLETED' && statusData.videoUrl) {
          setGeneratedVideoUrl(statusData.videoUrl)
          setGenerationStatus('Your video is ready.')
          notify('Video generated successfully.')
          return
        }
        if (statusData.status === 'FAILED') throw new Error(statusData.error || 'Video generation failed.')
        setGenerationStatus(statusData.status === 'IN_QUEUE' ? 'Waiting in the generation queue…' : 'Rendering your video…')
      }
      throw new Error('This generation is taking longer than expected. Your job ID is ' + requestId + '. Reopen this page and check again later.')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Video generation failed.'
      setGenerationStatus(message)
      notify(message)
    } finally {
      setGenerationBusy(false)
    }
  }
  const importFiles = async (files: FileList | null) => {
    if (!files?.length) return
    let uploaded = 0
    for (const file of Array.from(files)) {
      try { await uploadCloudMedia(file); uploaded++ } catch (error) { notify(cloudErrorMessage(error, 'Could not upload this file.')); break }
    }
    await refreshMedia()
    if (uploaded) notify(uploaded + ' video file(s) uploaded to your private cloud library.')
  }
  const downloadFile = async (item: CloudMedia) => {
    try {
      const blob = await downloadCloudMedia(item.storagePath)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url; link.download = item.name; document.body.appendChild(link); link.click(); link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) { notify(cloudErrorMessage(error, 'Could not download this file.')) }
  }
  const openEditor = async (item: CloudMedia) => {
    try { if (mediaUrl) URL.revokeObjectURL(mediaUrl); const blob = await downloadCloudMedia(item.storagePath); setActiveMedia(item); setMediaUrl(URL.createObjectURL(blob)); setPage('Manual editor') }
    catch (error) { notify(cloudErrorMessage(error, 'Could not download this cloud file.')) }
  }
  const softDelete = async (item: CloudMedia) => {
    try { await setCloudMediaDeleted(item, true); await refreshMedia(); if (activeMedia?.id === item.id) { setActiveMedia(null); setMediaUrl('') } notify('Moved to Deleted files in your cloud library.') }
    catch (error) { notify(cloudErrorMessage(error, 'Could not update this file.')) }
  }
  const recover = async (item: CloudMedia) => {
    try { await setCloudMediaDeleted(item, false); await refreshMedia(); notify('File recovered to My files.') }
    catch (error) { notify(cloudErrorMessage(error, 'Could not recover this file.')) }
  }
  const permanentlyDelete = async (item: CloudMedia) => {
    if (!window.confirm('Permanently delete ' + item.name + '? This cannot be undone.')) return
    try { await permanentlyDeleteCloudMedia(item); await refreshMedia(); notify('File permanently deleted from cloud storage.') }
    catch (error) { notify(cloudErrorMessage(error, 'Could not delete this file.')) }
  }
  const sendMoby = async () => {
    const message = mobyText.trim()
    if (!message || mobyBusy) return
    const conversation = [...mobyMessages, { role: 'user' as const, content: message }]
    setMobyMessages(conversation)
    setMobyBusy(true)
    setMobyReply('Moby is thinking…')
    try {
      if (!supabase) throw new Error('Secure sign-in is unavailable. Refresh and sign in again.')
      const { data } = await supabase.auth.getSession()
      const accessToken = data.session?.access_token
      if (!accessToken) throw new Error('Your session expired. Sign in again.')
      const response = await fetch('/api/moby', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + accessToken },
        body: JSON.stringify({ messages: conversation, page })
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(payload.error || 'Moby could not answer. Try again.')
      if (typeof payload.reply !== 'string' || !payload.reply.trim()) throw new Error('Moby returned an empty response. Try again.')
      setMobyReply(payload.reply.trim())
      setMobyMessages(current => [...current, { role: 'assistant', content: payload.reply.trim() }])
      setMobyText('')
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Moby could not connect. Please try again.'
      setMobyReply(errorMessage)
      setMobyMessages(current => [...current, { role: 'assistant', content: errorMessage }])
    } finally {
      setMobyBusy(false)
    }
  }

  return <div className="app-shell">
    <aside className={mobileNav ? 'sidebar show' : 'sidebar'}>
      <div className="brand"><div className="brand-mark"><img src="https://dietherabellanosa5-star.github.io/velocity-studio/assets/velocity-runner.svg" alt="Velocity runner icon" /></div><div><strong>XTENSION</strong><small>BY VELOCITY</small></div><button className="icon-btn mobile-close" onClick={() => setMobileNav(false)}><X size={18}/></button></div>
      <button className="workspace-switch" disabled title="Only one workspace is available right now"><span className="workspace-dot">D</span><span><b>Personal workspace</b><small>Signed in · Cloud synced</small></span><ChevronDown size={15}/></button>
      <div className="nav-label">WORKSPACE</div>
      <nav>{nav.map(item => { const Icon = item.icon; return <button key={item.label} className={page === item.label ? 'nav-item active' : 'nav-item'} onClick={() => { setPage(item.label); setMobileNav(false) }}><Icon size={18}/><span>{item.label}</span>{item.label === 'XTENS FILE' && <span className="nav-count">{media.filter(m=>m.deletedAt===null).length}</span>}</button> })}</nav>
      <div className="sidebar-bottom"><div className="cloud-card"><div className="cloud-icon"><Cloud size={17}/></div><div><b>Cloud workspace</b><small>Account sync enabled</small></div><span className="status-dot"/></div><button className="help-link" onClick={() => setMobyOpen(true)}><CircleHelp size={16}/> Help with Xtension</button><div className="profile-row"><div className="avatar">{userEmail.charAt(0).toUpperCase()}</div><div><b>{userEmail}</b><small>Cloud account</small></div><button className="icon-btn" onClick={onSignOut} title="Sign out"><ArrowUpRight size={17}/></button></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><button className="icon-btn menu-btn" onClick={() => setMobileNav(true)}><Menu size={20}/></button><div className="breadcrumbs"><span>Workspace</span><span className="crumb-sep">/</span><b>{page}</b></div><div className="top-actions"><label className="search-wrap"><Search size={15}/><input aria-label="Search files" placeholder="Search files" value={searchTerm} onChange={e=>setSearchTerm(e.target.value)}/></label><button className="icon-btn" disabled title="Notifications are not configured yet"><Bell size={18}/></button><div className="top-avatar">{userEmail.charAt(0).toUpperCase()}</div></div></header>
      {page === 'Home' && <div className="page-content home-dashboard">
        <section className="overview-top">
          <div className="overview-copy"><div className="eyebrow"><span className="live-dot"/> XTENSION / WORKSPACE OVERVIEW</div><h1>Your next production<br/><em>starts here.</em></h1><p>Shape the brief, build the project, and keep every asset in one workspace.</p></div>
          <div className="overview-actions"><button className="primary-btn" onClick={() => setPage('Create video')}><Plus size={17}/> New production</button><button className="outline-btn" onClick={() => setMobyOpen(true)}><Bot size={16}/> Ask Moby</button></div>
        </section>
        <section className="dashboard-hero">
          <div className="dashboard-copy"><div className="hero-kicker"><Sparkles size={15}/> PRODUCTION WORKSPACE</div><h2>From first idea<br/>to final review.</h2><p>Start with a focused brief. Save it to your account, generate when the connected provider is available, then manage your media in XTENS FILE.</p><div className="actions"><button className="light-btn" onClick={() => setPage('Create video')}>Create a video <ArrowUpRight size={16}/></button><button className="dashboard-text-btn" onClick={() => setPage('XTENS FILE')}>Open cloud library <ArrowUpRight size={14}/></button></div></div>
          <div className="dashboard-visual" aria-hidden="true"><div className="dashboard-orbit orbit-a"/><div className="dashboard-orbit orbit-b"/><div className="dashboard-frame"><div className="frame-top"><span>XTENSION / 01</span><span>PRODUCTION</span></div><div className="frame-bars"><i/><i/><i/><i/></div><div className="frame-core"><Sparkles size={25}/></div><div className="frame-bottom"><span>BRIEF</span><span>BUILD</span><span>REVIEW</span></div></div><span className="dashboard-visual-label">MOBY / CREATIVE SYSTEMS</span></div>
        </section>
        <section className="dashboard-stats" aria-label="Workspace totals">
          <div className="stat-card"><span>SAVED BRIEFS</span><b>{projects.length}</b><small>Production ideas in your account</small></div>
          <div className="stat-card"><span>CLOUD ASSETS</span><b>{media.filter(m => m.deletedAt === null).length}</b><small>Files in your active library</small></div>
          <div className="stat-card"><span>DELETED ITEMS</span><b>{media.filter(m => m.deletedAt !== null).length}</b><small>Items available to recover</small></div>
        </section>
        <section className="section-heading dashboard-section-heading"><div><h3>Choose a workflow</h3><p>Each workspace has a specific job.</p></div></section>
        <div className="workflow-grid dashboard-workflows">
          <button className="workflow-card" onClick={() => setPage('Create video')}><div className="workflow-icon purple"><WandSparkles size={20}/></div><b>AI production</b><span>Write a video brief and send it to the connected generation provider.</span><small>01 / CREATE</small></button>
          <button className="workflow-card" onClick={() => setPage('Manual editor')}><div className="workflow-icon red"><Layers3 size={20}/></div><b>Manual editor</b><span>Preview imported videos and inspect the current editing workspace.</span><small>02 / REFINE</small></button>
          <button className="workflow-card" onClick={() => setPage('XTENS FILE')}><div className="workflow-icon blue"><FolderOpen size={20}/></div><b>XTENS FILE</b><span>Upload, open, recover, and manage your cloud media.</span><small>03 / ORGANIZE</small></button>
        </div>
        <section className="section-heading recent-heading"><div><h3>Recent production briefs</h3><p>Your saved project directions.</p></div><button className="text-btn" onClick={() => setPage('Production history')}>View history <ArrowUpRight size={14}/></button></section>
        {projects.length ? <div className="project-list">{projects.slice(0,4).map(p=><button className="project-row" key={p.id} onClick={()=>{setPrompt(p.prompt);setFormat(p.format);setDuration(p.duration);setPage('Create video')}}><div className="project-thumb"><FileVideo size={19}/></div><div className="project-info"><b>{p.title}</b><small>{p.format} · {p.duration} · {new Date(p.createdAt).toLocaleDateString()}</small></div><span className="draft-pill">Draft</span></button>)}</div> : <div className="empty-projects"><div className="empty-icon"><FileVideo size={22}/></div><b>No production briefs yet</b><span>Saved ideas will appear here after you create your first brief.</span><button className="outline-btn" onClick={() => setPage('Create video')}>Create your first brief</button></div>}
      </div>}
      {page === 'Create video' && <div className="page-content narrow"><div className="eyebrow"><Sparkles size={14}/> NEW PRODUCTION</div><h1>Create a video</h1><p className="page-lead">Generate a short video from your prompt. The shared Hugging Face GPU has a limited free daily quota; availability can vary.</p><div className="create-panel"><label htmlFor="video-prompt">YOUR VIDEO IDEA</label><textarea id="video-prompt" value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Describe the scene, camera movement, subject, setting, lighting and visual style..." /><div className="prompt-footer"><span>{prompt.length} characters</span><button className="subtle-btn" onClick={() => setMobyOpen(true)}><Bot size={15}/> Ask Moby to help</button></div><div className="form-row"><div><label>PLATFORM / FORMAT</label><select value={format} onChange={e => setFormat(e.target.value)}><option>YouTube Shorts</option><option>YouTube long-form</option><option>TikTok</option><option>Instagram Reels</option><option>Multi-platform</option><option>Custom format</option></select></div><div><label>DURATION</label><select value={duration} onChange={e => setDuration(e.target.value)}><option>5 seconds</option><option>8 seconds</option></select></div></div><button className="primary-btn full" onClick={() => void generateVideo()} disabled={generationBusy || !prompt.trim()}><WandSparkles size={17}/>{generationBusy ? 'Generating video…' : 'Generate video'}</button><button className="outline-btn full" onClick={createProject} disabled={!prompt.trim()}><Plus size={16}/> Save brief separately</button>{generationStatus && <div className="planner-note" role="status">{generationStatus}{generationJobId && !generatedVideoUrl ? ' · Job ' + generationJobId.slice(0, 8) : ''}</div>}{generatedVideoUrl && <div className="editor-shell"><div className="preview-area"><video className="video-preview" src={generatedVideoUrl} controls playsInline /></div><div className="timeline-head"><b>Generated video</b><a className="outline-btn compact-btn" href={generatedVideoUrl} target="_blank" rel="noreferrer" download="xtension-generated-video.mp4"><Download size={15}/> Download MP4</a></div></div>}<p className="fine-print"><ShieldCheck size={14}/> Generation runs on the server. Provider credentials are never exposed in the browser.</p></div></div>}
      {page === 'Manual editor' && <div className="page-content"><div className="eyebrow">EDITING WORKSPACE</div><h1>Manual Edit Studio</h1><p className="page-lead">Import and preview local video files. Full timeline editing and cloud project sync are not implemented yet.</p><div className="editor-shell"><div className="preview-area">{mediaUrl && activeMedia ? <video className="video-preview" src={mediaUrl} controls playsInline /> : <div className="preview-placeholder"><MonitorPlay size={34}/><span>Video preview</span><small>Import a video from XTENS FILE to preview it here</small><button className="outline-btn" onClick={()=>setPage('XTENS FILE')}>Open XTENS FILE</button></div>}</div><div className="timeline-head"><b>{activeMedia?.name || 'Timeline'}</b><div><button className="icon-btn" onClick={()=>{setActiveMedia(null);setMediaUrl('')}} title="Clear preview"><X size={15}/></button></div></div>{['Video','Narration','Music & SFX','Captions'].map((track,i)=><div className="track-row" key={track}><span>{track}</span><div className={'track-lane lane-'+i}>{i===0 && <small>{activeMedia ? activeMedia.name : 'Import a video to preview'}</small>}</div></div>)}</div></div>}
      {page === 'XTENS FILE' && <div className="page-content"><div className="section-heading"><div><h1>XTENS FILE</h1><p>Private cloud library. Your files are saved to your account and can be opened on another signed-in device.</p></div><button className="primary-btn" onClick={()=>fileInput.current?.click()}><Upload size={16}/> Upload files</button><input ref={fileInput} type="file" accept="video/*,image/*,audio/*,application/pdf,text/plain,.doc,.docx,.zip" multiple hidden onChange={e=>void importFiles(e.target.files)}/></div><div className="library-tabs"><button className={!showDeleted?'selected':''} onClick={()=>setShowDeleted(false)}>My files <span>{media.filter(m=>m.deletedAt===null).length}</span></button><button className={showDeleted?'selected':''} onClick={()=>setShowDeleted(true)}>Deleted files <span>{media.filter(m=>m.deletedAt!==null).length}</span></button></div>{visibleMedia.length ? <div className="media-list">{visibleMedia.map(item=><div className="media-row" key={item.id}><div className="media-thumb"><Film size={21}/></div><div className="media-info"><b>{item.name}</b><small>{formatSize(item.size)} · {new Date(item.createdAt).toLocaleString()}</small></div>{showDeleted ? <><button className="icon-btn" title="Recover" onClick={()=>void recover(item)}><RotateCcw size={17}/></button><button className="icon-btn danger" title="Delete permanently" onClick={()=>void permanentlyDelete(item)}><Trash2 size={17}/></button></> : <>{item.type.startsWith('video/') ? <button className="outline-btn compact-btn" onClick={()=>openEditor(item)}>Open in editor</button> : <button className="icon-btn" title="Download file" onClick={()=>void downloadFile(item)}><Download size={17}/></button>}<button className="icon-btn danger" title="Move to deleted files" onClick={()=>void softDelete(item)}><Trash2 size={17}/></button></>}</div>)}</div> : <div className="empty-projects tall"><div className="empty-icon"><FolderOpen size={23}/></div><b>{showDeleted?'No deleted files':'Your library is empty'}</b><span>{showDeleted?'Deleted items will appear here.':'Upload files to your private cloud library. Videos can be previewed in the editor.'}</span>{!showDeleted && <button className="outline-btn" onClick={()=>fileInput.current?.click()}>Upload your first file</button>}</div>}</div>}
      {page === 'Production history' && <div className="page-content"><h1>Production history</h1><p className="page-lead">Saved briefs on this device. Cloud production jobs will appear after the backend is connected.</p>{projects.length ? <div className="project-list">{projects.map(p=><div className="project-row" key={p.id}><div className="project-thumb"><Activity size={19}/></div><div className="project-info"><b>{p.title}</b><small>{p.format} · {p.duration} · {new Date(p.createdAt).toLocaleString()}</small></div><span className="draft-pill">Draft</span></div>)}</div> : <div className="empty-projects tall"><div className="empty-icon"><Activity size={23}/></div><b>No production activity</b><span>Saved production briefs will appear here.</span></div>}</div>}
      {page === 'Social Studio' && <SocialStudio notify={notify} />}
      {page === 'Settings' && <div className="page-content narrow"><h1>Settings</h1><p className="page-lead">Manage Moby and workspace permissions. This web preview does not request device-wide access.</p><div className="settings-card"><div className="settings-row"><div><b>Moby assistant</b><small>Floating companion and contextual help.</small></div><button className="outline-btn" onClick={() => setMobyOpen(true)}>Open Moby</button></div><div className="settings-row"><div><b>AI provider</b><small>OpenAI powers Moby's reasoning and creator assistance. An authorized adult project owner must configure the server-side API key. Video generation uses a separate media provider.</small></div><span className="settings-off">OpenAI · server key required</span></div><div className="settings-row"><div><b>Screen access</b><small>Native screen awareness requires a separate app and explicit OS permission.</small></div><span className="settings-off">Off</span></div><div className="settings-row"><div><b>Cloud production</b><small>Remote rendering and background jobs.</small></div><span className="settings-off">Not connected</span></div><div className="settings-row"><div><b>Account</b><small>{userEmail}</small></div><button className="outline-btn" onClick={onSignOut}>Sign out</button></div><div className="settings-row"><div><b>Social accounts</b><small>OAuth publishing integrations are not connected.</small></div><span className="settings-off">None connected</span></div><div className="settings-row"><div><b>Cloud storage</b><small>Projects, Social Studio data and imported files are saved privately to your signed-in account.</small></div><span className="settings-off">Connected</span></div></div></div>}
      <footer className="footer"><span>XTENSION <i>BY VELOCITY</i></span><span>Development preview · v0.4.0</span></footer>
    </main>
    <Moby compact onClick={() => setMobyOpen(!mobyOpen)}/>
    {mobyOpen && <div className="moby-panel"><div className="moby-panel-head"><div className="moby-mini"><span className="moby-face"><i/><i/></span></div><div><b>Moby</b><small>Xtension AI assistant</small></div><button className="icon-btn" onClick={() => setMobyOpen(false)}><X size={17}/></button></div><div className="moby-chat-history" aria-live="polite">{mobyMessages.length === 0 ? <div className="moby-message"><span className="moby-label">MOBY</span><p>{mobyReply}</p><small>Secure AI connection</small></div> : mobyMessages.map((item, index) => <div className={item.role === 'user' ? 'moby-message user-message' : 'moby-message'} key={index}><span className="moby-label">{item.role === 'user' ? 'YOU' : 'MOBY'}</span><p>{item.content}</p></div>)}{mobyBusy && <div className="moby-message"><span className="moby-label">MOBY</span><p>Moby is thinking…</p><small>Connecting to OpenAI</small></div>}</div><div className="moby-input"><input value={mobyText} onChange={e=>setMobyText(e.target.value)} placeholder="Ask Moby anything..." disabled={mobyBusy} onKeyDown={e=>{if(e.key==='Enter')void sendMoby()}}/><button onClick={()=>void sendMoby()} aria-label="Send message" disabled={mobyBusy || !mobyText.trim()}><Send size={16}/></button></div></div>}
    {toast && <div className="toast">{toast}</div>}
  </div>
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    if (!supabaseConfigured || !supabase) { setLoading(false); return }
    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) console.error('Could not restore session:', error.message)
      setSession(data.session)
      setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setLoading(false)
    })
    return () => subscription.unsubscribe()
  }, [])
  if (!supabaseConfigured || !supabase) return <AuthScreen setupRequired />
  if (loading) return <div className="auth-shell"><div className="auth-loading">Loading your secure workspace…</div></div>
  if (!session) return <AuthScreen />
  if (window.location.search.includes('reset-password=true')) return <AuthScreen recoveryMode />
  return <Workspace userEmail={session.user.email || 'Signed-in user'} onSignOut={() => { void supabase?.auth.signOut() }} />
}
