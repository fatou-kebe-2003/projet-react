import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import * as projectsApi from '../api/projects'
import * as usersApi from '../api/users'
import { Button, EmptyState, Field, Input, Textarea, Select, Modal, Spinner, Banner } from '../components/ui'
import { errorMessage, numericId, roleOf, userName } from '../api/normalize'

const CARD_TONE_CLASSES = ['bg-amber-soft', 'bg-violet-soft', 'bg-signal-soft', 'bg-coral-soft']
const TODAY = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

export default function ProjectsPage() {
  const { isManager } = useAuth()
  const [projects, setProjects] = useState(null)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')

  function refresh() {
    setError('')
    projectsApi.listProjects().then((data) => setProjects(Array.isArray(data) ? data : [])).catch((err) => setError(errorMessage(err, 'Impossible de charger les projets.')))
  }

  useEffect(() => {
    refresh()
    if (isManager) usersApi.listUsers().then(setUsers).catch((err) => console.error(err.response?.data || err))
  }, [isManager])

  const term = search.trim().toLowerCase()
  const filtered = (projects || []).filter((p) => !term || String(p.name ?? '').toLowerCase().includes(term) || String(p.description ?? '').toLowerCase().includes(term))

  return (
    <div>
      <div className="mb-6 flex items-start justify-between"><div><h1 className="font-display text-2xl font-semibold text-bone">Projets</h1><p className="mt-1 flex items-center gap-1 text-sm text-fog">{TODAY}<ChevronIcon /></p></div>{isManager && <Button onClick={() => setModalOpen(true)}>+ Nouveau projet</Button>}</div>
      <div className="mb-6"><div className="relative w-full max-w-xs"><span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-fog"><SearchIcon /></span><Input placeholder="Rechercher un projet" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" /></div></div>
      {error && <div className="mb-4"><Banner variant="error">{error}</Banner></div>}
      {!projects && !error && <div className="flex justify-center py-16"><Spinner /></div>}
      {projects && filtered.length === 0 && <EmptyState title={search ? 'Aucun résultat' : "Aucun projet pour l'instant"} description={search ? 'Aucun projet ne correspond à cette recherche.' : isManager ? "Créez le premier projet pour démarrer l'équipe." : "Vous n'êtes membre ou lead dev d'aucun projet pour le moment."} action={!search && isManager && <Button onClick={() => setModalOpen(true)}>+ Nouveau projet</Button>} />}
      {projects && filtered.length > 0 && <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((project, i) => <Link key={project.id} to={`/projects/${project.id}`}><div className={`h-full rounded-xl ${CARD_TONE_CLASSES[i % CARD_TONE_CLASSES.length]} p-5 transition-transform hover:-translate-y-0.5`}><div className="flex items-start justify-between"><p className="font-display text-base font-semibold text-bone">{project.name}</p><span className="text-fog">⋯</span></div><p className="mt-1.5 line-clamp-2 text-sm text-bone/70">{project.description || 'Pas de description.'}</p><div className="mt-4 flex items-center justify-between text-xs font-medium text-bone/60"><span>lead : {project.lead_dev ? userName(project.lead_dev) : '— non assigné'}</span><span>{Array.isArray(project.members) ? project.members.length : Array.isArray(project.member_ids) ? project.member_ids.length : 0} membre(s)</span></div>{project.github_repo && <p className="mt-2 truncate font-mono text-xs text-bone/60">{project.github_repo}</p>}</div></Link>)}</div>}
      {isManager && <CreateProjectModal open={modalOpen} onClose={() => setModalOpen(false)} users={users} onCreated={() => { setModalOpen(false); refresh() }} />}
    </div>
  )
}
function SearchIcon(){return <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8"/><path d="M21 21l-4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>}
function ChevronIcon(){return <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}

function CreateProjectModal({ open, onClose, users, onCreated }) {
  const [name, setName] = useState(''); const [description, setDescription] = useState(''); const [leadDevId, setLeadDevId] = useState(''); const [githubRepo, setGithubRepo] = useState(''); const [memberIds, setMemberIds] = useState([]); const [error, setError] = useState(''); const [loading, setLoading] = useState(false)
  const safeUsers = Array.isArray(users) ? users : []
  const leadDevs = safeUsers.filter((u) => roleOf(u) === 'lead_dev'); const developers = safeUsers.filter((u) => roleOf(u) === 'developer')
  function toggleMember(id){const n=numericId(id);setMemberIds((prev)=>prev.includes(n)?prev.filter((m)=>m!==n):[...prev,n])}
  async function handleSubmit(e){e.preventDefault();setError('');setLoading(true);try{await projectsApi.createProject({name,description:description||null,lead_dev_id:numericId(leadDevId),github_repo:githubRepo||null,member_ids:memberIds});setName('');setDescription('');setLeadDevId('');setGithubRepo('');setMemberIds([]);onCreated()}catch(err){setError(errorMessage(err,'Impossible de créer le projet.'))}finally{setLoading(false)}}
  return <Modal open={open} onClose={onClose} title="Nouveau projet"><form onSubmit={handleSubmit} className="flex flex-col gap-4">{error&&<Banner variant="error">{error}</Banner>}<Field label="Nom"><Input required value={name} onChange={(e)=>setName(e.target.value)}/></Field><Field label="Description"><Textarea rows={2} value={description} onChange={(e)=>setDescription(e.target.value)}/></Field><Field label="Lead dev (optionnel)"><Select value={leadDevId} onChange={(e)=>setLeadDevId(e.target.value)}><option value="">— à assigner plus tard —</option>{leadDevs.map((u)=><option key={u.id} value={u.id}>{userName(u)}</option>)}</Select></Field><Field label="Dépôt GitHub (optionnel)"><Input placeholder="organisation/repo" value={githubRepo} onChange={(e)=>setGithubRepo(e.target.value)}/></Field>{developers.length>0&&<Field label="Membres développeurs"><div className="flex flex-wrap gap-2">{developers.map((u)=><button type="button" key={u.id} onClick={()=>toggleMember(u.id)} className={`rounded-full border px-3 py-1 text-xs ${memberIds.includes(numericId(u.id))?'border-amber bg-amber-soft text-amber':'border-ink-line text-fog hover:text-bone'}`}>{userName(u)}</button>)}</div></Field>}<div className="mt-2 flex justify-end gap-2"><Button type="button" variant="ghost" onClick={onClose}>Annuler</Button><Button type="submit" disabled={loading}>{loading?'Création…':'Créer le projet'}</Button></div></form></Modal>
}
