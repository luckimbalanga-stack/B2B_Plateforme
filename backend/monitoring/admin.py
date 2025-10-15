from django.contrib import admin
from .models import Router, Interface, TrafficData, MonitoringSession


@admin.register(Router)
class RouterAdmin(admin.ModelAdmin):
    list_display = ['name', 'ip_address', 'snmp_version', 'is_active', 'created_at']
    list_filter = ['snmp_version', 'is_active', 'created_at']
    search_fields = ['name', 'ip_address', 'description']
    readonly_fields = ['created_at', 'updated_at']
    
    fieldsets = (
        ('Informations générales', {
            'fields': ('name', 'ip_address', 'description', 'is_active')
        }),
        ('Configuration SNMP', {
            'fields': ('snmp_version', 'port', 'timeout', 'retries')
        }),
        ('SNMP v1/v2c', {
            'fields': ('community',),
            'classes': ('collapse',)
        }),
        ('SNMP v3', {
            'fields': ('username', 'auth_protocol', 'auth_password', 'priv_protocol', 'priv_password'),
            'classes': ('collapse',)
        }),
        ('Métadonnées', {
            'fields': ('created_by', 'created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )


@admin.register(Interface)
class InterfaceAdmin(admin.ModelAdmin):
    list_display = ['name', 'router', 'interface_type', 'status', 'is_monitored']
    list_filter = ['interface_type', 'status', 'admin_status', 'is_monitored', 'router']
    search_fields = ['name', 'description', 'router__name']
    readonly_fields = ['created_at', 'updated_at']
    
    fieldsets = (
        ('Informations générales', {
            'fields': ('router', 'name', 'description', 'interface_type', 'index')
        }),
        ('Configuration réseau', {
            'fields': ('ip_address', 'subnet_mask', 'mac_address', 'speed', 'mtu')
        }),
        ('Statuts', {
            'fields': ('status', 'admin_status', 'is_monitored')
        }),
        ('Métadonnées', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )


@admin.register(TrafficData)
class TrafficDataAdmin(admin.ModelAdmin):
    list_display = ['interface', 'timestamp', 'bits_in', 'bits_out', 'packets_in', 'packets_out']
    list_filter = ['timestamp', 'interface__router']
    search_fields = ['interface__name', 'interface__router__name']
    readonly_fields = ['timestamp', 'bits_in', 'bits_out']
    date_hierarchy = 'timestamp'
    
    fieldsets = (
        ('Interface', {
            'fields': ('interface', 'timestamp')
        }),
        ('Trafic (octets)', {
            'fields': ('bytes_in', 'bytes_out')
        }),
        ('Trafic (bits)', {
            'fields': ('bits_in', 'bits_out'),
            'classes': ('collapse',)
        }),
        ('Paquets', {
            'fields': ('packets_in', 'packets_out'),
            'classes': ('collapse',)
        }),
        ('Erreurs', {
            'fields': ('errors_in', 'errors_out'),
            'classes': ('collapse',)
        }),
        ('Suppressions', {
            'fields': ('discards_in', 'discards_out'),
            'classes': ('collapse',)
        }),
    )


@admin.register(MonitoringSession)
class MonitoringSessionAdmin(admin.ModelAdmin):
    list_display = ['router', 'started_at', 'ended_at', 'is_active', 'success_rate']
    list_filter = ['is_active', 'started_at', 'router']
    search_fields = ['router__name']
    readonly_fields = ['started_at', 'total_samples', 'successful_samples', 'failed_samples', 'success_rate']
    
    fieldsets = (
        ('Session', {
            'fields': ('router', 'started_at', 'ended_at', 'is_active')
        }),
        ('Configuration', {
            'fields': ('collection_interval',)
        }),
        ('Statistiques', {
            'fields': ('total_samples', 'successful_samples', 'failed_samples', 'success_rate'),
            'classes': ('collapse',)
        }),
    )