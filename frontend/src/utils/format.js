// Utilitaires de formatage des données

/**
 * Formate les bytes en unités lisibles
 * @param {number} bytes - Nombre de bytes
 * @param {number} decimals - Nombre de décimales
 * @returns {string} - String formatée
 */
export const formatBytes = (bytes, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

/**
 * Formate les bits en unités lisibles
 * @param {number} bits - Nombre de bits
 * @param {number} decimals - Nombre de décimales
 * @returns {string} - String formatée
 */
export const formatBits = (bits, decimals = 2) => {
  if (bits === 0) return '0 bps';

  const k = 1000; // Pour les bits, on utilise 1000 au lieu de 1024
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['bps', 'Kbps', 'Mbps', 'Gbps', 'Tbps', 'Pbps'];

  const i = Math.floor(Math.log(bits) / Math.log(k));

  return parseFloat((bits / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

/**
 * Formate un timestamp en date lisible
 * @param {string|Date} timestamp - Timestamp à formater
 * @returns {string} - Date formatée
 */
export const formatTimestamp = (timestamp) => {
  const date = new Date(timestamp);
  return date.toLocaleString('fr-FR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

/**
 * Formate une durée en secondes en format lisible
 * @param {number} seconds - Durée en secondes
 * @returns {string} - Durée formatée
 */
export const formatDuration = (seconds) => {
  if (seconds < 60) {
    return `${seconds}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

/**
 * Formate un pourcentage
 * @param {number} value - Valeur à formater
 * @param {number} decimals - Nombre de décimales
 * @returns {string} - Pourcentage formaté
 */
export const formatPercentage = (value, decimals = 1) => {
  return `${parseFloat(value).toFixed(decimals)}%`;
};

/**
 * Formate une adresse IP
 * @param {string} ip - Adresse IP
 * @returns {string} - Adresse IP formatée
 */
export const formatIP = (ip) => {
  if (!ip) return 'N/A';
  return ip;
};

/**
 * Formate une adresse MAC
 * @param {string} mac - Adresse MAC
 * @returns {string} - Adresse MAC formatée
 */
export const formatMAC = (mac) => {
  if (!mac) return 'N/A';
  // Formater en format standard XX:XX:XX:XX:XX:XX
  return mac.replace(/(.{2})/g, '$1:').slice(0, -1);
};

/**
 * Formate le statut d'une interface
 * @param {string} status - Statut de l'interface
 * @returns {object} - Objet avec couleur et texte
 */
export const formatInterfaceStatus = (status) => {
  const statusMap = {
    'up': { color: 'success', text: 'Actif' },
    'down': { color: 'error', text: 'Inactif' },
    'testing': { color: 'warning', text: 'Test' },
    'unknown': { color: 'default', text: 'Inconnu' },
  };
  
  return statusMap[status] || { color: 'default', text: status };
};

/**
 * Formate le statut administrateur d'une interface
 * @param {string} status - Statut administrateur
 * @returns {object} - Objet avec couleur et texte
 */
export const formatAdminStatus = (status) => {
  const statusMap = {
    'up': { color: 'success', text: 'Activé' },
    'down': { color: 'error', text: 'Désactivé' },
    'testing': { color: 'warning', text: 'Test' },
  };
  
  return statusMap[status] || { color: 'default', text: status };
};

/**
 * Formate le type d'interface
 * @param {string} type - Type d'interface
 * @returns {string} - Type formaté
 */
export const formatInterfaceType = (type) => {
  const typeMap = {
    'ethernet': 'Ethernet',
    'fastethernet': 'FastEthernet',
    'gigabitethernet': 'GigabitEthernet',
    'serial': 'Serial',
    'loopback': 'Loopback',
    'vlan': 'VLAN',
    'tunnel': 'Tunnel',
    'other': 'Autre',
  };
  
  return typeMap[type] || type;
};

/**
 * Formate la version SNMP
 * @param {string} version - Version SNMP
 * @returns {string} - Version formatée
 */
export const formatSNMPVersion = (version) => {
  const versionMap = {
    'v1': 'SNMP v1',
    'v2c': 'SNMP v2c',
    'v3': 'SNMP v3',
  };
  
  return versionMap[version] || version;
};

/**
 * Calcule le taux de changement entre deux valeurs
 * @param {number} current - Valeur actuelle
 * @param {number} previous - Valeur précédente
 * @param {number} timeDiff - Différence de temps en secondes
 * @returns {number} - Taux de changement par seconde
 */
export const calculateRate = (current, previous, timeDiff) => {
  if (timeDiff <= 0) return 0;
  return Math.max(0, (current - previous) / timeDiff);
};

/**
 * Formate un taux de données
 * @param {number} rate - Taux de données
 * @param {string} unit - Unité (bytes, bits, packets)
 * @returns {string} - Taux formaté
 */
export const formatDataRate = (rate, unit = 'bits') => {
  if (unit === 'bits') {
    return formatBits(rate) + '/s';
  } else if (unit === 'bytes') {
    return formatBytes(rate) + '/s';
  } else if (unit === 'packets') {
    return `${Math.round(rate)} pps`;
  }
  return `${rate.toFixed(2)} ${unit}/s`;
};
