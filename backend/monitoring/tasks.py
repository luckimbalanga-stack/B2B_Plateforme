from celery import shared_task
from django.utils import timezone
from .models import Router, Interface, TrafficData, MonitoringSession
from .snmp_client import SNMPClient
import logging

logger = logging.getLogger(__name__)


@shared_task
def discover_router_interfaces(router_id):
    """
    Tâche Celery pour découvrir automatiquement les interfaces d'un routeur
    après sa création
    """
    try:
        router = Router.objects.get(id=router_id)
        logger.info(f"Découverte des interfaces pour le routeur {router.name}")
        
        # Créer une session de monitoring
        session = MonitoringSession.objects.create(
            router=router,
            collection_interval=60
        )
        
        # Initialiser le client SNMP
        snmp_client = SNMPClient(router.get_snmp_config())
        
        # Tester la connexion
        if not snmp_client.test_connection():
            logger.error(f"Impossible de se connecter au routeur {router.name}")
            session.is_active = False
            session.ended_at = timezone.now()
            session.save()
            return False
        
        # Découvrir les interfaces
        interfaces_data = snmp_client.discover_interfaces()
        
        # Créer les interfaces dans la base de données
        created_interfaces = []
        for interface_data in interfaces_data:
            interface, created = Interface.objects.get_or_create(
                router=router,
                index=interface_data['index'],
                defaults={
                    'name': interface_data['name'],
                    'description': interface_data.get('description', ''),
                    'interface_type': interface_data.get('interface_type', 'ethernet'),
                    'status': interface_data.get('status', 'unknown'),
                    'admin_status': interface_data.get('admin_status', 'up'),
                    'speed': interface_data.get('speed'),
                    'mtu': interface_data.get('mtu'),
                    'mac_address': interface_data.get('mac_address'),
                    'is_monitored': interface_data.get('is_monitored', True),
                }
            )
            if created:
                created_interfaces.append(interface)
                logger.info(f"Interface créée: {interface.name}")
        
        # Mettre à jour la session
        session.successful_samples = len(interfaces_data)
        session.total_samples = len(interfaces_data)
        session.save()
        
        logger.info(f"Découverte terminée: {len(created_interfaces)} nouvelles interfaces pour {router.name}")
        
        # Démarrer la collecte automatique des données de trafic
        start_traffic_collection.delay(router_id, session.id)
        
        return True
        
    except Router.DoesNotExist:
        logger.error(f"Routeur avec l'ID {router_id} non trouvé")
        return False
    except Exception as e:
        logger.error(f"Erreur lors de la découverte des interfaces: {str(e)}")
        return False


@shared_task
def start_traffic_collection(router_id, session_id):
    """
    Tâche Celery pour démarrer la collecte automatique des données de trafic
    """
    try:
        router = Router.objects.get(id=router_id)
        session = MonitoringSession.objects.get(id=session_id)
        
        logger.info(f"Démarrage de la collecte de trafic pour {router.name}")
        
        # Collecter les données de trafic pour toutes les interfaces
        collect_traffic_data.delay(router_id, session_id)
        
        return True
        
    except (Router.DoesNotExist, MonitoringSession.DoesNotExist) as e:
        logger.error(f"Erreur lors du démarrage de la collecte: {str(e)}")
        return False


@shared_task
def collect_traffic_data(router_id, session_id):
    """
    Tâche Celery pour collecter les données de trafic des interfaces
    """
    try:
        router = Router.objects.get(id=router_id)
        session = MonitoringSession.objects.get(id=session_id)
        
        if not session.is_active:
            logger.info(f"Session de monitoring inactive pour {router.name}")
            return False
        
        # Initialiser le client SNMP
        snmp_client = SNMPClient(router.get_snmp_config())
        
        # Récupérer les interfaces monitorées
        interfaces = Interface.objects.filter(
            router=router,
            is_monitored=True
        )
        
        collected_count = 0
        for interface in interfaces:
            try:
                # Collecter les données de trafic
                traffic_data = snmp_client.get_interface_traffic(interface.index)
                
                # Créer l'enregistrement de trafic
                TrafficData.objects.create(
                    interface=interface,
                    bytes_in=traffic_data['bytes_in'],
                    bytes_out=traffic_data['bytes_out'],
                    packets_in=traffic_data.get('packets_in'),
                    packets_out=traffic_data.get('packets_out'),
                    errors_in=traffic_data.get('errors_in', 0),
                    errors_out=traffic_data.get('errors_out', 0),
                    discards_in=traffic_data.get('discards_in', 0),
                    discards_out=traffic_data.get('discards_out', 0),
                )
                
                collected_count += 1
                
            except Exception as e:
                logger.error(f"Erreur lors de la collecte pour l'interface {interface.name}: {str(e)}")
                continue
        
        # Mettre à jour la session
        session.successful_samples += collected_count
        session.total_samples += len(interfaces)
        session.save()
        
        logger.info(f"Collecte terminée: {collected_count}/{len(interfaces)} interfaces pour {router.name}")
        
        # Programmer la prochaine collecte
        if session.is_active:
            collect_traffic_data.apply_async(
                args=[router_id, session_id],
                countdown=session.collection_interval
            )
        
        return True
        
    except (Router.DoesNotExist, MonitoringSession.DoesNotExist) as e:
        logger.error(f"Erreur lors de la collecte de trafic: {str(e)}")
        return False
    except Exception as e:
        logger.error(f"Erreur inattendue lors de la collecte: {str(e)}")
        return False


@shared_task
def stop_traffic_collection(session_id):
    """
    Tâche Celery pour arrêter la collecte de trafic
    """
    try:
        session = MonitoringSession.objects.get(id=session_id)
        session.is_active = False
        session.ended_at = timezone.now()
        session.save()
        
        logger.info(f"Collecte de trafic arrêtée pour la session {session_id}")
        return True
        
    except MonitoringSession.DoesNotExist:
        logger.error(f"Session de monitoring {session_id} non trouvée")
        return False