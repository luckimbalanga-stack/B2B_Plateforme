#!/usr/bin/env python3
import requests
import json

# Test de création d'un routeur SNMP v2c
def test_router_creation():
    url = "http://localhost:8001/api/routers/"
    
    # Test 1: Routeur SNMP v2c (devrait fonctionner)
    print("=== Test 1: Routeur SNMP v2c ===")
    data_v2c = {
        "name": "Test Router v2c",
        "ip_address": "192.168.1.1",
        "snmp_version": "v2c",
        "community": "public",
        "port": 161,
        "timeout": 5,
        "retries": 3,
        "description": "Routeur de test SNMP v2c",
        "is_active": True
    }
    
    try:
        response = requests.post(url, json=data_v2c)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 201:
            print("✅ Routeur SNMP v2c créé avec succès")
        else:
            print("❌ Erreur lors de la création du routeur SNMP v2c")
    except Exception as e:
        print(f"❌ Erreur: {e}")
    
    print("\n" + "="*50 + "\n")
    
    # Test 2: Routeur SNMP v3 (devrait fonctionner)
    print("=== Test 2: Routeur SNMP v3 ===")
    data_v3 = {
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
        "is_active": True
    }
    
    try:
        response = requests.post(url, json=data_v3)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 201:
            print("✅ Routeur SNMP v3 créé avec succès")
        else:
            print("❌ Erreur lors de la création du routeur SNMP v3")
    except Exception as e:
        print(f"❌ Erreur: {e}")
    
    print("\n" + "="*50 + "\n")
    
    # Test 3: Routeur SNMP v3 avec champs manquants (devrait échouer)
    print("=== Test 3: Routeur SNMP v3 avec champs manquants ===")
    data_v3_incomplete = {
        "name": "Test Router v3 Incomplete",
        "ip_address": "192.168.1.3",
        "snmp_version": "v3",
        "username": "snmpuser",
        # auth_protocol et auth_password manquants
        "port": 161,
        "timeout": 5,
        "retries": 3,
        "description": "Routeur de test SNMP v3 incomplet",
        "is_active": True
    }
    
    try:
        response = requests.post(url, json=data_v3_incomplete)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 400:
            print("✅ Validation fonctionne correctement - erreur attendue")
        else:
            print("❌ La validation n'a pas fonctionné comme attendu")
    except Exception as e:
        print(f"❌ Erreur: {e}")

if __name__ == "__main__":
    test_router_creation()