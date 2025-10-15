import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercepteur pour les erreurs
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error);
    return Promise.reject(error);
  }
);

// Services pour les routeurs
export const routerService = {
  // Récupérer tous les routeurs
  getAll: () => api.get('/routers/'),
  
  // Récupérer un routeur par ID
  getById: (id) => api.get(`/routers/${id}/`),
  
  // Créer un nouveau routeur
  create: (data) => api.post('/routers/', data),
  
  // Mettre à jour un routeur
  update: (id, data) => api.put(`/routers/${id}/`, data),
  
  // Supprimer un routeur
  delete: (id) => api.delete(`/routers/${id}/`),
  
  // Tester la connexion
  testConnection: (id) => api.post(`/routers/${id}/test_connection/`),
  
  // Tester la connexion avec des paramètres
  testConnectionParams: (params) => api.post('/routers/test_connection_params/', params),
  
  // Découvrir les interfaces
  discoverInterfaces: (id) => api.post(`/routers/${id}/discover_interfaces/`),
  
  // Démarrer le monitoring
  startMonitoring: (id, interval = 60) => api.post(`/routers/${id}/start_monitoring/`, { interval }),
  
  // Arrêter le monitoring
  stopMonitoring: (id) => api.post(`/routers/${id}/stop_monitoring/`),
  
  // Obtenir les statistiques
  getStats: (id) => api.get(`/routers/${id}/stats/`),
  
  // Vérifier le statut de découverte des interfaces
  getDiscoveryStatus: (id) => api.get(`/routers/${id}/discovery_status/`),
};

// Services pour les interfaces
export const interfaceService = {
  // Récupérer toutes les interfaces
  getAll: (params = {}) => api.get('/interfaces/', { params }),
  
  // Récupérer une interface par ID
  getById: (id) => api.get(`/interfaces/${id}/`),
  
  // Mettre à jour une interface
  update: (id, data) => api.put(`/interfaces/${id}/`, data),
  
  // Supprimer une interface
  delete: (id) => api.delete(`/interfaces/${id}/`),
};

// Services pour les données de trafic
export const trafficService = {
  // Récupérer les données de trafic
  getAll: (params = {}) => api.get('/traffic-data/', { params }),
  
  // Récupérer les données agrégées pour les graphiques
  getAggregated: (params = {}) => api.get('/traffic-data/aggregated/', { params }),
  
  // Récupérer les données d'une interface spécifique
  getByInterface: (interfaceId, hours = 24) => api.get('/traffic-data/', {
    params: { interface: interfaceId, hours }
  }),
  
  // Récupérer les données d'un routeur spécifique
  getByRouter: (routerId, hours = 24) => api.get('/traffic-data/', {
    params: { router: routerId, hours }
  }),
};

// Services pour les sessions de monitoring
export const monitoringService = {
  // Récupérer toutes les sessions
  getAll: (params = {}) => api.get('/monitoring-sessions/', { params }),
  
  // Récupérer une session par ID
  getById: (id) => api.get(`/monitoring-sessions/${id}/`),
};

export default api;
