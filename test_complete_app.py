#!/usr/bin/env python3
import requests
import json
import time

def test_complete_application():
    """Test complet de l'application de monitoring"""
    
    print("🚀 Test complet de l'application de monitoring SNMP")
    print("=" * 60)
    
    # Vérifier que les serveurs sont en cours d'exécution
    print("\n1. Vérification des serveurs...")
    
    try:
        # Test backend
        backend_response = requests.get("http://localhost:8001/api/routers/", timeout=5)
        if backend_response.status_code == 200:
            print("✅ Backend Django (port 8001) : OK")
        else:
            print("❌ Backend Django : Erreur")
            return
    except Exception as e:
        print(f"❌ Backend Django : {e}")
        return
    
    try:
        # Test frontend
        frontend_response = requests.get("http://localhost:3001", timeout=5)
        if frontend_response.status_code == 200:
            print("✅ Frontend React (port 3001) : OK")
        else:
            print("❌ Frontend React : Erreur")
            return
    except Exception as e:
        print(f"❌ Frontend React : {e}")
        return
    
    print("\n2. Test de création de routeurs...")
    
    # Test 1: Routeur SNMP v2c
    print("\n📡 Test routeur SNMP v2c...")
    router_v2c = {
        "name": "Routeur Principal",
        "ip_address": "192.168.1.1",
        "snmp_version": "v2c",
        "community": "public",
        "port": 161,
        "timeout": 5,
        "retries": 3,
        "description": "Routeur principal du réseau",
        "is_active": True
    }
    
    try:
        response = requests.post("http://localhost:8001/api/routers/", json=router_v2c)
        if response.status_code == 201:
            router_id = response.json()["id"]
            print(f"✅ Routeur SNMP v2c créé (ID: {router_id})")
        else:
            print(f"❌ Erreur création routeur v2c: {response.text}")
            return
    except Exception as e:
        print(f"❌ Erreur: {e}")
        return
    
    # Test 2: Routeur SNMP v3
    print("\n🔐 Test routeur SNMP v3...")
    router_v3 = {
        "name": "Routeur Sécurisé",
        "ip_address": "192.168.1.2",
        "snmp_version": "v3",
        "username": "admin",
        "auth_protocol": "SHA",
        "auth_password": "securepass123",
        "priv_protocol": "AES",
        "priv_password": "privpass123",
        "port": 161,
        "timeout": 5,
        "retries": 3,
        "description": "Routeur avec authentification sécurisée",
        "is_active": True
    }
    
    try:
        response = requests.post("http://localhost:8001/api/routers/", json=router_v3)
        if response.status_code == 201:
            router_id_v3 = response.json()["id"]
            print(f"✅ Routeur SNMP v3 créé (ID: {router_id_v3})")
        else:
            print(f"❌ Erreur création routeur v3: {response.text}")
            return
    except Exception as e:
        print(f"❌ Erreur: {e}")
        return
    
    print("\n3. Test des fonctionnalités avancées...")
    
    # Test de découverte des interfaces (simulation)
    print("\n🔍 Test de découverte des interfaces...")
    try:
        response = requests.post(f"http://localhost:8001/api/routers/{router_id}/discover_interfaces/")
        if response.status_code == 200:
            print("✅ Découverte des interfaces : OK")
        else:
            print(f"⚠️  Découverte des interfaces : {response.text}")
    except Exception as e:
        print(f"⚠️  Découverte des interfaces : {e}")
    
    # Test de démarrage du monitoring
    print("\n📊 Test de démarrage du monitoring...")
    try:
        response = requests.post(f"http://localhost:8001/api/routers/{router_id}/start_monitoring/")
        if response.status_code == 200:
            print("✅ Démarrage du monitoring : OK")
        else:
            print(f"⚠️  Démarrage du monitoring : {response.text}")
    except Exception as e:
        print(f"⚠️  Démarrage du monitoring : {e}")
    
    # Test des statistiques
    print("\n📈 Test des statistiques...")
    try:
        response = requests.get(f"http://localhost:8001/api/routers/{router_id}/stats/")
        if response.status_code == 200:
            stats = response.json()
            print(f"✅ Statistiques : {stats['total_interfaces']} interfaces, {stats['active_interfaces']} actives")
        else:
            print(f"⚠️  Statistiques : {response.text}")
    except Exception as e:
        print(f"⚠️  Statistiques : {e}")
    
    print("\n4. Test de l'API complète...")
    
    # Lister tous les routeurs
    try:
        response = requests.get("http://localhost:8001/api/routers/")
        if response.status_code == 200:
            routers = response.json()["results"]
            print(f"✅ API : {len(routers)} routeurs trouvés")
            
            for router in routers:
                print(f"   - {router['name']} ({router['ip_address']}) - SNMP {router['snmp_version']}")
        else:
            print(f"❌ API : {response.text}")
    except Exception as e:
        print(f"❌ API : {e}")
    
    print("\n" + "=" * 60)
    print("🎉 Test complet terminé !")
    print("\n📱 Accès à l'application :")
    print("   - Frontend : http://localhost:3001")
    print("   - Backend API : http://localhost:8001/api/")
    print("   - Documentation API : http://localhost:8001/api/schema/swagger-ui/")
    print("\n✨ L'application de monitoring SNMP est prête à être utilisée !")

if __name__ == "__main__":
    test_complete_application()