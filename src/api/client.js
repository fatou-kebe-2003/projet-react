import axios from 'axios'

// En dev, Vite proxy /api vers http://localhost:8000 (voir vite.config.js).
// En prod, définir VITE_API_BASE_URL dans le .env du front.
const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1'

const client = axios.create({
  baseURL,
  headers: {
    Accept: 'application/json',
  },
})

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      // On ne fait plus de rechargement complet (window.location.href) :
      // ça provoquait un "flash" brutal de la page en cours (dashboard,
      // liste des utilisateurs...) avant de partir sur /login, notamment
      // quand un token devenait invalide en cours de session (ex : une
      // nouvelle connexion sur le même compte dans un autre onglet, qui
      // révoque le token courant côté Laravel).
      // On déclenche un événement que AuthContext écoute pour déconnecter
      // proprement via React Router, sans reload de page.
      if (!window.location.pathname.startsWith('/login')) {
        window.dispatchEvent(new CustomEvent('auth:session-expired'))
      }
    }
    return Promise.reject(error)
  }
)

export default client
