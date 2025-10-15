from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.db.models import Q, Count, Max, Avg
from django.utils import timezone
from datetime import timedelta
import logging
from drf_spectacular.utils import extend_schema, extend_schema_view

from .models import Router, Interface, TrafficData, MonitoringSession
from .serializers import (
    RouterSerializer, RouterDetailSerializer, InterfaceSerializer,
    TrafficDataSerializer, MonitoringSessionSerializer,
    TrafficDataAggregatedSerializer, RouterStatsSerializer
)
from .snmp_client import SNMPClient
from .tasks import discover_router_interfaces, start_traffic_collection, stop_traffic_collection

logger = logging.getLogger(__name__)


@extend_schema_view(
    list=extend_schema(summary="Liste des routeurs", description="Récupérer la liste de tous les routeurs"),
    create=extend_schema(summary="Créer un routeur", description="Ajouter un nouveau routeur au système"),
    retrieve=extend_schema(summary="Détails d'un routeur", description="Récupérer les détails d'un routeur spécifique"),
    update=extend_schema(summary="Modifier un routeur", description="Mettre à jour les informations d'un routeur"),
    destroy=extend_schema(summary="Supprimer un routeur", description="Supprimer un routeur du système"),
)
class RouterViewSet(viewsets.ModelViewSet):
    """ViewSet pour la gestion des routeurs"""
    
    queryset = Router.objects.all()
    serializer_class = RouterSerializer
    
    def get_serializer_class(self):
        if self.action == 'retrieve':
            return RouterDetailSerializer
        return RouterSerializer
    
    def create(self, request, *args, **kwargs):
        """Créer un routeur et démarrer automatiquement la découverte des interfaces"""
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            logger.error(f"Erreur de validation lors de la création du routeur: {serializer.errors}")
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        router = serializer.save()
        
        # Démarrer automatiquement la découverte des interfaces
        try:
            discover_router_interfaces.delay(router.id)
            logger.info(f"Découverte automatique des interfaces démarrée pour le routeur {router.name}")
        except Exception as e:
            logger.error(f"Erreur lors du démarrage de la découverte automatique: {e}")
        
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)
    
    @action(detail=True, methods=['post'])
    def discover_interfaces(self, request, pk=None):
        """Découvrir les interfaces d'un routeur via SNMP"""
        router = self.get_object()
        
        try:
            snmp_client = SNMPClient(router.get_snmp_config())
            interfaces = snmp_client.discover_interfaces()
            
            # Supprimer les interfaces existantes
            router.interfaces.all().delete()
            
            # Créer les nouvelles interfaces
            created_interfaces = []
            for interface_data in interfaces:
                interface = Interface.objects.create(
                    router=router,
                    **interface_data
                )
                created_interfaces.append(interface)
            
            serializer = InterfaceSerializer(created_interfaces, many=True)
            return Response({
                'message': f'{len(created_interfaces)} interfaces découvertes',
                'interfaces': serializer.data
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            logger.error(f"Erreur lors de la découverte des interfaces: {e}")
            return Response({
                'error': f'Erreur lors de la découverte des interfaces: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=True, methods=['post'])
    def test_connection(self, request, pk=None):
        """Tester la connexion SNMP avec un routeur"""
        router = self.get_object()
        
        try:
            snmp_client = SNMPClient(router.get_snmp_config())
            is_connected = snmp_client.test_connection()
            
            return Response({
                'connected': is_connected,
                'message': 'Connexion réussie' if is_connected else 'Connexion échouée'
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            logger.error(f"Erreur lors du test de connexion: {e}")
            return Response({
                'connected': False,
                'error': f'Erreur de connexion: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=False, methods=['post'])
    def test_connection_params(self, request):
        """Tester la connexion SNMP avec des paramètres fournis"""
        try:
            # Construire la configuration SNMP à partir des paramètres
            config = {
                'version': request.data.get('snmp_version', 'v2c'),
                'host': request.data.get('ip_address'),
                'port': request.data.get('port', 161),
                'timeout': request.data.get('timeout', 5),
                'retries': request.data.get('retries', 3),
            }
            
            # Ajouter les paramètres spécifiques à la version SNMP
            if config['version'] in ['v1', 'v2c']:
                config['community'] = request.data.get('community')
            elif config['version'] == 'v3':
                config.update({
                    'username': request.data.get('username'),
                    'auth_protocol': request.data.get('auth_protocol'),
                    'auth_password': request.data.get('auth_password'),
                    'priv_protocol': request.data.get('priv_protocol'),
                    'priv_password': request.data.get('priv_password'),
                })
            
            # Tester la connexion
            snmp_client = SNMPClient(config)
            is_connected = snmp_client.test_connection()
            
            return Response({
                'connected': is_connected,
                'message': 'Connexion réussie' if is_connected else 'Connexion échouée'
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            logger.error(f"Erreur lors du test de connexion avec paramètres: {e}")
            return Response({
                'connected': False,
                'error': f'Erreur de connexion: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=True, methods=['post'])
    def start_monitoring(self, request, pk=None):
        """Démarrer le monitoring d'un routeur"""
        router = self.get_object()
        
        # Vérifier s'il y a déjà une session active
        active_session = MonitoringSession.objects.filter(
            router=router, is_active=True
        ).first()
        
        if active_session:
            return Response({
                'error': 'Une session de monitoring est déjà active pour ce routeur'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Créer une nouvelle session
        session = MonitoringSession.objects.create(
            router=router,
            collection_interval=request.data.get('interval', 60)
        )
        
        # Démarrer la tâche de monitoring
        try:
            start_traffic_collection.delay(router.id, session.id)
            return Response({
                'message': 'Monitoring démarré avec succès',
                'session_id': session.id
            }, status=status.HTTP_200_OK)
        except Exception as e:
            session.delete()
            return Response({
                'error': f'Erreur lors du démarrage du monitoring: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=True, methods=['post'])
    def stop_monitoring(self, request, pk=None):
        """Arrêter le monitoring d'un routeur"""
        router = self.get_object()
        
        active_session = MonitoringSession.objects.filter(
            router=router, is_active=True
        ).first()
        
        if not active_session:
            return Response({
                'error': 'Aucune session de monitoring active pour ce routeur'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            stop_traffic_collection.delay(active_session.id)
            return Response({
                'message': 'Monitoring arrêté avec succès'
            }, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({
                'error': f'Erreur lors de l\'arrêt du monitoring: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=True, methods=['get'])
    def stats(self, request, pk=None):
        """Obtenir les statistiques d'un routeur"""
        router = self.get_object()
        
        stats_data = {
            'router_id': router.id,
            'router_name': router.name,
            'total_interfaces': router.interfaces.count(),
            'active_interfaces': router.interfaces.filter(status='up').count(),
            'monitored_interfaces': router.interfaces.filter(is_monitored=True).count(),
            'current_session': MonitoringSession.objects.filter(
                router=router, is_active=True
            ).exists(),
            'last_data_collection': TrafficData.objects.filter(
                interface__router=router
            ).aggregate(last_collection=Max('timestamp'))['last_collection'],
            'total_traffic_data_points': TrafficData.objects.filter(
                interface__router=router
            ).count()
        }
        
        serializer = RouterStatsSerializer(stats_data)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def discovery_status(self, request, pk=None):
        """Vérifier le statut de découverte des interfaces"""
        router = self.get_object()
        
        # Vérifier s'il y a une session de monitoring active
        active_session = MonitoringSession.objects.filter(
            router=router, is_active=True
        ).first()
        
        # Compter les interfaces découvertes
        total_interfaces = router.interfaces.count()
        
        status_data = {
            'router_id': router.id,
            'router_name': router.name,
            'interfaces_discovered': total_interfaces > 0,
            'total_interfaces': total_interfaces,
            'discovery_in_progress': active_session is not None and total_interfaces == 0,
            'last_discovery': router.interfaces.aggregate(
                last_discovery=Max('created_at')
            )['last_discovery'] if total_interfaces > 0 else None
        }
        
        return Response(status_data)


class InterfaceViewSet(viewsets.ModelViewSet):
    """ViewSet pour la gestion des interfaces"""
    
    queryset = Interface.objects.all()
    serializer_class = InterfaceSerializer
    
    def get_queryset(self):
        queryset = super().get_queryset()
        router_id = self.request.query_params.get('router')
        if router_id:
            queryset = queryset.filter(router_id=router_id)
        return queryset


class TrafficDataViewSet(viewsets.ReadOnlyModelViewSet):
    """ViewSet pour la consultation des données de trafic"""
    
    queryset = TrafficData.objects.all()
    serializer_class = TrafficDataSerializer
    
    def get_queryset(self):
        queryset = super().get_queryset()
        
        # Filtrer par interface
        interface_id = self.request.query_params.get('interface')
        if interface_id:
            queryset = queryset.filter(interface_id=interface_id)
        
        # Filtrer par routeur
        router_id = self.request.query_params.get('router')
        if router_id:
            queryset = queryset.filter(interface__router_id=router_id)
        
        # Filtrer par période
        hours = self.request.query_params.get('hours', 24)
        try:
            hours = int(hours)
            since = timezone.now() - timedelta(hours=hours)
            queryset = queryset.filter(timestamp__gte=since)
        except ValueError:
            pass
        
        return queryset.order_by('-timestamp')
    
    @action(detail=False, methods=['get'])
    def aggregated(self, request):
        """Obtenir des données de trafic agrégées pour les graphiques"""
        interface_id = request.query_params.get('interface')
        router_id = request.query_params.get('router')
        hours = int(request.query_params.get('hours', 24))
        
        if not interface_id and not router_id:
            return Response({
                'error': 'interface ou router doit être spécifié'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Calculer la période
        since = timezone.now() - timedelta(hours=hours)
        
        # Construire la requête
        queryset = TrafficData.objects.filter(timestamp__gte=since)
        
        if interface_id:
            queryset = queryset.filter(interface_id=interface_id)
        elif router_id:
            queryset = queryset.filter(interface__router_id=router_id)
        
        # Agrégation par intervalles de temps (ex: toutes les 5 minutes)
        interval_minutes = max(1, hours // 50)  # Maximum 50 points de données
        
        # Pour simplifier, on prend un échantillon représentatif
        data_points = list(queryset.order_by('timestamp').values(
            'timestamp', 'bits_in', 'bits_out', 'bytes_in', 'bytes_out',
            'interface__name', 'interface__router__name'
        ))
        
        # Calculer les taux de changement
        aggregated_data = []
        for i, point in enumerate(data_points):
            if i == 0:
                # Premier point, pas de calcul de taux
                aggregated_data.append({
                    'timestamp': point['timestamp'],
                    'bits_in_rate': 0,
                    'bits_out_rate': 0,
                    'bytes_in_rate': 0,
                    'bytes_out_rate': 0,
                    'interface_name': point['interface__name'],
                    'router_name': point['interface__router__name']
                })
            else:
                prev_point = data_points[i-1]
                time_diff = (point['timestamp'] - prev_point['timestamp']).total_seconds()
                
                if time_diff > 0:
                    bits_in_rate = (point['bits_in'] - prev_point['bits_in']) / time_diff
                    bits_out_rate = (point['bits_out'] - prev_point['bits_out']) / time_diff
                    bytes_in_rate = (point['bytes_in'] - prev_point['bytes_in']) / time_diff
                    bytes_out_rate = (point['bytes_out'] - prev_point['bytes_out']) / time_diff
                else:
                    bits_in_rate = bits_out_rate = bytes_in_rate = bytes_out_rate = 0
                
                aggregated_data.append({
                    'timestamp': point['timestamp'],
                    'bits_in_rate': max(0, bits_in_rate),
                    'bits_out_rate': max(0, bits_out_rate),
                    'bytes_in_rate': max(0, bytes_in_rate),
                    'bytes_out_rate': max(0, bytes_out_rate),
                    'interface_name': point['interface__name'],
                    'router_name': point['interface__router__name']
                })
        
        serializer = TrafficDataAggregatedSerializer(aggregated_data, many=True)
        return Response(serializer.data)


class MonitoringSessionViewSet(viewsets.ReadOnlyModelViewSet):
    """ViewSet pour la consultation des sessions de monitoring"""
    
    queryset = MonitoringSession.objects.all()
    serializer_class = MonitoringSessionSerializer
    
    def get_queryset(self):
        queryset = super().get_queryset()
        router_id = self.request.query_params.get('router')
        if router_id:
            queryset = queryset.filter(router_id=router_id)
        return queryset.order_by('-started_at')
