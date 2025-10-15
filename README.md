# Router Monitoring - Application SNMP

Application de monitoring des routeurs utilisant le protocole SNMP v1, v2c et v3 pour collecter les données de trafic en temps réel.

## Fonctionnalités

- **Support SNMP complet** : v1, v2c et v3 avec authentification et chiffrement
- **Découverte automatique** des interfaces réseau
- **Collecte en temps réel** des métriques de trafic (bits reçus/envoyés)
- **Visualisation graphique** du trafic avec Recharts
- **Interface web moderne** avec React et Ant Design
- **API REST** complète avec Django REST Framework
- **Base de données SQLite** pour le stockage des données
- **Tâches asynchrones** avec Celery pour la collecte périodique

## Architecture

- **Backend** : Django 4.2 + Django REST Framework
- **Frontend** : React 18 + Ant Design + Recharts
- **Base de données** : SQLite
- **Tâches asynchrones** : Celery + Redis
- **Protocole SNMP** : pysnmp

## Installation

### Prérequis

- Python 3.8+
- Node.js 16+
- Redis (pour Celery)

### Backend (Django)

1. Installer les dépendances Python :
```bash
pip install -r requirements.txt
```

2. Configurer les variables d'environnement :
```bash
cp env.example .env
# Éditer .env avec vos configurations
```

3. Appliquer les migrations :
```bash
cd backend
python manage.py migrate
```

4. Créer un superutilisateur :
```bash
python manage.py createsuperuser
```

5. Démarrer le serveur Django :
```bash
python manage.py runserver
```

### Frontend (React)

1. Installer les dépendances Node.js :
```bash
cd frontend
npm install
```

2. Démarrer le serveur de développement :
```bash
npm start
```

### Celery (Tâches asynchrones)

1. Démarrer Redis :
```bash
redis-server
```

2. Démarrer Celery Worker :
```bash
cd backend
celery -A monitoring worker --loglevel=info
```

3. Démarrer Celery Beat (optionnel, pour les tâches périodiques) :
```bash
celery -A monitoring beat --loglevel=info
```

## Utilisation

### 1. Ajouter un routeur

1. Accéder à l'interface web : http://localhost:3000
2. Aller dans "Routeurs" > "Ajouter un routeur"
3. Renseigner les informations SNMP :
   - Nom du routeur
   - Adresse IP
   - Version SNMP (v1/v2c/v3)
   - Community string (pour v1/v2c)
   - Identifiants d'authentification (pour v3)

### 2. Découvrir les interfaces

1. Sélectionner le routeur dans la liste
2. Cliquer sur "Découvrir les interfaces"
3. Les interfaces seront automatiquement détectées

### 3. Démarrer le monitoring

1. Aller dans "Tableau de bord"
2. Cliquer sur "Démarrer" pour le routeur souhaité
3. Le monitoring commencera automatiquement

### 4. Visualiser les données

1. Aller dans "Monitoring"
2. Sélectionner le routeur et l'interface
3. Les graphiques de trafic s'afficheront en temps réel

## API Endpoints

### Routeurs
- `GET /api/routers/` - Liste des routeurs
- `POST /api/routers/` - Créer un routeur
- `GET /api/routers/{id}/` - Détails d'un routeur
- `PUT /api/routers/{id}/` - Modifier un routeur
- `DELETE /api/routers/{id}/` - Supprimer un routeur
- `POST /api/routers/{id}/test_connection/` - Tester la connexion
- `POST /api/routers/{id}/discover_interfaces/` - Découvrir les interfaces
- `POST /api/routers/{id}/start_monitoring/` - Démarrer le monitoring
- `POST /api/routers/{id}/stop_monitoring/` - Arrêter le monitoring
- `GET /api/routers/{id}/stats/` - Statistiques du routeur

### Interfaces
- `GET /api/interfaces/` - Liste des interfaces
- `GET /api/interfaces/{id}/` - Détails d'une interface
- `PUT /api/interfaces/{id}/` - Modifier une interface
- `DELETE /api/interfaces/{id}/` - Supprimer une interface

### Données de trafic
- `GET /api/traffic-data/` - Données de trafic
- `GET /api/traffic-data/aggregated/` - Données agrégées pour graphiques

### Sessions de monitoring
- `GET /api/monitoring-sessions/` - Liste des sessions
- `GET /api/monitoring-sessions/{id}/` - Détails d'une session

## Configuration SNMP

### SNMP v1/v2c
```json
{
  "snmp_version": "v2c",
  "community": "public",
  "host": "192.168.1.1",
  "port": 161
}
```

### SNMP v3
```json
{
  "snmp_version": "v3",
  "username": "snmpuser",
  "auth_protocol": "SHA",
  "auth_password": "password",
  "priv_protocol": "AES",
  "priv_password": "privpassword",
  "host": "192.168.1.1",
  "port": 161
}
```

## Métriques collectées

- **Trafic en bits** : bits reçus/envoyés par seconde
- **Trafic en octets** : octets reçus/envoyés par seconde
- **Paquets** : paquets reçus/envoyés par seconde
- **Erreurs** : erreurs de transmission
- **Suppressions** : paquets supprimés

## Développement

### Structure du projet
```
B2B_Plateforme/
├── backend/                 # Django backend
│   ├── router_monitoring/   # Configuration Django
│   └── monitoring/          # Application de monitoring
├── frontend/                # React frontend
│   ├── src/
│   │   ├── components/      # Composants React
│   │   ├── pages/         # Pages de l'application
│   │   ├── services/      # Services API
│   │   └── utils/         # Utilitaires
│   └── public/            # Fichiers publics
├── requirements.txt        # Dépendances Python
├── package.json           # Dépendances Node.js
└── README.md             # Documentation
```

### Commandes utiles

```bash
# Backend
python manage.py makemigrations
python manage.py migrate
python manage.py collectstatic
python manage.py shell

# Frontend
npm install
npm start
npm run build
npm test

# Celery
celery -A monitoring worker --loglevel=info
celery -A monitoring beat --loglevel=info
celery -A monitoring flower  # Interface web pour Celery
```

## Dépannage

### Problèmes de connexion SNMP
1. Vérifier que le routeur supporte SNMP
2. Vérifier les credentials (community string, utilisateur/mot de passe)
3. Vérifier que le port 161 est accessible
4. Tester avec un outil SNMP externe

### Problèmes de performance
1. Ajuster l'intervalle de collecte
2. Limiter le nombre d'interfaces monitorées
3. Nettoyer régulièrement les anciennes données
4. Optimiser la configuration Redis

### Problèmes de base de données
1. Vérifier les permissions SQLite
2. Appliquer les migrations
3. Nettoyer les données corrompues

## Contribution

1. Fork le projet
2. Créer une branche feature
3. Commiter les changements
4. Pousser vers la branche
5. Ouvrir une Pull Request

## Licence

Ce projet est sous licence MIT. Voir le fichier LICENSE pour plus de détails.

## Support

Pour toute question ou problème :
- Ouvrir une issue sur GitHub
- Consulter la documentation
- Vérifier les logs d'erreur
