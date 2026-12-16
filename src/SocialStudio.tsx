import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, Check, ChevronDown, CirclePlus, Instagram, Linkedin, Palette, Send, Sparkles, Youtube } from 'lucide-react'
import { loadSocialWorkspace, saveSocialWorkspace, cloudErrorMessage, type BrandKit as CloudBrandKit, type SocialDraft as CloudSocialDraft } from './lib/cloud'

type Platform = 'YouTube' | 'TikTok' | 'Instagram' | 'Facebook' | 'LinkedIn'
type Draft = CloudSocialDraft
type BrandKit = { name: string; tagline: string; bio: string; voice: string; primary: string; accent: string; visualDirection: string }

const BRAND_DEFAULT: BrandKit = {
  name: 'Velocity',
  tagline: 'Create beyond limits.',
  bio: 'Tools and ideas for creators who build what comes next.',
  voice: 'Confident, clear, inventive',
  primary: '#17191f',
  accent: '#e14b56',
  visualDirection: 'Modern technology · cinematic · minimal'
}
const platforms: Platform[] = ['YouTube', 'TikTok', 'Instagram', 'Facebook', 'LinkedIn']
const platformIcon = (platform: Platform) => {
  if (platform === 'YouTube') return Youtube
  if (platform === 'Instagram') return Instagram
  if (platform === 'LinkedIn') return Linkedin
  return Send
}

export default function SocialStudio({ notify }: { notify: (message: string) => void }) {
  const [tab, setTab] = useState<'Overview' | 'Brand kit' | 'Content planner'>('Overview')
  const [brand, setBrand] = useState<BrandKit>(BRAND_DEFAULT)
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [cloudReady, setCloudReady] = useState(false)
  const [platform, setPlatform] = useState<Platform>('YouTube')
  const [caption, setCaption] = useState('')

  useEffect(() => {
    void loadSocialWorkspace().then(saved => {
      if (saved.brand) setBrand({ ...BRAND_DEFAULT, ...saved.brand })
      setDrafts(saved.drafts)
      setCloudReady(true)
    }).catch(error => notify(cloudErrorMessage(error, 'Could not load Social Studio from cloud.')))
  }, [])

  useEffect(() => {
    if (!cloudReady) return
    const timer = window.setTimeout(() => {
      void saveSocialWorkspace(brand as CloudBrandKit, drafts).catch(error => notify(cloudErrorMessage(error, 'Could not sync Social Studio.')))
    }, 650)
    return () => window.clearTimeout(timer)
  }, [brand, drafts, cloudReady])

  const recentDrafts = useMemo(() => [...drafts].sort((a, b) => b.createdAt - a.createdAt), [drafts])
  const updateBrand = (key: keyof BrandKit, value: string) => setBrand(current => ({ ...current, [key]: value }))
  const addDraft = () => {
    if (!caption.trim()) {
      notify('Write a caption or post idea before saving.')
      return
    }
    const nextDrafts = [{ id: crypto.randomUUID(), platform, caption: caption.trim(), status: 'Draft' as const, createdAt: Date.now() }, ...drafts]
    void saveSocialWorkspace(brand as CloudBrandKit, nextDrafts).then(() => {
      setDrafts(nextDrafts)
      setCaption('')
      setTab('Content planner')
      notify('Draft saved to your cloud account. It has not been published.')
    }).catch(error => notify(cloudErrorMessage(error, 'Could not save the draft. Your text is still in the editor.')))
  }

  return <div className="page-content social-page">
    <div className="social-heading">
      <div>
        <div className="eyebrow"><Sparkles size={14}/> VELOCITY SOCIAL WORKSPACE</div>
        <h1>Social Studio</h1>
        <p>Build a consistent brand, plan content and prepare posts for your channels.</p>
      </div>
      <button className="primary-btn" onClick={() => setTab('Content planner')}><CirclePlus size={16}/> New post draft</button>
    </div>

    <div className="social-notice">
      <div className="social-notice-icon"><Sparkles size={17}/></div>
      <div><b>Gemini-ready AI workspace</b><p>Gemini is planned as an AI provider for brand strategy, content ideas and post drafts. Live AI is not connected yet; credentials must stay on a secure backend.</p></div>
      <span className="settings-off">Not connected</span>
    </div>

    <div className="social-tabs" role="tablist" aria-label="Social Studio sections">
      {(['Overview', 'Brand kit', 'Content planner'] as const).map(item => <button key={item} className={tab === item ? 'active' : ''} onClick={() => setTab(item)} role="tab" aria-selected={tab === item}>{item}</button>)}
    </div>

    {tab === 'Overview' && <>
      <div className="social-stats">
        <div className="social-stat"><span>Connected channels</span><b>0</b><small>Connectors not configured</small></div>
        <div className="social-stat"><span>Post drafts</span><b>{drafts.length}</b><small>Synced to your cloud account</small></div>
        <div className="social-stat"><span>Brand kit</span><b>Ready to edit</b><small>Synced to your cloud account</small></div>
      </div>
      <div className="social-section-title"><div><h3>Your channels</h3><p>Connect official accounts when platform integrations are configured.</p></div></div>
      <div className="channel-grid">{platforms.map(name => {
        const Icon = platformIcon(name)
        return <div className="channel-card" key={name}><div className="channel-icon"><Icon size={19}/></div><div className="channel-copy"><b>{name}</b><small>Not connected</small></div><button className="outline-btn" onClick={() => notify(name + ' publishing integration is not configured yet. No account was connected.')}>Connect</button></div>
      })}</div>
      <div className="social-section-title"><div><h3>Quick actions</h3><p>Start shaping Velocity's social presence.</p></div></div>
      <div className="social-action-grid">
        <button className="social-action" onClick={() => setTab('Brand kit')}><Palette size={19}/><b>Build brand kit</b><span>Define profile identity, voice and colors.</span></button>
        <button className="social-action" onClick={() => setTab('Content planner')}><CalendarDays size={19}/><b>Plan content</b><span>Save platform-specific post drafts.</span></button>
      </div>
      <div className="social-section-title"><div><h3>Recent drafts</h3><p>Posts prepared for review.</p></div><button className="text-btn" onClick={() => setTab('Content planner')}>View planner <ChevronDown size={14}/></button></div>
      {recentDrafts.length ? <div className="social-draft-list">{recentDrafts.slice(0,3).map(item => <div className="social-draft" key={item.id}><div><b>{item.platform}</b><small>{new Date(item.createdAt).toLocaleString()}</small></div><p>{item.caption}</p><span className="draft-pill">Draft</span></div>)}</div> : <div className="social-empty"><CalendarDays size={22}/><b>No posts planned yet</b><span>Your saved post drafts will appear here.</span><button className="outline-btn" onClick={() => setTab('Content planner')}>Create a draft</button></div>}
    </>}

    {tab === 'Brand kit' && <div className="brand-layout">
      <div className="brand-form">
        <div className="social-section-title"><div><h3>Brand identity</h3><p>These details guide future content and profile redesigns.</p></div></div>
        <label>BRAND / ACCOUNT NAME<input value={brand.name} onChange={e => updateBrand('name', e.target.value)} /></label>
        <label>TAGLINE<input value={brand.tagline} onChange={e => updateBrand('tagline', e.target.value)} /></label>
        <label>PROFILE BIO<textarea value={brand.bio} onChange={e => updateBrand('bio', e.target.value)} rows={3}/></label>
        <label>BRAND VOICE<input value={brand.voice} onChange={e => updateBrand('voice', e.target.value)} /></label>
        <label>VISUAL DIRECTION<input value={brand.visualDirection} onChange={e => updateBrand('visualDirection', e.target.value)} /></label>
        <div className="brand-colors"><label>PRIMARY COLOR<input type="color" value={brand.primary} onChange={e => updateBrand('primary', e.target.value)}/></label><label>ACCENT COLOR<input type="color" value={brand.accent} onChange={e => updateBrand('accent', e.target.value)}/></label></div>
        <button className="primary-btn" onClick={() => { void saveSocialWorkspace(brand as CloudBrandKit, drafts).then(() => notify('Brand kit saved to your cloud account.')).catch(error => notify(cloudErrorMessage(error, 'Could not save the brand kit.'))) }}><Check size={16}/> Save brand kit</button>
      </div>
      <div className="brand-preview">
        <div className="brand-preview-banner" style={{ background: 'linear-gradient(130deg, ' + brand.primary + ', ' + brand.accent + ')' }}><span>BRAND PREVIEW</span></div>
        <div className="brand-preview-profile"><div className="brand-avatar" style={{ background: brand.accent }}>{brand.name.trim().charAt(0).toUpperCase() || 'V'}</div><b>{brand.name || 'Your brand'}</b><small>{brand.tagline}</small><p>{brand.bio}</p><div className="brand-preview-meta"><span>{brand.voice}</span><span>{brand.visualDirection}</span></div></div>
        <div className="brand-preview-foot">Preview only · Does not change a live social profile</div>
      </div>
    </div>}

    {tab === 'Content planner' && <div className="planner-layout">
      <div className="planner-compose">
        <div className="social-section-title"><div><h3>New post draft</h3><p>Write and save a post for later review.</p></div></div>
        <label>DESTINATION PLATFORM<select value={platform} onChange={e => setPlatform(e.target.value as Platform)}>{platforms.map(item => <option key={item}>{item}</option>)}</select></label>
        <label>POST CAPTION / IDEA<textarea value={caption} onChange={e => setCaption(e.target.value)} rows={7} placeholder="Write a hook, caption, announcement or content idea..."/></label>
        <div className="planner-note">AI writing, media generation, scheduling and publishing will be added after the secure AI and platform integrations are implemented.</div>
        <button className="primary-btn" onClick={addDraft}><Check size={16}/> Save draft</button>
      </div>
      <div className="planner-list">
        <div className="social-section-title"><div><h3>Draft queue</h3><p>{drafts.length} saved on this device</p></div></div>
        {recentDrafts.length ? recentDrafts.map(item => <div className="social-draft" key={item.id}><div><b>{item.platform}</b><small>{new Date(item.createdAt).toLocaleString()}</small></div><p>{item.caption}</p><div className="draft-actions"><span className="draft-pill">Draft</span><button className="text-btn" onClick={() => { setPlatform(item.platform as Platform); setCaption(item.caption); notify('Draft copied into the editor. Save it again after making changes.') }}>Edit copy</button><button className="text-btn" onClick={() => setDrafts(current => current.filter(d => d.id !== item.id))}>Delete</button></div></div>) : <div className="social-empty"><CalendarDays size={22}/><b>Nothing in the queue</b><span>Create your first post draft.</span></div>}
      </div>
    </div>}
  </div>
}
