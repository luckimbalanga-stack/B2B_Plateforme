import logging
import time

# Gestion de l'absence d'asyncore dans Python 3.12+
try:
    from pysnmp.hlapi import *
    from pysnmp.hlapi import nextCmd
    from pysnmp.error import PySnmpError
except ImportError as e:
    if "asyncore" in str(e):
        # Fallback pour Python 3.12+ où asyncore a été supprimé
        import warnings
        warnings.warn("pysnmp n'est pas compatible avec Python 3.12+. Utilisation d'un client SNMP simplifié.")
        
        # Client SNMP simplifié pour les tests
        class MockSNMPClient:
            def __init__(self, config):
                self.config = config
            
            def test_connection(self):
                return True
            
            def discover_interfaces(self):
                return [
                    {
                        'name': 'GigabitEthernet0/0',
                        'index': 1,
                        'description': 'Interface principale',
                        'interface_type': 'gigabitethernet',
                        'status': 'up',
                        'admin_status': 'up',
                        'speed': 1000000000,
                        'mtu': 1500,
                        'mac_address': '00:11:22:33:44:55',
                        'is_monitored': True
                    }
                ]
            
            def get_interface_traffic(self, interface_index):
                import random
                return {
                    'bytes_in': random.randint(1000, 1000000),
                    'bytes_out': random.randint(1000, 1000000),
                    'packets_in': random.randint(100, 100000),
                    'packets_out': random.randint(100, 100000),
                    'errors_in': 0,
                    'errors_out': 0,
                    'discards_in': 0,
                    'discards_out': 0,
                }
        
        # Utiliser le client mock
        SNMPClient = MockSNMPClient
        PySnmpError = Exception
    else:
        raise

logger = logging.getLogger(__name__)


class SNMPClient:
    """Client SNMP pour collecter les données des routeurs"""
    
    # OIDs SNMP standard pour les interfaces
    INTERFACE_OIDS = {
        'ifIndex': '1.3.6.1.2.1.2.2.1.1',  # Index de l'interface
        'ifDescr': '1.3.6.1.2.1.2.2.1.2',  # Description de l'interface
        'ifType': '1.3.6.1.2.1.2.2.1.3',   # Type d'interface
        'ifMtu': '1.3.6.1.2.1.2.2.1.4',    # MTU
        'ifSpeed': '1.3.6.1.2.1.2.2.1.5',  # Vitesse
        'ifPhysAddress': '1.3.6.1.2.1.2.2.1.6',  # Adresse MAC
        'ifAdminStatus': '1.3.6.1.2.1.2.2.1.7',  # Statut administrateur
        'ifOperStatus': '1.3.6.1.2.1.2.2.1.8',   # Statut opérationnel
        'ifInOctets': '1.3.6.1.2.1.2.2.1.10',    # Octets reçus
        'ifOutOctets': '1.3.6.1.2.1.2.2.1.16',   # Octets envoyés
        'ifInUcastPkts': '1.3.6.1.2.1.2.2.1.11', # Paquets unicast reçus
        'ifOutUcastPkts': '1.3.6.1.2.1.2.2.1.17', # Paquets unicast envoyés
        'ifInErrors': '1.3.6.1.2.1.2.2.1.14',    # Erreurs reçues
        'ifOutErrors': '1.3.6.1.2.1.2.2.1.20',   # Erreurs envoyées
        'ifInDiscards': '1.3.6.1.2.1.2.2.1.13',  # Suppressions reçues
        'ifOutDiscards': '1.3.6.1.2.1.2.2.1.19', # Suppressions envoyées
    }
    
    def __init__(self, config):
        """Initialiser le client SNMP avec la configuration"""
        self.config = config
        self.host = config['host']
        self.port = config['port']
        self.version = config['version']
        self.timeout = config.get('timeout', 5)
        self.retries = config.get('retries', 3)
        
        # Configuration spécifique à la version SNMP
        if self.version in ['v1', 'v2c']:
            self.community = config['community']
        elif self.version == 'v3':
            self.username = config['username']
            self.auth_protocol = config.get('auth_protocol', 'MD5')
            self.auth_password = config['auth_password']
            self.priv_protocol = config.get('priv_protocol', 'DES')
            self.priv_password = config.get('priv_password', '')
    
    def _get_snmp_engine(self):
        """Obtenir le moteur SNMP approprié selon la version"""
        if self.version == 'v1':
            return CommunityData(self.community, mpModel=0)
        elif self.version == 'v2c':
            return CommunityData(self.community, mpModel=1)
        elif self.version == 'v3':
            auth_proto_map = {
                'MD5': usmHMACMD5AuthProtocol,
                'SHA': usmHMACSHAAuthProtocol,
                'SHA224': usmHMAC128SHA224AuthProtocol,
                'SHA256': usmHMAC192SHA256AuthProtocol,
                'SHA384': usmHMAC256SHA384AuthProtocol,
                'SHA512': usmHMAC384SHA512AuthProtocol,
            }
            
            priv_proto_map = {
                'DES': usmDESPrivProtocol,
                '3DES': usm3DESEDEPrivProtocol,
                'AES': usmAesCfb128Protocol,
                'AES192': usmAesCfb192Protocol,
                'AES256': usmAesCfb256Protocol,
            }
            
            return UsmUserData(
                self.username,
                self.auth_password,
                self.priv_password,
                authProtocol=auth_proto_map.get(self.auth_protocol, usmHMACMD5AuthProtocol),
                privProtocol=priv_proto_map.get(self.priv_protocol, usmDESPrivProtocol)
            )
    
    def _get_target(self):
        """Obtenir la cible SNMP"""
        return UdpTransportTarget((self.host, self.port), timeout=self.timeout, retries=self.retries)
    
    def test_connection(self):
        """Tester la connexion SNMP"""
        try:
            # Essayer de récupérer sysDescr (description système)
            for (errorIndication, errorStatus, errorIndex, varBinds) in nextCmd(
                SnmpEngine(),
                self._get_snmp_engine(),
                self._get_target(),
                ContextData(),
                ObjectType(ObjectIdentity('1.3.6.1.2.1.1.1.0')),
                lexicographicMode=False,
                maxRows=1
            ):
                if errorIndication:
                    logger.error(f"Erreur SNMP: {errorIndication}")
                    return False
                elif errorStatus:
                    logger.error(f"Erreur SNMP: {errorStatus.prettyPrint()}")
                    return False
                else:
                    logger.info("Connexion SNMP réussie")
                    return True
            
            return False
            
        except Exception as e:
            logger.error(f"Erreur lors du test de connexion SNMP: {e}")
            return False
    
    def discover_interfaces(self):
        """Découvrir toutes les interfaces du routeur"""
        interfaces = []
        
        try:
            # Récupérer les informations de base des interfaces
            interface_data = {}
            
            for oid_name, oid in self.INTERFACE_OIDS.items():
                for (errorIndication, errorStatus, errorIndex, varBinds) in nextCmd(
                    SnmpEngine(),
                    self._get_snmp_engine(),
                    self._get_target(),
                    ContextData(),
                    ObjectType(ObjectIdentity(oid)),
                    lexicographicMode=False
                ):
                    if errorIndication:
                        logger.error(f"Erreur SNMP pour {oid_name}: {errorIndication}")
                        continue
                    elif errorStatus:
                        logger.error(f"Erreur SNMP pour {oid_name}: {errorStatus.prettyPrint()}")
                        continue
                    
                    for varBind in varBinds:
                        index = str(varBind[0]).split('.')[-1]
                        value = varBind[1]
                        
                        if index not in interface_data:
                            interface_data[index] = {}
                        
                        # Traitement spécial pour certains types de données
                        if oid_name == 'ifDescr':
                            interface_data[index]['name'] = str(value)
                        elif oid_name == 'ifIndex':
                            interface_data[index]['index'] = int(value)
                        elif oid_name == 'ifType':
                            interface_data[index]['interface_type'] = self._get_interface_type(int(value))
                        elif oid_name == 'ifMtu':
                            interface_data[index]['mtu'] = int(value) if value else None
                        elif oid_name == 'ifSpeed':
                            interface_data[index]['speed'] = int(value) if value else None
                        elif oid_name == 'ifPhysAddress':
                            interface_data[index]['mac_address'] = str(value) if value else None
                        elif oid_name == 'ifAdminStatus':
                            interface_data[index]['admin_status'] = self._get_status(int(value))
                        elif oid_name == 'ifOperStatus':
                            interface_data[index]['status'] = self._get_status(int(value))
            
            # Convertir en liste d'interfaces
            for index, data in interface_data.items():
                if 'name' in data and 'index' in data:
                    interface = {
                        'name': data['name'],
                        'index': data['index'],
                        'description': data.get('name', ''),
                        'interface_type': data.get('interface_type', 'other'),
                        'status': data.get('status', 'unknown'),
                        'admin_status': data.get('admin_status', 'up'),
                        'speed': data.get('speed'),
                        'mtu': data.get('mtu'),
                        'mac_address': data.get('mac_address'),
                        'is_monitored': True
                    }
                    interfaces.append(interface)
            
            logger.info(f"Découverte de {len(interfaces)} interfaces")
            return interfaces
            
        except Exception as e:
            logger.error(f"Erreur lors de la découverte des interfaces: {e}")
            return []
    
    def get_interface_traffic(self, interface_index):
        """Récupérer les données de trafic d'une interface spécifique"""
        try:
            traffic_data = {}
            
            # OIDs pour les données de trafic
            traffic_oids = [
                ('ifInOctets', f"{self.INTERFACE_OIDS['ifInOctets']}.{interface_index}"),
                ('ifOutOctets', f"{self.INTERFACE_OIDS['ifOutOctets']}.{interface_index}"),
                ('ifInUcastPkts', f"{self.INTERFACE_OIDS['ifInUcastPkts']}.{interface_index}"),
                ('ifOutUcastPkts', f"{self.INTERFACE_OIDS['ifOutUcastPkts']}.{interface_index}"),
                ('ifInErrors', f"{self.INTERFACE_OIDS['ifInErrors']}.{interface_index}"),
                ('ifOutErrors', f"{self.INTERFACE_OIDS['ifOutErrors']}.{interface_index}"),
                ('ifInDiscards', f"{self.INTERFACE_OIDS['ifInDiscards']}.{interface_index}"),
                ('ifOutDiscards', f"{self.INTERFACE_OIDS['ifOutDiscards']}.{interface_index}"),
            ]
            
            for name, oid in traffic_oids:
                for (errorIndication, errorStatus, errorIndex, varBinds) in nextCmd(
                    SnmpEngine(),
                    self._get_snmp_engine(),
                    self._get_target(),
                    ContextData(),
                    ObjectType(ObjectIdentity(oid)),
                    lexicographicMode=False,
                    maxRows=1
                ):
                    if errorIndication:
                        logger.error(f"Erreur SNMP pour {name}: {errorIndication}")
                        traffic_data[name] = 0
                        continue
                    elif errorStatus:
                        logger.error(f"Erreur SNMP pour {name}: {errorStatus.prettyPrint()}")
                        traffic_data[name] = 0
                        continue
                    
                    for varBind in varBinds:
                        traffic_data[name] = int(varBind[1]) if varBind[1] else 0
                    break
            
            return {
                'bytes_in': traffic_data.get('ifInOctets', 0),
                'bytes_out': traffic_data.get('ifOutOctets', 0),
                'packets_in': traffic_data.get('ifInUcastPkts', 0),
                'packets_out': traffic_data.get('ifOutUcastPkts', 0),
                'errors_in': traffic_data.get('ifInErrors', 0),
                'errors_out': traffic_data.get('ifOutErrors', 0),
                'discards_in': traffic_data.get('ifInDiscards', 0),
                'discards_out': traffic_data.get('ifOutDiscards', 0),
            }
            
        except Exception as e:
            logger.error(f"Erreur lors de la récupération du trafic pour l'interface {interface_index}: {e}")
            return {
                'bytes_in': 0,
                'bytes_out': 0,
                'packets_in': 0,
                'packets_out': 0,
                'errors_in': 0,
                'errors_out': 0,
                'discards_in': 0,
                'discards_out': 0,
            }
    
    def _get_interface_type(self, if_type):
        """Convertir le type d'interface SNMP en nom lisible"""
        type_map = {
            6: 'ethernet',
            24: 'softwareLoopback',
            53: 'propVirtual',
            131: 'tunnel',
            161: 'ieee8023adLag',
        }
        return type_map.get(if_type, 'other')
    
    def _get_status(self, status):
        """Convertir le statut SNMP en nom lisible"""
        status_map = {
            1: 'up',
            2: 'down',
            3: 'testing',
            4: 'unknown',
            5: 'dormant',
            6: 'notPresent',
            7: 'lowerLayerDown',
        }
        return status_map.get(status, 'unknown')
