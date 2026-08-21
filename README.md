# branch/desk — Front React

Interface React (Vite) pour l'API Laravel de gestion de projets (3 rôles : manager, lead_dev, developer + intégration GitHub).

## Démarrage

```bash
npm install
npm run dev
```

L'app tourne sur http://localhost:5173. En dev, les appels vers `/api/...` sont automatiquement redirigés (proxy) vers `http://localhost:8000` (adapter le port dans `vite.config.js` selon Laragon).

Assure-toi que le backend Laravel tourne bien (`php artisan serve` ou via Laragon) et que la route `/api/v1/login` répond.

## Configuration

Copier `.env.example` en `.env` si tu déploies le front séparément du backend (sinon le proxy dev suffit) :

```
VITE_API_BASE_URL=https://ton-api.example.com/api/v1
```

## Structure

- `src/api/` — appels Axios vers chaque ressource (auth, projects, tasks, users)
- `src/context/AuthContext.jsx` — session utilisateur, token, rôle
- `src/components/` — UI partagée (boutons, badges, modales, TaskCard, AppShell)
- `src/pages/` — Login, changement de mot de passe, liste projets, détail projet (tableau de tâches), équipe (manager)

## Comptes / rôles

- **manager** : gère l'équipe (créer/désactiver des comptes), crée les projets, assigne le lead dev et les membres.
- **lead_dev** : crée les tâches d'un projet dont il est lead, les assigne manuellement.
- **developer** : prend une tâche non assignée (après 3 jours), démarre, termine, connecte GitHub et crée une branche depuis une tâche.

## Point d'attention — callback GitHub

`GITHUB_REDIRECT_URI` (voir `.env` Laravel) pointe directement vers l'API (`/api/v1/auth/github/callback`), qui est protégée par `auth:sanctum` (token Bearer). Or la redirection OAuth de GitHub est une navigation classique du navigateur, qui ne peut pas transporter d'en-tête `Authorization`. Dans l'état actuel du backend, ce callback échouera donc en pratique (401) tant que la route API n'est pas rendue accessible sans token (par ex. en identifiant l'utilisateur via un `state` signé plutôt que via Sanctum), ou que le callback ne redirige pas vers une page front dédiée qui échange ensuite un code contre un token. Le bouton "Connecter GitHub" du front est prêt et fonctionnera dès que ce point sera ajusté côté API.
