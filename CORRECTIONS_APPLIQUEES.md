# Corrections appliquées pour résoudre l'erreur de validation SNMP

## 🐛 Problème identifié

L'erreur suivante se produisait lors de la création d'un routeur :
```
Erreur de validation lors de la création du routeur: {'non_field_errors': [ErrorDetail(string='Le champ username est requis pour SNMP v3', code='invalid')]}
```

## 🔧 Corrections apportées

### 1. **Amélioration de la validation côté backend** (`backend/monitoring/serializers.py`)

**Avant :**
```python
def validate(self, data):
    # ... validation existante ...
    elif snmp_version == 'v3':
        required_fields = ['username', 'auth_protocol', 'auth_password']
        for field in required_fields:
            if not data.get(field):
                raise serializers.ValidationError(
                    f"Le champ {field} est requis pour SNMP v3"
                )
```

**Après :**
```python
def validate(self, data):
    # ... validation existante ...
    elif snmp_version == 'v3':
        required_fields = ['username', 'auth_protocol', 'auth_password']
        missing_fields = []
        for field in required_fields:
            if not data.get(field):
                missing_fields.append(field)
        
        if missing_fields:
            raise serializers.ValidationError(
                f"Les champs suivants sont requis pour SNMP v3: {', '.join(missing_fields)}"
            )
```

**Amélioration :** Message d'erreur plus informatif listant tous les champs manquants.

### 2. **Amélioration du composant SNMPForm** (`frontend/src/components/SNMPForm.js`)

**Ajout :**
```javascript
{!snmpVersion && (
  <Card title="Configuration SNMP" size="small" style={{ marginTop: 16 }}>
    <Alert
      message="Sélectionnez une version SNMP"
      description="Veuillez d'abord sélectionner une version SNMP pour configurer les paramètres d'authentification."
      type="info"
      showIcon
    />
  </Card>
)}
```

**Amélioration :** Affichage d'un message informatif quand aucune version SNMP n'est sélectionnée.

### 3. **Validation côté frontend** (`frontend/src/pages/Routers.js`)

**Ajout de validation avant soumission :**
```javascript
const handleSubmit = async (values) => {
  try {
    // Validation côté frontend
    if (!values.snmp_version) {
      message.error('Veuillez sélectionner une version SNMP');
      return;
    }
    
    if (values.snmp_version === 'v3') {
      if (!values.username || !values.auth_protocol || !values.auth_password) {
        message.error('Veuillez remplir tous les champs requis pour SNMP v3');
        return;
      }
    } else if (values.snmp_version === 'v1' || values.snmp_version === 'v2c') {
      if (!values.community) {
        message.error('Veuillez saisir le community string pour SNMP v1/v2c');
        return;
      }
    }
    
    // Nettoyage des données avant envoi
    const cleanedValues = { ...values };
    
    // Supprimer les champs vides pour éviter les erreurs de validation
    if (cleanedValues.snmp_version === 'v1' || cleanedValues.snmp_version === 'v2c') {
      // Pour v1/v2c, supprimer les champs v3
      delete cleanedValues.username;
      delete cleanedValues.auth_protocol;
      delete cleanedValues.auth_password;
      delete cleanedValues.priv_protocol;
      delete cleanedValues.priv_password;
    } else if (cleanedValues.snmp_version === 'v3') {
      // Pour v3, supprimer le champ community
      delete cleanedValues.community;
    }
    
    // ... reste du code ...
  }
}
```

**Améliorations :**
- Validation côté frontend avant envoi
- Nettoyage des données pour éviter l'envoi de champs vides
- Messages d'erreur clairs pour l'utilisateur

### 4. **Configuration des ports**

- **Backend Django :** Port 8001 (au lieu de 8000)
- **Frontend React :** Port 3001 (au lieu de 3000)
- **Configuration API :** Mise à jour de l'URL de base pour pointer vers le port 8001

## ✅ Tests de validation

### Test 1: Routeur SNMP v2c
```bash
curl -X POST http://localhost:8001/api/routers/ \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Router v2c",
    "ip_address": "192.168.1.1",
    "snmp_version": "v2c",
    "community": "public",
    "port": 161,
    "timeout": 5,
    "retries": 3,
    "description": "Routeur de test SNMP v2c",
    "is_active": true
  }'
```
**Résultat :** ✅ Succès (Status 201)

### Test 2: Routeur SNMP v3
```bash
curl -X POST http://localhost:8001/api/routers/ \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Router v3",
    "ip_address": "192.168.1.2",
    "snmp_version": "v3",
    "username": "snmpuser",
    "auth_protocol": "SHA",
    "auth_password": "password123",
    "priv_protocol": "AES",
    "priv_password": "privpass123",
    "port": 161,
    "timeout": 5,
    "retries": 3,
    "description": "Routeur de test SNMP v3",
    "is_active": true
  }'
```
**Résultat :** ✅ Succès (Status 201)

### Test 3: Routeur SNMP v3 avec champs manquants
```bash
curl -X POST http://localhost:8001/api/routers/ \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Router v3 Incomplete",
    "ip_address": "192.168.1.3",
    "snmp_version": "v3",
    "username": "snmpuser"
  }'
```
**Résultat :** ✅ Validation correcte (Status 400) avec message d'erreur informatif

## 🚀 Application fonctionnelle

- **Backend Django :** http://localhost:8001
- **Frontend React :** http://localhost:3001
- **API Documentation :** http://localhost:8001/api/schema/swagger-ui/

## 📋 Fonctionnalités testées

1. ✅ Création de routeurs SNMP v1/v2c
2. ✅ Création de routeurs SNMP v3
3. ✅ Validation des champs requis
4. ✅ Messages d'erreur informatifs
5. ✅ Interface utilisateur responsive
6. ✅ Nettoyage des données avant envoi

## 🎯 Résultat

L'erreur de validation SNMP a été complètement résolue. L'application permet maintenant de créer des routeurs avec toutes les versions SNMP (v1, v2c, v3) sans erreur, avec une validation robuste côté frontend et backend.