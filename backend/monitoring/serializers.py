from rest_framework import serializers
from .models import Router, Interface, TrafficData, MonitoringSession


class RouterSerializer(serializers.ModelSerializer):
    """Sérialiseur pour le modèle Router"""
    
    class Meta:
        model = Router
        fields = [
            'id', 'name', 'ip_address', 'snmp_version', 'community',
            'username', 'auth_protocol', 'auth_password', 'priv_protocol', 'priv_password',
            'port', 'timeout', 'retries', 'description', 'is_active',
            'created_at', 'updated_at', 'created_by'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'created_by']
        extra_kwargs = {
            'auth_password': {'write_only': True},
            'priv_password': {'write_only': True},
        }
    
    def validate(self, data):
        """Validation personnalisée pour la configuration SNMP"""
        snmp_version = data.get('snmp_version')
        
        if snmp_version in ['v1', 'v2c']:
            if not data.get('community'):
                raise serializers.ValidationError(
                    "Community string requis pour SNMP v1/v2c"
                )
        elif snmp_version == 'v3':
            required_fields = ['username', 'auth_protocol', 'auth_password']
            for field in required_fields:
                if not data.get(field):
                    raise serializers.ValidationError(
                        f"Le champ {field} est requis pour SNMP v3"
                    )
        
        return data


class InterfaceSerializer(serializers.ModelSerializer):
    """Sérialiseur pour le modèle Interface"""
    
    router_name = serializers.CharField(source='router.name', read_only=True)
    
    class Meta:
        model = Interface
        fields = [
            'id', 'router', 'router_name', 'name', 'description', 'interface_type',
            'index', 'status', 'admin_status', 'speed', 'mtu', 'mac_address',
            'ip_address', 'subnet_mask', 'is_monitored', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class TrafficDataSerializer(serializers.ModelSerializer):
    """Sérialiseur pour le modèle TrafficData"""
    
    interface_name = serializers.CharField(source='interface.name', read_only=True)
    router_name = serializers.CharField(source='interface.router.name', read_only=True)
    
    class Meta:
        model = TrafficData
        fields = [
            'id', 'interface', 'interface_name', 'router_name', 'timestamp',
            'bytes_in', 'bytes_out', 'bits_in', 'bits_out',
            'packets_in', 'packets_out', 'errors_in', 'errors_out',
            'discards_in', 'discards_out'
        ]
        read_only_fields = ['id', 'bits_in', 'bits_out']


class MonitoringSessionSerializer(serializers.ModelSerializer):
    """Sérialiseur pour le modèle MonitoringSession"""
    
    router_name = serializers.CharField(source='router.name', read_only=True)
    success_rate = serializers.ReadOnlyField()
    
    class Meta:
        model = MonitoringSession
        fields = [
            'id', 'router', 'router_name', 'started_at', 'ended_at', 'is_active',
            'total_samples', 'successful_samples', 'failed_samples', 'success_rate',
            'collection_interval'
        ]
        read_only_fields = ['id', 'started_at', 'total_samples', 'successful_samples', 'failed_samples']


class RouterDetailSerializer(RouterSerializer):
    """Sérialiseur détaillé pour Router avec interfaces"""
    
    interfaces = InterfaceSerializer(many=True, read_only=True)
    monitoring_sessions = MonitoringSessionSerializer(many=True, read_only=True)
    
    class Meta(RouterSerializer.Meta):
        fields = RouterSerializer.Meta.fields + ['interfaces', 'monitoring_sessions']


class TrafficDataAggregatedSerializer(serializers.Serializer):
    """Sérialiseur pour les données de trafic agrégées"""
    
    timestamp = serializers.DateTimeField()
    bits_in_rate = serializers.FloatField()
    bits_out_rate = serializers.FloatField()
    bytes_in_rate = serializers.FloatField()
    bytes_out_rate = serializers.FloatField()
    interface_name = serializers.CharField()
    router_name = serializers.CharField()


class RouterStatsSerializer(serializers.Serializer):
    """Sérialiseur pour les statistiques d'un routeur"""
    
    router_id = serializers.IntegerField()
    router_name = serializers.CharField()
    total_interfaces = serializers.IntegerField()
    active_interfaces = serializers.IntegerField()
    monitored_interfaces = serializers.IntegerField()
    current_session = serializers.BooleanField()
    last_data_collection = serializers.DateTimeField()
    total_traffic_data_points = serializers.IntegerField()
